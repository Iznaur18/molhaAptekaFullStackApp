/** Интервал между блоками витрины ЛК в рядах обычных карточек. */
export const CATALOG_HOME_SELLER_SHELF_ROW_INTERVAL = 5;

export type HomeSellerShelfMarker<TShelf> = {
  __homeSellerShelf: true;
  _id: string;
  shelf: TShelf;
};

export const isHomeSellerShelfMarker = <TShelf = unknown>(
  item: unknown,
): item is HomeSellerShelfMarker<TShelf> =>
  Boolean(
    item &&
    typeof item === "object" &&
    (item as { __homeSellerShelf?: unknown }).__homeSellerShelf === true,
  );

/**
 * Вставляет маркеры витрин ЛК после каждых N рядов обычных карточек.
 * Full-width (tier3 и т.п.) свой ряд не считает как product-cells.
 * Ротация полок — по кругу.
 */
export const interleaveHomeSellerShelfMarkers = <
  TItem,
  TShelf extends { sellerId: string },
>(
  items: TItem[],
  shelves: TShelf[],
  columnCount: number,
  {
    enabled = false,
    isFullWidthItem,
  }: {
    enabled?: boolean;
    isFullWidthItem?: (item: TItem) => boolean;
  } = {},
): Array<TItem | HomeSellerShelfMarker<TShelf>> => {
  if (!enabled || items.length === 0 || shelves.length === 0) {
    return items;
  }

  const safeColumnCount = Math.max(1, Math.floor(Number(columnCount)) || 1);
  const result: Array<TItem | HomeSellerShelfMarker<TShelf>> = [];
  let cellsInRow = 0;
  let productCellsRows = 0;
  let shelfSlot = 0;

  const pushShelfIfDue = () => {
    if (productCellsRows === 0) {
      return;
    }
    if (productCellsRows % CATALOG_HOME_SELLER_SHELF_ROW_INTERVAL !== 0) {
      return;
    }
    const shelf = shelves[shelfSlot % shelves.length]!;
    result.push({
      __homeSellerShelf: true,
      _id: `home-seller-shelf:${shelf.sellerId}:${shelfSlot}`,
      shelf,
    });
    shelfSlot += 1;
  };

  for (const item of items) {
    if (isFullWidthItem?.(item)) {
      if (cellsInRow > 0) {
        productCellsRows += 1;
        cellsInRow = 0;
        pushShelfIfDue();
      }
      result.push(item);
      continue;
    }

    result.push(item);
    cellsInRow += 1;
    if (cellsInRow >= safeColumnCount) {
      productCellsRows += 1;
      cellsInRow = 0;
      pushShelfIfDue();
    }
  }

  return result;
};

type CatalogRowLike = { kind: string };

/**
 * Вставляет ряды витрин ЛК в уже нарезанные catalog-grid rows (mobile).
 */
export const insertHomeSellerShelvesIntoCatalogRows = <
  TRow extends CatalogRowLike,
  TShelf extends { sellerId: string },
>(
  rows: TRow[],
  shelves: TShelf[],
  {
    enabled = false,
    productCellsKind = "product-cells",
    buildShelfRow,
  }: {
    enabled?: boolean;
    productCellsKind?: string;
    buildShelfRow: (shelf: TShelf, slotIndex: number) => TRow;
  },
): TRow[] => {
  if (!enabled || rows.length === 0 || shelves.length === 0) {
    return rows;
  }

  const result: TRow[] = [];
  let productCellsRows = 0;
  let shelfSlot = 0;

  for (const row of rows) {
    result.push(row);
    if (row.kind !== productCellsKind) {
      continue;
    }
    productCellsRows += 1;
    if (productCellsRows % CATALOG_HOME_SELLER_SHELF_ROW_INTERVAL !== 0) {
      continue;
    }
    const shelf = shelves[shelfSlot % shelves.length]!;
    result.push(buildShelfRow(shelf, shelfSlot));
    shelfSlot += 1;
  }

  return result;
};
