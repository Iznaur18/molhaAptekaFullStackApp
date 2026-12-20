import { ProductModel, UserModel } from "../../models/index.js";
import { emitProductPublishedEvent } from "../analytics-events/funnelAnalyticsEvents.js";
import { PRODUCT_SELLER_PUBLIC_SELECT } from "../../constants/productSellerPublicFields.js";
import {
  PRODUCT_MODERATION_APPROVED,
  PRODUCT_MODERATION_PENDING,
} from "../../constants/productModerationConstants.js";
import { AppError } from "../../errors/AppError.js";
import { attachProductSellerSnapshot } from "./attachProductSellerSnapshots.js";
import { isUserAdmin } from "../access/adminUserGuard.js";
import { buildProductModerationFingerprint } from "./productContentFingerprint.js";
import { canSkipProductModeration } from "./productModerationTrust.js";
import { mergeProductImageUrlsFromBody } from "./mergeProductImageUrlsFromBody.js";
import {
  assertProductPreviewVideoRequiresPhotos,
  normalizeProductPreviewVideoUrl,
} from "./productPreviewVideo.js";
import { normalizeProductInstagramPostUrl } from "./productInstagramPostUrl.js";
import { assertSellerCanCreateProduct } from "./sellerProductsLimit.js";
import { notifyFollowersOfSellerNewCatalogProduct } from "../user/userFollowHelpers.js";
import { notifyFollowersOfSellerProductDiscount } from "./productDiscount.js";
import { resolveInitialProductFulfillmentClass } from "./productFulfillmentClass.js";
import { resolveProductStockQuantityForWrite } from "./productStock.js";
import { assertUgcPublicationAllowed } from "../ugc/assertUgcPublicationAllowed.js";
import {
  assertProductOldPricePair,
  normalizeProductOldPriceRub,
  normalizeProductPriceRub,
} from "./productDiscount.js";
import { assertSellerCanSetProductLoyaltyPointsPerUnit } from "./assertProductLoyaltyPointsPerUnit.js";
import { normalizeProductCharacteristics } from "./normalizeProductCharacteristics.js";
import { resolveProductReturnWriteFromBody } from "./normalizeProductReturnTerms.js";
import { normalizeProductListingOrigin } from "./normalizeProductListingOrigin.js";
import { normalizeProductIsOriginal } from "./normalizeProductIsOriginal.js";
import { PRODUCT_PRICE_MARKET_STATUS_DEFAULT } from "../../constants/productPriceMarketStatusConstants.js";
import { refreshProductPriceMarketStatus } from "./refreshProductPriceMarketStatus.js";
import { buildProductSearchBlobFromFields } from "./buildProductSearchBlob.js";
import { resolveProductCategoryWriteFromBody } from "./resolveProductCategoryWrite.js";
import { resolveActiveSellerPersonalCategoryId } from "../seller-personal-category/sellerPersonalCategoryHelpers.js";
import { applyProductSaleCityFields } from "./ruCityNormalized.js";
import { withCoordinatedMediaLinks } from "../upload/withCoordinatedMediaLinks.js";
import {
  LOBO_NOT_CONFIGURED_MESSAGE,
  SHIPPING_CARRIER_DISABLED_MESSAGE,
} from "../../constants/loboConstants.js";
import { isLoboConfigured } from "../shipping/lobo/loboClient.js";
import { isCarrierAvailable } from "../shipping/shippingCarrierSettings.js";
import { requireSellerDefaultsForProductWrite } from "../seller/sellerCommerceDefaults.js";
import {
  PRODUCT_DELIVERY_CARRIER_GITORG,
  PRODUCT_DELIVERY_CARRIER_LOBO,
  PRODUCT_DELIVERY_CARRIER_SELLER,
  PRODUCT_FULFILLMENT_SOURCE_CUSTOM,
  PRODUCT_FULFILLMENT_SOURCE_PROFILE,
  buildLegacyDeliveryFlags,
  resolveProductDeliveryCarrier,
} from "@molha/api-contract";
import {
  assertProductFulfillmentMethods,
  resolveProductDeliveryEnabledForWrite,
  resolveProductPickupEnabledForWrite,
} from "./productPickup.js";
import { resolveProductPickupWriteFields } from "./productPickupLocations.js";
import { resolveProductDealTermsWrite } from "./productDealTermsFields.js";
import { logServerEvent } from "../../utils/logServerEvent.js";
import { assertSellerManualProductCreateAllowed } from "../onec/assertSellerManualProductCreateAllowed.js";
import { isSellerStorePaused } from "../seller/sellerStorePause.js";

const throwFieldError = (error, fallback) => {
  throw new AppError(400, error instanceof Error ? error.message : fallback);
};

