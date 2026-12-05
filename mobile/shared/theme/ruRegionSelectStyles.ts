import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

/**
 * Паритет web `.ru-region-select__trigger` + `.edit-profile-modal__input`
 * (фон `bg`, value + › в одном ряду).
 */
export const useRuRegionSelectStyles = createThemedStyles((theme) => ({
  wrap: {
    gap: 5,
  },
  label: {
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.textMuted,
  },
  labelRequired: {
    color: theme.colors.danger,
  },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    width: "100%",
    minHeight: 42,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.bg,
  },
  triggerDisabled: {
    opacity: 0.65,
  },
  value: {
    flex: 1,
    minWidth: 0,
    fontSize: theme.typography.fontMd,
    lineHeight: theme.typography.leadingLg,
    color: theme.colors.text,
  },
  placeholder: {
    color: theme.colors.textMuted,
  },
  chevron: {
    flexShrink: 0,
    fontSize: 18,
    lineHeight: 18,
    color: theme.colors.textMuted,
  },
}));
