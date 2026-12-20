import {
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  PRODUCT_FULFILLMENT_CLASS_SOURCE_SERVER_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_SOURCE_STAFF,
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  isServerDigitalCategorySlug,
  normalizeProductFulfillmentClass,
} from "@molha/api-contract";

import { AppError } from "../../errors/AppError.js";
import { ProductModel } from "../../models/index.js";

/**
 * @param {{
 *   productCategory?: unknown;
 *   categoryPathSlugs?: unknown;
 * }} product
 */
export const isProductInServerDigitalCategory = (product) => {
  if (isServerDigitalCategorySlug(product?.productCategory)) {
    return true;
  }
  const path = product?.categoryPathSlugs;
  if (!Array.isArray(path)) {
    return false;
  }
  return path.some((slug) => isServerDigitalCategorySlug(slug));
};

/**
 * Стартовый класс при создании: digital по серверному корню, иначе unknown.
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
    };
  }
  return {
    productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
    productFulfillmentClassSource: null,
    productFulfillmentClassConfirmedAt: null,
    productFulfillmentClassConfirmedBy: null,
  };
};

/**
 * Смена категории сбрасывает physical: без повторного подтверждения класс
 * снова unknown, либо digital если новый корень цифровой.
 *
 * @param {Record<string, unknown>} $set
 * @param {{ productCategory?: unknown }} categoryWrite
 */
export const applyFulfillmentClassResetOnCategoryChange = ($set, categoryWrite) => {
  Object.assign($set, resolveInitialProductFulfillmentClass(categoryWrite));
};

/**
 * @param {{
 *   product: import("mongoose").Document;
 *   productFulfillmentClass: unknown;
 *   actorUserId?: string | null;
 * }} input
 */
export const confirmProductFulfillmentClass = ({
  product,
  productFulfillmentClass,
  actorUserId = null,
}) => {
  const next = normalizeProductFulfillmentClass(productFulfillmentClass);
  if (
    isProductInServerDigitalCategory(product) &&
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
    return;
  }
  product.productFulfillmentClassSource =
    next === PRODUCT_FULFILLMENT_CLASS_DIGITAL &&
    isProductInServerDigitalCategory(product)
      ? PRODUCT_FULFILLMENT_CLASS_SOURCE_SERVER_DIGITAL
      : PRODUCT_FULFILLMENT_CLASS_SOURCE_STAFF;
  product.productFulfillmentClassConfirmedAt = new Date();
  product.productFulfillmentClassConfirmedBy = actorUserId;
};

/**
 * @param {string} productId
 * @param {unknown} productFulfillmentClass
 * @param {string} actorUserId
 */
export async function classifyApprovedProductFulfillment({
  productId,
  productFulfillmentClass,
  actorUserId,
}) {
  const product = await ProductModel.findById(productId);
  if (!product) {
    throw new AppError(404, "Товар не найден");
  }
  confirmProductFulfillmentClass({
    product,
    productFulfillmentClass,
    actorUserId,
  });
  await product.save();
  return { product: product.toObject() };
}
