import {
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  PRODUCT_FULFILLMENT_CLASS_SOURCE_SERVER_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_SOURCE_STAFF,
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  isServerDigitalCategorySlug,
  normalizeProductFulfillmentClass,
} from "@molha/api-contract";

import { PRODUCT_MODERATION_APPROVED } from "../../constants/productModerationConstants.js";
import { AppError } from "../../errors/AppError.js";
import ProductCategoryModel from "../../models/ProductCategoryModel.js";
import ProductModel from "../../models/ProductModel.js";
import { buildProductModerationFingerprint } from "./productContentFingerprint.js";

/**
 * @param {unknown} value
 * @returns {string[]}
 */
const readSlugList = (value) =>
  Array.isArray(value)
    ? value.map((slug) => String(slug ?? "").trim()).filter(Boolean)
    : [];

/**
 * Канонический путь — `ProductCategory.pathSlugs`, не поле товара.
 *
 * @param {{
 *   productCategory?: unknown;
 *   categoryPathSlugs?: unknown;
 * }} product
 */
export const isProductInServerDigitalCategory = (product) => {
  if (isServerDigitalCategorySlug(product?.productCategory)) {
    return true;
  }
  return readSlugList(product?.categoryPathSlugs).some((slug) =>
    isServerDigitalCategorySlug(slug),
  );
};

/**
 * @param {{
 *   productCategoryId?: unknown;
 *   productCategory?: unknown;
 *   categoryPathSlugs?: unknown;
 * }} product
 */
export async function loadCanonicalCategorySlugs(product) {
  if (product?.productCategoryId) {
    const leaf = await ProductCategoryModel.findById(product.productCategoryId)
      .select("pathSlugs slug")
      .lean();
    if (leaf) {
      const path = readSlugList(leaf.pathSlugs);
      if (path.length > 0) {
        return path;
      }
      const slug = String(leaf.slug ?? "").trim();
      if (slug) {
        return [slug];
      }
    }
  }
  const fallback = String(product?.productCategory ?? "").trim();
  return fallback ? [fallback] : [];
}

/**
 * @param {Record<string, unknown>} product
 */
export async function withCanonicalCategorySlugs(product) {
  return {
    ...product,
    categoryPathSlugs: await loadCanonicalCategorySlugs(product),
  };
}

const clearedPhysicalFields = () => ({
  productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  productFulfillmentClassSource: null,
  productFulfillmentClassConfirmedAt: null,
  productFulfillmentClassConfirmedBy: null,
  productFulfillmentClassConfirmedHash: "",
});

/**
 * Стартовый класс при создании: digital по серверному дереву, иначе unknown.
 * Physical продавец выставить не может.
 *
 * @param {{ productCategory?: unknown; categoryPathSlugs?: unknown }} product
 */
export const resolveInitialProductFulfillmentClass = (product) => {
  if (isProductInServerDigitalCategory(product)) {
    return {
      productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_DIGITAL,
      productFulfillmentClassSource: PRODUCT_FULFILLMENT_CLASS_SOURCE_SERVER_DIGITAL,
      productFulfillmentClassConfirmedAt: new Date(),
      productFulfillmentClassConfirmedBy: null,
      productFulfillmentClassConfirmedHash: "",
    };
  }
  return clearedPhysicalFields();
};

/**
 * Смена категории сбрасывает physical: без повторного подтверждения класс
 * снова unknown, либо digital если новый узел цифровой.
 *
 * @param {Record<string, unknown>} $set
 * @param {{ productCategory?: unknown; categoryPathSlugs?: unknown }} categoryWrite
 */
export const applyFulfillmentClassResetOnCategoryChange = ($set, categoryWrite) => {
  Object.assign($set, resolveInitialProductFulfillmentClass(categoryWrite));
};

/**
 * Physical действует только пока отпечаток модерации совпадает с подтверждением.
 *
 * @param {Record<string, unknown> | null | undefined} product
 */
