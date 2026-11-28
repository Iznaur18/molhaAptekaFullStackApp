import {
  PRODUCT_DELIVERY_CARRIER_LABEL_RU,
  PRODUCT_FULFILLMENT_SOURCE_CUSTOM,
  PRODUCT_FULFILLMENT_SOURCE_PROFILE,
} from "@molha/api-contract";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import type { SellerCommerceDefaults } from "@/entities/seller-commerce-defaults/api/sellerCommerceDefaultsApi";
import { PRODUCT_FULFILLMENT_SOURCE_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";

type ProductFulfillmentSourceSwitchProps = {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  defaults?: SellerCommerceDefaults | null;
  /** Объявление без корзины: из профиля берётся только адрес. */
  addressOnly?: boolean;
};

/**
 * Выбор: товар следует настройкам профиля или живёт своими.
 * Паритет web `ProductFulfillmentSourceSwitch`.
 */
export const ProductFulfillmentSourceSwitch = ({
  value,
  onChange,
  disabled = false,
  defaults = null,
  addressOnly = false,
}: ProductFulfillmentSourceSwitchProps) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const router = useRouter();
  const configured = defaults?.fulfillmentConfigured === true;
  const isProfile = value === PRODUCT_FULFILLMENT_SOURCE_PROFILE;

  return (
    <View style={styles.root}>
      <Text style={[styles.legend, { color: theme.colors.text }]}>
        {addressOnly
          ? PRODUCT_FULFILLMENT_SOURCE_UI.LEGEND_ADDRESS_ONLY
          : PRODUCT_FULFILLMENT_SOURCE_UI.LEGEND}
      </Text>

      <View style={styles.options} accessibilityRole="radiogroup">
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: isProfile, disabled: disabled || !configured }}
          disabled={disabled || !configured}
          onPress={() => onChange(PRODUCT_FULFILLMENT_SOURCE_PROFILE)}
          style={({ pressed }) => [
            styles.option,
            {
              borderColor: isProfile ? theme.colors.action : theme.colors.border,
              backgroundColor: isProfile
                ? theme.colors.actionSoft
                : theme.colors.surface,
            },
            pressed && !disabled && configured && styles.optionPressed,
            (disabled || !configured) && styles.optionDisabled,
          ]}
        >
          <Text
            style={[
              styles.optionText,
              { color: isProfile ? theme.colors.action : theme.colors.text },
            ]}
          >
            {PRODUCT_FULFILLMENT_SOURCE_UI.OPTION_PROFILE}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: !isProfile, disabled }}
          disabled={disabled}
          onPress={() => onChange(PRODUCT_FULFILLMENT_SOURCE_CUSTOM)}
          style={({ pressed }) => [
            styles.option,
            {
              borderColor: !isProfile ? theme.colors.action : theme.colors.border,
              backgroundColor: !isProfile
                ? theme.colors.actionSoft
                : theme.colors.surface,
            },
            pressed && !disabled && styles.optionPressed,
            disabled && styles.optionDisabled,
          ]}
        >
          <Text
            style={[
              styles.optionText,
              { color: !isProfile ? theme.colors.action : theme.colors.text },
            ]}
          >
            {PRODUCT_FULFILLMENT_SOURCE_UI.OPTION_CUSTOM}
          </Text>
        </Pressable>
      </View>

      {!configured ? (
        <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
          {PRODUCT_FULFILLMENT_SOURCE_UI.PROFILE_MISSING}{" "}
          <Text
            style={{ color: theme.colors.link }}
            onPress={() => router.push("/hub/delivery-payment" as never)}
            accessibilityRole="link"
          >
            {PRODUCT_FULFILLMENT_SOURCE_UI.PROFILE_LINK}
          </Text>
        </Text>
      ) : (
        <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
          {isProfile
            ? addressOnly
              ? PRODUCT_FULFILLMENT_SOURCE_UI.PROFILE_HINT_ADDRESS_ONLY
              : PRODUCT_FULFILLMENT_SOURCE_UI.PROFILE_HINT
            : PRODUCT_FULFILLMENT_SOURCE_UI.CUSTOM_HINT}
        </Text>
      )}

      {isProfile && configured ? (
        <View
          style={[
            styles.summary,
            {
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surfaceMuted,
            },
          ]}
        >
          {(defaults.pickupLocations ?? []).map((point) => (
            <Text
              key={point.id ?? point.address}
              style={[styles.summaryLine, { color: theme.colors.text }]}
            >
              {point.address}
            </Text>
          ))}
          {addressOnly ? null : (
            <Text style={[styles.summaryMeta, { color: theme.colors.textSecondary }]}>
              {defaults.pickupEnabled
                ? PRODUCT_FULFILLMENT_SOURCE_UI.SUMMARY_PICKUP_ON
                : PRODUCT_FULFILLMENT_SOURCE_UI.SUMMARY_PICKUP_OFF}
              {" · "}
              {defaults.deliveryCarrier
                ? (PRODUCT_DELIVERY_CARRIER_LABEL_RU[
                    defaults.deliveryCarrier as keyof typeof PRODUCT_DELIVERY_CARRIER_LABEL_RU
                  ] ?? defaults.deliveryCarrier)
                : PRODUCT_FULFILLMENT_SOURCE_UI.SUMMARY_NO_DELIVERY}
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
};

const useStyles = createThemedStyles(() => ({
  root: {
    gap: 8,
    marginBottom: 12,
  },
  legend: {
    fontSize: 14,
    fontWeight: "700",
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  option: {
    flexGrow: 1,
    flexBasis: 160,
    minHeight: 42,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  optionPressed: {
    opacity: 0.88,
  },
  optionDisabled: {
    opacity: 0.55,
  },
  optionText: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
  },
  summary: {
    gap: 4,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  summaryLine: {
    fontSize: 13,
    lineHeight: 18,
  },
  summaryMeta: {
    fontSize: 13,
    lineHeight: 18,
  },
}));
