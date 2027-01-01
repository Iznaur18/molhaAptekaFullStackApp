import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

/**
 * Окна витрины «QR-код» и «Соцсети и сайт» — паритет web `SellerQrSheet.css`
 * (каркас) и `SellerSocialLinksSheet.css` (строки).
 */
export const useSellerStorefrontSheetStyles = createThemedStyles((theme, layout) => ({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "stretch",
  },
  dismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  panel: {
    /* Web `.seller-qr-sheet`: на телефоне `--sqs-max-width: 100%` (26rem только ≥641). */
    width: "100%",
    maxWidth: "100%",
    alignSelf: "stretch",
    maxHeight: "92%",
    borderTopLeftRadius: theme.radius.sheet,
    borderTopRightRadius: theme.radius.sheet,
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
  },
  gamePanel: {
    alignSelf: "center",
    maxWidth: 480,
    maxHeight: "85%",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  gameBody: { padding: 16, gap: 12 },
  gameHeading: { gap: 4 },
  gameTitle: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: "800",
    color: theme.colors.text,
  },
  gameFooter: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  gameClose: {
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: theme.colors.text,
  },
  gameCloseLabel: { color: theme.colors.surface, fontWeight: "700", fontSize: 15 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: layout.contentPaddingHorizontal,
    paddingBottom: 12,
  },
  title: {
    flexShrink: 1,
    fontSize: theme.typography.font2xl,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  close: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.textMuted,
  },
  body: {
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: layout.contentPaddingHorizontal,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  hint: {
    fontSize: 13.6,
    lineHeight: 19,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: 13.6,
    color: theme.colors.danger,
  },
  // Карточка QR: всегда белая — её фотографируют и показывают с экрана.
  card: {
    alignItems: "center",
    gap: 6,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 17, 17, 0.1)",
    borderRadius: 20,
    backgroundColor: "#ffffff",
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  cardName: {
    maxWidth: "100%",
    fontSize: 16.8,
    fontWeight: "800",
    color: "#111111",
  },
  cardCaption: {
    fontSize: 12.8,
    fontWeight: theme.typography.fontWeightSemibold,
    color: "#6b7280",
    textAlign: "center",
  },
  cardBrand: {
    fontSize: 15.2,
    fontWeight: "800",
    color: "#111111",
  },
  stats: {
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
  },
  statsTitle: {
    fontSize: 14.4,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  statsValue: {
    fontSize: theme.typography.fontLg,
    fontWeight: "800",
    color: theme.colors.text,
  },
  statsNote: {
    fontSize: 12.5,
    lineHeight: theme.typography.leadingXs,
    color: theme.colors.textMuted,
  },
  list: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    backgroundColor: theme.colors.bg,
  },
  rowAdd: {
    borderStyle: "dashed",
    backgroundColor: "transparent",
  },
  rowPressed: {
    opacity: 0.85,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowLabel: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightBold,
    lineHeight: 19,
    color: theme.colors.text,
  },
  rowValue: {
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leadingXs,
    color: theme.colors.textMuted,
  },
  addTitle: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
}));
