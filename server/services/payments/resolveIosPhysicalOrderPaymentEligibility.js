import {
  IOS_PHYSICAL_PAYMENT_DIGITAL_MESSAGE,
  IOS_PHYSICAL_PAYMENT_SUPPORT_EMAIL,
  IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE,
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  normalizeProductFulfillmentClass,
} from "@molha/api-contract";

import { AppError } from "../../errors/AppError.js";
import { OrderModel, ProductModel } from "../../models/index.js";

/**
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
      "productFulfillmentClass productFulfillmentClassConfirmedAt productFulfillmentClassSource",
    )
    .lean();
  if (!product) {
    return false;
  }
  if (
    normalizeProductFulfillmentClass(product.productFulfillmentClass) !==
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL
  ) {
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
