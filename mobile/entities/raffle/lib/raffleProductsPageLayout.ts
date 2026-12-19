/** Паритет client `RaffleProductsPage.css`. */
export const RAFFLE_PRODUCTS_PAGE_LAYOUT = {
  mediaHeight: 300,
  mediaHeightWide: 342,
  mediaRadius: 22,
  headerRadius: 20,
  progressRadius: 18,
  statRadius: 14,
  wideBreakpoint: 900,
  organizerChipsBottom: 12,
  organizerChipsGap: 6,
  summaryLayoutWideGap: 14,
  /** web `.summary-side { gap: 0.65rem }` */
  summarySideWideGap: 10,
  mediaMarginBottom: 12,
  mediaMarginBottomWide: 8,
  headerMarginBottom: 12,
  headerPaddingWideVertical: 13,
  headerPaddingWideHorizontal: 14,
  /** web header_desktop margin-top: 0 — tops media∥summary совпадают */
  summarySideHeaderMarginTopWide: 0,
  progressMarginBottom: 16,
  progressGapWide: 7,
  progressPaddingWideVertical: 10,
  progressPaddingWideHorizontal: 11,
  statsGapWide: 6,
  statPaddingWideVertical: 7,
  /** web desktop padding ~0.55rem horizontal with icon row. */
  statPaddingWideHorizontal: 9,
  productsBlockMarginTop: 10,
  manageDesktopMarginBottom: 14,
  descriptionMarginBottom: 12,
  /** web summary-description-desktop margin: 0 — только gap summary-side. */
  descriptionDesktopMarginTop: 0,
} as const;
