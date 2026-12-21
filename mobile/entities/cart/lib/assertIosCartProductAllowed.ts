import { fetchCatalogProductById } from "@/entities/product/api/fetchCatalogProductById";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { assertIosCatalogPurchaseAllowed } from "@/shared/lib/assertIosCatalogPurchaseAllowed";

import { assertCartProductAllowedForAccess } from "./iosCartProductGate";

export const assertIosCartProductAllowed = async (productId: string): Promise<void> => {
  await assertCartProductAllowedForAccess({
    access: getMobilePlatformFeatureAccess(),
    productId,
    fetchProduct: fetchCatalogProductById,
    assertProduct: assertIosCatalogPurchaseAllowed,
  });
};
