import {
  PLATFORM_FEATURE_BLOCKED_MESSAGE,
  type PlatformFeatureAccess,
} from "../../../shared/config/platformFeatureAccess";
import { shouldRunIosCatalogPurchaseCheck } from "../../../shared/lib/iosCatalogPurchaseGate";
import { resolveOrderLineProductId } from "./resolveOrderLineProductId";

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
  fetchProduct,
  assertProduct,
}: {
  access: PlatformFeatureAccess;
  order: { items?: unknown } | null | undefined;
  fetchProduct: (productId: string) => Promise<unknown>;
  assertProduct: (product: Record<string, unknown> | null | undefined) => Promise<void>;
}): Promise<void> => {
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return;
  }

  if (!order || !Array.isArray(order.items) || order.items.length === 0) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  for (const item of order.items) {
    const productId = resolveOrderLineProductId(item);
    if (!productId) {
      throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
    }

    let product: unknown;
    try {
      product = await fetchProduct(productId);
    } catch {
      throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
    }

    await assertProduct(product as Record<string, unknown> | null | undefined);
  }
};