const resolveCreatePrices = (body) => {
  try {
    const productPrice = normalizeProductPriceRub(body.productPrice);
    const productOldPrice = normalizeProductOldPriceRub(body?.productOldPrice);
    assertProductOldPricePair(productOldPrice, productPrice);
    return { productPrice, productOldPrice };
  } catch (priceError) {
    throwFieldError(priceError, "Некорректная цена");
  }
};

/**
 * Вес и габариты необязательны: пусто и мусор дают null, и расчёт доставки
 * берёт среднюю коробку. Ноль габаритом быть не может.
 *
 * @param {unknown} raw
 * @returns {number | null}
 */
const normalizeShippingDimension = (raw) => {
  const value = Math.floor(Number(raw));
  return Number.isFinite(value) && value > 0 ? value : null;
};

const resolveCreateStock = (body, productIsAvailable) => {
  try {
    return resolveProductStockQuantityForWrite(
      productIsAvailable === true,
      body.productStockQuantity,
    );
  } catch (stockError) {
    throwFieldError(stockError, "Некорректное количество в наличии");
  }
};

const resolveCreateLoyaltyPoints = async (userId, body) => {
  try {
    return await assertSellerCanSetProductLoyaltyPointsPerUnit(
      String(userId),
      body?.loyaltyPointsPerUnit,
    );
  } catch (loyaltyError) {
    throwFieldError(loyaltyError, "Некорректное количество баллов за покупку");
  }
};

const resolveCreateCharacteristics = (body) => {
  try {
    return normalizeProductCharacteristics(body?.productCharacteristics);
  } catch (characteristicsError) {
    throwFieldError(characteristicsError, "Некорректные характеристики товара");
  }
};

const resolveCreateReturnPolicy = (body) => {
  try {
    return resolveProductReturnWriteFromBody(body);
  } catch (returnError) {
    throwFieldError(returnError, "Некорректные условия возврата");
  }
};

const resolveCreateCategory = async (body) => {
  try {
    return await resolveProductCategoryWriteFromBody(body);
  } catch (categoryError) {
    throwFieldError(categoryError, "Некорректная категория товара");
  }
};

const resolveCreateSaleCity = (body) => {
  try {
    return applyProductSaleCityFields(body?.productSaleCity);
  } catch (saleCityError) {
    throwFieldError(saleCityError, "Некорректный город продажи");
  }
};

const resolvePreviewVideo = (body, productImageUrls) => {
  const productPreviewVideoUrl = normalizeProductPreviewVideoUrl(
    body?.productPreviewVideoUrl,
  );
  try {
    assertProductPreviewVideoRequiresPhotos(productPreviewVideoUrl, productImageUrls);
  } catch (previewVideoError) {
    throwFieldError(previewVideoError, "Некорректное превью-видео");
  }
  return productPreviewVideoUrl;
};

const resolveInstagramPostUrl = (body) => {
  try {
    return normalizeProductInstagramPostUrl(body?.productInstagramPostUrl);
  } catch (instagramPostError) {
    throwFieldError(instagramPostError, "Некорректная ссылка Instagram");
  }
};

const notifyApprovedProductFollowers = async (productPayload) => {
  try {
    await notifyFollowersOfSellerNewCatalogProduct(productPayload);
  } catch (notifyError) {
    logServerEvent("error", {
      event: "notifyfollowersofsellernewcatalogproduct",
      error: notifyError instanceof Error ? notifyError.message : String(notifyError),
    });
  }

  try {
    await notifyFollowersOfSellerProductDiscount(productPayload, null);
  } catch (notifyError) {
    logServerEvent("error", {
      event: "notifyfollowersofsellerproductdiscount",
      error: notifyError instanceof Error ? notifyError.message : String(notifyError),
    });
  }
};

/**
 * @param {{
 *   userId: string;
 *   body: Record<string, unknown>;
 *   productArticle?: string;
 *   skipSellerLimitCheck?: boolean;
 * }} input
 */
