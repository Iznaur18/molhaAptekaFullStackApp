import {
  PLATFORM_FEATURE_BLOCKED_MESSAGE,
  type PlatformFeatureAccess,
} from "../config/platformFeatureAccess";

import {
  isDigitalCategorySlug,
  isExplicitGoodsDealType,
  isNonCartDealType,
} from "./digitalCatalogProduct";

const readFulfillmentClass = (
  product: Record<string, unknown> | null | undefined,
): string =>
  typeof product?.productFulfillmentClass === "string"
    ? product.productFulfillmentClass.trim().toLowerCase()
    : "";

export const shouldRunIosCatalogPurchaseCheck = (
  access: PlatformFeatureAccess,
): boolean => !access.digitalGoodsCheckoutEnabled;

export const resolveIosCatalogPurchaseBlockMessage = (
  product: Record<string, unknown> | null | undefined,
  access: PlatformFeatureAccess,
): string | null => {
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return null;
  }

  if (!product) {
    return PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical;
  }

  if (isNonCartDealType(product)) {
    return PLATFORM_FEATURE_BLOCKED_MESSAGE.serviceCheckout;
  }

  if (!isExplicitGoodsDealType(product)) {
    return PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical;
  }

  const fulfillmentClass = readFulfillmentClass(product);
  if (fulfillmentClass === "digital") {
    return PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods;
  }

  const productCategory =
    typeof product.productCategory === "string"
      ? product.productCategory.trim().toLowerCase()
      : "";
  if (productCategory && isDigitalCategorySlug(productCategory)) {
    return PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods;
  }

  if (fulfillmentClass !== "physical") {
    return PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical;
  }

  return null;
};

export const assertCatalogPurchaseAllowedForAccess = async (
  product: Record<string, unknown> | null | undefined,
  access: PlatformFeatureAccess,
): Promise<void> => {
  const blocked = resolveIosCatalogPurchaseBlockMessage(product, access);
  if (blocked) {
    throw new Error(blocked);
  }
};
