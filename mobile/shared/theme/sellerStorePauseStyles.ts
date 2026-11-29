import { createThemedStyles } from "@/shared/theme/createThemedStyles";

export const useSellerStorePauseStyles = createThemedStyles((theme) => ({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.actionSurface,
  },
  bannerBody: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  bannerText: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textMuted,
  },
  resumeButton: {
    flexShrink: 0,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: theme.colors.action,
  },
  resumeButtonText: {
    color: theme.colors.onContrast,
    fontSize: 13,
    fontWeight: theme.typography.fontWeightSemibold,
  },
  /** Пункт меню «⋯» — паритет web `.seller-store-pause__pause`. */
  pauseButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  pauseButtonText: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 17,
    color: theme.colors.text,
  },
  error: {
    marginTop: 4,
    paddingHorizontal: 12,
    fontSize: 13,
    color: theme.colors.danger,
  },
}));