export async function postProduct({
  userId,
  body,
  productArticle: productArticleOverride,
  skipSellerLimitCheck = false,
}) {
  const { productName, productDescription, productIsAvailable, productAuctionEnabled } =
    body;
  assertUgcPublicationAllowed(productName, productDescription);

  const { productPrice, productOldPrice } = resolveCreatePrices(body);

  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError(404, "Пользователь не найден");
  }

  const isAdmin = await isUserAdmin(userId);
  if (!isAdmin) {
    await assertSellerManualProductCreateAllowed(String(userId));
  }

  if (!isAdmin && !skipSellerLimitCheck) {
    const limitCheck = await assertSellerCanCreateProduct(userId, user);
    if (!limitCheck.ok) {
      throw new AppError(403, limitCheck.message);
    }
  }

  const productImageUrls = mergeProductImageUrlsFromBody(body);
  const productPreviewVideoUrl = resolvePreviewVideo(body, productImageUrls);
  const productInstagramPostUrl = resolveInstagramPostUrl(body);

  // Доверие даёт ровно то же, что роль админа, но только здесь: очередь
  // модерации карточку не видит, и в каталог она выходит сразу.
  const skipsModeration = canSkipProductModeration(user);
  const productModerationStatus = skipsModeration
    ? PRODUCT_MODERATION_APPROVED
    : PRODUCT_MODERATION_PENDING;

  const productStockQuantity = resolveCreateStock(body, productIsAvailable);
  const readyForCatalog = skipsModeration && productStockQuantity > 0;
  // Магазин на паузе: товар заводится скрытым и вернётся на витрину вместе
  // с остальными, когда продавец снимет паузу.
  const heldByStorePause = readyForCatalog && (await isSellerStorePaused(userId));
  const visibleInCatalog = readyForCatalog && !heldByStorePause;

  const loyaltyPointsPerUnit = await resolveCreateLoyaltyPoints(userId, body);
  const productCharacteristics = resolveCreateCharacteristics(body);
  const { productReturnEnabled, productReturnTerms } = resolveCreateReturnPolicy(body);
  const productListingOrigin = normalizeProductListingOrigin(
    body.productListingOrigin,
    {
      required: true,
    },
  );
  const productIsOriginal =
    normalizeProductIsOriginal(body.productIsOriginal, { required: false }) ?? false;
  const categoryWrite = await resolveCreateCategory(body);

  const productSearchBlob = buildProductSearchBlobFromFields({
    productName,
    productDescription,
    productCharacteristics,
    productCategory: categoryWrite.productCategory,
    categoryBreadcrumbRu: categoryWrite.categoryBreadcrumbRu,
    categoryPathLabelRu: categoryWrite.categoryPathLabelRu,
    categorySearchKeywords: categoryWrite.categorySearchKeywords,
  });

  const sellerPersonalCategoryId =
    productModerationStatus === PRODUCT_MODERATION_APPROVED
      ? await resolveActiveSellerPersonalCategoryId(userId)
      : null;

  const { productSaleCity, productSaleCityNormalized } = resolveCreateSaleCity({});

  // Товар может наследовать адрес и перевозчика из профиля продавца: тогда
  // в теле их нет вовсе (схема запрещает слать и то и другое), и всё
  // берётся из настроек. Поля при этом всё равно ложатся НА товар — по ним
  // ищет каталог.
  const followsSellerProfile =
    body?.productFulfillmentSource === PRODUCT_FULFILLMENT_SOURCE_PROFILE;
  const sellerDefaults = followsSellerProfile
    ? await requireSellerDefaultsForProductWrite(userId)
    : null;

  const salePickup = sellerDefaults
    ? {
        productPickupLocations: sellerDefaults.pickupLocations,
        productPickupAddress: sellerDefaults.productPickupAddress,
        productPickupLat: sellerDefaults.productPickupLat,
        productPickupLon: sellerDefaults.productPickupLon,
        productPickupLocation: sellerDefaults.productPickupLocation,
        productRegionCode: sellerDefaults.regionCode,
      }
    : await resolveProductPickupWriteFields(body ?? {}, {
        fallbackRegionCode: body?.productRegionCode,
      });
  const productPickupEnabled = sellerDefaults
    ? sellerDefaults.pickupEnabled
    : resolveProductPickupEnabledForWrite(body?.productPickupEnabled);
  const productDeliveryEnabled = resolveProductDeliveryEnabledForWrite(
    sellerDefaults
      ? sellerDefaults.deliveryCarrier === PRODUCT_DELIVERY_CARRIER_SELLER
      : body?.productDeliveryEnabled,
  );
  // Взаимоисключение уже проверено схемой; здесь только сохраняем выбор.
  const productCourierDeliveryEnabled = sellerDefaults
    ? sellerDefaults.deliveryCarrier === PRODUCT_DELIVERY_CARRIER_GITORG
    : body?.productCourierDeliveryEnabled === true;
  // Перевозчик — источник правды. Старые клиенты шлют только флаги, поэтому
  // при отсутствии поля выводим его из них.
  const productDeliveryCarrier = sellerDefaults
    ? sellerDefaults.deliveryCarrier
    : (resolveProductDeliveryCarrier({
        productDeliveryCarrier: body?.productDeliveryCarrier,
        productDeliveryEnabled,
        productCourierDeliveryEnabled,
      }) ?? "");
  // Служба без ключей ничего не умеет, а выключенную админом предлагать
  // нельзя: и то и другое обернулось бы заказом, который молча зависнет на
  // «Готов к отгрузке».
  if (productDeliveryCarrier === PRODUCT_DELIVERY_CARRIER_LOBO && !isLoboConfigured()) {
    throw new AppError(503, LOBO_NOT_CONFIGURED_MESSAGE);
  }
  if (productDeliveryCarrier && !(await isCarrierAvailable(productDeliveryCarrier))) {
    throw new AppError(409, SHIPPING_CARRIER_DISABLED_MESSAGE);
  }

  const legacyFlags = buildLegacyDeliveryFlags(productDeliveryCarrier);
  assertProductFulfillmentMethods(
    productPickupEnabled,
    legacyFlags.productDeliveryEnabled,
    legacyFlags.productCourierDeliveryEnabled ||
      productDeliveryCarrier === PRODUCT_DELIVERY_CARRIER_LOBO,
  );

  const productArticleRaw =
    productArticleOverride ??
    (typeof body?.productArticle === "string" ? body.productArticle : "");
  const productArticle = String(productArticleRaw ?? "")
    .trim()
    .slice(0, 64);

  const [product] = await withCoordinatedMediaLinks(
    [...productImageUrls, productPreviewVideoUrl],
    (session) =>
      ProductModel.create(
        [
          {
            productName,
            productDescription,
            productSearchBlob,
            productImageUrls,
            productPreviewVideoUrl,
            productInstagramPostUrl,
            productPrice,
            productOldPrice,
            productSeller: userId,
            productSaleCity,
            productSaleCityNormalized,
            productRegionCode: salePickup.productRegionCode,
            productPickupAddress: salePickup.productPickupAddress,
            productPickupLat: salePickup.productPickupLat,
            productPickupLon: salePickup.productPickupLon,
            productPickupLocation: salePickup.productPickupLocation,
            productPickupLocations: salePickup.productPickupLocations,
            productPickupEnabled,
            productFulfillmentSource: followsSellerProfile
              ? PRODUCT_FULFILLMENT_SOURCE_PROFILE
              : PRODUCT_FULFILLMENT_SOURCE_CUSTOM,
            // Флаги пишем производными от перевозчика, чтобы они не разъезжались.
            ...legacyFlags,
            productDeliveryCarrier,
            productCategory: categoryWrite.productCategory,
            productCategoryId: categoryWrite.productCategoryId,
            productDealType: categoryWrite.productDealType,
            ...resolveInitialProductFulfillmentClass(categoryWrite),
            ...resolveProductDealTermsWrite(body),
            categoryPathIds: categoryWrite.categoryPathIds,
            categoryBreadcrumbRu: categoryWrite.categoryBreadcrumbRu,
            sellerPersonalCategoryId,
            productIsAvailable: visibleInCatalog,
            ...(heldByStorePause ? { productPausedWithStore: true } : {}),
            productStockQuantity,
            productWeightG: normalizeShippingDimension(body.productWeightG),
            productLengthCm: normalizeShippingDimension(body.productLengthCm),
            productWidthCm: normalizeShippingDimension(body.productWidthCm),
            productHeightCm: normalizeShippingDimension(body.productHeightCm),
            productAuctionEnabled: productAuctionEnabled === true,
            productAuctionCompletedOnce: false,
            productModerationStatus,
            productModerationComment: "",
            // Одобренная карточка обязана нести отпечаток содержимого: по нему потом
            // видно, менялось ли то, что проверяют, — и по нему же карточка,
            // пересозданная обменом, сохраняет одобрение.
            productModerationApprovedHash: skipsModeration
              ? buildProductModerationFingerprint({
                  productName,
                  productDescription,
                  productImageUrls,
                  productPreviewVideoUrl,
                  productCategoryId: categoryWrite.productCategoryId,
                  productCharacteristics,
                })
              : "",
            loyaltyPointsPerUnit,
            productCharacteristics,
            productListingOrigin,
            productIsOriginal,
            productPriceMarketStatus: PRODUCT_PRICE_MARKET_STATUS_DEFAULT,
            productReturnEnabled,
            productReturnTerms,
            ...(productArticle ? { productArticle } : {}),
          },
        ],
        { session },
      ),
  );

  await product.populate("productSeller", PRODUCT_SELLER_PUBLIC_SELECT);
  let productPayload = await attachProductSellerSnapshot(product.toObject());

  if (productModerationStatus === PRODUCT_MODERATION_APPROVED) {
    emitProductPublishedEvent({
      productId: String(product._id),
      sellerId: String(product.productSeller?._id ?? product.productSeller),
      autoApproved: true,
    });
    await notifyApprovedProductFollowers(productPayload);
    try {
      const marketStatus = await refreshProductPriceMarketStatus(String(product._id), {
        refreshPeers: true,
      });
      productPayload = { ...productPayload, productPriceMarketStatus: marketStatus };
    } catch (error) {
      logServerEvent("error", {
        event: "refreshproductpricemarketstatus_after_create",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return {
    message: "Продукт успешно создан",
    product: productPayload,
  };
}
