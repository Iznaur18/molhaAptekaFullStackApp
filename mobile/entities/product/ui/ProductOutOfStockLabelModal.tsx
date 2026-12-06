import {
  PRODUCT_OUT_OF_STOCK_LABEL_COMING_SOON,
  PRODUCT_OUT_OF_STOCK_LABEL_OUT_OF_STOCK,
  normalizeProductOutOfStockLabel,
} from "@molha/api-contract";
import { useEffect, useMemo, useState } from "react";
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WHOLESALE_PRICE_SHEET_LAYOUT as WS } from "@/entities/product/lib/wholesalePriceSheetLayout";
import { useWholesalePriceSheetAnimation } from "@/entities/product/model/useWholesalePriceSheetAnimation";
import { useMyProductMutations } from "@/entities/product/model/useMyProductMutations";
import { CREATE_PRODUCT_UI } from "@/shared/config";
import { useAnimatedKeyboardBottomPaddingStyle } from "@/shared/lib/useAnimatedKeyboardBottomPaddingStyle";
import { useKeyboardBottomInset } from "@/shared/lib/useKeyboardBottomInset";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useWholesalePriceSheetStyles } from "@/shared/theme/wholesalePriceSheetStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

type CatalogProduct = Record<string, unknown> & { _id: string };

type OutOfStockLabelValue =
  | typeof PRODUCT_OUT_OF_STOCK_LABEL_OUT_OF_STOCK
  | typeof PRODUCT_OUT_OF_STOCK_LABEL_COMING_SOON;

type ProductOutOfStockLabelModalProps = {
  visible: boolean;
  product: CatalogProduct | null;
  onClose: () => void;
  onSaved?: (product: CatalogProduct) => void;
  embedded?: boolean;
};

const LABEL_OPTIONS: Array<{ value: OutOfStockLabelValue; label: string }> = [
  {
    value: PRODUCT_OUT_OF_STOCK_LABEL_OUT_OF_STOCK,
    label: CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_OPTION_OUT_OF_STOCK,
  },
  {
    value: PRODUCT_OUT_OF_STOCK_LABEL_COMING_SOON,
    label: CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_OPTION_COMING_SOON,
  },
];

/**
 * Надпись «нет в наличии» — bottom sheet как web `wholesale-price-modal`.
 */
export const ProductOutOfStockLabelModal = ({
  visible,
  product,
  onClose,
  onSaved,
  embedded = false,
}: ProductOutOfStockLabelModalProps) => {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const { patchMutation } = useMyProductMutations();

  const [selectedLabel, setSelectedLabel] = useState<OutOfStockLabelValue>(
    PRODUCT_OUT_OF_STOCK_LABEL_OUT_OF_STOCK,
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
    setSelectedLabel(normalizeProductOutOfStockLabel(product.productOutOfStockLabel));
  }, [product, visible]);

  const handleSave = async () => {
    setError("");
    if (!productId) {
      return;
    }

    try {
      const updated = await patchMutation.mutateAsync({
        productId,
        body: { productOutOfStockLabel: selectedLabel },
      });
      onSaved?.(updated as CatalogProduct);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_PENDING,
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
        accessibilityLabel={CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_TITLE}
          </Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
            <Text style={styles.close}>
              {CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_CLOSE}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.bodyScroll}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <Text style={styles.hint}>
            {CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_HINT}
          </Text>
          <Text style={styles.label}>
            {CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_TITLE}
          </Text>
          <View
            style={[
              localStyles.unitTrack,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderColor: theme.colors.border,
              },
            ]}
          >
            {LABEL_OPTIONS.map((option) => {
              const selected = selectedLabel === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: isSubmitting }}
                  disabled={isSubmitting}
                  onPress={() => setSelectedLabel(option.value)}
                  style={[
                    localStyles.unitOption,
                    selected && [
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
                        color: selected
                          ? theme.colors.text
                          : theme.colors.textSecondary,
                      },
                      selected && localStyles.unitTitleActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: footerPaddingBottom }]}>
          <AppButton
            label={
              isSubmitting
                ? CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_PENDING
                : CREATE_PRODUCT_UI.OUT_OF_STOCK_LABEL_MODAL_SAVE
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
    textAlign: "center",
  },
  unitTitleActive: {
    fontWeight: "700",
  },
});
