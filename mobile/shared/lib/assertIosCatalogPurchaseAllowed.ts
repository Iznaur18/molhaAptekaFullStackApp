import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";

import { assertCatalogPurchaseAllowedForAccess } from "./iosCatalogPurchaseGate";

export const assertIosCatalogPurchaseAllowed = async (
  product: Record<string, unknown> | null | undefined,
): Promise<void> => {
  await assertCatalogPurchaseAllowedForAccess(
    product,
    getMobilePlatformFeatureAccess(),
  );
};