export const resolveEffectiveProductFulfillmentClass = (product) => {
  const stored = normalizeProductFulfillmentClass(product?.productFulfillmentClass);
  if (stored !== PRODUCT_FULFILLMENT_CLASS_PHYSICAL) {
    return stored;
  }
  const confirmedHash = String(product?.productFulfillmentClassConfirmedHash ?? "");
  if (!confirmedHash) {
    return PRODUCT_FULFILLMENT_CLASS_UNKNOWN;
  }
  if (confirmedHash !== buildProductModerationFingerprint(product)) {
    return PRODUCT_FULFILLMENT_CLASS_UNKNOWN;
  }
  return PRODUCT_FULFILLMENT_CLASS_PHYSICAL;
};

/**
 * Цена и остаток отпечаток не меняют. Существенное содержимое сбрасывает physical.
 *
 * @param {Record<string, unknown>} $set
 * @param {Record<string, unknown>} existing
 */
export const applyFulfillmentClassInvalidationIfContentChanged = ($set, existing) => {
  const existingPlain =
    existing && typeof existing.toObject === "function"
      ? existing.toObject()
      : existing;
  const next = { ...existingPlain, ...$set };
  const previousHash = buildProductModerationFingerprint(existingPlain);
  const nextHash = buildProductModerationFingerprint(next);
  if (previousHash === nextHash) {
    return false;
  }
  if (
    normalizeProductFulfillmentClass(existing.productFulfillmentClass) !==
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL
  ) {
    return false;
  }
  Object.assign($set, resolveInitialProductFulfillmentClass(next));
  return true;
};

/**
 * @param {{
 *   product: import("mongoose").Document;
 *   productFulfillmentClass: unknown;
 *   actorUserId?: string | null;
 *   categoryPathSlugs?: string[];
 * }} input
 */
export const confirmProductFulfillmentClass = ({
  product,
  productFulfillmentClass,
  actorUserId = null,
  categoryPathSlugs = [],
}) => {
  const next = normalizeProductFulfillmentClass(productFulfillmentClass);
  const categoryContext = {
    productCategory: product.productCategory,
    categoryPathSlugs,
  };
  if (
    isProductInServerDigitalCategory(categoryContext) &&
    next === PRODUCT_FULFILLMENT_CLASS_PHYSICAL
  ) {
    throw new AppError(
      400,
      "Цифровую категорию нельзя подтвердить как физический товар",
    );
  }
  product.productFulfillmentClass = next;
  if (next === PRODUCT_FULFILLMENT_CLASS_UNKNOWN) {
    product.productFulfillmentClassSource = null;
    product.productFulfillmentClassConfirmedAt = null;
    product.productFulfillmentClassConfirmedBy = null;
    product.productFulfillmentClassConfirmedHash = "";
    return;
  }
  product.productFulfillmentClassSource =
    next === PRODUCT_FULFILLMENT_CLASS_DIGITAL &&
    isProductInServerDigitalCategory(categoryContext)
      ? PRODUCT_FULFILLMENT_CLASS_SOURCE_SERVER_DIGITAL
      : PRODUCT_FULFILLMENT_CLASS_SOURCE_STAFF;
  product.productFulfillmentClassConfirmedAt = new Date();
  product.productFulfillmentClassConfirmedBy = actorUserId;
  product.productFulfillmentClassConfirmedHash =
    buildProductModerationFingerprint(product);
};

/**
 * @param {string} productId
 * @param {unknown} productFulfillmentClass
 * @param {string} actorUserId
 */
export async function classifyApprovedProductFulfillment({
  productId,
  productFulfillmentClass,
  productModerationContentHash,
  actorUserId,
}) {
  const product = await ProductModel.findById(productId);
  if (!product) {
    throw new AppError(404, "Товар не найден");
  }
  if (product.productModerationStatus !== PRODUCT_MODERATION_APPROVED) {
    throw new AppError(409, "Классифицировать можно только одобренный товар");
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
  const categoryPathSlugs = await loadCanonicalCategorySlugs(product);
  confirmProductFulfillmentClass({
    product,
    productFulfillmentClass,
    actorUserId,
    categoryPathSlugs,
  });
  const updated = await ProductModel.findOneAndUpdate(
    { _id: product._id, updatedAt: seenUpdatedAt },
    {
      $set: {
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
  if (!updated) {
    throw new AppError(409, "Карточка изменилась во время классификации");
  }
  const productObject = updated.toObject();
  return {
    product: {
      ...productObject,
      productFulfillmentClass: resolveEffectiveProductFulfillmentClass(productObject),
    },
  };
}
