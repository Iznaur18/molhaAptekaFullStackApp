import {
  fetchProductCategoryBreadcrumb,
  type ProductCategoryBreadcrumb,
} from "@/entities/product-category-tree/api/fetchProductCategoryBreadcrumb";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { PLATFORM_FEATURE_BLOCKED_MESSAGE } from "@/shared/config/platformFeatureAccess";

import {
  isDigitalBreadcrumbLabel,
  isDigitalCatalogProductByFields,
  isDigitalCategorySlug,
  isNonCartDealType,
} from "./digitalCatalogProduct";

const readCategoryId = (
  product: Record<string, unknown> | null | undefined,
): string => {
  const raw = product?.productCategoryId;
  return raw != null ? String(raw).trim() : "";
};

export const assertIosCatalogPurchaseAllowed = async (
  product: Record<string, unknown> | null | undefined,
): Promise<void> => {
  if (getMobilePlatformFeatureAccess().digitalGoodsCheckoutEnabled) {
    return;
  }

  if (!product) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  if (isNonCartDealType(product)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.serviceCheckout);
  }

  if (isDigitalCatalogProductByFields(product)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods);
  }

  const categoryId = readCategoryId(product);
  if (!categoryId) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  let breadcrumb: ProductCategoryBreadcrumb;
  try {
    ({ breadcrumb } = await fetchProductCategoryBreadcrumb(categoryId));
  } catch (error) {
    const detail = error instanceof Error ? error.message.trim() : "";
    throw new Error(
      detail
        ? `${PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical}: ${detail}`
        : PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical,
    );
  }

  const slugs = [breadcrumb.slug, ...breadcrumb.items.map((item) => item.slug)];
  const labels = [breadcrumb.labelRu, ...breadcrumb.items.map((item) => item.labelRu)];
  if (slugs.every((slug) => !String(slug ?? "").trim())) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }
  if (slugs.some(isDigitalCategorySlug) || labels.some(isDigitalBreadcrumbLabel)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods);
  }
};
