import {
  PRODUCT_BUY_N_FREE_THRESHOLD_MAX,
  PRODUCT_BUY_N_FREE_THRESHOLD_MIN,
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
import { keepDigitsOnly } from "@/shared/lib/rubPriceInput";
import { textInputFocusScrollProps } from "@/shared/lib/scrollTextInputIntoViewOnFocus";
import { useAnimatedKeyboardBottomPaddingStyle } from "@/shared/lib/useAnimatedKeyboardBottomPaddingStyle";
import { useKeyboardBottomInset } from "@/shared/lib/useKeyboardBottomInset";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useWholesalePriceSheetStyles } from "@/shared/theme/wholesalePriceSheetStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

type CatalogProduct = Record<string, unknown> & { _id: string };

type ProductBuyNFreeModalProps = {
  visible: boolean;
  product: CatalogProduct | null;
  onClose: () => void;
  onSaved?: (product: CatalogProduct) => void;
  /** Внутри другого Modal на iOS — отдельный RN Modal не открывается. */
  embedded?: boolean;
};

const THRESHOLD_MAX_LENGTH = 2;

/**
 * «Бесплатно от N» — bottom sheet как web `wholesale-price-modal`.
 */
export const ProductBuyNFreeModal = ({
  visible,
  product,
  onClose,
  onSaved,
  embedded = false,
}: ProductBuyNFreeModalProps) => {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const { patchMutation } = useMyProductMutations();

  const [threshold, setThreshold] = useState(String(PRODUCT_BUY_N_FREE_THRESHOLD_MIN));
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
    setThreshold(
      product.productBuyNFreeThreshold != null
        ? String(product.productBuyNFreeThreshold)
        : String(PRODUCT_BUY_N_FREE_THRESHOLD_MIN),
    );
  }, [product, visible]);

  const handleSave = async () => {
    setError("");
    const nextThreshold = Math.floor(Number(threshold));
    if (
      !Number.isFinite(nextThreshold) ||
      nextThreshold < PRODUCT_BUY_N_FREE_THRESHOLD_MIN ||
      nextThreshold > PRODUCT_BUY_N_FREE_THRESHOLD_MAX
    ) {
      setError(CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_ERROR_REQUIRED);
      return;
    }

    try {
      const updated = await patchMutation.mutateAsync({
        productId,
        body: {
          productBuyNFreeThreshold: nextThreshold,
          productBuyNFreeEnabled: true,
        },
      });
      onSaved?.(updated as CatalogProduct);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_ERROR_REQUIRED,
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
        accessibilityLabel={CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_TITLE}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
            <Text style={styles.close}>{CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_CLOSE}</Text>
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
              {CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_THRESHOLD_LABEL}
            </Text>
            <TextInput
              style={styles.input}
              value={threshold}
              keyboardType="number-pad"
              editable={!isSubmitting}
              maxLength={THRESHOLD_MAX_LENGTH}
              placeholderTextColor={theme.colors.textMuted}
              onChangeText={(text) => {
                setThreshold(keepDigitsOnly(text).replace(/^0+(?=\d)/, ""));
              }}
              {...textInputFocusScrollProps}
            />
          </View>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Text style={styles.hint}>{CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_HINT}</Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: footerPaddingBottom }]}>
          <AppButton
            label={
              isSubmitting
                ? CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_PENDING
                : CREATE_PRODUCT_UI.BUY_N_FREE_MODAL_SAVE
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
