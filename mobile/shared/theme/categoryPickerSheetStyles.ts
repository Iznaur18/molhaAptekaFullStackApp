import { createThemedStyles } from "@/shared/theme/createThemedStyles";

export const useCategoryPickerSheetStyles = createThemedStyles((theme, _layout) => ({
  // Паритет web `.create-product-category-picker`
  inlineWrap: {
    gap: 10,
  },
  trail: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  trailItem: {
    fontSize: theme.typography.fontSm,
    color: theme.colors.textMuted,
  },
  stepTitle: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  tilesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  summaryWrap: {
    gap: 4,
  },
  summaryLabel: {
    fontSize: theme.typography.fontSm,
    color: theme.colors.textMuted,
  },
  summaryValue: {
    fontSize: theme.typography.fontMd,
    lineHeight: 22,
    color: theme.colors.text,
  },
  changeButton: {
    alignSelf: "flex-start",
    minHeight: 44,
    marginTop: 4,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: theme.colors.action,
    borderRadius: 14,
    backgroundColor: theme.colors.actionSoft,
  },
  changeButtonPressed: {
    backgroundColor: theme.colors.action,
  },
  changeButtonDisabled: {
    opacity: 0.55,
  },
  changeButtonText: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.action,
  },
  backButton: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    backgroundColor: theme.colors.surfaceElevated,
  },
  backButtonPressed: {
    borderColor: theme.colors.action,
  },
  backButtonDisabled: {
    opacity: 0.55,
  },
  backButtonText: {
    fontSize: theme.typography.fontSm,
    color: theme.colors.text,
  },
  statusWrapInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingVertical: theme.spacing[2],
  },
  statusText: {
    fontSize: theme.typography.fontBase,
    lineHeight: theme.typography.leadingBase,
    color: theme.colors.textMuted,
  },
  errorText: {
    fontSize: theme.typography.fontBase,
    lineHeight: theme.typography.leadingBase,
    color: theme.colors.danger,
  },
}));
