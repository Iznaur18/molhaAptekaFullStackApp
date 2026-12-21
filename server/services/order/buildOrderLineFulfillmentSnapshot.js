import { normalizeProductFulfillmentClass } from "@molha/api-contract";

/**
 * Снимок типа и категории на момент заказа. Берётся с серверной карточки,
 * не из тела покупателя. Поздняя смена категории заказ не меняет.
 *
 * @param {Record<string, unknown>} snapshot
 */
export const buildOrderLineFulfillmentSnapshot = (snapshot) => ({
  productFulfillmentClassAtOrder: normalizeProductFulfillmentClass(
    snapshot.fulfillmentClass,
  ),
  productCategoryAtOrder: snapshot.productCategory
    ? String(snapshot.productCategory)
    : null,
  productDealTypeAtOrder: snapshot.productDealType
    ? String(snapshot.productDealType)
    : null,
  productCategoryIdAtOrder: snapshot.productCategoryId ?? null,
});
