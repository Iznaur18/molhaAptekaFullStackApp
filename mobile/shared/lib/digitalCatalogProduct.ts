const DIGITAL_CATEGORY_SLUGS = new Set([
  "digital",
  "gaming-digital",
  "gaming-digital-gift-cards",
  "gaming-digital-subscriptions",
]);

const DIGITAL_BREADCRUMB_MARKERS = [
  "подписки и карты оплаты",
  "карты пополнения",
  "игровые подписки",
];

const readTrimmed = (value: unknown): string =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

export const isDigitalCategorySlug = (slug: unknown): boolean => {
  const normalized = readTrimmed(slug);
  if (!normalized) {
    return false;
  }
  return (
    DIGITAL_CATEGORY_SLUGS.has(normalized) || normalized.startsWith("gaming-digital")
  );
};

export const collectCatalogProductCategorySlugs = (
  product: Record<string, unknown> | null | undefined,
): string[] => {
  if (!product) {
    return [];
  }

  const slugs = [
    product.productCategory,
    product.categorySlug,
    product.productCategorySlug,
  ]
    .map(readTrimmed)
    .filter(Boolean);

  const path = product.categoryPathSlugs;
  if (Array.isArray(path)) {
    for (const item of path) {
      const slug = readTrimmed(item);
      if (slug) {
        slugs.push(slug);
      }
    }
  }

  return slugs;
};

export const isDigitalCatalogProductByFields = (
  product: Record<string, unknown> | null | undefined,
): boolean => {
  if (!product) {
    return false;
  }

  if (collectCatalogProductCategorySlugs(product).some(isDigitalCategorySlug)) {
    return true;
  }

  const breadcrumb = readTrimmed(product.categoryBreadcrumbRu);
  return DIGITAL_BREADCRUMB_MARKERS.some((marker) => breadcrumb.includes(marker));
};

export const hasCatalogProductCategoryProof = (
  product: Record<string, unknown> | null | undefined,
): boolean => {
  if (!product) {
    return false;
  }
  if (collectCatalogProductCategorySlugs(product).length > 0) {
    return true;
  }
  if (readTrimmed(product.categoryBreadcrumbRu)) {
    return true;
  }
  return (
    product.productCategoryId != null && String(product.productCategoryId).trim() !== ""
  );
};
