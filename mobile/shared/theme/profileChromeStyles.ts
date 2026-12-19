import { Platform, StyleSheet } from "react-native";

import {
  GUEST_PROFILE_LAYOUT as G,
  MY_PROFILE_LAYOUT_GAP,
  MY_PROFILE_SECTION_GAP,
  MY_PROFILE_SHELL_PAD_X,
  MY_PROFILE_SIDEBAR_LAYOUT as S,
  MY_PROFILE_SIDEBAR_WIDTH,
  PROFILE_OVERVIEW_LAYOUT as O,
} from "@/shared/lib/guestProfileLayout";
import { mixHexColors } from "@/shared/lib/mixHexColors";
import { PRODUCT_DETAILS_SELLER_PRODUCTS_CAROUSEL_LAYOUT as SPC } from "@/entities/product/lib/productDetailsSellerProductsCarouselLayout";
import { USER_PROFILE_PURCHASES_LAYOUT as UPP } from "@/entities/user/lib/userProfilePurchasesLayout";
export { USER_PROFILE_PURCHASES_TRACK_HEIGHT } from "@/entities/user/lib/userProfilePurchasesLayout";
import { PROFILE_CONTENT_MAX_WIDTH_PHONE } from "@/shared/lib/screenBreakpoints";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";
import { SCREEN_CONTENT_PADDING_BOTTOM } from "@/shared/theme/screenContentLayout";

/** @deprecated используйте resolveProfileContentMaxWidth / useScreenLayout */
export const PROFILE_CONTENT_MAX_WIDTH = PROFILE_CONTENT_MAX_WIDTH_PHONE;
export const PROFILE_ACTIONS_MAX_WIDTH = 320;
/** `--modal-avatar-lead-size: 4.5rem` */
const PROFILE_AVATAR_SIZE = 72;
/**
 * Паритет web `--modal-profile-banner-height-mult: 3`
 * → `min-height: calc(4.5rem * 3)` = 216px.
 */
export const PROFILE_BANNER_HEIGHT = PROFILE_AVATAR_SIZE * 3;
/** `--modal-profile-banner-radius: 24px` (обычный radius, не squircle). */
export const PROFILE_BANNER_RADIUS = 24;
/**
 * web `.my-profile-page__body .user-details-modal__banner { margin-bottom: 0 }`.
 * Отступ banner→quick даёт overview `gap: O.mainGap` (section-gap 6).
 */
export const PROFILE_BANNER_MARGIN_BOTTOM = 0;
/** Карточки info/share — тот же 24, что и web surface. */
export const PROFILE_CARD_SQUIRCLE_RADIUS = 24;
/** Паритет с teaser/wholesale chrome на экране товара. */
export const PRODUCT_DETAIL_SECTION_RADIUS = 20;
/** web `--user-details-screen-gap: 6px` */
export const USER_DETAILS_SCREEN_GAP = MY_PROFILE_SECTION_GAP;

/**
 * web `--iz-color-ink` / `--iz-color-on-contrast` —
 * заголовки «Список товаров», «ОСНОВНОЕ», «КОНТАКТЫ», …
 */
/** Dark: ink+onContrast оба тёмные — цвет заголовка = text. */
export const resolveProfileSectionHeaderChrome = (
  theme: { colors: { ink: string; onContrast: string; text: string } },
  isDim = false,
) => ({
  backgroundColor: theme.colors.ink,
  borderBottomColor: theme.colors.ink,
  color: isDim ? theme.colors.text : theme.colors.onContrast,
});

