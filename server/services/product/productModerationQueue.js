import { invalidateCatalogProductsCache } from "./catalogProductsResponseCache.js";
import { isAvailableAfterApproval } from "./productModeration.js";
import {
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  normalizeProductFulfillmentClass,
} from "@molha/api-contract";

import {
  PRODUCT_MODERATION_APPROVED,
  PRODUCT_MODERATION_PENDING,
  PRODUCT_MODERATION_REJECTED,
} from "../../constants/productModerationConstants.js";
import { PRODUCT_SELLER_PUBLIC_SELECT } from "../../constants/productSellerPublicFields.js";
import { AppError } from "../../errors/AppError.js";
import { ProductModel } from "../../models/index.js";
import { formatLogError, logServerEvent } from "../../utils/logServerEvent.js";
import { emitProductPublishedEvent } from "../analytics-events/index.js";
import { resolveActiveSellerPersonalCategoryId } from "../seller-personal-category/sellerPersonalCategoryHelpers.js";
import { isSellerStorePaused } from "../seller/sellerStorePause.js";
import { notifyFollowersOfSellerNewCatalogProduct } from "../user/userFollowHelpers.js";
import {
  attachProductSellerSnapshot,
  attachProductSellerSnapshots,
} from "./attachProductSellerSnapshots.js";
import { buildProductSearchBlobFromFields } from "./buildProductSearchBlob.js";
import { buildProductModerationFingerprint } from "./productContentFingerprint.js";
import {
  computeProductDiscountPercent,
  notifyFollowersOfSellerProductDiscount,
} from "./productDiscount.js";
import { refreshProductPriceMarketStatus } from "./refreshProductPriceMarketStatus.js";
import {
  resolveDefaultLeafIdForLegacyCategory,
  resolveProductCategoryWriteFromId,
} from "./resolveProductCategoryWrite.js";
import {
  confirmProductFulfillmentClass,
  loadCanonicalCategorySlugs,
  resolveEffectiveProductFulfillmentClass,
  resolveInitialProductFulfillmentClass,
} from "./productFulfillmentClass.js";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * @param {{ page?: unknown; limit?: unknown }} query
 */
const parsePagination = (query) => {
  const page = Math.max(1, Number(query.page) || DEFAULT_PAGE);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(query.limit) || DEFAULT_LIMIT));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * @param {{ page?: unknown; limit?: unknown }} args
 */
