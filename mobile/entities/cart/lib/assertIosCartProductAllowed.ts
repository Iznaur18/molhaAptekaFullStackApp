import { fetchCatalogProductById } from "@/entities/product/api/fetchCatalogProductById";
import { assertIosCatalogPurchaseAllowed } from "@/shared/lib/assertIosCatalogPurchaseAllowed";

export const assertIosCartProductAllowed = async (productId: string): Promise<void> => {
  const product = await fetchCatalogProductById(productId);
  await assertIosCatalogPurchaseAllowed(
    product as Record<string, unknown> | null | undefined,
  );
};
