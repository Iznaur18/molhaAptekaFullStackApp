import {
  isProductRentalConfigured,
  PRODUCT_RENTAL_PRICE_UNIT_DAY,
  PRODUCT_RENTAL_PRICE_UNIT_HOUR,
  type ProductRentalPriceUnit,
} from "@izibuy/shared-lib";
import { useEffect, useMemo, useState } from "react";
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
import { useMyProductMutations } from "@/entities/product/model/useMyProductMutations";
import { CREATE_PRODUCT_UI } from "@/shared/config";
import {
  formatIntegerGroupRu,
  formatRubPriceInput,
  parseRubPriceInput,
} from "@/shared/lib/rubPriceInput";
import { textInputFocusScrollProps } from "@/shared/lib/scrollTextInputIntoViewOnFocus";
import { useAnimatedKeyboardBottomPaddingStyle } from "@/shared/lib/useAnimatedKeyboardBottomPaddingStyle";
import { useKeyboardBottomInset } from "@/shared/lib/useKeyboardBottomInset";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useWholesalePriceSheetStyles } from "@/shared/theme/wholesalePriceSheetStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

type CatalogProduct = Record<string, unknown> & { _id: string };

type ProductRentalManageModalProps = {
  visible: boolean;
  product: CatalogProduct | null;
  onClose: () => void;
  onSaved?: (product: CatalogProduct) => void;
  embedded?: boolean;
};

/**
 * Аренда / Прокат — bottom sheet как web `wholesale-price-modal`.
 */
