import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";
import { SCREEN_CONTENT_PADDING_HORIZONTAL } from "@/shared/theme/screenContentLayout";

/**
 * Стили экрана «Редактирование профиля». Зонирование строится на контрасте
 * фона страницы (bg) и белых карточек-секций (surface): каждая карточка — одна
 * смысловая группа полей. Цвет применяется сдержанно и семантично: единый
 * акцент в заголовках зон, приглушённые read-only поля, danger для обязательных.
 *
 * Горизонтальный gutter = web AppShell phone (`0.5rem` / 8px), не spacing[4].
 */
export const useEditProfileFormStyles = createThemedStyles((theme) => ({
  // web `.edit-profile-page`: surface canvas + surface-muted cards
  root: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  keyboard: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  scroll: {
    paddingHorizontal: SCREEN_CONTENT_PADDING_HORIZONTAL,
    paddingTop: SCREEN_CONTENT_PADDING_HORIZONTAL,
    paddingBottom: theme.spacing[4],
    // web `.edit-profile-page` / `__sections` gap: 0.875rem ≈ 14
    gap: 14,
    backgroundColor: theme.colors.surface,
  },

  /** Hero как web `.edit-profile-page__hero`. */
  hero: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing[3],
    padding: theme.spacing[5],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
  },
  heroText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  heroTitle: {
    fontSize: theme.typography.font4xl,
    fontWeight: theme.typography.fontWeightBold,
    letterSpacing: -0.3,
    lineHeight: theme.typography.leadingXl,
    color: theme.colors.onContrast,
  },
  heroIntro: {
    marginTop: theme.spacing[2],
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leadingSm,
    color: theme.colors.onContrast,
    opacity: 0.8,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
  },

  footer: {
    gap: theme.spacing[3],
    paddingHorizontal: SCREEN_CONTENT_PADDING_HORIZONTAL,
    paddingTop: theme.spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  /** web `.edit-profile-page__actions` — равные кнопки в ряд. */
  footerActions: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: theme.spacing[2],
  },
  footerAction: {
    flex: 1,
    minWidth: 0,
  },
  footerActionButton: {
    width: "100%",
    minHeight: 41,
    paddingVertical: 11,
  },

  /** Заголовок зоны: тонкий акцент-маркер + приглушённая подпись. */
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    marginLeft: theme.spacing[1],
    marginBottom: theme.spacing[1],
  },
  sectionAccent: {
    width: 3,
    height: 13,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.action,
  },
  /** web `.edit-profile-page__section-title` */
  sectionTitle: {
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightBold,
    letterSpacing: 0.52,
    textTransform: "uppercase",
    color: theme.colors.textMuted,
  },

  /** Карточка-зона: как web `.edit-profile-page__card` → surface-muted. */
  card: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[4],
    gap: theme.spacing[3],
  },
  mediaCard: {
    gap: theme.spacing[4],
  },

  field: {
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
  /** Подзаголовок блока (web `.edit-profile-modal__password-change` + hint). */
  subsectionTitle: {
    marginTop: theme.spacing[1],
    paddingTop: theme.spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightBold,
    letterSpacing: 0.2,
    color: theme.colors.text,
  },
  passwordBlock: {
    gap: theme.spacing[3],
  },
  hint: {
    fontSize: theme.typography.fontXs,
    lineHeight: theme.typography.leading2xs,
    color: theme.colors.textMuted,
  },

  /** web `.edit-profile-modal__input` → bg на surface-muted карточке. */
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.bg,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: 9,
    fontSize: theme.typography.fontMd,
    color: theme.colors.text,
  },
  /** PasswordTextInput wrap: тот же фон/бордер, что у `.edit-profile-modal__input`. */
  passwordField: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.bg,
  },
  inputReadOnly: {
    color: theme.colors.textMuted,
  },
  inputMultiline: {
    minHeight: 84,
    paddingTop: 9,
    textAlignVertical: "top",
  },

  /** Адрес: короткие поля (дом/квартира) в один ряд. */
  row: {
    flexDirection: "row",
    gap: theme.spacing[3],
  },
  rowCol: {
    flex: 1,
  },

  /** web `<select.edit-profile-modal__input>` — триггер + выпадающий список. */
  selectTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    minHeight: 42,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.bg,
  },
  selectTriggerDisabled: {
    opacity: 0.65,
  },
  selectValue: {
    flex: 1,
    minWidth: 0,
    fontSize: theme.typography.fontMd,
    lineHeight: theme.typography.leadingLg,
    color: theme.colors.text,
  },
  selectChevron: {
    flexShrink: 0,
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textMuted,
  },
  selectBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  selectMenu: {
    position: "absolute",
    zIndex: 20,
    maxHeight: 220,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
    shadowColor: theme.colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  selectMenuItem: {
    paddingHorizontal: theme.spacing[3],
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  selectMenuItemLast: {
    borderBottomWidth: 0,
  },
  selectMenuItemActive: {
    backgroundColor: theme.colors.actionSoft,
  },
  selectMenuItemText: {
    fontSize: theme.typography.fontMd,
    color: theme.colors.text,
  },
  selectMenuItemTextActive: {
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.action,
  },

  birthDateBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  birthDateSheet: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 24,
    maxHeight: "70%",
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing[4],
    gap: theme.spacing[3],
  },
  birthDateSheetTitle: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  birthDateWheels: {
    flexDirection: "row",
    gap: theme.spacing[2],
    maxHeight: 220,
  },
  birthDateWheel: {
    flex: 1,
  },
  birthDateWheelMonth: {
    flex: 1.4,
  },
  birthDateWheelItem: {
    fontSize: theme.typography.fontMd,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  birthDateWheelItemActive: {
    color: theme.colors.action,
    fontWeight: theme.typography.fontWeightBold,
  },
  birthDateActions: {
    flexDirection: "row",
    gap: theme.spacing[2],
  },
  birthDateSecondaryBtn: {
    flex: 1,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  birthDateSecondaryBtnText: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  birthDatePrimaryBtn: {
    flex: 1,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: theme.colors.action,
  },
  birthDatePrimaryBtnText: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.onContrast,
  },

  /** Зона уведомлений: подпись + пояснение слева, свитч справа. */
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[3],
  },
  switchTextWrap: {
    flex: 1,
    gap: 2,
  },
  switchLabel: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.text,
  },
  weekdayRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing[2],
  },
  weekdayChip: {
    borderRadius: theme.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  weekdayChipSelected: {
    backgroundColor: theme.colors.action,
    borderColor: theme.colors.action,
  },
  weekdayChipText: {
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.textSecondary,
  },
  weekdayChipTextSelected: {
    color: theme.colors.onContrast,
  },

  charMeter: {
    fontSize: theme.typography.fontXs,
    textAlign: "right",
    color: theme.colors.textMuted,
  },
  charMeterOver: {
    color: theme.colors.danger,
  },

  feedback: {
    fontSize: theme.typography.fontBase,
    marginTop: -theme.spacing[1],
  },
  feedbackError: {
    color: theme.colors.danger,
  },
  feedbackSuccess: {
    color: theme.colors.success,
  },

  /** Danger-зона: та же карточка, но обведена danger — необратимое действие. */
  dangerCard: {
    borderColor: theme.colors.danger,
  },
  dangerAccent: {
    backgroundColor: theme.colors.danger,
  },
  dangerTitle: {
    color: theme.colors.danger,
  },
  dangerText: {
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leadingSm,
    color: theme.colors.textSecondary,
  },
  dangerListTitle: {
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  dangerListItem: {
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leadingSm,
    color: theme.colors.textSecondary,
    paddingLeft: theme.spacing[2],
  },
  dangerGroup: {
    gap: 2,
  },
  dangerActions: {
    flexDirection: "row",
    gap: theme.spacing[3],
  },
  dangerActionItem: {
    flex: 1,
  },

  /** web `.user-saved-addresses__card` → surface. */
  savedAddressCard: {
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  savedAddressBadge: {
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.textMuted,
  },
  savedAddressLabel: {
    fontSize: theme.typography.fontBase,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  savedAddressLine: {
    fontSize: theme.typography.fontBase,
    lineHeight: theme.typography.leadingBase,
    color: theme.colors.textSecondary,
  },
}));
