import type { PlatformFeatureAccess } from "../../../shared/config/platformFeatureAccess";
import { shouldRunIosCatalogPurchaseCheck } from "../../../shared/lib/iosCatalogPurchaseGate";

export const assertCartProductAllowedForAccess = async ({
  access,
  productId,
  fetchProduct,
  assertProduct,
}: {
  access: PlatformFeatureAccess;
  productId: string;
  fetchProduct: (productId: string) => Promise<unknown>;
  assertProduct: (product: Record<string, unknown> | null | undefined) => Promise<void>;
}): Promise<void> => {
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return;
  }

  const product = await fetchProduct(productId);
  await assertProduct(product as Record<string, unknown> | null | undefined);
};
