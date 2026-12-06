import { MODAL_SHEET_PANEL_TOP_RADIUS } from "@/shared/lib/modalSheetLayout";

/** Паритет `ProductBadgeExplainSheet.css`. */
export const PRODUCT_BADGE_EXPLAIN_SHEET_LAYOUT = {
  enterMs: 280,
  exitMs: 220,
  enterEasingCss: "cubic-bezier(0.215, 0.61, 0.355, 1)",
  exitEasingCss: "cubic-bezier(0.55, 0.055, 0.675, 1)",
  panelMaxWidth: 480,
  panelMaxHeightRatio: 0.7,
  panelTopRadius: MODAL_SHEET_PANEL_TOP_RADIUS,
  mediaAspectRatio: 16 / 9,
  bodyPadding: 16,
  bodyGap: 10.4,
  titleFontSize: 18,
  titleLineHeight: 24.3,
  descriptionFontSize: 15,
  descriptionLineHeight: 22.5,
  footerPaddingTop: 12,
  footerPaddingHorizontal: 16,
  footerPaddingBottom: 12,
  closeRadius: 12,
  closePaddingVertical: 13.6,
  closePaddingHorizontal: 16,
  closeFontSize: 16,
  shadowOffsetY: -12,
  shadowRadius: 40,
  shadowOpacity: 0.18,
} as const;
