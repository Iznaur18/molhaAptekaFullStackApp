import {
  PLATFORM_FEATURE_BLOCKED_MESSAGE,
  type PlatformFeatureAccess,
} from "../../../shared/config/platformFeatureAccess";
import { shouldRunIosCatalogPurchaseCheck } from "../../../shared/lib/iosCatalogPurchaseGate";

const readSnapshotClass = (item: unknown): string => {
  if (!item || typeof item !== "object") {
    return "";
  }
  const value = (item as { productFulfillmentClassAtOrder?: unknown })
    .productFulfillmentClassAtOrder;
  return typeof value === "string" ? value.trim().toLowerCase() : "";
};

export const assertCreateOrderItemsAllowedForAccess = async ({
  access,
  items,
  fetchProduct,
  assertProduct,
}: {
  access: PlatformFeatureAccess;
  items: { productId?: unknown }[];
  fetchProduct: (productId: string) => Promise<unknown>;
  assertProduct: (product: Record<string, unknown> | null | undefined) => Promise<void>;
}): Promise<void> => {
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return;
  }

  for (const item of items) {
    const productId = String(item.productId ?? "").trim();
    if (!productId) {
      throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
    }
    const product = await fetchProduct(productId);
    await assertProduct(product as Record<string, unknown> | null | undefined);
  }
};

export const assertExistingOrderPaymentAllowedForAccess = async ({
  access,
  order,
}: {
  access: PlatformFeatureAccess;
  order: { items?: unknown } | null | undefined;
  fetchProduct?: (productId: string) => Promise<unknown>;
  assertProduct?: (
    product: Record<string, unknown> | null | undefined,
  ) => Promise<void>;
}): Promise<void> => {
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return;
  }

  if (!order || !Array.isArray(order.items) || order.items.length === 0) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  for (const item of order.items) {
    const snapshotClass = readSnapshotClass(item);
    if (snapshotClass === "physical") {
      continue;
    }
    if (snapshotClass === "digital") {
      throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.digitalGoods);
    }
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }
};
