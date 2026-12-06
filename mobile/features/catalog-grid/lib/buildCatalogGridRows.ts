import {
  PRODUCT_CATALOG_NEAR_REGION_SECTION_TITLE,
  splitCatalogNearProducts,
} from "@molha/api-contract";
import {
  insertHomeSellerShelvesIntoCatalogRows,
  interleaveCatalogTier3Banners,
  shouldShowProductTier3BannerFullWidth,
  type CatalogTier3Product,
} from "@izibuy/shared-lib";

export type CatalogGridProduct = CatalogTier3Product & { _id: string };

export type CatalogHomeSellerShelf = {
  sellerId: string;
  labelRu: string;
  imageUrl?: string | null;
  products: CatalogGridProduct[];
  personalCategoryId?: string;
};

export type CatalogGridRow =
  | { kind: "tier3-banner"; key: string; product: CatalogGridProduct }
  | { kind: "product-cells"; key: string; products: CatalogGridProduct[] }
  | { kind: "section-header"; key: string; title: string }
  | { kind: "seller-shelf"; key: string; shelf: CatalogHomeSellerShelf };

type BuildCatalogGridRowsOptions = {
  showFullWidthTier3Banners?: boolean;
  isMineMode?: boolean;
  catalogNear?: boolean;
  nearRegionSectionTitle?: string;
  viewerRegionCode?: string | null;
  homeSellerShelves?: CatalogHomeSellerShelf[];
};

const buildCatalogGridRowsInternal = (
  products: CatalogGridProduct[],
  columnCount: number,
  {
    showFullWidthTier3Banners = false,
    isMineMode = false,
  }: BuildCatalogGridRowsOptions = {},
): CatalogGridRow[] => {
  const shouldInterleave = showFullWidthTier3Banners && !isMineMode;
  const displayProducts = interleaveCatalogTier3Banners(products, columnCount, {
    enabled: shouldInterleave,
  });

  const safeColumnCount = Math.max(1, Math.floor(Number(columnCount)) || 1);
  const rows: CatalogGridRow[] = [];
  let buffer: CatalogGridProduct[] = [];

  const flushBuffer = () => {
    if (buffer.length === 0) {
      return;
    }
    rows.push({
      kind: "product-cells",
      key: buffer.map((product) => product._id).join("-"),
      products: buffer,
    });
    buffer = [];
  };

  for (const product of displayProducts) {
    if (
      shouldShowProductTier3BannerFullWidth(product, {
        isMineMode,
        showFullWidthTier3Banners,
      })
    ) {
      flushBuffer();
      rows.push({
        kind: "tier3-banner",
        key: `tier3-${product._id}`,
        product,
      });
      continue;
    }

    buffer.push(product);
    if (buffer.length >= safeColumnCount) {
      const cells = buffer.slice(0, safeColumnCount);
      buffer = buffer.slice(safeColumnCount);
      rows.push({
        kind: "product-cells",
        key: cells.map((item) => item._id).join("-"),
        products: cells,
      });
    }
  }

  flushBuffer();
  return rows;
};

export const buildCatalogGridRows = (
  products: CatalogGridProduct[],
  columnCount: number,
  options: BuildCatalogGridRowsOptions = {},
): CatalogGridRow[] => {
  const shelves = Array.isArray(options.homeSellerShelves)
    ? options.homeSellerShelves
    : [];
  const shouldInsertShelves =
    !options.isMineMode && !options.catalogNear && shelves.length > 0;

  const withShelves = (rows: CatalogGridRow[]) =>
    insertHomeSellerShelvesIntoCatalogRows(rows, shelves, {
      enabled: shouldInsertShelves,
      buildShelfRow: (shelf, slotIndex) =>
        ({
          kind: "seller-shelf" as const,
          key: `seller-shelf-${shelf.sellerId}-${slotIndex}`,
          shelf,
        }) satisfies Extract<CatalogGridRow, { kind: "seller-shelf" }>,
    });

  if (options.catalogNear && !options.isMineMode) {
    const { withDistance, withoutDistance } = splitCatalogNearProducts(products);
    const baseOptions = { ...options, catalogNear: false, homeSellerShelves: [] };
    const nearRows = buildCatalogGridRowsInternal(
      withDistance,
      columnCount,
      baseOptions,
    );
    if (withoutDistance.length === 0) {
      return withShelves(nearRows);
    }
    return withShelves([
      ...nearRows,
      {
        kind: "section-header",
        key: "catalog-near-region",
        title:
          options.nearRegionSectionTitle ?? PRODUCT_CATALOG_NEAR_REGION_SECTION_TITLE,
      },
      ...buildCatalogGridRowsInternal(withoutDistance, columnCount, baseOptions),
    ]);
  }

  return withShelves(buildCatalogGridRowsInternal(products, columnCount, options));
};
