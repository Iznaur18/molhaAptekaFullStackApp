/** Ключи веса/габаритов — паритет web `prepareCreateProductSubmit`. */
export const PRODUCT_SHIPPING_FORM_KEYS = [
  "productWeightG",
  "productLengthCm",
  "productWidthCm",
  "productHeightCm",
] as const;

export type ProductShippingFormKey = (typeof PRODUCT_SHIPPING_FORM_KEYS)[number];

export type ProductShippingFieldsPayload = Record<
  ProductShippingFormKey,
  number | null
>;

export type ProductShippingFormStrings = Record<ProductShippingFormKey, string>;

export const parsePositiveShippingInt = (raw: unknown): number | null => {
  const parsed = Math.floor(Number(String(raw ?? "").trim()));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

/**
 * Вес/габариты необязательны. Пусто или выключенный тумблер → null
 * (сервер считает по средней коробке). Не cart-deal → тоже null.
 */
export const buildProductShippingFieldsFromForm = ({
  isCartDeal,
  dimensionsEnabled,
  form,
}: {
  isCartDeal: boolean;
  dimensionsEnabled: boolean;
  form: Partial<ProductShippingFormStrings> & Record<string, unknown>;
}): ProductShippingFieldsPayload => {
  const send = isCartDeal && dimensionsEnabled === true;
  return Object.fromEntries(
    PRODUCT_SHIPPING_FORM_KEYS.map((key) => [
      key,
      send ? parsePositiveShippingInt(form[key]) : null,
    ]),
  ) as ProductShippingFieldsPayload;
};

/** Сид строк формы и флага тумблера из API-товара. */
export const shippingDimensionFieldsFromProduct = (
  product: Record<string, unknown>,
): ProductShippingFormStrings & {
  productShippingDimensionsEnabled: boolean;
} => {
  const fields = Object.fromEntries(
    PRODUCT_SHIPPING_FORM_KEYS.map((key) => {
      const parsed = parsePositiveShippingInt(product[key]);
      return [key, parsed != null ? String(parsed) : ""];
    }),
  ) as ProductShippingFormStrings;

  return {
    ...fields,
    productShippingDimensionsEnabled: PRODUCT_SHIPPING_FORM_KEYS.some(
      (key) => fields[key] !== "",
    ),
  };
};
