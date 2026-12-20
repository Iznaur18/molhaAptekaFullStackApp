import { fetchCatalogProductById } from "@/entities/product/api/fetchCatalogProductById";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { assertIosCatalogPurchaseAllowed } from "@/shared/lib/assertIosCatalogPurchaseAllowed";
import { shouldRunIosCatalogPurchaseCheck } from "@/shared/lib/iosCatalogPurchaseGate";

import { fetchMyOrdersPage } from "../api/fetchMyOrdersPage";
import { assertExistingOrderPaymentAllowedForAccess } from "./iosOrderPaymentGate";

const MY_ORDERS_PAGE_SCAN_MAX = 50;
const MY_ORDERS_PAGE_LIMIT = 100;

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
  const access = getMobilePlatformFeatureAccess();
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return;
  }

  const order = await findMyOrderById(String(orderId).trim());
  await assertExistingOrderPaymentAllowedForAccess({
    access,
    order,
    fetchProduct: fetchCatalogProductById,
    assertProduct: assertIosCatalogPurchaseAllowed,
  });
};
