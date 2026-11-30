/** Паритет `ModalSectionTabs.css` + `ProductDetailsContentSwitcher.css`. */
export const PRODUCT_DETAILS_CONTENT_SWITCHER_LAYOUT = {
  /** Web `--product-details-section-gap: 6px`. */
  sectionGap: 6,
  tabsGap: 8,
  tabMinHeight: 36,
  tabPaddingVertical: 6.4,
  tabPaddingHorizontal: 13.6,
  tabBorderWidth: 1,
  tabFontSize: 14,
  tabLineHeight: 21.2,
  tabFontWeight: "500" as const,
  panelPaddingVertical: 13.6,
  /** Inset для description/chars/returns. Delivery — edge-bleed (0). */
  panelPaddingHorizontal: 16,
  panelBorderRadius: 0,
  panelBorderWidth: 0,
} as const;
