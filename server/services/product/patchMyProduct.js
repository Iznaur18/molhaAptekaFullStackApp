import { ProductModel } from "../../models/index.js";
import { PRODUCT_SELLER_PUBLIC_SELECT } from "../../constants/productSellerPublicFields.js";
import { PRODUCT_MODERATION_APPROVED } from "../../constants/productModerationConstants.js";
import { SELLER_STORE_PAUSED_PRODUCT_MESSAGE } from "@molha/api-contract";

import { AppError } from "../../errors/AppError.js";
import {
  enforceSellerStorePause,
  isSellerStorePaused,
} from "../seller/sellerStorePause.js";
import { hasProductOpenSales, OPEN_SALES_BLOCK_MESSAGE } from "./productOrderLocks.js";
import { loadProductWriteAccess } from "./productModerationTrust.js";
import { applyProductSearchBlobToSet } from "./applyProductSearchBlobToProductWrite.js";
import {
  computeProductDiscountPercent,
  notifyFollowersOfSellerProductDiscount,
} from "./productDiscount.js";

import { buildProductPatchSet } from "./buildProductPatchSet.js";
import { formatLogError, logServerEvent } from "../../utils/logServerEvent.js";
import { resetBuyNFreeProgressForProduct } from "./applyBuyNFreeFields.js";
import { assertUgcPublicationAllowed } from "../ugc/assertUgcPublicationAllowed.js";
import {
  loadProductWithSellerSnapshot,
  runProductPatchSideEffects,
} from "./runProductPatchSideEffects.js";
import { withCoordinatedMediaLinks } from "../upload/withCoordinatedMediaLinks.js";
import { releaseReplacedUploadFile } from "../upload/safelyReleaseUploadFile.js";

const buildOwnerFilter = (productId, userId, isAdmin) =>
  isAdmin ? { _id: productId } : { _id: productId, productSeller: userId };

const hasBodyField = (body, field) => Object.prototype.hasOwnProperty.call(body, field);

/**
 * Замок незакрытых продаж сторожит ровно то, что названо в его сообщении:
 * снятие товара с витрины и включение аукциона (удаление живёт в своём
 * контроллере). Клиент гасит по `hasOpenSales` те же действия.
 *
 * Раньше замок стоял на входе в PATCH и валил любую правку: продавец с одним
 * живым заказом не мог поправить даже опечатку в описании и получал в ответ
 * «Нельзя скрыть или удалить».
 *
 * @param {Record<string, unknown>} body
 * @param {Record<string, unknown>} existing
 */
const patchTouchesOpenSalesLock = (body, existing) => {
  if (hasBodyField(body, "productIsAvailable") && body.productIsAvailable === false) {
    return existing.productIsAvailable !== false;
  }
  if (
    hasBodyField(body, "productStockQuantity") &&
    Number(body.productStockQuantity) === 0
  ) {
    return existing.productIsAvailable !== false;
  }
  if (hasBodyField(body, "productAuctionEnabled")) {
    return (
      Boolean(body.productAuctionEnabled) !== (existing.productAuctionEnabled === true)
    );
  }
  return false;
};

/**
 * @param {{
 *   userId: string;
 *   productId: string;
 *   body: Record<string, unknown>;
 * }} input
 */
export async function patchMyProduct({ userId, productId, body }) {
  // Роль решает, чью карточку можно править; доверие — только пройдёт ли
  // правка через очередь модерации.
  const { isAdmin, skipsModeration } = await loadProductWriteAccess(userId);

  const ownerFilter = buildOwnerFilter(productId, userId, isAdmin);
  const existing = await ProductModel.findOne(ownerFilter);
  if (!existing) {
    throw new AppError(404, "Товар не найден или нет прав на изменение");
  }

  if (body?.productName != null || body?.productDescription != null) {
    assertUgcPublicationAllowed(
      body.productName ?? existing.productName,
      body.productDescription ?? existing.productDescription,
    );
  }

  if (
    patchTouchesOpenSalesLock(body, existing) &&
    (await hasProductOpenSales(productId))
  ) {
    throw new AppError(409, OPEN_SALES_BLOCK_MESSAGE);
  }

  // Поштучно включить товар во время паузы нельзя: иначе витрина окажется
  // наполовину открытой, а продавец будет считать, что магазин закрыт.
  if (
    hasBodyField(body, "productIsAvailable") &&
    body.productIsAvailable === true &&
    existing.productIsAvailable === false &&
    (await isSellerStorePaused(existing.productSeller))
  ) {
    throw new AppError(409, SELLER_STORE_PAUSED_PRODUCT_MESSAGE);
  }

  const {
    $set,
    $unset,
    auctionEnabledChanged,
    nextAuctionEnabled,
    flashSaleNowEnabled,
    shouldResetBuyNFreeProgress,
    replacedPreviewVideoUrl,
  } = await buildProductPatchSet({
    existing,
    body,
    skipsModeration,
    productId,
  });

  applyProductSearchBlobToSet($set, existing);

  const update = {};
  if (Object.keys($set).length > 0) {
    update.$set = $set;
  }
  if (Object.keys($unset).length > 0) {
    update.$unset = $unset;
  }

  const nextMediaUrls = [
    ...(Array.isArray($set.productImageUrls) ? $set.productImageUrls : []),
    $set.productPreviewVideoUrl,
  ];
  const product = await withCoordinatedMediaLinks(nextMediaUrls, (session) =>
    ProductModel.findOneAndUpdate(ownerFilter, update, {
      returnDocument: "after",
      runValidators: true,
      session,
    })
      .populate("productSeller", PRODUCT_SELLER_PUBLIC_SELECT)
      .lean(),
  );

  if (!product) {
    throw new AppError(404, "Товар не найден или нет прав на изменение");
  }

  if (replacedPreviewVideoUrl) {
    await releaseReplacedUploadFile({
      previousUrl: replacedPreviewVideoUrl,
      nextUrl: product.productPreviewVideoUrl,
      ownerUserId: String(existing.productSeller),
    });
  }

  // Пополнение остатка само возвращает товар на витрину — во время паузы
  // он должен остаться скрытым.
  if (
    product.productIsAvailable !== false &&
    (await enforceSellerStorePause(existing.productSeller)) > 0
  ) {
    product.productIsAvailable = false;
    product.productPausedWithStore = true;
  }

  if (shouldResetBuyNFreeProgress) {
    await resetBuyNFreeProgressForProduct(productId);
  }

  await runProductPatchSideEffects({
    userId,
    productId,
    product,
    $set,
    isAdmin,
    auctionEnabledChanged,
    nextAuctionEnabled,
  });

  if (
    flashSaleNowEnabled &&
    product.productModerationStatus === PRODUCT_MODERATION_APPROVED
  ) {
    const previousPercent =
      existing.productFlashSaleEnabled === true
        ? computeProductDiscountPercent(
            existing.productFlashSaleBasePrice,
            existing.productPrice,
          )
        : computeProductDiscountPercent(
            existing.productOldPrice,
            existing.productPrice,
          );
    try {
      await notifyFollowersOfSellerProductDiscount(product, previousPercent);
    } catch (error) {
      // Правка товара уже сохранена — уведомления подписчикам не повод её
      // откатывать, но неотправленную рассылку видно в журнале.
      logServerEvent("warn", {
        event: "product.discount_followers_notify_failed",
        productId: String(product._id),
        ...formatLogError(error),
      });
    }
  }

  return loadProductWithSellerSnapshot(productId);
}
