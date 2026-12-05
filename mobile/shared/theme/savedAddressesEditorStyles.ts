import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

/**
 * Редактор книги адресов в профиле.
 * Геометрия снята с `client/.../UserSavedAddressesEditor.css`.
 */
export const useSavedAddressesEditorStyles = createThemedStyles((theme) => ({
  root: {
    gap: 10,
  },
  list: {
    gap: 10,
  },
  defaultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    width: "100%",
  },
  /** web `.user-saved-addresses__action_danger` */
  actionDanger: {
    borderWidth: 1,
    borderColor: theme.colors.danger,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: theme.colors.danger,
  },
  /** web `.user-saved-addresses__action_edit` */
  actionEdit: {
    marginLeft: "auto",
    borderWidth: 1,
    borderColor: theme.colors.action,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: theme.colors.action,
  },
  actionDisabled: {
    opacity: 0.55,
  },
  actionText: {
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightSemibold,
    lineHeight: theme.typography.leadingSm,
    color: theme.colors.onContrast,
  },
  editor: {
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  editorActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  error: {
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leadingSm,
  },
  primaryButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.action,
  },
  primaryButtonText: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.onContrast,
  },
  secondaryButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  secondaryButtonText: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  /** web `.user-saved-addresses__add` — не растягивать на всю ширину. */
  addButton: {
    alignSelf: "flex-start",
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.action,
  },
  addButtonText: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.onContrast,
  },
}));