export async function listPendingModerationProducts({ page, limit } = {}) {
  const pagination = parsePagination({ page, limit });

  const filter = { productModerationStatus: PRODUCT_MODERATION_PENDING };

  const [products, total] = await Promise.all([
    ProductModel.find(filter)
      .sort({ createdAt: 1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate("productSeller", PRODUCT_SELLER_PUBLIC_SELECT)
      .lean(),
    ProductModel.countDocuments(filter),
  ]);

  const productsWithSeller = await attachProductSellerSnapshots(products);
  const productsWithHash = productsWithSeller.map((product) => ({
    ...product,
    productModerationContentHash: buildProductModerationFingerprint(product),
  }));

  return {
    products: productsWithHash,
    total,
    page: pagination.page,
    limit: pagination.limit,
    totalPages: Math.ceil(total / pagination.limit) || 0,
  };
}

export async function countPendingModerationProducts() {
  const totalPending = await ProductModel.countDocuments({
    productModerationStatus: PRODUCT_MODERATION_PENDING,
  });
  return { totalPending };
}

const CLASSIFIED_SCAN_SELECT = [
  "_id",
  "productName",
  "productDescription",
  "productImageUrls",
  "productPreviewVideoUrl",
  "productCategoryId",
  "productCharacteristics",
  "productFulfillmentClass",
  "productFulfillmentClassConfirmedHash",
  "updatedAt",
  "createdAt",
].join(" ");

/**
 * @param {unknown} value
 */
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Кандидаты Mongo ещё не знают effective class: stale physical хранится как physical.
 *
 * @param {{ productFulfillmentClass?: unknown; q?: unknown }} args
 */
const buildClassifiedCandidateFilter = ({ productFulfillmentClass, q }) => {
  const filter = { productModerationStatus: PRODUCT_MODERATION_APPROVED };
  const query = String(q ?? "").trim();
  if (/^[0-9a-f]{24}$/i.test(query)) {
    filter._id = query.toLowerCase();
  } else if (query) {
    filter.productName = { $regex: escapeRegex(query), $options: "i" };
  }
  if (productFulfillmentClass == null || productFulfillmentClass === "") {
    return filter;
  }
  const normalized = normalizeProductFulfillmentClass(productFulfillmentClass);
  if (normalized === PRODUCT_FULFILLMENT_CLASS_DIGITAL) {
    return { ...filter, productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_DIGITAL };
  }
  if (normalized === PRODUCT_FULFILLMENT_CLASS_PHYSICAL) {
    return { ...filter, productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_PHYSICAL };
  }
  return {
    ...filter,
    productFulfillmentClass: { $ne: PRODUCT_FULFILLMENT_CLASS_DIGITAL },
  };
};

/**
 * @param {Record<string, unknown>[]} products
 * @param {unknown} productFulfillmentClass
 */
const filterByEffectiveFulfillmentClass = (products, productFulfillmentClass) => {
  if (productFulfillmentClass == null || productFulfillmentClass === "") {
    return products;
  }
  const wanted = normalizeProductFulfillmentClass(productFulfillmentClass);
  return products.filter(
    (product) => resolveEffectiveProductFulfillmentClass(product) === wanted,
  );
};

/**
 * @param {unknown[]} pageIds
 */
const loadClassifiedProductsByIds = async (pageIds) => {
  if (pageIds.length === 0) {
    return [];
  }
  const products = await ProductModel.find({ _id: { $in: pageIds } })
    .populate("productSeller", PRODUCT_SELLER_PUBLIC_SELECT)
    .lean();
  const byId = new Map(products.map((product) => [String(product._id), product]));
  return pageIds.map((id) => byId.get(String(id))).filter(Boolean);
};

/**
 * @param {{
 *   page?: unknown;
 *   limit?: unknown;
 *   productFulfillmentClass?: unknown;
 *   q?: unknown;
 * }} args
 */
export async function listClassifiedApprovedProducts({
  page,
  limit,
  productFulfillmentClass,
  q,
} = {}) {
  const pagination = parsePagination({ page, limit });
  const candidates = await ProductModel.find(
    buildClassifiedCandidateFilter({ productFulfillmentClass, q }),
  )
    .select(CLASSIFIED_SCAN_SELECT)
    .sort({ updatedAt: -1, createdAt: -1 })
    .lean();
  const matched = filterByEffectiveFulfillmentClass(
    candidates,
    productFulfillmentClass,
  );
  const pageIds = matched
    .slice(pagination.skip, pagination.skip + pagination.limit)
    .map((product) => product._id);
  const products = await loadClassifiedProductsByIds(pageIds);
  const productsWithSeller = await attachProductSellerSnapshots(products);
  const productsWithClass = productsWithSeller.map((product) => ({
    ...product,
    productFulfillmentClass: resolveEffectiveProductFulfillmentClass(product),
    productModerationContentHash: buildProductModerationFingerprint(product),
  }));

  return {
    products: productsWithClass,
    total: matched.length,
    page: pagination.page,
    limit: pagination.limit,
    totalPages: Math.ceil(matched.length / pagination.limit) || 0,
  };
}

/**
 * @param {{ productId: string; requestId?: string }} args
 */
export async function approveProductModeration({
  productId,
  requestId,
  productFulfillmentClass,
  productModerationContentHash,
  actorUserId,
}) {
  const product = await ProductModel.findById(productId);
  if (!product) {
    throw new AppError(404, "Товар не найден");
  }
  if (product.productModerationStatus !== PRODUCT_MODERATION_PENDING) {
    throw new AppError(409, "Товар не ожидает модерации");
  }
  const viewedHash = String(productModerationContentHash ?? "").trim();
  if (!viewedHash) {
    throw new AppError(400, "Нужен отпечаток просмотренной карточки");
  }
  if (viewedHash !== buildProductModerationFingerprint(product)) {
    throw new AppError(
      409,
      "Карточка изменилась. Обновите очередь и проверьте товар заново.",
    );
  }
  const seenUpdatedAt = product.updatedAt;

  const previousApprovedDiscountPercent = product.productLastApprovedDiscountPercent;

  product.productModerationStatus = PRODUCT_MODERATION_APPROVED;
  product.productModerationComment = "";
  const stock = Math.max(0, Math.floor(Number(product.productStockQuantity) || 0));
  product.productIsAvailable = isAvailableAfterApproval(product, stock);
  if (stock === 0) {
    product.productStockQuantity = 0;
  }
  // Магазин на паузе: одобренный товар ждёт скрытым и вернётся на витрину
  // вместе с остальными.
  if (
    product.productIsAvailable &&
    (await isSellerStorePaused(product.productSeller))
  ) {
    product.productIsAvailable = false;
    product.productPausedWithStore = true;
  }
  product.productLastApprovedDiscountPercent = computeProductDiscountPercent(
    product.productOldPrice,
    product.productPrice,
  );
  if (
    !product.productFromOneC &&
    !product.productCategoryId &&
    product.productCategory
  ) {
    const leafId = await resolveDefaultLeafIdForLegacyCategory(product.productCategory);
    if (leafId) {
      try {
        const categoryWrite = await resolveProductCategoryWriteFromId(leafId);
        product.productCategoryId = categoryWrite.productCategoryId;
        product.categoryPathIds = categoryWrite.categoryPathIds;
        product.categoryBreadcrumbRu = categoryWrite.categoryBreadcrumbRu;
        product.productCategory = categoryWrite.productCategory;
        product.productDealType = categoryWrite.productDealType;
      } catch (error) {
        // Одобрение не срываем: товар остаётся со старой категорией.
        logServerEvent("warn", {
          event: "product.moderation_category_resolve_failed",
          requestId,
          productId: String(product._id),
          ...formatLogError(error),
        });
      }
    }
  }

  let categorySearchExtras = {
    categoryPathLabelRu: [],
    categorySearchKeywords: [],
  };
  if (product.productCategoryId) {
    try {
      const categoryWrite = await resolveProductCategoryWriteFromId(
        product.productCategoryId,
      );
      categorySearchExtras = {
        categoryPathLabelRu: categoryWrite.categoryPathLabelRu,
        categorySearchKeywords: categoryWrite.categorySearchKeywords,
      };
    } catch (error) {
      // Поиск соберётся без ключевых слов категории — не повод срывать одобрение.
      logServerEvent("warn", {
        event: "product.moderation_category_keywords_failed",
        requestId,
        productId: String(product._id),
        ...formatLogError(error),
      });
    }
  }

  product.productSearchBlob = buildProductSearchBlobFromFields({
    productName: product.productName,
    productDescription: product.productDescription,
    productCharacteristics: product.productCharacteristics,
    productCategory: product.productCategory,
    categoryBreadcrumbRu: product.categoryBreadcrumbRu ?? "",
    ...categorySearchExtras,
  });

  const sellerPersonalCategoryId = await resolveActiveSellerPersonalCategoryId(
    product.productSeller,
  );
  if (sellerPersonalCategoryId) {
    product.sellerPersonalCategoryId = sellerPersonalCategoryId;
  }

  // Снимок того, что человек сейчас посмотрел и одобрил: по нему потом видно,
  // изменилось ли с тех пор содержимое карточки, или приезжали только цена и
  // остаток из обмена.
  product.productModerationApprovedHash = buildProductModerationFingerprint(product);

  const categoryPathSlugs = await loadCanonicalCategorySlugs(product);
  if (productFulfillmentClass) {
    confirmProductFulfillmentClass({
      product,
      productFulfillmentClass,
      actorUserId,
      categoryPathSlugs,
    });
  } else if (!product.productFulfillmentClassConfirmedAt) {
    Object.assign(
      product,
      resolveInitialProductFulfillmentClass({
        ...product.toObject(),
        categoryPathSlugs,
      }),
    );
  }

  const saved = await ProductModel.findOneAndUpdate(
    {
      _id: product._id,
      productModerationStatus: PRODUCT_MODERATION_PENDING,
      updatedAt: seenUpdatedAt,
    },
    {
      $set: {
        productModerationStatus: product.productModerationStatus,
        productModerationComment: product.productModerationComment,
        productIsAvailable: product.productIsAvailable,
        productStockQuantity: product.productStockQuantity,
        productPausedWithStore: product.productPausedWithStore,
        productLastApprovedDiscountPercent: product.productLastApprovedDiscountPercent,
        productCategoryId: product.productCategoryId,
        categoryPathIds: product.categoryPathIds,
        categoryBreadcrumbRu: product.categoryBreadcrumbRu,
        productCategory: product.productCategory,
        productDealType: product.productDealType,
        productSearchBlob: product.productSearchBlob,
        sellerPersonalCategoryId: product.sellerPersonalCategoryId,
        productModerationApprovedHash: product.productModerationApprovedHash,
        productFulfillmentClass: product.productFulfillmentClass,
        productFulfillmentClassSource: product.productFulfillmentClassSource,
        productFulfillmentClassConfirmedAt: product.productFulfillmentClassConfirmedAt,
        productFulfillmentClassConfirmedBy: product.productFulfillmentClassConfirmedBy,
        productFulfillmentClassConfirmedHash:
          product.productFulfillmentClassConfirmedHash,
      },
    },
    { returnDocument: "after" },
  );
  if (!saved) {
    throw new AppError(409, "Карточка изменилась во время модерации");
  }
  product.set(saved.toObject());
  invalidateCatalogProductsCache();
  emitProductPublishedEvent({
    productId: String(product._id),
    sellerId: String(product.productSeller),
  });
  await product.populate("productSeller", PRODUCT_SELLER_PUBLIC_SELECT);

  let enriched = await attachProductSellerSnapshot(product.toObject());

  try {
    const marketStatus = await refreshProductPriceMarketStatus(String(product._id), {
      refreshPeers: true,
    });
    enriched = { ...enriched, productPriceMarketStatus: marketStatus };
  } catch (marketError) {
    logServerEvent("error", {
      event: "refreshproductpricemarketstatus_after_approve",
      error: marketError instanceof Error ? marketError.message : String(marketError),
    });
  }

  try {
    await notifyFollowersOfSellerNewCatalogProduct(enriched);
  } catch (notifyError) {
    logServerEvent("error", {
      event: "notifyfollowersofsellernewcatalogproduct",
      error: notifyError instanceof Error ? notifyError.message : String(notifyError),
    });
  }

  try {
    await notifyFollowersOfSellerProductDiscount(
      enriched,
      previousApprovedDiscountPercent,
    );
  } catch (notifyError) {
    logServerEvent("error", {
      event: "notifyfollowersofsellerproductdiscount",
      error: notifyError instanceof Error ? notifyError.message : String(notifyError),
    });
  }

  return {
    message: "Товар одобрен и опубликован в каталоге",
    product: enriched,
  };
}

/**
 * @param {{ productId: string; productModerationComment?: unknown }} args
 */
export async function rejectProductModeration({ productId, productModerationComment }) {
  const comment =
    productModerationComment == null
      ? ""
      : String(productModerationComment).trim().slice(0, 2000);

  const product = await ProductModel.findById(productId);
  if (!product) {
    throw new AppError(404, "Товар не найден");
  }
  if (product.productModerationStatus !== PRODUCT_MODERATION_PENDING) {
    throw new AppError(409, "Товар не ожидает модерации");
  }

  product.productModerationStatus = PRODUCT_MODERATION_REJECTED;
  product.productModerationComment = comment;
  product.productIsAvailable = false;
  await product.save();
  await product.populate("productSeller", PRODUCT_SELLER_PUBLIC_SELECT);

  const enriched = await attachProductSellerSnapshot(product.toObject());

  return {
    message: "Товар отклонён",
    product: enriched,
  };
}
