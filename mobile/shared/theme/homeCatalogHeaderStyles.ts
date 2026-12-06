import { izShadows } from "@izibuy/design-tokens";
import { Platform, StyleSheet, type ViewStyle } from "react-native";

import {
  HOME_CATALOG_HEADER_BOTTOM_MARGIN,
  HOME_CATALOG_HEADER_CIRCLE_BUTTON_BORDER_WIDTH,
  HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
  HOME_CATALOG_HEADER_CTA_BUTTON_RADIUS,
  HOME_CATALOG_HEADER_SEARCH_ICON_LEFT,
  HOME_CATALOG_HEADER_PANEL_FLOATING_PADDING,
  HOME_CATALOG_HEADER_SEARCH_INPUT_BORDER_RADIUS,
  HOME_CATALOG_HEADER_SEARCH_INPUT_FONT_SIZE,
  HOME_CATALOG_HEADER_SEARCH_INPUT_MIN_HEIGHT,
  HOME_CATALOG_HEADER_SEARCH_INPUT_PADDING_LEFT,
  HOME_CATALOG_HEADER_SEARCH_INPUT_PADDING_RIGHT,
  HOME_CATALOG_HEADER_SEARCH_INPUT_PADDING_VERTICAL,
  HOME_CATALOG_HEADER_TOP_ROW_GAP,
  HOME_CATALOG_HEADER_USERS_PILL_GAP,
  HOME_CATALOG_HEADER_USERS_STRETCH_BOTTOM_PADDING,
  HOME_CATALOG_HEADER_USERS_STRETCH_ITEM_GAP,
  HOME_CATALOG_HEADER_USERS_STRETCH_TOGGLE_GAP,
} from "@/shared/lib/homeCatalogHeaderLayout";
import { mixHexColors } from "@/shared/lib/mixHexColors";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";

export const useHomeCatalogHeaderStyles = createThemedStyles((theme) => ({
  /**
   * Web v2 `.app-shell__header-panel`: без капсулы, рамки и стекла.
   * Поиск и кнопки лежат отдельно на фоне ленты.
   */
  panelFloating: {
    position: "relative",
    width: "100%",
    marginBottom: HOME_CATALOG_HEADER_BOTTOM_MARGIN,
    paddingHorizontal: HOME_CATALOG_HEADER_PANEL_FLOATING_PADDING.horizontal,
    paddingBottom: HOME_CATALOG_HEADER_PANEL_FLOATING_PADDING.bottom,
    borderWidth: 0,
    borderColor: "transparent",
    borderRadius: 0,
    overflow: "visible",
    backgroundColor: "transparent",
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    ...(Platform.OS === "web"
      ? ({ boxShadow: "none", outlineStyle: "none" } as unknown as ViewStyle)
      : null),
  },
  panelFlatSheet: {
    overflow: "visible",
    borderWidth: 0,
    borderColor: "transparent",
    marginBottom: 0,
    backgroundColor: "transparent",
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  panelContent: {
    position: "relative",
    zIndex: 3,
    overflow: "visible",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: HOME_CATALOG_HEADER_TOP_ROW_GAP,
    overflow: "visible",
  },
  /** Web `.app-shell__auth-actions--mobile-top` gap `0.3rem`. */
  authActions: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
    gap: HOME_CATALOG_HEADER_USERS_PILL_GAP,
    overflow: "visible",
  },
  bannerBelowPanel: {
    marginTop: 0,
    /* listHeader gap уже 8 — mb не дублируем (баннер→розыгрыш = gap). */
    marginBottom: 0,
  },
  bannerListHeaderFullWidth: {
    alignSelf: "stretch",
    width: "100%",
  },
  searchWrap: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  searchIcon: {
    position: "absolute",
    left: HOME_CATALOG_HEADER_SEARCH_ICON_LEFT,
    zIndex: 1,
  },
  searchInput: {
    width: "100%",
    minHeight: HOME_CATALOG_HEADER_SEARCH_INPUT_MIN_HEIGHT,
    borderWidth: 1,
    /** Паритет web/boost: `color-mix(border 45%, surface)`. */
    borderColor: mixHexColors(theme.colors.border, theme.colors.surface, 0.45),
    borderRadius: HOME_CATALOG_HEADER_SEARCH_INPUT_BORDER_RADIUS,
    paddingLeft: HOME_CATALOG_HEADER_SEARCH_INPUT_PADDING_LEFT,
    paddingRight: HOME_CATALOG_HEADER_SEARCH_INPUT_PADDING_RIGHT,
    paddingVertical: HOME_CATALOG_HEADER_SEARCH_INPUT_PADDING_VERTICAL,
    fontSize: HOME_CATALOG_HEADER_SEARCH_INPUT_FONT_SIZE,
    lineHeight: theme.typography.leadingBase,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    ...(Platform.OS === "web" ? ({ boxShadow: "none" } as unknown as ViewStyle) : null),
  },
  /** Web `.search-input__field:focus` — border action + focus ring. */
  searchInputFocused: {
    borderColor: theme.colors.action,
    shadowColor: theme.colors.action,
    ...izShadows.inputFocus,
  },
  usersNavPill: {
    position: "relative",
    zIndex: 2,
    width: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    height: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    flexShrink: 0,
  },
  usersNavPillPlaceholder: {
    width: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    height: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
  },
  usersMenuPortalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  usersStretchShell: {
    width: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    borderWidth: HOME_CATALOG_HEADER_CIRCLE_BUTTON_BORDER_WIDTH,
    borderRadius: HOME_CATALOG_HEADER_CTA_BUTTON_RADIUS,
    overflow: "hidden",
    alignItems: "center",
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    ...(Platform.OS === "web" ? ({ boxShadow: "none" } as unknown as ViewStyle) : null),
  },
  usersStretchShellPortal: {
    position: "absolute",
    zIndex: 10,
  },
  usersStretchToggle: {
    width: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    height: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  usersStretchIconCircle: {
    width: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    height: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    borderRadius: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE / 2,
    borderWidth: HOME_CATALOG_HEADER_CIRCLE_BUTTON_BORDER_WIDTH,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.action,
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    ...(Platform.OS === "web" ? ({ boxShadow: "none" } as unknown as ViewStyle) : null),
  },
  usersStretchItems: {
    width: "100%",
    alignItems: "center",
    marginTop: HOME_CATALOG_HEADER_USERS_STRETCH_TOGGLE_GAP,
    gap: HOME_CATALOG_HEADER_USERS_STRETCH_ITEM_GAP,
    paddingBottom: HOME_CATALOG_HEADER_USERS_STRETCH_BOTTOM_PADDING,
  },
  usersStretchItem: {
    width: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    height: HOME_CATALOG_HEADER_CIRCLE_BUTTON_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  usersStretchItemActive: {
    opacity: 1,
  },
}));
