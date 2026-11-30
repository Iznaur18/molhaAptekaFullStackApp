import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import {
  PRODUCT_DELIVERY_CARRIER_GITORG,
  PRODUCT_DELIVERY_CARRIER_LOBO,
} from "@molha/api-contract";

import { CHECKOUT_FORM_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import {
  Bike,
  Store,
  Truck,
  type LucideIcon,
} from "@/shared/ui/productDetailsLucideIcons";

/** Паритет web `gitorg-courier`. */
const COURIER_OPTION_ID = "gitorg-courier";
/** Карточка «своей доставки» продавца. */
const SELLER_CARD_ID = "seller";

export type CheckoutCarrierOption = {
  /** Id службы из контракта (`SHIPPING_PROVIDER_*`). */
  id: string;
  label: string;
};

export type CheckoutCourierDeliveryMode = "courier" | "seller" | "mixed" | null;

type CheckoutShippingProviderPickerProps = {
  disabled?: boolean;
  /**
   * Кто везёт отмеченные товары: курьеры Gitorg / продавец / смесь.
   * Паритет web `courierDelivery`.
   */
  courierDelivery?: CheckoutCourierDeliveryMode;
  /** Служба с товара (Gitorg / ЛОБО) — паритет web `productCarrier`. */
  productCarrier?: string | null;
  /** Продавец везёт сам (или это слот «своей» доставки отправления). */
  sellerDeliveryAvailable?: boolean;
  /** Службы, по которым продавец подключил договор и включил доставку. */
  carriers?: readonly CheckoutCarrierOption[];
  /** Выбранная внешняя служба; `null` — своя доставка / курьеры Gitorg. */
  selectedCarrier?: string | null;
  onSelectCarrier?: (carrier: string | null) => void;
};

type PickerCard = {
  id: string;
  label: string;
  selected: boolean;
  selectable: boolean;
  locked?: boolean;
  soon?: boolean;
};

type SingleBadge = {
  Icon: LucideIcon;
  caption: string;
  name: string;
  sentence: string;
};

const rankCard = (card: PickerCard) => (card.selected || card.selectable ? 1 : 0);

const resolveSingleServiceBadge = (card: PickerCard | undefined): SingleBadge => {
  if (card?.id === COURIER_OPTION_ID) {
    return {
      Icon: Bike,
      caption: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_BADGE_CAPTION_PLURAL,
      name: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_BADGE_COURIER,
      sentence: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_SINGLE_COURIER,
    };
  }
  if (card?.id === SELLER_CARD_ID) {
    return {
      Icon: Store,
      caption: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_BADGE_CAPTION,
      name: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_BADGE_SELLER,
      sentence: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_SINGLE_SELLER,
    };
  }
  const label = card?.label ?? "";
  return {
    Icon: Truck,
    caption: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_BADGE_CAPTION,
    name: label,
    sentence: `${CHECKOUT_FORM_UI.SHIPPING_PROVIDER_BADGE_CAPTION} ${label}`.trim(),
  };
};

/**
 * Службы доставки в оформлении — паритет web `CheckoutShippingProviderPicker`.
 *
 * Gitorg на товаре → карточка `gitorg-courier` (не «Продавцом»). Одна служба —
 * плашка Bike / Store; несколько — чипы с selected / selectable / static.
 */
export const CheckoutShippingProviderPicker = ({
  disabled = false,
  courierDelivery = null,
  productCarrier = null,
  sellerDeliveryAvailable = true,
  carriers = [],
  selectedCarrier = null,
  onSelectCarrier,
}: CheckoutShippingProviderPickerProps) => {
  const theme = useAppTheme();

  const productCarrierFixed = productCarrier === PRODUCT_DELIVERY_CARRIER_LOBO;
  const productCarrierIsGitorg = productCarrier === PRODUCT_DELIVERY_CARRIER_GITORG;
  const isCourierSelected =
    productCarrierIsGitorg ||
    (!productCarrierFixed &&
      (courierDelivery === "courier" || courierDelivery === "mixed"));
  const isSellerSelected =
    !productCarrierIsGitorg &&
    !productCarrierFixed &&
    (courierDelivery === "seller" || courierDelivery === "mixed");

  const carrierIds = new Set(carriers.map((card) => card.id));
  const ownDeliverySelected = selectedCarrier == null;
  // Переключаться есть смысл, только когда у продавца больше одной службы.
  const serviceCount = carriers.length + (sellerDeliveryAvailable ? 1 : 0);
  const canSwitch = serviceCount > 1 && typeof onSelectCarrier === "function";

  const loboLabel = CHECKOUT_FORM_UI.SHIPPING_PROVIDER_LOBO;
  const sellerLabel = productCarrierFixed
    ? loboLabel
    : CHECKOUT_FORM_UI.SHIPPING_PROVIDER_SELLER;

  const cards: PickerCard[] = [
    {
      id: COURIER_OPTION_ID,
      label: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_COURIER,
      selected: ownDeliverySelected && isCourierSelected,
      locked: false,
      selectable: canSwitch && isCourierSelected,
    },
    {
      id: SELLER_CARD_ID,
      label: sellerLabel,
      selected: productCarrierFixed
        ? ownDeliverySelected
        : ownDeliverySelected && isSellerSelected,
      locked: false,
      selectable: productCarrierFixed ? canSwitch : canSwitch && isSellerSelected,
    },
    ...carriers.map((card) => ({
      id: card.id,
      label: card.label,
      selected: selectedCarrier === card.id,
      locked: false,
      selectable: canSwitch,
    })),
  ]
    // Скрываем неактивные «пустые» слоты: курьер без Gitorg/courierDelivery и
    // продавец, когда своей доставки нет и это не ЛОБО.
    .filter((card) => {
      if (card.id === COURIER_OPTION_ID) {
        return isCourierSelected || card.selected;
      }
      if (card.id === SELLER_CARD_ID) {
        // Gitorg = слот COURIER, карточку «Продавцом» не дублируем.
        // mixed — обе «свои» службы видны.
        if (productCarrierIsGitorg) {
          return false;
        }
        if (isCourierSelected && !isSellerSelected) {
          return false;
        }
        return sellerDeliveryAvailable || productCarrierFixed;
      }
      return true;
    })
    .sort((a, b) => rankCard(b) - rankCard(a));

  const selectedCards = cards.filter((card) => card.selected);
  const singleService = !canSwitch && selectedCards.length === 1;
  /**
   * Gitorg на товаре + своя доставка: плашка Bike (как web без Яндекса),
   * даже если у продавца есть Яндекс — альтернативы чипами под плашкой.
   */
  const gitorgOwnSelected =
    productCarrierIsGitorg && ownDeliverySelected && isCourierSelected;

  if (cards.length === 0) {
    return null;
  }

  const renderBadge = (card: PickerCard | undefined) => {
    const badge = resolveSingleServiceBadge(card);
    const Icon = badge.Icon;
    return (
      <View
        style={[
          styles.single,
          {
            borderColor: `${theme.colors.action}47`,
            backgroundColor: theme.colors.surface,
          },
        ]}
        accessibilityRole="text"
        accessibilityLabel={badge.sentence}
      >
        <View
          style={[styles.singleIcon, { backgroundColor: theme.colors.action }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Icon size={20} color={theme.colors.onContrast} strokeWidth={2.1} />
        </View>
        <View style={styles.singleText}>
          <Text style={[styles.singleCaption, { color: theme.colors.textMuted }]}>
            {badge.caption}
          </Text>
          <Text
            style={[styles.singleName, { color: theme.colors.text }]}
            numberOfLines={1}
          >
            {badge.name}
          </Text>
        </View>
      </View>
    );
  };

  const renderCarrierChips = (chipCards: PickerCard[], { withLegend = true } = {}) => {
    if (chipCards.length === 0) {
      return null;
    }
    return (
      <View style={styles.root}>
        {withLegend ? (
          <Text style={[styles.legend, { color: theme.colors.textSecondary }]}>
            {CHECKOUT_FORM_UI.LABEL_SHIPPING_PROVIDER}
          </Text>
        ) : null}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.wrap}
          accessibilityRole="radiogroup"
        >
          {chipCards.map((card) => {
            const isSelected = card.selected;
            const isSelectable = card.selectable && !disabled;
            const isStatic = !isSelected && !card.selectable;

            return (
              <Pressable
                key={card.id}
                disabled={!isSelectable}
                onPress={() =>
                  onSelectCarrier?.(carrierIds.has(card.id) ? card.id : null)
                }
                accessibilityRole="radio"
                accessibilityState={{
                  checked: isSelected,
                  disabled: !card.selectable || disabled,
                }}
                accessibilityLabel={card.label}
                style={[
                  styles.card,
                  isSelected
                    ? {
                        borderColor: theme.colors.action,
                        backgroundColor: theme.colors.action,
                      }
                    : isSelectable
                      ? {
                          borderColor: theme.colors.action,
                          backgroundColor: theme.colors.surface,
                        }
                      : {
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                          opacity: isStatic ? 0.72 : 1,
                        },
                ]}
              >
                <Text
                  style={[
                    styles.cardLabel,
                    {
                      color: isSelected
                        ? theme.colors.onContrast
                        : isSelectable
                          ? theme.colors.action
                          : theme.colors.textMuted,
                    },
                  ]}
                >
                  {card.label}
                  {card.soon ? `\n${CHECKOUT_FORM_UI.SHIPPING_PROVIDER_SOON}` : ""}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  if (singleService) {
    return renderBadge(selectedCards[0]);
  }

  // Gitorg выбран: плашка как на web + чипы только внешних служб (вернуться
  // на Gitorg — сбросить carrier через выбор… нет слота. Добавляем невидимый
  // путь: чип «Курьеры Gitorg» среди альтернатив не нужен — badge уже он.
  // Чтобы уйти на Яндекс и вернуться: в режиме не-gitorgOwn показываем полный ряд.
  if (gitorgOwnSelected) {
    const alternateCards = cards
      .filter((card) => carrierIds.has(card.id))
      .map((card) => ({ ...card, selectable: true }));
    if (alternateCards.length === 0) {
      return renderBadge({
        id: COURIER_OPTION_ID,
        label: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_COURIER,
        selected: true,
        selectable: false,
      });
    }
    return (
      <View style={styles.gitorgStack}>
        {renderBadge({
          id: COURIER_OPTION_ID,
          label: CHECKOUT_FORM_UI.SHIPPING_PROVIDER_COURIER,
          selected: true,
          selectable: false,
        })}
        {renderCarrierChips(alternateCards, { withLegend: false })}
      </View>
    );
  }

  return renderCarrierChips(cards) ?? null;
};

const styles = StyleSheet.create({
  gitorgStack: {
    gap: 12,
    marginTop: 4,
  },
  root: {
    gap: 10,
    marginTop: 4,
  },
  legend: {
    fontSize: 14,
    fontWeight: "600",
  },
  wrap: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 4,
  },
  card: {
    minWidth: 136,
    maxWidth: 184,
    minHeight: 44,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  cardLabel: {
    fontSize: 13,
    lineHeight: 16.25,
    fontWeight: "600",
    textAlign: "center",
  },
  /** Паритет web `.checkout-shipping-provider-picker__single`. */
  single: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    width: "100%",
    marginTop: 4,
    paddingTop: 10,
    paddingBottom: 10,
    paddingLeft: 10,
    paddingRight: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  singleIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  singleText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  singleCaption: {
    fontSize: 12,
    lineHeight: 14.4,
    fontWeight: "600",
    letterSpacing: 0.24,
  },
  singleName: {
    fontSize: 16.8,
    lineHeight: 20.16,
    fontWeight: "800",
  },
});
