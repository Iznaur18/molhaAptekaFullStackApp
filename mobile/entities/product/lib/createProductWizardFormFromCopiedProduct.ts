import {
  isRuRegionCode,
  normalizeCategoryDealType,
  normalizeProductServiceLocations,
  normalizeProductServicePriceMode,
  normalizeProductServicePriceUnit,
  resolveProductDeliveryCarrier,
  resolveProductFulfillmentSource,
  buildLegacyDeliveryFlags,
} from "@molha/api-contract";

import { shippingDimensionFieldsFromProduct } from "@/entities/product/lib/buildProductShippingFieldsFromForm";
import { mapProductCharacteristicsToRows } from "@/entities/product/lib/productCharacteristicRows";
import {
  createProductReturnTermRow,
  mapProductReturnTermsToRows,
  type ProductReturnTermRow,
} from "@/entities/product/lib/productReturnTermRows";
import {
  isProductListingOrigin,
  type ProductListingOrigin,
} from "@/entities/product/lib/productListingOrigin";
import { resolveProductImageUrls } from "@/entities/product/lib/resolveProductImageUrls";
import { formatRubPriceInput } from "@/shared/lib/rubPriceInput";

import type { ProductPickupLocationValue } from "@/entities/product/lib/productPickupLocationsFromSavedAddresses";

export type CopiedProductWizardForm = {
  productName: string;
  productListingOrigin: ProductListingOrigin | null;
  productIsOriginal: boolean;
  productDescription: string;
  characteristicRows: Array<{ id: number; key: string; value: string }>;
  categoryDefaultCharacteristicKeys: string[];
  characteristicsSellerTouched: boolean;
  characteristicsAutoAppliedForCategoryId: string | null;
  imageUrls: string[];
  productPreviewVideoUrl: string;
  productInstagramPostUrl: string;
  productCategoryId: string | null;
  productCategoryLabel: string;
  productCategory: string;
  categoryDealType: string;
  productServicePriceMode: string;
  productServicePriceUnit: string;
  productServiceLocations: string[];
  productRegionCode: string;
  productPickupAddress: string;
  productPickupLat: number | null;
  productPickupLon: number | null;
  productPickupSelectedFromSuggest: boolean;
  productPickupLocations: ProductPickupLocationValue[];
  productPickupEnabled: boolean;
  productDeliveryEnabled: boolean;
  productCourierDeliveryEnabled: boolean;
  productDeliveryCarrier: string;
  productFulfillmentSource: string;
  productPrice: string;
  productOldPrice: string;
  productIsAvailable: boolean;
  productStockQuantity: string;
  productShippingDimensionsEnabled: boolean;
  productWeightG: string;
  productLengthCm: string;
  productWidthCm: string;
  productHeightCm: string;
  loyaltyPointsPerUnit: string;
  productReturnEnabled: boolean | null;
  returnTermRows: ProductReturnTermRow[];
};

const DEFAULT_PRODUCT_CATEGORY = "electronics";

const resolveReturnPolicyPrefill = (
  product: Record<string, unknown>,
): { enabled: boolean | null; rows: ProductReturnTermRow[] } => {
  if (product.productReturnEnabled !== true) {
    return {
      enabled: product.productReturnEnabled === false ? false : null,
      rows: [],
    };
  }
  const rows = mapProductReturnTermsToRows(product.productReturnTerms);
  return {
    enabled: true,
    rows: rows.length > 0 ? rows : [createProductReturnTermRow()],
  };
};

export const createProductWizardFormFromCopiedProduct = (
  product: Record<string, unknown>,
): CopiedProductWizardForm => {
  const categoryId =
    typeof product.productCategoryId === "string" && product.productCategoryId.trim()
      ? product.productCategoryId.trim()
      : null;
  const regionRaw =
    typeof product.productRegionCode === "string"
      ? product.productRegionCode.trim()
      : "";
  const stockRaw = Number.parseInt(String(product.productStockQuantity ?? ""), 10);
  const latRaw = product.productPickupLat;
  const lonRaw = product.productPickupLon;
  const oldPrice = product.productOldPrice;
  const returnPrefill = resolveReturnPolicyPrefill(product);
  const shippingPrefill = shippingDimensionFieldsFromProduct(product);

  return {
    productName: String(product.productName ?? "").trim(),
    productListingOrigin: isProductListingOrigin(product.productListingOrigin)
      ? product.productListingOrigin
      : null,
    productIsOriginal: product.productIsOriginal === true,
    productDescription: String(product.productDescription ?? "").trim(),
    characteristicRows: mapProductCharacteristicsToRows(product.productCharacteristics),
    categoryDefaultCharacteristicKeys: [],
    // Характеристики уже заданы продавцом — заготовки категории их не трут.
    characteristicsSellerTouched: true,
    characteristicsAutoAppliedForCategoryId: null,
    imageUrls: resolveProductImageUrls(product),
    productPreviewVideoUrl: String(product.productPreviewVideoUrl ?? "").trim(),
    productInstagramPostUrl: String(product.productInstagramPostUrl ?? "").trim(),
    productCategoryId: categoryId,
    productCategoryLabel: String(
      product.categoryBreadcrumbRu ?? product.productCategoryLabelRu ?? "",
    ).trim(),
    productCategory: String(product.productCategory ?? DEFAULT_PRODUCT_CATEGORY),
    categoryDealType: normalizeCategoryDealType(
      product.productDealType ?? product.categoryDealType,
    ),
    productServicePriceMode: normalizeProductServicePriceMode(
      product.productServicePriceMode,
    ),
    productServicePriceUnit: normalizeProductServicePriceUnit(
      product.productServicePriceUnit,
    ),
    productServiceLocations: normalizeProductServiceLocations(
      product.productServiceLocations,
    ),
    productRegionCode: isRuRegionCode(regionRaw) ? regionRaw : "",
    // Точки самовывоза не копируются: у копии свой набор адресов продавца.
    productPickupLocations: [],
    productPickupAddress: String(product.productPickupAddress ?? "").trim(),
    productPickupLat:
      latRaw != null && Number.isFinite(Number(latRaw)) ? Number(latRaw) : null,
    productPickupLon:
      lonRaw != null && Number.isFinite(Number(lonRaw)) ? Number(lonRaw) : null,
    productPickupSelectedFromSuggest:
      String(product.productPickupAddress ?? "").trim().length > 0,
    productPickupEnabled: product.productPickupEnabled !== false,
    ...(() => {
      const carrier = resolveProductDeliveryCarrier(product) ?? "";
      const flags = buildLegacyDeliveryFlags(carrier || null);
      return {
        productDeliveryEnabled: flags.productDeliveryEnabled,
        productCourierDeliveryEnabled: flags.productCourierDeliveryEnabled,
        productDeliveryCarrier: carrier,
      };
    })(),
    productFulfillmentSource: resolveProductFulfillmentSource(product),
    productPrice: formatRubPriceInput(product.productPrice ?? ""),
    productOldPrice:
      oldPrice != null && Number.isFinite(Number(oldPrice))
        ? formatRubPriceInput(Math.floor(Number(oldPrice)))
        : "",
    productIsAvailable: true,
    productStockQuantity:
      Number.isFinite(stockRaw) && stockRaw > 0 ? String(stockRaw) : "1",
    ...shippingPrefill,
    loyaltyPointsPerUnit: "0",
    productReturnEnabled: returnPrefill.enabled,
    returnTermRows: returnPrefill.rows,
  };
};
