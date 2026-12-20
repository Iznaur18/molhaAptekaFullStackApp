import type { ProductCategoryBreadcrumb } from "../../entities/product-category-tree/api/fetchProductCategoryBreadcrumb";
import {
  PLATFORM_FEATURE_BLOCKED_MESSAGE,
  type PlatformFeatureAccess,
} from "../config/platformFeatureAccess";

import {
  hasMatchingPhysicalRootProof,
  isDigitalBreadcrumbLabel,
  isDigitalCatalogProductByFields,
  isDigitalCategorySlug,
  isExplicitGoodsDealType,
  isKnownPhysicalCategoryRootSlug,
  isNonCartDealType,
  readBreadcrumbRootSlug,
} from "./digitalCatalogProduct";

const readCategoryId = (
  product: Record<string, unknown> | null | undefined,
): string => {
  const raw = product?.productCategoryId;
  return raw != null ? String(raw).trim() : "";
};

const readProductCategory = (
  product: Record<string, unknown> | null | undefined,
): string =>
  typeof product?.productCategory === "string"
    ? product.productCategory.trim().toLowerCase()
    : "";

export const shouldRunIosCatalogPurchaseCheck = (
  access: PlatformFeatureAccess,
): boolean => !access.digitalGoodsCheckoutEnabled;

export const assertCatalogPurchaseAllowedForAccess = async (
  product: Record<string, unknown> | null | undefined,
  access: PlatformFeatureAccess,
  fetchBreadcrumb: (
    categoryId: string,
  ) => Promise<{ breadcrumb: ProductCategoryBreadcrumb }>,
): Promise<void> => {
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return;
  }

  if (!product) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  if (isNonCartDealType(product)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.serviceCheckout);
  }

  if (!isExplicitGoodsDealType(product)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  if (isDigitalCatalogProductByFields(product)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods);
  }

  const productCategory = readProductCategory(product);
  if (productCategory && isDigitalCategorySlug(productCategory)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods);
  }
  if (productCategory && !isKnownPhysicalCategoryRootSlug(productCategory)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  const categoryId = readCategoryId(product);
  if (!categoryId) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  let breadcrumb: ProductCategoryBreadcrumb;
  try {
    ({ breadcrumb } = await fetchBreadcrumb(categoryId));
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
  if (
    !hasMatchingPhysicalRootProof(productCategory, readBreadcrumbRootSlug(breadcrumb))
  ) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }
};
