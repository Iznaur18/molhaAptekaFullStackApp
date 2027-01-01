import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useMemo } from "react";
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WHOLESALE_PRICE_SHEET_LAYOUT as WS } from "@/entities/product/lib/wholesalePriceSheetLayout";
import { useWholesalePriceSheetAnimation } from "@/entities/product/model/useWholesalePriceSheetAnimation";

import { CREATE_PRODUCT_UI } from "@/shared/config";
import { keepDigitsOnly } from "@/shared/lib/rubPriceInput";
import { textInputFocusScrollProps } from "@/shared/lib/scrollTextInputIntoViewOnFocus";
import { useAnimatedKeyboardBottomPaddingStyle } from "@/shared/lib/useAnimatedKeyboardBottomPaddingStyle";
import { useKeyboardBottomInset } from "@/shared/lib/useKeyboardBottomInset";

import { useWholesalePriceSheetStyles } from "@/shared/theme/wholesalePriceSheetStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { CheckboxBox } from "@/shared/ui/AppCheckbox";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

import type { Round } from "./GroupBuy";
type Tier = { qty: string; price: string };
export function GroupBuySettings({
  visible,
  embedded,
  onClose,
  g,
  days,
  setDays,
  tiers,
  setTiers,
  repeat,
  setRepeat,
  busy,
  message,
  submit,
  button,
}: {
  visible: boolean;
  embedded: boolean;
  onClose: () => void;
  g?: Round | null;
  days: string;
  setDays: (v: string) => void;
  tiers: Tier[];
  setTiers: (v: Tier[]) => void;
  repeat: boolean;
  setRepeat: (v: boolean) => void;
  busy: boolean;
  message?: string;
  submit: () => void;
  button: string;
}) {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();

  return (
    <GroupBuySheet
      visible={visible}
      embedded={embedded}
      onClose={onClose}
      footer={
        <AppButton
          label={button}
          variant="primary"
          disabled={busy}
          onPress={submit}
          style={styles.footerButton}
        />
      }
    >
      {g ? (
        <>
          <Text style={styles.hint}>
            {g.phase === "collect" ? "Сбор до " : "Предзаказы до "}
            {new Date(g.deadline).toLocaleString("ru-RU")} · {g.count} участн. ·{" "}
            {g.units} шт.
          </Text>
          {g.tiers.map((t) => (
            <Text style={styles.label} key={t.qty}>
              От {t.qty} шт. — {t.price} ₽ за штуку
            </Text>
          ))}
          <Text style={styles.hint}>
            Заказано {g.confirmed} шт. · Повтор {g.repeat ? "включён" : "выключен"}
          </Text>
        </>
      ) : (
        <>
          {tiers.map((t, i) => (
            <View key={i} style={styles.fieldRow}>
              {(["qty", "price"] as const).map((k) => (
                <View key={k} style={styles.fieldHalf}>
                  <Text style={styles.label}>
                    {k === "qty" ? "От скольких шт." : "Цена за штуку, ₽"}
                  </Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    accessibilityLabel={k === "qty" ? "Шт." : "Цена ₽"}
                    editable={!busy}
                    value={t[k]}
                    onChangeText={(value) =>
                      setTiers(
                        tiers.map((x, j) =>
                          i === j ? { ...x, [k]: keepDigitsOnly(value) } : x,
                        ),
                      )
                    }
                    {...textInputFocusScrollProps}
                  />
                </View>
              ))}
              {tiers.length > 1 && (
                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    alignSelf: "flex-end",
                    width: 36,
                    height: 36,
                    marginBottom: (WS.inputMinHeight - 36) / 2,
                    borderRadius: WS.inputBorderRadius,
                    borderWidth: 1,
                    borderColor: "rgba(235,70,80,0.4)",
                    backgroundColor: pressed
                      ? "rgba(235,70,80,0.28)"
                      : "rgba(235,70,80,0.15)",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: busy ? 0.5 : 1,
                  })}
                  hitSlop={4}
                  accessibilityLabel={"Удалить уровень " + (i + 1)}
                  disabled={busy}
                  onPress={() => setTiers(tiers.filter((_, j) => j !== i))}
                >
                  <MaterialIcons name="close" size={24} color={theme.colors.text} />
                </Pressable>
              )}
            </View>
          ))}
          {tiers.length < 5 && (
            <AppButton
              label="+ Добавить уровень"
              variant="secondary"
              disabled={busy}
              onPress={() => setTiers([...tiers, { qty: "", price: "" }])}
            />
          )}
          <View style={styles.field}>
            <Text style={styles.label}>Срок сбора, от 1 до 30 дней</Text>
            <TextInput
              style={styles.input}
              accessibilityLabel="Дни"
              keyboardType="number-pad"
              value={days}
              editable={!busy}
              onChangeText={(v) => setDays(keepDigitsOnly(v))}
              {...textInputFocusScrollProps}
            />
          </View>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: repeat }}
            style={styles.checkboxRow}
            disabled={busy}
            onPress={() => setRepeat(!repeat)}
          >
            <CheckboxBox checked={repeat} disabled={busy} />
            <Text style={styles.checkboxLabel}>Повторять сбор автоматически</Text>
          </Pressable>
          <Text style={styles.hint}>
            Один покупатель занимает одно место в группе. После сбора у участников будет
            до 12 часов на предзаказ. Если все подтвердят раньше, цена зафиксируется
            сразу. Итоговая цена зависит от количества заказанных товаров. Товар не
            резервируется.
          </Text>
        </>
      )}
      {message && (
        <Text style={styles.error} accessibilityRole="alert">
          {message}
        </Text>
      )}
    </GroupBuySheet>
  );
}
export function GroupBuySheet({
  visible,
  embedded = false,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  embedded?: boolean;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const styles = useWholesalePriceSheetStyles();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const sheetSlideDistance = useMemo(() => Dimensions.get("window").height, []);
  const { modalVisible, backdropAnimatedStyle, sheetAnimatedStyle } =
    useWholesalePriceSheetAnimation(visible, sheetSlideDistance);

  if (!modalVisible) {
    return null;
  }

  const footerPaddingBottom =
    keyboardBottomInset > 0
      ? WS.footerPaddingHorizontal
      : Math.max(insets.bottom, WS.footerPaddingHorizontal);

  const sheet = (
    <Animated.View style={[styles.backdrop, keyboardPaddingStyle]}>
      <Animated.View
        style={[StyleSheet.absoluteFillObject, backdropAnimatedStyle]}
        pointerEvents="none"
      >
        <ModalSheetGradientBackdrop />
      </Animated.View>
      <Pressable
        style={styles.dismiss}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={CREATE_PRODUCT_UI.POINTS_SALE_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{"Групповая покупка"}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
            <Text style={styles.close}>
              {CREATE_PRODUCT_UI.POINTS_SALE_MODAL_CLOSE}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.bodyScroll}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {children}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: footerPaddingBottom }]}>
          {footer}
        </View>
      </Animated.View>
    </Animated.View>
  );

  if (embedded) {
    return (
      <View style={styles.embeddedRoot} pointerEvents="box-none">
        {sheet}
      </View>
    );
  }

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      {sheet}
    </Modal>
  );
}
