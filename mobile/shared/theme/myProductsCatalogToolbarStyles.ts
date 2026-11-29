import { Platform, StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

/** Паритет web `.my-products-catalog-toolbar`. */
export const useMyProductsCatalogToolbarStyles = createThemedStyles((theme) => ({
  root: {
    gap: 8,
    width: "100%",
    minWidth: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },
  chips: {
    flex: 1,
    minWidth: 0,
    flexGrow: 1,
  },
  chipsContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 2,
    paddingRight: 18,
    paddingLeft: 2,
  },
  chip: {
    flexShrink: 0,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: 999,
    backgroundColor: theme.colors.surface,
  },
  chipActive: {
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.actionSurface,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 16,
    color: theme.colors.text,
  },
  chipTextActive: {
    color: theme.colors.action,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  menuBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  /** web `.my-products-catalog-toolbar__menu` — якорь через measureInWindow. */
  menuCard: {
    position: "absolute",
    minWidth: 232,
    padding: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.16,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      },
      android: { elevation: 6 },
      default: {
        boxShadow: "0 12px 32px rgba(0,0,0,0.16)",
      },
    }),
  },
  menuOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  menuOptionActive: {
    backgroundColor: theme.colors.actionSurface,
  },
  menuOptionText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  menuOptionTextActive: {
    fontWeight: "700",
    color: theme.colors.action,
  },
  quota: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  quotaLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.textMuted,
  },
  quotaValue: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
  },
  pauseDivider: {
    marginTop: 2,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
  trustNotice: {
    fontSize: 12.5,
    lineHeight: 17,
    color: theme.colors.textMuted,
  },
}));