export const useProfileScreenStyles = createThemedStyles((theme, layout) => ({
  safeArea: {
    flex: 1,
    backgroundColor: layout.pageBackground,
  },
  pageLayout: {
    flexDirection: "row",
    alignItems: "stretch",
    width: "100%",
    gap: MY_PROFILE_LAYOUT_GAP,
    backgroundColor: layout.pageBackground,
  },
  pageScrollContent: {
    flexGrow: 1,
    width: "100%",
  },
  shellPad: {
    paddingHorizontal: MY_PROFILE_SHELL_PAD_X,
  },
  sidebarWrap: {
    width: MY_PROFILE_SIDEBAR_WIDTH,
    flexShrink: 0,
    alignSelf: "stretch",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: S.radius,
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
  },
  sidebarInner: {
    paddingTop: 0,
    paddingBottom: 12,
    paddingHorizontal: 0,
    gap: 0,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
    backgroundColor: layout.pageBackground,
  },
  /** Контент колонки overview: gap как web `__main { gap: var(--my-profile-section-gap) }`. */
  mainColumnContent: {
    flexGrow: 1,
    width: "100%",
    alignSelf: "stretch",
    paddingTop: O.scrollPaddingTop,
    paddingBottom: SCREEN_CONTENT_PADDING_BOTTOM,
    gap: O.mainGap,
    backgroundColor: layout.pageBackground,
  },
  guestSafeArea: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  guestScrollContent: {
    flexGrow: 1,
    alignItems: "center",
    backgroundColor: theme.colors.surface,
  },
  guestColumn: {
    width: "100%",
    maxWidth: G.columnMaxWidth,
    flexGrow: 1,
    backgroundColor: theme.colors.surface,
  },
  scrollContent: {
    flexGrow: 1,
    width: "100%",
    alignSelf: "stretch",
    paddingTop: O.scrollPaddingTop,
    paddingBottom: SCREEN_CONTENT_PADDING_BOTTOM,
    gap: O.mainGap,
    backgroundColor: layout.pageBackground,
  },
  bodyCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    paddingVertical: theme.spacing[3],
    paddingHorizontal: 7,
    gap: theme.spacing[3],
    shadowColor: theme.colors.nearBlack,
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  guestHero: {
    width: "100%",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: G.heroRadius,
    overflow: "hidden",
  },
  guestHeroImage: {
    width: "100%",
    height: "100%",
  },
  guestHeroSkeleton: {
    width: "100%",
    height: "100%",
    backgroundColor: theme.colors.surfaceMuted,
  },
  guestBody: {
    alignItems: "center",
    width: "100%",
    gap: G.bodyGap,
    paddingHorizontal: G.bodyPadX,
    marginTop: G.bodyMarginY,
    marginBottom: G.bodyMarginY,
  },
  title: {
    fontSize: G.titleFontSize,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: G.subtitleFontSize,
    lineHeight: Math.round(G.subtitleFontSize * 1.35),
    textAlign: "center",
    color: theme.colors.textMuted,
  },
  actions: {
    marginTop: 0,
    width: "100%",
    gap: G.bodyGap,
  },
  actionButton: {
    width: "100%",
  },
  error: {
    marginTop: theme.spacing[3],
    color: theme.colors.danger,
    textAlign: "center",
  },
  legalLink: {
    marginTop: 0,
    paddingVertical: G.legalPaddingY,
  },
  legalLinkText: {
    fontSize: G.legalFontSize,
    textDecorationLine: "underline",
    color: theme.colors.link,
  },
  overviewFooter: {
    marginTop: O.footerMarginTop,
    gap: O.footerGap,
  },
}));

export const useProfileOverviewSectionStyles = createThemedStyles((theme, layout) => ({
  root: {
    width: "100%",
    gap: O.mainGap,
  },
  quickActions: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: O.shareRowGap,
    marginTop: 0,
    marginBottom: 0,
    width: "100%",
  },
  storefrontBtn: {
    flex: 3,
    minWidth: 0,
    height: O.notificationsBtnHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: O.storefrontBtnGap,
    borderRadius: theme.radius.input,
    borderWidth: 1,
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.actionSurface,
  },
  storefrontBtnPressed: {
    opacity: 0.85,
  },
  storefrontBtnText: {
    flexShrink: 1,
    color: theme.colors.action,
    fontSize: theme.typography.fontSm,
    fontWeight: theme.typography.fontWeightSemibold,
  },
  notificationsBtn: {
    flex: 1,
    minWidth: 0,
    height: O.notificationsBtnHeight,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.button,
    borderWidth: 1,
    borderColor: theme.colors.action,
    backgroundColor: "transparent",
  },
  shareHalfBtn: {
    flex: 1,
    minWidth: 0,
    width: "auto" as const,
    alignSelf: "stretch",
  },
  infoPanel: {
    marginTop: 0,
    width: "100%",
  },
  raffleSection: {
    marginBottom: theme.spacing[1],
  },
}));

