import {
  ONEC_DEFAULT_CATEGORY_LABEL,
  ONEC_EXCHANGE_DIRECTION_PULL,
  ONEC_EXCHANGE_STATUS_ERROR,
  ONEC_EXCHANGE_STATUS_SUCCESS,
} from "../../constants/onecConstants.js";
import { PRODUCT_MODERATION_APPROVED } from "../../constants/productModerationConstants.js";
import { OneCExchangeLogModel, ProductModel } from "../../models/index.js";
import { buildProductSearchBlobFromFields } from "../product/buildProductSearchBlob.js";
import { productHasImages } from "../product/productImagePresence.js";
import { enforceSellerStorePause } from "../seller/sellerStorePause.js";
import { withCoordinatedMediaLinks } from "../upload/withCoordinatedMediaLinks.js";
import { fetchOneCNomenclature } from "./onecHttpClient.js";
import { resolveSellerOneCCredentials } from "./onecSettings.js";

/**
 * @param {string} sellerId
 * @param {{ triggeredBy?: "cron" | "manual" }} [opts]
 */
export async function syncSellerNomenclature(sellerId, opts = {}) {
  const triggeredBy = opts.triggeredBy ?? "cron";
  const creds = await resolveSellerOneCCredentials(sellerId);

  let items;
  try {
    items = await fetchOneCNomenclature(creds);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Ошибка загрузки номенклатуры";
    await OneCExchangeLogModel.create({
      sellerId,
      direction: ONEC_EXCHANGE_DIRECTION_PULL,
      status: ONEC_EXCHANGE_STATUS_ERROR,
      message: message.slice(0, 2000),
      triggeredBy,
    });
    throw error;
  }

  const seenGuids = new Set();
  let created = 0;
  let updated = 0;
  let deactivated = 0;
  let held = 0;
  let heldHidden = 0;

  for (const item of items) {
    seenGuids.add(item.guid);
    const available = item.isActive && item.stock > 0;
    const searchBlob = buildProductSearchBlobFromFields({
      productName: item.name,
      productDescription: item.description,
      productCharacteristics: [],
      productCategory: ONEC_DEFAULT_CATEGORY_LABEL,
      categoryBreadcrumbRu: "",
    });

    const existing = await ProductModel.findOne({
      productSeller: sellerId,
      product1cGuid: item.guid,
    })
      .select("_id productImageUrls productPreviewVideoUrl")
      .lean();

    // Пустой imageUrls в ответе 1С означает «данных нет», а не «картинок нет»:
    // код ниже картинки в этом случае не трогает. Поэтому уже залитые картинки
    // карточки считаются наравне с присланными.
    const hasImages =
      item.imageUrls.length > 0 || (existing ? productHasImages(existing) : false);

    // То же правило приёмки, что и в CommerceML: без картинок товар на сайт
    // не заводится. Здесь остаток и картинки приезжают вместе, отстойник не
    // нужен — следующая синхронизация с фото принесёт товар целиком.
    if (!hasImages) {
      if (existing) {
        await ProductModel.updateOne(
          { _id: existing._id },
          {
            $set: {
              productIsAvailable: false,
              productOutOfStock: true,
              productStockQuantity: 0,
              product1cHeld: true,
            },
          },
        );
        heldHidden += 1;
      }
      held += 1;
      continue;
    }

    const setFields = {
      productName: item.name,
      productDescription: item.description,
      productPrice: item.price,
      productArticle: item.article,
      productStockQuantity: item.stock,
      productIsAvailable: available,
      productFromOneC: true,
      productModerationStatus: PRODUCT_MODERATION_APPROVED,
      productSearchBlob: searchBlob,
    };

    if (item.imageUrls.length > 0) {
      setFields.productImageUrls = item.imageUrls;
    }

    if (existing) {
      const writeExisting = (session) =>
        ProductModel.updateOne(
          { _id: existing._id },
          { $set: setFields },
          session ? { session } : {},
        );
      if (item.imageUrls.length > 0) {
        await withCoordinatedMediaLinks(item.imageUrls, writeExisting);
      } else {
        await writeExisting(null);
      }
      updated += 1;
    } else {
      await withCoordinatedMediaLinks(item.imageUrls, (session) =>
        ProductModel.create(
          [
            {
              productSeller: sellerId,
              product1cGuid: item.guid,
              productCategory: ONEC_DEFAULT_CATEGORY_LABEL,
              productCharacteristics: [],
              productImageUrls: item.imageUrls,
              productOldPrice: null,
              ...setFields,
            },
          ],
          { session },
        ),
      );
      created += 1;
    }
  }

  const staleFilter = {
    productSeller: sellerId,
    productFromOneC: true,
    product1cGuid: { $nin: [...seenGuids] },
    $or: [{ productIsAvailable: true }, { productStockQuantity: { $gt: 0 } }],
  };

  const staleResult = await ProductModel.updateMany(staleFilter, {
    $set: {
      productIsAvailable: false,
      productStockQuantity: 0,
    },
  });
  deactivated = staleResult.modifiedCount ?? 0;

  // Магазин на паузе: остатки из 1С не должны вернуть товары на витрину.
  await enforceSellerStorePause(sellerId);

  const summary = {
    fetched: items.length,
    created,
    updated,
    deactivated,
    /** Не заведены на сайте: нет картинок и нет остатка. */
    held,
    /** Из них: существовавшие карточки, снятые с витрины (не удалённые). */
    heldHidden,
  };

  await OneCExchangeLogModel.create({
    sellerId,
    direction: ONEC_EXCHANGE_DIRECTION_PULL,
    status: ONEC_EXCHANGE_STATUS_SUCCESS,
    message: `Номенклатура: +${created} / ~${updated} / −${deactivated}`,
    summary,
    triggeredBy,
  });

  return summary;
}
