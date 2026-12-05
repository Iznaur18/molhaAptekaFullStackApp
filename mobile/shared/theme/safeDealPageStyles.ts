import { PROFILE_ACCOUNT_STACK_PAGE_LAYOUT as L } from "@/shared/lib/guestProfileLayout";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";

/** Раздел «Безопасная сделка» — паритет web `SafeDealPage.css`. */
export const useSafeDealPageStyles = createThemedStyles((theme, layout) => ({
  container: {
    flex: 1,
    minHeight: 0,
    backgroundColor: layout.pageBackground,
  },
  scroll: {
    flexGrow: 1,
  },
  content: {
    gap: L.stackGap,
    paddingHorizontal: layout.contentPaddingHorizontal,
    paddingTop: 12,
  },
  contentInAccountShell: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: layout.contentPaddingHorizontal,
    backgroundColor: layout.pageBackground,
  },
  /** web `.safe-deal-page { gap: 1rem }` */
  root: {
    gap: 16,
  },
  /** web `__header`: pad 1.125×1rem, r 1.125rem, action-border, soft success wash. */
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.actionBorder,
    backgroundColor: theme.colors.surface,
  },
  title: {
    flexShrink: 1,
    fontSize: theme.typography.font4xl,
    fontWeight: theme.typography.fontWeightBold,
    letterSpacing: -0.32,
    color: theme.colors.text,
  },
  status: {
    paddingVertical: 4.5,
    paddingHorizontal: 11.2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  statusNone: {
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  statusPending: {
    borderColor: theme.colors.warningBorder,
    backgroundColor: theme.colors.warningSurface,
  },
  statusApproved: {
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.successSurface,
  },
  statusRejected: {
    borderColor: theme.colors.danger,
    backgroundColor: theme.colors.dangerSurface,
  },
  statusText: {
    fontSize: theme.typography.fontXs,
    fontWeight: theme.typography.fontWeightBold,
    letterSpacing: 0.24,
    textTransform: "uppercase",
    color: theme.colors.textSecondary,
  },
  statusTextNone: {
    color: theme.colors.textMuted,
  },
  statusTextPending: {
    color: theme.colors.warningText,
  },
  statusTextApproved: {
    color: theme.colors.successText,
  },
  statusTextRejected: {
    color: theme.colors.dangerText,
  },
  /** web `__messages` gap 0.625rem — без общей карточки. */
  messages: {
    gap: 10,
  },
  intro: {
    fontSize: 15,
    lineHeight: 22.5,
    color: theme.colors.textSecondary,
  },
  /** web `__why` muted card. */
  why: {
    gap: 6.4,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  whyList: {
    gap: 4.8,
  },
  bulletRow: {
    flexDirection: "row",
    gap: 8,
  },
  bullet: {
    fontSize: theme.typography.fontBase,
    lineHeight: 20.3,
    color: theme.colors.textSecondary,
  },
  whyItem: {
    flex: 1,
    fontSize: theme.typography.fontBase,
    lineHeight: 20.3,
    color: theme.colors.textSecondary,
  },
  approved: {
    paddingVertical: 10.4,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.successSurface,
    fontSize: theme.typography.fontBase,
    lineHeight: 20.3,
    color: theme.colors.successText,
  },
  rejection: {
    paddingVertical: 10.4,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.danger,
    backgroundColor: theme.colors.dangerSurface,
    fontSize: theme.typography.fontBase,
    lineHeight: 20.3,
    color: theme.colors.dangerText,
  },
  /** web `__form` pad/r 1.125rem, gap 1rem */
  form: {
    gap: 16,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  field: {
    gap: 5.6,
  },
  fieldLabel: {
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.textSecondary,
  },
  segment: {
    flexDirection: "row",
    gap: 8,
  },
  segmentItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10.4,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  segmentItemActive: {
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.action,
  },
  segmentItemDisabled: {
    opacity: 0.55,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  segmentTextActive: {
    color: theme.colors.onContrast,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingVertical: 10.4,
    paddingHorizontal: 12,
    fontSize: 15,
    letterSpacing: 0.6,
    color: theme.colors.text,
    backgroundColor: theme.colors.surfaceMuted,
    fontVariant: ["tabular-nums"],
  },
  inputInvalid: {
    borderColor: theme.colors.danger,
  },
  inputDisabled: {
    opacity: 0.6,
  },
  hint: {
    fontSize: theme.typography.fontXs,
    lineHeight: 16.8,
    color: theme.colors.textMuted,
  },
  hintError: {
    color: theme.colors.dangerText,
  },
  /** web `__legal` muted inset. */
  legal: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
    fontSize: theme.typography.fontSm,
    lineHeight: 18.85,
    color: theme.colors.textSecondary,
  },
  error: {
    paddingVertical: 10.4,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.danger,
    backgroundColor: theme.colors.dangerSurface,
    fontSize: theme.typography.fontBase,
    lineHeight: 20.3,
    color: theme.colors.dangerText,
  },
  pending: {
    fontSize: 15,
    lineHeight: 22.5,
    color: theme.colors.textSecondary,
  },
  /** web `__privacy` muted card. */
  privacy: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
    fontSize: theme.typography.fontSm,
    lineHeight: 18.85,
    color: theme.colors.textMuted,
  },
}));
