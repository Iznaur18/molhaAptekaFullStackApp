import { fetchCatalogProductById } from "@/entities/product/api/fetchCatalogProductById";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { PLATFORM_FEATURE_BLOCKED_MESSAGE } from "@/shared/config/platformFeatureAccess";
import { assertIosCatalogPurchaseAllowed } from "@/shared/lib/assertIosCatalogPurchaseAllowed";

import { fetchMyOrdersPage } from "../api/fetchMyOrdersPage";

const MY_ORDERS_PAGE_SCAN_MAX = 50;
const MY_ORDERS_PAGE_LIMIT = 100;

const readOrderProductId = (value: unknown): string => {
  if (value == null) {
    return "";
  }
  if (typeof value === "object" && "_id" in value) {
    return String((value as { _id?: unknown })._id ?? "").trim();
  }
  return String(value).trim();
};

const findMyOrderById = async (orderId: string) => {
  for (let page = 1; page <= MY_ORDERS_PAGE_SCAN_MAX; page += 1) {
    const orders = await fetchMyOrdersPage(page);
    const match = orders.find((order) => String(order._id) === orderId);
    if (match) {
      return match;
    }
    if (orders.length < MY_ORDERS_PAGE_LIMIT) {
      return null;
    }
  }
  return null;
};

export const assertIosExistingOrderPaymentAllowed = async (
  orderId: string,
): Promise<void> => {
  if (getMobilePlatformFeatureAccess().digitalGoodsCheckoutEnabled) {
    return;
  }

  const order = await findMyOrderById(String(orderId).trim());
  if (!order || !Array.isArray(order.items) || order.items.length === 0) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  const productIds = [
    ...new Set(
      order.items.map((item) => readOrderProductId(item.productId)).filter(Boolean),
    ),
  ];
  if (productIds.length === 0) {
    throw new Error(PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical);
  }

  for (const productId of productIds) {
    const product = await fetchCatalogProductById(productId);
    await assertIosCatalogPurchaseAllowed(
      product as Record<string, unknown> | null | undefined,
    );
  }
};
