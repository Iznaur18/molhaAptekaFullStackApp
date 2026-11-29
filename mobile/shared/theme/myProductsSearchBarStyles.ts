import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

/** Паритет web `.my-products-search-bar` + SearchInput. */
export const useMyProductsSearchBarStyles = createThemedStyles((theme) => ({
  root: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
    width: "100%",
    minWidth: 0,
  },
  inputWrap: {
    position: "relative",
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  leadingIcon: {
    position: "absolute",
    left: 10,
    zIndex: 1,
  },
  field: {
    flex: 1,
    minWidth: 0,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.button,
    paddingVertical: 10,
    paddingLeft: 36,
    // Место под × у правого края (web right: 0.45rem).
    paddingRight: 40,
    fontSize: theme.typography.fontMd,
    backgroundColor: theme.colors.surfaceMuted,
    color: theme.colors.text,
  },
  fieldPending: {
    // Спиннер слева от × (web spinner right: 2.2rem).
    paddingRight: 64,
  },
  clearButton: {
    position: "absolute",
    right: 7,
    top: "50%",
    marginTop: -14,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  clearText: {
    fontSize: 18,
    lineHeight: 20,
    color: theme.colors.textMuted,
  },
  spinner: {
    position: "absolute",
    right: 36,
    top: "50%",
    marginTop: -10,
    width: 20,
    height: 20,
  },
  submit: {
    flexShrink: 0,
    alignSelf: "stretch",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.action,
  },
  submitText: {
    color: theme.colors.onContrast,
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
  },
}));
