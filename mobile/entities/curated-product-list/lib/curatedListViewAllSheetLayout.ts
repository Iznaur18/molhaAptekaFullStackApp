/**
 * Паритет web `CuratedListViewAllSheet.css` + carousel `__view-all` / `__header`.
 */
import {
  CURATED_PRODUCT_LIST_HOME_CARD_GAP,
  CURATED_PRODUCT_LIST_HOME_CARD_MAX_WIDTH,
  CURATED_PRODUCT_LIST_HOME_CARD_MIN_WIDTH,
} from "@/entities/curated-product-list/lib/curatedProductListHomeLayout";
import { CURATED_CATEGORY_LIST_HOME_CARD_GAP } from "@/entities/curated-category-list/lib/curatedCategoryListHomeLayout";
import { MODAL_SHEET_PANEL_TOP_RADIUS } from "@/shared/lib/modalSheetLayout";

export const CURATED_LIST_VIEW_ALL_BUTTON = {
  paddingVertical: 6,
  paddingHorizontal: 12,
  gap: 4,
  fontSize: 12,
  fontWeight: "600" as const,
  lineHeight: 14.4,
  iconSize: 14,
  iconStrokeWidth: 2.25,
} as const;

export const CURATED_LIST_HEADER = {
  gap: 12,
  marginBottom: 10,
  paddingHorizontal: 12,
} as const;

/** Телефон: 3 колонки как Lavka sheet / web `.curated-list-view-all-sheet__grid`. */
export const CURATED_SHEET_PRODUCT_COLUMNS_PHONE = 3;
export const CURATED_SHEET_PRODUCT_NAME_LINE_HEIGHT = 15.6;
export const CURATED_SHEET_PRODUCT_NAME_LINES = 3;
export const CURATED_SHEET_PRODUCT_PRICE_LINE_HEIGHT = 18.4;
export const CURATED_SHEET_PRODUCT_META_GAP = 6;

export const CURATED_LIST_VIEW_ALL_SHEET_LAYOUT = {
  maxHeightRatio: 0.85,
  minHeightRatio: 0.4,
  borderTopRadius: MODAL_SHEET_PANEL_TOP_RADIUS,
  bodyPadding: 16,
  bodyGap: 13.6,
  titleFontSize: 18,
  titleFontWeight: "700" as const,
  titleLineHeight: 24.3,
  productCardGap: CURATED_PRODUCT_LIST_HOME_CARD_GAP,
  productCardMinWidth: CURATED_PRODUCT_LIST_HOME_CARD_MIN_WIDTH,
  productCardMaxWidth: CURATED_PRODUCT_LIST_HOME_CARD_MAX_WIDTH,
  categoryCardGap: CURATED_CATEGORY_LIST_HOME_CARD_GAP,
  categoryPhoneColumns: 1,
} as const;

/** Ширина ячейки: на телефоне всегда 3 колонки. */
export const resolveCuratedSheetProductCardWidth = (containerWidth: number): number => {
  const gap = CURATED_LIST_VIEW_ALL_SHEET_LAYOUT.productCardGap;
  const min = CURATED_LIST_VIEW_ALL_SHEET_LAYOUT.productCardMinWidth;
  if (containerWidth <= 0) {
    return min;
  }
  const cols = CURATED_SHEET_PRODUCT_COLUMNS_PHONE;
  return Math.max(0, (containerWidth - gap * (cols - 1)) / cols);
};

/** image 1:1 + price + name (3 строки). */
export const resolveCuratedSheetProductCardHeight = (cardWidth: number): number =>
  cardWidth +
  CURATED_SHEET_PRODUCT_META_GAP +
  CURATED_SHEET_PRODUCT_PRICE_LINE_HEIGHT +
  CURATED_SHEET_PRODUCT_META_GAP +
  CURATED_SHEET_PRODUCT_NAME_LINE_HEIGHT * CURATED_SHEET_PRODUCT_NAME_LINES;