export const useProfileOverviewBannerStyles = createThemedStyles((theme, layout) => ({
  wrap: {
    width: "100%",
    marginBottom: PROFILE_BANNER_MARGIN_BOTTOM,
  },
  banner: {
    position: "relative",
    width: "100%",
    height: PROFILE_BANNER_HEIGHT,
    minHeight: PROFILE_BANNER_HEIGHT,
    borderRadius: PROFILE_BANNER_RADIUS,
    overflow: "hidden",
    backgroundColor: theme.colors.surfaceMuted,
  },
  bannerFallback: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  bannerImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    borderRadius: PROFILE_BANNER_RADIUS,
  },
  avatarWrapPremium: {
    borderColor: theme.colors.premium,
  },
  avatarOnBanner: {
    position: "absolute",
    top: 12,
    left: 12,
    width: PROFILE_AVATAR_SIZE,
    height: PROFILE_AVATAR_SIZE,
    zIndex: 2,
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerFooter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
    paddingHorizontal: 8,
    paddingVertical: 10,
    backgroundColor: "rgba(0, 0, 0, 0.42)",
  },
  bannerActions: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
}));

const PROFILE_MOBILE_NAV_TOGGLE = {
  borderWidth: O.sectionToggleBorderWidth,
  borderRadius: O.sectionToggleRadius,
  borderRadiusTablet: O.sectionToggleRadiusTablet,
  iconSize: O.sectionToggleIconSize,
  iconRadius: O.sectionToggleIconRadius,
  iconBorderWidth: O.sectionToggleBorderWidth,
  paddingVertical: O.sectionTogglePaddingY,
  paddingHorizontal: O.sectionTogglePaddingX,
  shadowOpacity: 0.18,
  shadowRadius: 14,
  shadowOffsetY: 4,
  elevation: 3,
  captionSize: 11,
  labelSize: 16,
  letterSpacing: 0.8,
} as const;

/** web phone ≤640 — 20px. */
export const PROFILE_MOBILE_NAV_TOGGLE_BORDER_RADIUS =
  PROFILE_MOBILE_NAV_TOGGLE.borderRadius;

/** web `--my-profile-surface-radius` — 24px (tablet drawer). */
export const PROFILE_MOBILE_NAV_TOGGLE_BORDER_RADIUS_TABLET =
  PROFILE_MOBILE_NAV_TOGGLE.borderRadiusTablet;

export const useProfileMobileNavToggleStyles = createThemedStyles((theme, layout) => ({
  outer: {
    alignSelf: "stretch",
  },
  pressable: {
    alignSelf: "stretch",
  },
  root: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingVertical: PROFILE_MOBILE_NAV_TOGGLE.paddingVertical,
    paddingHorizontal: PROFILE_MOBILE_NAV_TOGGLE.paddingHorizontal,
    borderWidth: PROFILE_MOBILE_NAV_TOGGLE.borderWidth,
    borderColor: theme.colors.actionHover,
    backgroundColor: theme.colors.action,
  },
  rootTablet: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  shadow: {
    shadowColor: theme.colors.action,
    shadowOpacity: PROFILE_MOBILE_NAV_TOGGLE.shadowOpacity,
    shadowRadius: PROFILE_MOBILE_NAV_TOGGLE.shadowRadius,
    shadowOffset: { width: 0, height: PROFILE_MOBILE_NAV_TOGGLE.shadowOffsetY },
    elevation: PROFILE_MOBILE_NAV_TOGGLE.elevation,
  },
  shadowTablet: {
    shadowColor: theme.colors.nearBlack,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  iconWrap: {
    width: PROFILE_MOBILE_NAV_TOGGLE.iconSize,
    height: PROFILE_MOBILE_NAV_TOGGLE.iconSize,
    borderRadius: PROFILE_MOBILE_NAV_TOGGLE.iconRadius,
    borderWidth: PROFILE_MOBILE_NAV_TOGGLE.iconBorderWidth,
    borderColor: theme.colors.action,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface,
  },
  iconWrapTablet: {
    backgroundColor: theme.colors.actionSoft,
    borderWidth: 0,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  caption: {
    fontSize: PROFILE_MOBILE_NAV_TOGGLE.captionSize,
    fontWeight: theme.typography.fontWeightBold,
    textTransform: "uppercase",
    letterSpacing: PROFILE_MOBILE_NAV_TOGGLE.letterSpacing,
    color: theme.colors.onContrast,
  },
  captionTablet: {
    color: theme.colors.action,
  },
  label: {
    fontSize: PROFILE_MOBILE_NAV_TOGGLE.labelSize,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.onContrast,
  },
  labelTablet: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontMd,
  },
}));

