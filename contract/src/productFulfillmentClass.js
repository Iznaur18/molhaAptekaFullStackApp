import { z } from "zod";

export const PRODUCT_FULFILLMENT_CLASS_PHYSICAL = "physical";
export const PRODUCT_FULFILLMENT_CLASS_DIGITAL = "digital";
export const PRODUCT_FULFILLMENT_CLASS_UNKNOWN = "unknown";

export const PRODUCT_FULFILLMENT_CLASS_VALUES = [
  PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
];

export const PRODUCT_FULFILLMENT_CLASS_SOURCE_STAFF = "staff";
export const PRODUCT_FULFILLMENT_CLASS_SOURCE_SERVER_DIGITAL = "server_digital";

export const PRODUCT_FULFILLMENT_CLASS_SOURCES = [
  PRODUCT_FULFILLMENT_CLASS_SOURCE_STAFF,
  PRODUCT_FULFILLMENT_CLASS_SOURCE_SERVER_DIGITAL,
];

export const IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE =
  "Тип товара не подтверждён для оплаты в приложении. Обратитесь в поддержку.";
export const IOS_PHYSICAL_PAYMENT_DIGITAL_MESSAGE =
  "Этот товар нельзя купить в этом приложении";
export const IOS_PHYSICAL_PAYMENT_SUPPORT_EMAIL = "iznaur.guzhaev@mail.ru";
export const PRODUCT_MODERATION_STALE_CONTENT_MESSAGE =
  "Карточка изменилась. Обновите очередь и проверьте товар заново.";
export const PRODUCT_MODERATION_CONTENT_HASH_REQUIRED_MESSAGE =
  "Нужен отпечаток просмотренной карточки";

const DIGITAL_CATEGORY_ROOTS = new Set(["digital"]);

/**
 * Отсутствие и любое чужое значение читаются как unknown, не как physical.
 *
 * @param {unknown} value
 * @returns {"physical" | "digital" | "unknown"}
 */
export const normalizeProductFulfillmentClass = (value) => {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (PRODUCT_FULFILLMENT_CLASS_VALUES.includes(normalized)) {
    return /** @type {"physical" | "digital" | "unknown"} */ (normalized);
  }
  return PRODUCT_FULFILLMENT_CLASS_UNKNOWN;
};

/**
 * Цифровой корень категории — серверный признак digital, не physical.
 *
 * @param {unknown} slug
 * @returns {boolean}
 */
export const isServerDigitalCategorySlug = (slug) => {
  const normalized = typeof slug === "string" ? slug.trim().toLowerCase() : "";
  if (!normalized) {
    return false;
  }
  return (
    DIGITAL_CATEGORY_ROOTS.has(normalized) ||
    normalized.startsWith("gaming-digital") ||
    normalized.includes("ebook") ||
    normalized.includes("e-book") ||
    normalized.includes("audiobook")
  );
};

export const productFulfillmentClassSchema = z.enum(PRODUCT_FULFILLMENT_CLASS_VALUES);

export const approveProductModerationBodySchema = z.preprocess(
  (value) => value ?? {},
  z
    .object({
      productFulfillmentClass: productFulfillmentClassSchema.optional(),
      productModerationContentHash: z.string().trim().min(1),
    })
    .passthrough(),
);

export const classifyProductFulfillmentBodySchema = z.object({
  productFulfillmentClass: productFulfillmentClassSchema,
  productModerationContentHash: z.string().trim().min(1),
});

export const classifiedModerationProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  productFulfillmentClass: productFulfillmentClassSchema.optional(),
  q: z.string().trim().max(80).optional(),
});

export const iosPhysicalPaymentEligibilitySchema = z.object({
  allowed: z.boolean(),
  reason: z.string().nullable(),
  supportEmail: z.string().min(1),
});
