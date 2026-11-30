import { Pressable, StyleSheet, Text, View } from "react-native";

import { CART_PAGE_UI } from "@/shared/config";
import { formatPriceRub } from "@/shared/lib";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";

type CartCourierDeliveryFeeProps = {
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
};

/**
 * Сумма курьеру Gitorg — паритет web `.cart-fulfillment__fee`
 * (степпер ±25 ₽ и пресеты 100/150/200/300).
 */
export const CartCourierDeliveryFee = ({
  value,
  onChange,
  disabled = false,
}: CartCourierDeliveryFeeProps) => {
  const theme = useAppTheme();
  const min = CART_PAGE_UI.COURIER_FEE_MIN_RUB;
  const step = CART_PAGE_UI.COURIER_FEE_STEP_RUB;
  const clamped = Math.max(min, value);

  return (
    <View
      style={[
        styles.fee,
        {
          borderColor: `${theme.colors.ink}14`,
          backgroundColor: theme.colors.surfaceElevated,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            {CART_PAGE_UI.COURIER_FEE_LABEL}
          </Text>
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            {CART_PAGE_UI.COURIER_FEE_HINT}
          </Text>
        </View>
        <View style={[styles.controls, { backgroundColor: `${theme.colors.ink}0D` }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={CART_PAGE_UI.COURIER_FEE_DECREASE}
            disabled={disabled || clamped <= min}
            onPress={() => onChange(clamped - step)}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: theme.colors.surface },
              (disabled || clamped <= min) && styles.btnDisabled,
              pressed && !disabled && clamped > min && { opacity: 0.85 },
            ]}
          >
            <Text style={[styles.btnText, { color: theme.colors.text }]}>−</Text>
          </Pressable>
          <Text style={[styles.value, { color: theme.colors.text }]}>
            {formatPriceRub(clamped)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={CART_PAGE_UI.COURIER_FEE_INCREASE}
            disabled={disabled}
            onPress={() => onChange(clamped + step)}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: theme.colors.surface },
              disabled && styles.btnDisabled,
              pressed && !disabled && { opacity: 0.85 },
            ]}
          >
            <Text style={[styles.btnText, { color: theme.colors.text }]}>+</Text>
          </Pressable>
        </View>
      </View>
      <View
        style={styles.presets}
        accessibilityRole="summary"
        accessibilityLabel={CART_PAGE_UI.COURIER_FEE_PRESETS_ARIA}
      >
        {CART_PAGE_UI.COURIER_FEE_PRESETS_RUB.map((amount) => {
          const active = clamped === amount;
          return (
            <Pressable
              key={amount}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled }}
              disabled={disabled}
              onPress={() => onChange(amount)}
              style={({ pressed }) => [
                styles.preset,
                {
                  borderColor: active ? theme.colors.action : theme.colors.border,
                  backgroundColor: active
                    ? `${theme.colors.action}14`
                    : theme.colors.surface,
                },
                pressed && !disabled && { opacity: 0.9 },
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: active ? theme.colors.action : theme.colors.text },
                ]}
              >
                {formatPriceRub(amount)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fee: {
    gap: 10,
    marginHorizontal: 12,
    marginTop: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
  },
  row: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 12,
  },
  copy: {
    gap: 4,
    minWidth: 0,
    flexShrink: 1,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  hint: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    padding: 4,
    borderRadius: 999,
  },
  btn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  btnDisabled: {
    opacity: 0.35,
  },
  btnText: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 28,
  },
  value: {
    flex: 1,
    minWidth: 76,
    paddingHorizontal: 6,
    fontSize: 16.8,
    fontWeight: "800",
    letterSpacing: -0.2,
    textAlign: "center",
  },
  presets: {
    flexDirection: "row",
    flexWrap: "nowrap",
    gap: 6,
  },
  preset: {
    flex: 1,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderWidth: 1.5,
    borderRadius: 10,
  },
  presetText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