export const PROFILE_MOBILE_NAV_SHEET_ANIMATION = {
  enterMs: 280,
  exitMs: 240,
  slideDistance: 320,
} as const;

export const useProfileMobileNavSheetStyles = createThemedStyles((theme, layout) => ({
  backdrop: {
    flex: 1,
    flexDirection: "row",
  },
  backdropPress: {
    flex: 1,
  },
  sheet: {
    width: "88%",
    maxWidth: 288,
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    shadowColor: theme.colors.nearBlack,
    shadowOpacity: 0.18,
    shadowRadius: 32,
    shadowOffset: { width: -12, height: 0 },
    elevation: 12,
  },
  sheetFromLeft: {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    shadowOffset: { width: 12, height: 0 },
  },
  sheetContent: {
    padding: theme.spacing[4],
    gap: theme.spacing[4],
  },
  /** web `.my-profile-page__nav-group_logout` — без карточки-обёртки. */
  logoutGroup: {
    marginTop: S.groupMarginTop,
    paddingTop: S.groupPaddingTop,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: 2.4,
  },
  logoutError: {
    color: theme.colors.danger,
    fontSize: theme.typography.fontBase,
    textAlign: "center",
    paddingHorizontal: S.itemPaddingX,
  },
  logoutConfirm: {
    gap: 10.4,
    padding: 5.6,
  },
  logoutQuestion: {
    margin: 0,
    fontSize: 13.6,
    lineHeight: 19,
    color: theme.colors.text,
  },
  logoutActions: {
    gap: 5.6,
  },
  /** web `.my-profile-page__logout-yes` — мягкий danger. */
  logoutYes: {
    width: "100%",
    paddingVertical: 7.2,
    paddingHorizontal: 12,
    borderRadius: 8.8,
    borderWidth: 1,
    borderColor: mixHexColors(theme.colors.danger, theme.colors.border, 0.45),
    backgroundColor: mixHexColors(theme.colors.danger, theme.colors.surface, 0.12),
    alignItems: "center",
  },
  logoutYesText: {
    fontSize: 13.6,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  /** web `.my-profile-page__logout-cancel` — залитый danger. */
  logoutCancel: {
    width: "100%",
    paddingVertical: 7.2,
    paddingHorizontal: 12,
    borderRadius: 8.8,
    borderWidth: 1,
    borderColor: theme.colors.danger,
    backgroundColor: theme.colors.danger,
    alignItems: "center",
  },
  logoutCancelText: {
    fontSize: 13.6,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.onContrast,
  },
  deleteModalRoot: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  deleteModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  deleteModalCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    padding: 16,
    gap: 12,
    zIndex: 1,
  },
  deleteModalTitle: {
    fontSize: 18,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  deleteModalHint: {
    fontSize: theme.typography.fontBase,
    lineHeight: 20,
    color: theme.colors.textMuted,
  },
  deleteModalInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: theme.typography.fontLg,
    color: theme.colors.text,
    backgroundColor: theme.colors.bg,
  },
}));

