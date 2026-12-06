import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

/** Паритет web `--urvs-inline-padding: var(--iz-space-4)`. */
const SHEET_INLINE_PADDING = 16;

/** Паритет web `UserRatingVotesSheet.css`. */
export const useUserRatingVotesSheetStyles = createThemedStyles((theme) => ({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  dismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    width: "100%",
    height: "92%",
    maxHeight: 576,
    borderTopLeftRadius: theme.radius.sheet,
    borderTopRightRadius: theme.radius.sheet,
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: SHEET_INLINE_PADDING,
    paddingBottom: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  totalBadge: {
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: theme.colors.actionSoft,
  },
  totalText: {
    fontSize: 13.6,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.action,
    fontVariant: ["tabular-nums"],
  },
  close: {
    fontSize: 15,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.textMuted,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  hint: {
    paddingHorizontal: SHEET_INLINE_PADDING,
    paddingBottom: 10,
    fontSize: 12.8,
    lineHeight: 17,
    color: theme.colors.textMuted,
  },
  body: {
    flex: 1,
    minHeight: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
  listContent: {
    paddingTop: 4,
    paddingBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingVertical: 6,
    paddingHorizontal: SHEET_INLINE_PADDING,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: `${theme.colors.border}99`,
  },
  rowFirst: {
    borderTopWidth: 0,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surfaceMuted,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontSize: 15.2,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  nameDisabled: {
    color: theme.colors.textMuted,
    fontWeight: theme.typography.fontWeightMedium,
  },
  score: {
    fontSize: 15.2,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.action,
    fontVariant: ["tabular-nums"],
  },
  state: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 32,
    paddingHorizontal: SHEET_INLINE_PADDING,
  },
  stateText: {
    fontSize: 14.4,
    color: theme.colors.textMuted,
    textAlign: "center",
  },
  footer: {
    alignItems: "center",
    paddingTop: 12,
    paddingHorizontal: SHEET_INLINE_PADDING,
    paddingBottom: 4,
  },
}));
