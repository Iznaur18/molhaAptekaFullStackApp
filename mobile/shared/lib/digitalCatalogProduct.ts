import { PRODUCT_CATEGORY_VALUES } from "@molha/api-contract";

const DIGITAL_CATEGORY_SLUGS = new Set([
  "digital",
  "gaming-digital",
  "gaming-digital-gift-cards",
  "gaming-digital-subscriptions",
]);

const NON_PHYSICAL_CATEGORY_ROOTS = new Set(["digital", "travel_services"]);

const DIGITAL_BREADCRUMB_MARKERS = [
  "подписки и карты оплаты",
  "карты пополнения",
  "игровые подписки",
  "электронн",
  "ebook",
  "e-book",
  "аудиокниг",
];

const readTrimmed = (value: unknown): string =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

export const isDigitalCategorySlug = (slug: unknown): boolean => {
  const normalized = readTrimmed(slug);
  if (!normalized) {
    return false;
  }
  return (
    DIGITAL_CATEGORY_SLUGS.has(normalized) ||
    normalized.startsWith("gaming-digital") ||
    normalized.includes("ebook") ||
    normalized.includes("e-book") ||
    normalized.includes("audiobook")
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

export const isNonCartDealType = (
  product: Record<string, unknown> | null | undefined,
): boolean => {
  const dealType = readTrimmed(product?.productDealType);
  return dealType === "service" || dealType === "viewing";
};

export const isExplicitGoodsDealType = (
  product: Record<string, unknown> | null | undefined,
): boolean => readTrimmed(product?.productDealType) === "goods";

export const isDigitalBreadcrumbLabel = (label: unknown): boolean => {
  const breadcrumb = readTrimmed(label);
  return DIGITAL_BREADCRUMB_MARKERS.some((marker) => breadcrumb.includes(marker));
};

export const isKnownPhysicalCategoryRootSlug = (slug: unknown): boolean => {
  const normalized = readTrimmed(slug);
  if (!normalized || NON_PHYSICAL_CATEGORY_ROOTS.has(normalized)) {
    return false;
  }
  return (PRODUCT_CATEGORY_VALUES as readonly string[]).includes(normalized);
};

export const readBreadcrumbRootSlug = (breadcrumb: {
  slug?: unknown;
  items?: { slug?: unknown }[];
}): string => {
  const first = breadcrumb.items?.[0]?.slug;
  const root = readTrimmed(first) || readTrimmed(breadcrumb.slug);
  return root;
};

export const hasPositivePhysicalCategoryProof = (slugs: unknown[]): boolean =>
  slugs.some(isKnownPhysicalCategoryRootSlug);

export const hasMatchingPhysicalRootProof = (
  productCategory: unknown,
  breadcrumbRoot: unknown,
): boolean => {
  const productRoot = readTrimmed(productCategory);
  const treeRoot = readTrimmed(breadcrumbRoot);
  return (
    isKnownPhysicalCategoryRootSlug(productRoot) &&
    isKnownPhysicalCategoryRootSlug(treeRoot) &&
    productRoot === treeRoot
  );
};

export const isIosDigitalPurchaseMobileRoute = (route: string): boolean => {
  const path = route.split("?")[0] ?? route;
  return (
    path === "/hub/premium" ||
    path === "/hub/loyalty-points" ||
    path === "/hub/advertising" ||
    path === "/(tabs)/hub/loyalty-points" ||
    path.startsWith("/raffle/") ||
    path === "/hub/create-raffle" ||
    path === "/hub/raffles"
  );
};