export const ProductRentalManageModal = ({
  visible,
  product,
  onClose,
  onSaved,
  embedded = false,
}: ProductRentalManageModalProps) => {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const { patchMutation } = useMyProductMutations();

  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState<ProductRentalPriceUnit>(
    PRODUCT_RENTAL_PRICE_UNIT_DAY,
  );
  const [error, setError] = useState("");

  const productId = product?._id != null ? String(product._id) : "";
  const isSubmitting = patchMutation.isPending;

  const sheetSlideDistance = useMemo(() => Dimensions.get("window").height, []);
  const { modalVisible, backdropAnimatedStyle, sheetAnimatedStyle } =
    useWholesalePriceSheetAnimation(visible, sheetSlideDistance);

  useEffect(() => {
    if (!visible || !product) {
      return;
    }
    setError("");
    setPrice(
      product.productRentalPriceRub != null
        ? formatIntegerGroupRu(product.productRentalPriceRub)
        : "",
    );
    setUnit(
      product.productRentalPriceUnit === PRODUCT_RENTAL_PRICE_UNIT_HOUR
        ? PRODUCT_RENTAL_PRICE_UNIT_HOUR
        : PRODUCT_RENTAL_PRICE_UNIT_DAY,
    );
  }, [product, visible]);

  const handleSave = async () => {
    setError("");
    const nextPrice = parseRubPriceInput(price);
    if (nextPrice == null || nextPrice < 1) {
      setError(CREATE_PRODUCT_UI.RENTAL_MODAL_ERROR_REQUIRED);
      return;
    }
    if (
      !isProductRentalConfigured({
        productRentalPriceRub: nextPrice,
        productRentalPriceUnit: unit,
      })
    ) {
      setError(CREATE_PRODUCT_UI.RENTAL_MODAL_ERROR_REQUIRED);
      return;
    }

    try {
      const updated = await patchMutation.mutateAsync({
        productId,
        body: {
          productRentalPriceRub: nextPrice,
          productRentalPriceUnit: unit,
        },
      });
      onSaved?.(updated as CatalogProduct);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : CREATE_PRODUCT_UI.RENTAL_MODAL_ERROR_REQUIRED,
      );
    }
  };

  if (!modalVisible) {
    return null;
  }

  const actionsDisabled = isSubmitting || !productId;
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
        accessibilityLabel={CREATE_PRODUCT_UI.RENTAL_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{CREATE_PRODUCT_UI.RENTAL_MODAL_TITLE}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
            <Text style={styles.close}>{CREATE_PRODUCT_UI.RENTAL_MODAL_CLOSE}</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.bodyScroll}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.field}>
            <Text style={styles.label}>
              {CREATE_PRODUCT_UI.RENTAL_MODAL_PRICE_LABEL}
            </Text>
            <TextInput
              style={styles.input}
              value={price}
              keyboardType="number-pad"
              editable={!isSubmitting}
              placeholderTextColor={theme.colors.textMuted}
              onChangeText={(text) => setPrice(formatRubPriceInput(text))}
              {...textInputFocusScrollProps}
            />
          </View>

          <Text style={styles.label}>{CREATE_PRODUCT_UI.RENTAL_MODAL_UNIT_LABEL}</Text>
          <View
            style={[
              localStyles.unitTrack,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{
                checked: unit === PRODUCT_RENTAL_PRICE_UNIT_DAY,
                disabled: isSubmitting,
              }}
              disabled={isSubmitting}
              onPress={() => setUnit(PRODUCT_RENTAL_PRICE_UNIT_DAY)}
              style={[
                localStyles.unitOption,
                unit === PRODUCT_RENTAL_PRICE_UNIT_DAY && [
                  localStyles.unitOptionActive,
                  {
                    backgroundColor: theme.colors.surfaceElevated,
                    borderColor: theme.colors.action,
                  },
                ],
              ]}
            >
              <Text
                style={[
                  localStyles.unitTitle,
                  {
                    color:
                      unit === PRODUCT_RENTAL_PRICE_UNIT_DAY
                        ? theme.colors.text
                        : theme.colors.textSecondary,
                  },
                  unit === PRODUCT_RENTAL_PRICE_UNIT_DAY && localStyles.unitTitleActive,
                ]}
              >
                {CREATE_PRODUCT_UI.RENTAL_MODAL_UNIT_DAY}
              </Text>
              <Text
                style={[localStyles.unitHint, { color: theme.colors.textSecondary }]}
              >
                {CREATE_PRODUCT_UI.RENTAL_MODAL_UNIT_DAY_HINT}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{
                checked: unit === PRODUCT_RENTAL_PRICE_UNIT_HOUR,
                disabled: isSubmitting,
              }}
              disabled={isSubmitting}
              onPress={() => setUnit(PRODUCT_RENTAL_PRICE_UNIT_HOUR)}
              style={[
                localStyles.unitOption,
                unit === PRODUCT_RENTAL_PRICE_UNIT_HOUR && [
                  localStyles.unitOptionActive,
                  {
                    backgroundColor: theme.colors.surfaceElevated,
                    borderColor: theme.colors.action,
                  },
                ],
              ]}
            >
              <Text
                style={[
                  localStyles.unitTitle,
                  {
                    color:
                      unit === PRODUCT_RENTAL_PRICE_UNIT_HOUR
                        ? theme.colors.text
                        : theme.colors.textSecondary,
                  },
                  unit === PRODUCT_RENTAL_PRICE_UNIT_HOUR &&
                    localStyles.unitTitleActive,
                ]}
              >
                {CREATE_PRODUCT_UI.RENTAL_MODAL_UNIT_HOUR}
              </Text>
              <Text
                style={[localStyles.unitHint, { color: theme.colors.textSecondary }]}
              >
                {CREATE_PRODUCT_UI.RENTAL_MODAL_UNIT_HOUR_HINT}
              </Text>
            </Pressable>
          </View>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Text style={styles.hint}>{CREATE_PRODUCT_UI.RENTAL_MODAL_HINT}</Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: footerPaddingBottom }]}>
          <AppButton
            label={
              isSubmitting
                ? CREATE_PRODUCT_UI.RENTAL_MODAL_PENDING
                : CREATE_PRODUCT_UI.RENTAL_MODAL_SAVE
            }
            variant="primary"
            disabled={actionsDisabled}
            onPress={() => {
              void handleSave();
            }}
            style={styles.footerButton}
          />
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
};

const localStyles = StyleSheet.create({
  unitTrack: {
    flexDirection: "row",
    gap: 4,
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  unitOption: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 52,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  unitOptionActive: {
    borderWidth: 1,
  },
  unitTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  unitTitleActive: {
    fontWeight: "700",
  },
  unitHint: {
    fontSize: 12,
    fontWeight: "500",
  },
});
