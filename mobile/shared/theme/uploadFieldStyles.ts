import { Platform, StyleSheet } from "react-native";

import {
  ADD_TO_CART_BUTTON_LAYOUT as CART_BTN,
  ADD_TO_CART_STEPPER_LAYOUT as CART_STEPPER,
} from "@/entities/product/lib/addToCartButtonLayout";
import { PRODUCT_CARD_MOBILE_CATALOG_LAYOUT } from "@/entities/product/lib/productCardMobileCatalogLayout";
import { PRODUCT_DETAIL_OUT_OF_STOCK_BUTTON_LAYOUT as OOS_BTN } from "@/entities/product/lib/productDetailOutOfStockButtonLayout";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";
import { semanticColors } from "@/shared/theme/semanticColors";

export const PRODUCT_PHOTO_GRID_COLUMNS = 3;
export const PRODUCT_PHOTO_GRID_GAP = 8;

export const useMediaUploadFieldStyles = createThemedStyles((theme) => ({
  /** web `.image-url-field` */
  wrap: {
    gap: 5.6,
    width: "100%",
    minWidth: 0,
  },
  label: {
    fontSize: 14.08,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  previewWrap: {
    width: "100%",
    alignItems: "center",
  },
  preview: {
    width: "100%",
    maxWidth: 280,
    height: 160,
    borderRadius: 10,
    backgroundColor: theme.colors.surfaceMuted,
  },
  /** web `.image-url-field__row` */
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
    width: "100%",
    minWidth: 0,
  },
  /** web `.advertising-page__input` / image-url input */
  input: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    borderRadius: 14,
    paddingHorizontal: 10.4,
    paddingVertical: 8,
    fontSize: 15,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
  },
  /** web `.image-url-field__upload-btn` — soft, not solid primary */
  button: {
    flexShrink: 0,
    alignSelf: "stretch",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.actionSoft,
    backgroundColor: theme.colors.actionSoft,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.actionHover,
  },
  dangerButton: {
    alignSelf: "flex-start",
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.danger,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: "center",
  },
  dangerButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.onContrast,
  },
  fieldHint: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textMuted,
  },
  error: {
    color: theme.colors.danger,
    fontSize: 13,
  },
}));

export const useProductPhotoGridStyles = createThemedStyles((theme) => ({
  wrap: {
    gap: theme.spacing[2],
  },
  widthProbe: {
    width: "100%",
    height: 0,
    overflow: "hidden",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: PRODUCT_PHOTO_GRID_GAP,
  },
  tile: {
    borderRadius: theme.radius.sm,
    overflow: "hidden",
    backgroundColor: theme.colors.surfaceMuted,
    flexShrink: 0,
  },
  tileImage: {
    width: "100%",
    height: "100%",
  },
  coverBadge: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: 3,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  coverBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    // Тёмный оверлей: onContrast в dark = тёмный, белый всегда читается.
    color: "#ffffff",
  },
  removeBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  removeBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 14,
    color: "#ffffff",
  },
  uploadingTile: {
    alignItems: "center",
    justifyContent: "center",
  },
  addTile: {
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.actionBorder,
    backgroundColor: theme.colors.actionSoft,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    flexShrink: 0,
  },
  addTilePressed: {
    backgroundColor: theme.colors.actionSurface,
    borderColor: theme.colors.action,
  },
  addTileDisabled: {
    opacity: 0.5,
  },
  addTileLabel: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "600",
    textAlign: "center",
    color: theme.colors.action,
  },
  counter: {
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary,
  },
  error: {
    fontSize: 13,
    color: theme.colors.danger,
  },
}));

/** Совпадает с --iz-color-warning-amber в designTokens.css */
export const PRODUCT_DETAIL_DOCK_WARNING_AMBER = semanticColors.warning;

/** Паритет web dock CTA `border-radius: 1.25rem` (squircle). */
export const PRODUCT_DETAIL_DOCK_CTA_BORDER_RADIUS = 20;

