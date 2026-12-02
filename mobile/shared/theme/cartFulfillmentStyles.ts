import { StyleSheet } from "react-native";

import { createThemedStyles } from "@/shared/theme/createThemedStyles";

export const useCartFulfillmentSectionStyles = createThemedStyles((theme, layout) => ({
  section: {
    marginBottom: 16,
  },
  header: {
    gap: 6,
    marginHorizontal: 12,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: theme.typography.font4xl,
    fontWeight: "800",
    letterSpacing: -0.7,
    lineHeight: 26,
    /* Web dark: ink → text (ink в dark = canvas). */
    color: layout.isDim ? theme.colors.text : theme.colors.ink,
    paddingLeft: 12,
    borderLeftWidth: 3.5,
    borderLeftColor: theme.colors.action,
  },
  // Web: `.cart-seller-row__note` — предупреждение о разных службах.
  note: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    borderRadius: 10,
    backgroundColor: theme.colors.warningSurface,
    color: theme.colors.text,
    fontSize: theme.typography.fontSm,
    lineHeight: 17.5,
    overflow: "hidden",
  },
  /** web `--cart-fulfillment-card-gap: 6px` + `.cart-fulfillment__dock` pad/r. */
  dock: {
    gap: 10,
    marginHorizontal: 12,
    marginTop: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    borderColor: `${theme.colors.ink}14`,
    backgroundColor: theme.colors.surfaceElevated,
  },
  dockTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  totalBlock: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    width: "100%",
    minHeight: 20,
  },
  totalLabel: {
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leading2xs,
    color: theme.colors.textMuted,
  },
  payableLabel: {
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leading2xs,
    fontWeight: theme.typography.fontWeightBold,
    /* Web dark: ink → text. */
    color: layout.isDim ? theme.colors.text : theme.colors.ink,
  },
  discountLabel: {
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leading2xs,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.textMuted,
  },
  discountValue: {
    flexShrink: 0,
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leading2xs,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.danger,
    textAlign: "right",
  },
  listPrice: {
    flexShrink: 0,
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leading2xs,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.text,
    textAlign: "right",
  },
  deliveryFeeValue: {
    flex: 1,
    minWidth: 0,
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leading2xs,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.success,
    textAlign: "right",
  },
  totalValue: {
    flexShrink: 0,
    fontSize: theme.typography.font4xl,
    fontWeight: "800",
    letterSpacing: -0.3,
    /* Web dark: ink → text. */
    color: layout.isDim ? theme.colors.text : theme.colors.ink,
    textAlign: "right",
  },
  itemsCount: {
    flexShrink: 0,
    fontSize: theme.typography.fontSm,
    lineHeight: theme.typography.leading2xs,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.textSecondary,
  },
  checkoutHint: {
    fontSize: theme.typography.fontSm,
    color: theme.colors.danger,
    textAlign: "center",
  },
  checkoutSuccess: {
    fontSize: theme.typography.fontSm,
    color: theme.colors.success,
    textAlign: "center",
  },
  checkoutButton: {
    marginTop: 4,
  },
  /**
   * Список товаров в отправлении — web
   * `.cart-fulfillment .cart-page__list { gap: 6px }` + line mb 0.
   */
  lines: {
    gap: 6,
  },
  /**
   * Форма оформления под товарами. Шаг 6px даёт первая method-card
   * (`marginTop: 6`), как web `.cart-fulfillment__method-card`.
   */
  checkoutForm: {
    marginTop: 0,
  },
  /**
   * Legacy flat fields (sheet / non-card). Cart path Г uses
   * `fulfillmentCardsLayout` shells in `formChromeStyles` instead.
   */
  checkoutFormFields: {
    marginHorizontal: 12,
    gap: 6,
  },
  checkoutLegal: {
    fontSize: theme.typography.fontXs,
    lineHeight: theme.typography.leading2xs,
    textAlign: "center",
    color: theme.colors.textMuted,
  },
  checkoutLegalLink: {
    color: theme.colors.link,
    textDecorationLine: "underline",
  },
  /** web `.cart-page__back-to-sellers` — gap 4, padY 6, fs 0.9rem. */
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    marginHorizontal: 12,
    marginBottom: 10,
    paddingVertical: 6,
  },
  backText: {
    fontSize: 14.4,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },

  /** web `.cart-fulfillment__fee` — сумма курьеру Gitorg. */
  courierFee: {
    gap: 10,
    marginHorizontal: 12,
    marginTop: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    borderColor: `${theme.colors.ink}14`,
    backgroundColor: theme.colors.surfaceElevated,
  },
  courierFeeRow: {
    // Как web @media (max-width: 480px): колонка — степпер на всю ширину.
    flexDirection: "column",
    alignItems: "stretch",
    gap: 12,
  },
  courierFeeCopy: {
    gap: 4,
    minWidth: 0,
    flexShrink: 1,
  },
  courierFeeLabel: {
    fontSize: 15,
    fontWeight: theme.typography.fontWeightBold,
    letterSpacing: -0.2,
    color: theme.colors.text,
  },
  courierFeeHint: {
    fontSize: 12.5,
    lineHeight: 17,
    color: theme.colors.textMuted,
  },
  courierFeeControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    padding: 4,
    borderRadius: 999,
    backgroundColor: `${theme.colors.ink}0D`,
  },
  courierFeeBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: theme.colors.surface,
  },
  courierFeeBtnDisabled: {
    opacity: 0.35,
  },
  courierFeeBtnText: {
    fontSize: 24,
    fontWeight: theme.typography.fontWeightBold,
    lineHeight: 28,
    color: theme.colors.text,
  },
  courierFeeValue: {
    flex: 1,
    minWidth: 76,
    paddingHorizontal: 6,
    fontSize: 16.8,
    fontWeight: "800",
    letterSpacing: -0.2,
    textAlign: "center",
    color: theme.colors.text,
  },
  courierFeePresets: {
    flexDirection: "row",
    flexWrap: "nowrap",
    gap: 6,
  },
  courierFeePreset: {
    flex: 1,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
  },
  courierFeePresetActive: {
    borderColor: theme.colors.action,
    backgroundColor: `${theme.colors.action}14`,
  },
  courierFeePresetText: {
    fontSize: 14,
    fontWeight: theme.typography.fontWeightBold,
    color: theme.colors.text,
  },
  courierFeePresetTextActive: {
    color: theme.colors.action,
  },
}));

