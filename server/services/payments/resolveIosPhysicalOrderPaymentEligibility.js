import {
  CATEGORY_DEAL_TYPE_GOODS,
  IOS_PHYSICAL_PAYMENT_DIGITAL_MESSAGE,
  IOS_PHYSICAL_PAYMENT_SUPPORT_EMAIL,
  IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE,
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  isServerDigitalCategorySlug,
  normalizeProductFulfillmentClass,
} from "@molha/api-contract";

import { AppError } from "../../errors/AppError.js";
import { OrderModel, ProductModel } from "../../models/index.js";
import { resolveEffectiveProductFulfillmentClass } from "../product/productFulfillmentClass.js";

const snapshotText = (value) =>
  value == null ? "" : String(value).trim().toLowerCase();

/**
 * Снимок physical допускается только вместе с согласованной категорией и goods.
 *
 * @param {Record<string, unknown>} item
 */
const isConsistentPhysicalSnapshot = (item) => {
  const dealType = snapshotText(item.productDealTypeAtOrder);
  const category = snapshotText(item.productCategoryAtOrder);
  if (dealType && dealType !== CATEGORY_DEAL_TYPE_GOODS) {
    return false;
  }
  if (category && isServerDigitalCategorySlug(category)) {
    return false;
  }
  return Boolean(dealType === CATEGORY_DEAL_TYPE_GOODS && category);
};

/**
 * Историческое доказательство для заказа без снимка класса.
 * Текущая категория сама по себе доказательством не является.
 *
 * @param {Record<string, unknown>} item
 * @param {Date | string | undefined} orderCreatedAt
 */
const resolveLegacyPhysicalProof = async (item, orderCreatedAt) => {
  const productId = item.productId;
  if (!productId) {
    return false;
  }
  const product = await ProductModel.findById(productId)
    .select(
      "productName productDescription productImageUrls productPreviewVideoUrl productCategoryId productCharacteristics productFulfillmentClass productFulfillmentClassConfirmedAt productFulfillmentClassConfirmedHash productDealType",
    )
    .lean();
  if (!product) {
    return false;
  }
  if (
    resolveEffectiveProductFulfillmentClass(product) !==
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL
  ) {
    return false;
  }
  if (snapshotText(product.productDealType) !== CATEGORY_DEAL_TYPE_GOODS) {
    return false;
  }
  const confirmedAt = product.productFulfillmentClassConfirmedAt
    ? new Date(product.productFulfillmentClassConfirmedAt)
    : null;
  const createdAt = orderCreatedAt ? new Date(orderCreatedAt) : null;
  return Boolean(
    confirmedAt && createdAt && confirmedAt.getTime() <= createdAt.getTime(),
  );
};

/**
 * @param {Record<string, unknown>} item
 * @param {Date | string | undefined} orderCreatedAt
 */
const resolveLineIosPaymentVerdict = async (item, orderCreatedAt) => {
  const snapshotClass = item.productFulfillmentClassAtOrder;
  if (snapshotClass != null && String(snapshotClass).trim() !== "") {
    const normalized = normalizeProductFulfillmentClass(snapshotClass);
    if (normalized === PRODUCT_FULFILLMENT_CLASS_PHYSICAL) {
      if (!isConsistentPhysicalSnapshot(item)) {
        return { ok: false, reason: IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE };
      }
      return { ok: true, reason: null };
    }
    if (normalized === PRODUCT_FULFILLMENT_CLASS_DIGITAL) {
      return { ok: false, reason: IOS_PHYSICAL_PAYMENT_DIGITAL_MESSAGE };
    }
    return { ok: false, reason: IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE };
  }

  const proven = await resolveLegacyPhysicalProof(item, orderCreatedAt);
  if (proven) {
    return { ok: true, reason: null };
  }
  return { ok: false, reason: IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE };
};

/**
 * @param {{ userId: string; orderId: string }} input
 */
export async function resolveIosPhysicalOrderPaymentEligibility({ userId, orderId }) {
  const order = await OrderModel.findOne({ _id: orderId, userBuyerId: userId }).lean();
  if (!order) {
    throw new AppError(404, "Заказ не найден");
  }

  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length === 0) {
    return {
      allowed: false,
      reason: IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE,
      supportEmail: IOS_PHYSICAL_PAYMENT_SUPPORT_EMAIL,
    };
  }

  for (const item of items) {
    const verdict = await resolveLineIosPaymentVerdict(item, order.createdAt);
    if (!verdict.ok) {
      return {
        allowed: false,
        reason: verdict.reason,
        supportEmail: IOS_PHYSICAL_PAYMENT_SUPPORT_EMAIL,
      };
    }
  }

  return {
    allowed: true,
    reason: null,
    supportEmail: IOS_PHYSICAL_PAYMENT_SUPPORT_EMAIL,
  };
}

/**
 * @param {{ userId: string; orderId: string }} input
 */
export async function assertIosPhysicalOrderPaymentAllowed(input) {
  const eligibility = await resolveIosPhysicalOrderPaymentEligibility(input);
  if (!eligibility.allowed) {
    throw new AppError(
      403,
      eligibility.reason ?? IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE,
    );
  }
  return eligibility;
}