export const useAddToCartButtonStyles = createThemedStyles((theme) => ({
  addButtonPressable: {
    marginTop: 0,
    width: "100%",
  },
  addButton: {
    width: "100%",
    paddingVertical: CART_BTN.paddingVertical,
    paddingHorizontal: CART_BTN.paddingHorizontal,
    borderWidth: CART_BTN.borderWidth,
    borderColor: theme.colors.action,
    borderRadius: CART_BTN.borderRadius,
    backgroundColor: theme.colors.action,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  addButtonText: {
    color: theme.colors.onContrast,
    fontWeight: CART_BTN.fontWeight,
    fontSize: CART_BTN.fontSize,
  },
  detailDockPressable: {
    width: "100%",
  },
  detailDockAddButton: {
    marginTop: 0,
    width: "100%",
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.action,
    borderRadius: 20,
    backgroundColor: theme.colors.action,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  detailDockGoToCartButton: {
    marginTop: 0,
    width: "100%",
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.success,
    borderRadius: 20,
    backgroundColor: theme.colors.success,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  detailDockAddButtonText: {
    /* Silver/action fill: onContrast тёмный в dark — читается на белой кнопке. */
    color: theme.colors.onContrast,
    fontWeight: "600",
    fontSize: 16.3,
  },
  detailDockGoToCartButtonText: {
    /* Success/green fill — белый текст. */
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 16.3,
  },
  detailOutOfStockButton: {
    marginTop: 0,
    width: "100%",
    minHeight: OOS_BTN.minHeight,
    paddingVertical: OOS_BTN.paddingVertical,
    paddingHorizontal: OOS_BTN.paddingHorizontal,
    borderWidth: OOS_BTN.borderWidth,
    borderColor: theme.colors.border,
    borderRadius: OOS_BTN.borderRadius,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  detailOutOfStockButtonText: {
    color: theme.colors.textMuted,
    fontWeight: OOS_BTN.fontWeight,
    fontSize: OOS_BTN.fontSize,
  },
  /** Dock: высота/паддинг как `detailDockAddButton`, muted fill. */
  detailDockOutOfStockButton: {
    marginTop: 0,
    width: "100%",
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  detailDockOutOfStockButtonText: {
    color: theme.colors.textMuted,
    fontWeight: "600",
    fontSize: 16.3,
  },
  teaserBlockedButton: {
    flexShrink: 0,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  teaserBlockedButtonText: {
    color: theme.colors.textMuted,
    fontWeight: "700",
    fontSize: 13,
  },
  detailDockLoginButton: {
    marginTop: 0,
    width: "100%",
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.action,
    borderRadius: 20,
    backgroundColor: theme.colors.action,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  detailDockLoginButtonText: {
    color: theme.colors.onContrast,
    fontWeight: "600",
    fontSize: 16.3,
  },
  detailDockStepper: {
    marginTop: 0,
    width: "100%",
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.actionSurface,
  },
  detailDockStepButton: {
    width: 28,
    height: 28,
    borderRadius: 5.6,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  detailDockStepButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.action,
    lineHeight: 18,
  },
  detailDockQuantity: {
    fontSize: 15.2,
    fontWeight: "600",
    minWidth: 22,
    textAlign: "center",
    color: theme.colors.text,
  },
  loginButtonPressable: {
    marginTop: 0,
    width: "100%",
  },
  loginButton: {
    width: "100%",
    paddingVertical: CART_BTN.paddingVertical,
    paddingHorizontal: CART_BTN.paddingHorizontal,
    borderWidth: CART_BTN.borderWidth,
    borderColor: theme.colors.action,
    borderRadius: CART_BTN.borderRadius,
    backgroundColor: theme.colors.action,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  loginButtonText: {
    color: theme.colors.onContrast,
    fontWeight: CART_BTN.fontWeight,
    fontSize: CART_BTN.fontSize,
  },
  stepButton: {
    width: CART_STEPPER.stepButtonSize,
    height: CART_STEPPER.stepButtonSize,
    borderRadius: CART_STEPPER.stepButtonRadius,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  stepButtonText: {
    fontSize: CART_STEPPER.stepButtonFontSize,
    fontWeight: "700",
    color: theme.colors.action,
    lineHeight: CART_STEPPER.stepButtonFontSize,
  },
  quantity: {
    fontSize: CART_STEPPER.quantityFontSize,
    fontWeight: "600",
    minWidth: CART_STEPPER.quantityMinWidth,
    textAlign: "center",
    color: theme.colors.text,
  },
  stepper: {
    marginTop: 0,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: CART_STEPPER.gap,
    paddingVertical: CART_STEPPER.paddingVertical,
    paddingHorizontal: CART_STEPPER.paddingHorizontal,
    borderWidth: CART_STEPPER.borderWidth,
    borderColor: theme.colors.action,
    borderRadius: CART_STEPPER.borderRadius,
    backgroundColor: theme.colors.actionSoft,
    ...(Platform.OS === "ios" ? { borderCurve: "continuous" as const } : null),
  },
  /**
   * Карточка главного экрана — web `ProductCardMobileCatalog.css`: кнопка и
   * степпер 2.15rem, padding 0.35rem 0.65rem, шрифт 0.78rem.
   */
  cardButton: {
    height: PRODUCT_CARD_MOBILE_CATALOG_LAYOUT.actionHeight,
    paddingVertical: 5.6,
    paddingHorizontal: 10.4,
  },
  cardButtonText: {
    fontSize: 12.48,
  },
  /** Паритет web `.add-to-cart--in-cart` на карточке главной. */
  cardGoToCartButton: {
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.success,
  },
  cardGoToCartButtonText: {
    color: "#ffffff",
    fontSize: 12.48,
    fontWeight: CART_BTN.fontWeight,
  },
  cardStepper: {
    height: PRODUCT_CARD_MOBILE_CATALOG_LAYOUT.actionHeight,
    paddingVertical: 0,
  },
  cardBlockedButton: {
    minHeight: 0,
    height: PRODUCT_CARD_MOBILE_CATALOG_LAYOUT.actionHeight,
    paddingVertical: 5.6,
    paddingHorizontal: 10.4,
  },
  /**
   * Баннер в ленте — web `ProductCardBannerLayout.css` `.product-card__banner-actions`:
   * кнопка по ширине надписи, слева, цвет акцента баннера, у «В корзину» тележка.
   */
  bannerPressable: {
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  bannerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7.2,
    paddingVertical: 8.8,
    paddingHorizontal: 13.6,
    borderWidth: 1,
    borderColor: theme.colors.danger,
    borderRadius: 10.5,
    backgroundColor: theme.colors.danger,
  },
  bannerButtonText: {
    /* danger fill: onContrast в dark тёмный. */
    color: "#ffffff",
    fontSize: 14.72,
    fontWeight: "600",
    lineHeight: 17.7,
  },
  /** Паритет web `.add-to-cart--in-cart` на баннере ленты. */
  bannerGoToCartButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7.2,
    paddingVertical: 8.8,
    paddingHorizontal: 13.6,
    borderWidth: 1,
    borderColor: theme.colors.success,
    borderRadius: 10.5,
    backgroundColor: theme.colors.success,
  },
  bannerGoToCartButtonText: {
    color: "#ffffff",
    fontSize: 14.72,
    fontWeight: "600",
    lineHeight: 17.7,
  },
  bannerStepper: {
    alignSelf: "flex-start",
    width: "auto",
    paddingVertical: 6.4,
    paddingHorizontal: 8.8,
    borderColor: theme.colors.danger,
    borderRadius: 10.5,
    backgroundColor: theme.colors.surface,
  },
  bannerStepButtonText: {
    color: theme.colors.danger,
  },
  bannerBlockedButton: {
    alignSelf: "flex-start",
    width: "auto",
    minHeight: 0,
    paddingVertical: 8.8,
    paddingHorizontal: 13.6,
    borderRadius: 10.5,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
}));

export const useProfileAvatarUploadStyles = createThemedStyles((theme) => ({
  wrap: {
    marginTop: theme.spacing[2],
    alignItems: "center",
  },
  label: {
    alignSelf: "flex-start",
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  avatarWrap: {
    marginTop: theme.spacing[3],
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: "hidden",
    backgroundColor: theme.colors.surfaceMuted,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  /** web `.profile-avatar-upload__button`: surface + border-strong. */
  button: {
    marginTop: theme.spacing[3],
    paddingVertical: 10,
    paddingHorizontal: theme.spacing[4],
    borderRadius: theme.radius.button,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    backgroundColor: theme.colors.surface,
    minWidth: 160,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
  },
  hint: {
    marginTop: theme.spacing[2],
    fontSize: 12,
    color: theme.colors.textMuted,
    textAlign: "center",
  },
  error: {
    marginTop: theme.spacing[2],
    fontSize: 13,
    color: theme.colors.danger,
    textAlign: "center",
  },
}));