/** Паритет с web `CartSellerList.css`: продавцы блоками (аватар + ник). */
/**
 * Паритет web `CartSellerList.css` `@media (max-width: 480px)`: на узком экране
 * кнопка с суммой уходит под имя продавца на всю ширину — иначе имя режется
 * до трёх-четырёх букв.
 */
export const CART_SELLER_ROW_STACK_MAX_WIDTH = 480;

export const useCartSellerListStyles = createThemedStyles((theme) => ({
  list: {
    gap: 8,
    marginHorizontal: 12,
    marginBottom: 16,
  },
  row: {
    gap: 10,
    paddingTop: 10,
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  /**
   * Узкий экран: колонка вместо flexWrap.
   * Wrap + width:100% на native не растягивает высоту top → кнопка
   * наезжает на thumbs (Expo Go).
   */
  topStacked: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  main: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
    padding: 2,
  },
  /**
   * Не `flex: 0` — это flexBasis:0, высота main в колонке схлопывается,
   * контент рисуется поверх checkout (Expo Web / RN).
   */
  mainStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    width: "100%",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    flexShrink: 0,
  },
  body: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  name: {
    fontSize: theme.typography.fontLg,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
  meta: {
    fontSize: theme.typography.fontBase,
    lineHeight: 18,
    color: theme.colors.textMuted,
  },
  checkout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexShrink: 0,
    gap: 12,
    minHeight: 40,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: theme.colors.accent,
    overflow: "visible",
  },
  checkoutStacked: {
    alignSelf: "stretch",
    width: "100%",
  },
  checkoutPrice: {
    fontSize: theme.typography.fontBase,
    lineHeight: 20,
    fontWeight: theme.typography.fontWeightBold,
    /* Accent-кнопка: web `color: #fff`; onContrast в dark тёмный. */
    color: "#ffffff",
    fontVariant: ["tabular-nums"],
  },
  checkoutLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    flexShrink: 0,
  },
  checkoutLabelText: {
    fontSize: theme.typography.fontBase,
    lineHeight: 20,
    fontWeight: theme.typography.fontWeightBold,
    color: "#ffffff",
  },
  thumbs: {
    borderWidth: 1,
    borderColor: `${theme.colors.ink}1A`,
    borderRadius: 12,
    backgroundColor: `${theme.colors.ink}06`,
    overflow: "hidden",
  },
  thumbsContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
  },
  thumbWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    overflow: "hidden",
    flexShrink: 0,
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  // Web: `.cart-seller-row__note` — предупреждение о разных службах.
  note: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: theme.colors.warning,
    borderRadius: 10,
    backgroundColor: theme.colors.warningSurface,
    color: theme.colors.text,
    fontSize: theme.typography.fontSm,
    lineHeight: 17.5,
    overflow: "hidden",
  },
  /** web `.cart-page__back-to-sellers` — на списке продавцов / внутри продавца. */
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    marginHorizontal: 12,
    marginBottom: 10,
    paddingVertical: 6,
  },
  backText: {
    fontSize: 14.4,
    fontWeight: theme.typography.fontWeightSemibold,
    color: theme.colors.text,
  },
}));
