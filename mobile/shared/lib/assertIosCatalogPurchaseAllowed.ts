import { fetchProductCategoryBreadcrumb } from "@/entities/product-category-tree/api/fetchProductCategoryBreadcrumb";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { PLATFORM_FEATURE_BLOCKED_MESSAGE } from "@/shared/config/platformFeatureAccess";

import {
  hasCatalogProductCategoryProof,
  isDigitalCatalogProductByFields,
  isDigitalCategorySlug,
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

  if (!hasCatalogProductCategoryProof(product)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  if (isDigitalCatalogProductByFields(product)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods);
  }

  const categoryId = readCategoryId(product);
  const rootSlug = String(product?.productCategory ?? "")
    .trim()
    .toLowerCase();
  // gaming-digital листья мапятся в корень `games` — без breadcrumb это не доказательство физического товара.
  if (!categoryId) {
    if (rootSlug === "games") {
      throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
    }
    return;
  }

  const { breadcrumb } = await fetchProductCategoryBreadcrumb(categoryId);
  const slugs = [breadcrumb.slug, ...breadcrumb.items.map((item) => item.slug)];
  if (slugs.some(isDigitalCategorySlug)) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods);
  }
};