export const useProfileHubMenuStyles = createThemedStyles((theme, layout) => ({
  root: {
    width: "100%",
    marginTop: theme.spacing[5],
    gap: theme.spacing[2],
  },
  rootSheet: {
    marginTop: 0,
    maxWidth: undefined,
  },
  rootSidebar: {
    marginTop: 0,
    maxWidth: undefined,
    // web: head и nav стык в стык (без flex-gap между ними)
    gap: 0,
  },
  sidebarHead: {
    paddingTop: S.headPaddingTop,
    paddingHorizontal: S.headPaddingX,
    paddingBottom: S.headPaddingBottom,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sidebarNav: {
    paddingVertical: S.navPaddingY,
    paddingHorizontal: S.navPaddingX,
    gap: S.navGap,
  },
  heading: {
    fontSize: S.titleFontSize,
    fontWeight: "800",
    letterSpacing: -0.3,
    textAlign: "center",
    color: theme.colors.primary,
  },
  headingSidebar: {
    fontSize: S.titleFontSize,
    textAlign: "left",
    letterSpacing: -0.32,
  },
  group: {
    gap: S.itemGap,
    paddingVertical: theme.spacing[2],
    paddingHorizontal: theme.spacing[2],
  },
  groupSidebar: {
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  groupDivided: {
    marginTop: S.groupMarginTop,
    paddingTop: S.groupPaddingTop,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  groupLabel: {
    fontSize: theme.typography.font2xs,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginBottom: S.groupLabelMarginBottom,
    paddingHorizontal: S.groupLabelPaddingX,
    color: theme.colors.primaryBright,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingVertical: S.itemPaddingY,
    paddingHorizontal: S.itemPaddingX,
    borderRadius: S.itemRadius,
    backgroundColor: "transparent",
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
  },
  itemIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  itemDisabled: {
    opacity: 0.45,
  },
  itemLabel: {
    flex: 1,
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.textSecondary,
  },
  itemLabelDisabled: {
    opacity: 0.45,
  },
  badge: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radius.button,
    alignItems: "center",
    backgroundColor: theme.colors.danger,
  },
  badgeText: {
    /* Не onContrast: в dark тёмный, на danger нужен белый. */
    color: "#ffffff",
    fontSize: theme.typography.fontXs,
    fontWeight: theme.typography.fontWeightBold,
  },
  alertDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.warning,
  },
}));

export const useThemePreferenceToggleStyles = createThemedStyles((theme, layout) => ({
  root: {
    width: "100%",
    gap: theme.spacing[2],
    marginTop: theme.spacing[2],
  },
  rootCentered: {
    width: "100%",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 0,
  },
  label: {
    fontSize: theme.typography.fontBase,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  labelCentered: {
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing[2],
  },
  rowCentered: {
    justifyContent: "center",
  },
  chip: {
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing[2],
    paddingHorizontal: 14,
  },
  chipActive: {
    backgroundColor: theme.colors.action,
    borderColor: theme.colors.action,
  },
  chipIdle: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderStrong,
  },
  chipText: {
    fontSize: theme.typography.fontBase,
    fontWeight: theme.typography.fontWeightSemibold,
  },
  chipTextActive: {
    color: theme.colors.onContrast,
  },
  chipTextIdle: {
    color: theme.colors.text,
  },
}));

const USER_PROFILE_THUMB_SIZE = UPP.thumbSize;
export { USER_PROFILE_THUMB_SIZE };
/** Product-detail carousel (squircle). Profile purchases — `UPP.thumbRadius` (14). */
export const USER_PROFILE_THUMB_SQUIRCLE_RADIUS = SPC.thumbRadius;
export const USER_PROFILE_THUMB_GAP = UPP.tileGap;
/** Паритет product-detail carousel track — pad внутри трека. */
export const USER_PROFILE_THUMB_TRACK_HEIGHT =
  SPC.thumbSize + SPC.trackPaddingTop + SPC.trackPaddingBottom;
/** До первого onLayout — запасной размер ряда. */
export const USER_PROFILE_THUMB_ROW_SIZE = 5;

export const resolveUserProfileThumbColumns = (contentWidth: number): number => {
  if (contentWidth <= 0) {
    return USER_PROFILE_THUMB_ROW_SIZE;
  }

  return Math.max(
    1,
    Math.floor(
      (contentWidth + USER_PROFILE_THUMB_GAP) /
        (USER_PROFILE_THUMB_SIZE + USER_PROFILE_THUMB_GAP),
    ),
  );
};

export const useUserProfileThumbListStyles = createThemedStyles((theme, layout) => {
  const sectionHeader = resolveProfileSectionHeaderChrome(theme, layout.isDim);

  return {
    root: {
      marginBottom: theme.spacing[4],
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      flexGrow: 0,
      flexShrink: 0,
      alignSelf: "stretch",
    },
    /** web `--user-profile-purchases-section-radius: 24px` (не squircle). */
    rootProfileRadius: {
      marginBottom: 0,
      borderRadius: PROFILE_CARD_SQUIRCLE_RADIUS,
      overflow: "hidden",
      ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
    },
    rootHorizontal: {
      marginBottom: 0,
      backgroundColor: theme.colors.surfaceMuted,
      borderColor: theme.colors.border,
      borderWidth: SPC.borderWidth,
    },
    rootHorizontalRadius: {
      borderRadius: SPC.borderRadius,
      overflow: "hidden",
      ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing[2],
      paddingVertical: UPP.headingPaddingY,
      paddingHorizontal: UPP.headingPaddingX,
      borderBottomWidth: StyleSheet.hairlineWidth,
      backgroundColor: sectionHeader.backgroundColor,
      borderBottomColor: sectionHeader.borderBottomColor,
    },
    headerHorizontal: {
      backgroundColor: "transparent",
      borderBottomWidth: 0,
      paddingTop: SPC.headingPaddingTop,
      paddingHorizontal: SPC.headingPaddingHorizontal,
      paddingBottom: SPC.headingPaddingBottom,
      paddingVertical: 0,
    },
    headerTitle: {
      flex: 1,
      minWidth: 0,
      fontSize: theme.typography.font2xs,
      fontWeight: "800",
      letterSpacing: 0.9,
      textTransform: "uppercase",
      color: sectionHeader.color,
    },
    headerTitleHorizontal: {
      fontSize: SPC.headingFontSize,
      fontWeight: SPC.headingFontWeight,
      letterSpacing: SPC.headingLetterSpacing,
      lineHeight: SPC.headingLineHeight,
      textTransform: "none",
      color: theme.colors.text,
    },
    headerTitlePressable: {
      flex: 1,
      minWidth: 0,
    },
    headerAction: {
      flexShrink: 0,
      fontSize: theme.typography.font2xs,
      fontWeight: theme.typography.fontWeightBold,
      letterSpacing: 0.4,
      color: sectionHeader.color,
      opacity: 0.82,
    },
    body: {
      paddingHorizontal: UPP.bodyPaddingX,
      paddingVertical: UPP.bodyPaddingY,
      gap: theme.spacing[2],
    },
    /**
     * Vertical pad как web `0.75rem`. Horizontal 0 — трек full-bleed до края карточки;
     * боковой inset даёт spacer в `UserProfileThumbScrollRow` (скроллится вместе с thumbs).
     */
    bodyProfileScrollRow: {
      flexGrow: 0,
      flexShrink: 0,
      overflow: "hidden",
      gap: 0,
      paddingVertical: UPP.bodyPaddingY,
      paddingHorizontal: 0,
    },
    bodyHorizontal: {
      paddingHorizontal: 0,
      paddingVertical: 0,
      paddingTop: 0,
      paddingBottom: 0,
      gap: 0,
      backgroundColor: "transparent",
    },
    state: {
      fontSize: theme.typography.fontBase,
      textAlign: "center",
      color: theme.colors.textMuted,
    },
    stateError: {
      color: theme.colors.danger,
    },
    stateErrorHorizontal: {
      margin: 0,
      paddingHorizontal: SPC.errorPaddingHorizontal,
      paddingBottom: SPC.errorPaddingBottom,
      fontSize: SPC.errorFontSize,
      lineHeight: SPC.errorFontSize * 1.35,
      textAlign: "left",
    },
    grid: {
      gap: 10,
    },
    gridRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    gridRowPartial: {
      justifyContent: "flex-start",
      gap: USER_PROFILE_THUMB_GAP,
    },
    scrollRowContent: {
      flexDirection: "row",
      flexWrap: "nowrap",
      alignItems: "center",
      gap: USER_PROFILE_THUMB_GAP,
      paddingTop: SPC.trackPaddingTop,
      paddingHorizontal: SPC.trackPaddingHorizontal,
      paddingBottom: SPC.trackPaddingBottom,
      flexGrow: 0,
      flexShrink: 0,
    },
    /** Profile purchases: трек без pad — inset на inner (скроллится → thumbs в край). */
    scrollRowContentProfile: {
      flexDirection: "row",
      flexWrap: "nowrap",
      alignItems: "center",
      gap: 0,
      paddingTop: 0,
      paddingLeft: 0,
      paddingRight: 0,
      paddingBottom: 0,
      flexGrow: 0,
      flexShrink: 0,
    },
    /** web `padding: 0.75rem 0.875rem` по горизонтали — внутри скролла. */
    scrollRowInnerProfile: {
      flexDirection: "row",
      flexWrap: "nowrap",
      alignItems: "center",
      gap: UPP.tileGap,
      paddingHorizontal: UPP.bodyPaddingX,
      flexGrow: 0,
      flexShrink: 0,
    },
    thumbButton: {
      width: USER_PROFILE_THUMB_SIZE,
      height: USER_PROFILE_THUMB_SIZE,
      flex: 0,
      flexShrink: 0,
      flexGrow: 0,
      overflow: "hidden",
      ...(Platform.OS === "web"
        ? ({
            flexBasis: USER_PROFILE_THUMB_SIZE,
            minWidth: USER_PROFILE_THUMB_SIZE,
            maxWidth: USER_PROFILE_THUMB_SIZE,
            minHeight: USER_PROFILE_THUMB_SIZE,
            maxHeight: USER_PROFILE_THUMB_SIZE,
            alignSelf: "center",
          } as const)
        : null),
    },
    thumbButtonUnavailable: {
      opacity: SPC.thumbUnavailableOpacity,
    },
    thumbClip: {
      width: USER_PROFILE_THUMB_SIZE,
      height: USER_PROFILE_THUMB_SIZE,
      backgroundColor: theme.colors.surfaceMuted,
      borderWidth: SPC.thumbBorderWidth,
      borderColor: theme.colors.border,
    },
    /** web `--user-profile-purchases-thumb-radius: 14px` */
    thumbClipProfile: {
      width: USER_PROFILE_THUMB_SIZE,
      height: USER_PROFILE_THUMB_SIZE,
      borderRadius: UPP.thumbRadius,
      overflow: "hidden",
      backgroundColor: theme.colors.surfaceMuted,
      borderWidth: UPP.thumbBorderWidth,
      borderColor: theme.colors.border,
    },
    thumbClipCurrent: {
      borderWidth: SPC.thumbCurrentOutlineWidth,
      borderColor: theme.colors.action,
    },
    thumbImageHost: {
      width: USER_PROFILE_THUMB_SIZE,
      height: USER_PROFILE_THUMB_SIZE,
      overflow: "hidden",
      position: "relative",
    },
    thumbImage: {
      ...StyleSheet.absoluteFillObject,
    },
    thumbPlaceholder: {
      width: USER_PROFILE_THUMB_SIZE,
      height: USER_PROFILE_THUMB_SIZE,
      backgroundColor: theme.colors.surfaceMuted,
    },
    hint: {
      fontSize: theme.typography.fontSm,
      textAlign: "center",
      color: theme.colors.warningText,
    },
  };
});

export const useUserDetailsPageStyles = createThemedStyles((theme, layout) => ({
  screen: {
    flex: 1,
    backgroundColor: layout.pageBackground,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: layout.contentPaddingHorizontal,
    paddingTop: theme.spacing[3],
    paddingBottom: SCREEN_CONTENT_PADDING_BOTTOM,
    gap: USER_DETAILS_SCREEN_GAP,
  },
  header: {
    gap: USER_DETAILS_SCREEN_GAP,
  },
  titleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: USER_DETAILS_SCREEN_GAP,
  },
  titleLeading: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1],
  },
  titleName: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontSize: theme.typography.font4xl,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  profileBody: {
    gap: USER_DETAILS_SCREEN_GAP,
  },
  storefrontBtn: {
    width: "100%",
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[3],
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.action,
  },
  storefrontBtnPressed: {
    opacity: 0.88,
  },
  storefrontBtnText: {
    flexShrink: 1,
    color: theme.colors.onContrast,
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
  },
  footer: {
    gap: theme.spacing[3],
    marginTop: USER_DETAILS_SCREEN_GAP,
  },
}));
