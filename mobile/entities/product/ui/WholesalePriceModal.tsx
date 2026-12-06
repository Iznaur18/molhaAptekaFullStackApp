import {
  isProductWholesaleConfigured,
  PRODUCT_WHOLESALE_MIN_QTY_MIN,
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
import { formatPriceRub } from "@/shared/lib";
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

type WholesalePriceModalProps = {
  visible: boolean;
  product: CatalogProduct | null;
  onClose: () => void;
  onSaved?: (product: CatalogProduct) => void;
  /** Внутри другого Modal на iOS — отдельный RN Modal не открывается. */
  embedded?: boolean;
};

/**
 * Оптовая цена — bottom sheet как web `wholesale-price-modal`.
 */
export const WholesalePriceModal = ({
  visible,
  product,
  onClose,
  onSaved,
  embedded = false,
}: WholesalePriceModalProps) => {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const { patchMutation } = useMyProductMutations();

  const [minQty, setMinQty] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");

  const productId = product?._id != null ? String(product._id) : "";
  const retailPrice = Math.floor(Number(product?.productPrice) || 0);
  const isSubmitting = patchMutation.isPending;

  const sheetSlideDistance = useMemo(() => Dimensions.get("window").height, []);
  const { modalVisible, backdropAnimatedStyle, sheetAnimatedStyle } =
    useWholesalePriceSheetAnimation(visible, sheetSlideDistance);

  useEffect(() => {
    if (!visible || !product) {
      return;
    }
    setError("");
    setMinQty(
      product.productWholesaleMinQty != null
        ? String(product.productWholesaleMinQty)
        : String(PRODUCT_WHOLESALE_MIN_QTY_MIN),
    );
    setPrice(
      product.productWholesalePrice != null
        ? formatIntegerGroupRu(product.productWholesalePrice)
        : "",
    );
  }, [product, visible]);

  const handleSave = async () => {
    setError("");
    const nextMinQty = Math.floor(Number(minQty));
    const nextPrice = parseRubPriceInput(price);

    if (!Number.isFinite(nextMinQty) || nextPrice == null) {
      setError(CREATE_PRODUCT_UI.WHOLESALE_MODAL_ERROR_REQUIRED);
      return;
    }
    if (nextMinQty < PRODUCT_WHOLESALE_MIN_QTY_MIN) {
      setError(CREATE_PRODUCT_UI.WHOLESALE_MODAL_ERROR_MIN_QTY);
      return;
    }
    if (
      !isProductWholesaleConfigured({
        productPrice: retailPrice,
        productWholesaleMinQty: nextMinQty,
        productWholesalePrice: nextPrice,
      })
    ) {
      setError(CREATE_PRODUCT_UI.WHOLESALE_MODAL_ERROR_PRICE);
      return;
    }

    try {
      const updated = await patchMutation.mutateAsync({
        productId,
        body: {
          productWholesaleMinQty: nextMinQty,
          productWholesalePrice: nextPrice,
        },
      });
      onSaved?.(updated as CatalogProduct);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : CREATE_PRODUCT_UI.WHOLESALE_MODAL_ERROR_REQUIRED,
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
        accessibilityLabel={CREATE_PRODUCT_UI.WHOLESALE_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{CREATE_PRODUCT_UI.WHOLESALE_MODAL_TITLE}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
            <Text style={styles.close}>{CREATE_PRODUCT_UI.WHOLESALE_MODAL_CLOSE}</Text>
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
              {CREATE_PRODUCT_UI.WHOLESALE_MODAL_MIN_QTY_LABEL}
            </Text>
            <TextInput
              style={styles.input}
              value={minQty}
              keyboardType="number-pad"
              editable={!isSubmitting}
              placeholderTextColor={theme.colors.textMuted}
              onChangeText={setMinQty}
              {...textInputFocusScrollProps}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              {CREATE_PRODUCT_UI.WHOLESALE_MODAL_PRICE_LABEL}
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

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Text style={styles.hint}>{CREATE_PRODUCT_UI.WHOLESALE_MODAL_HINT}</Text>
          {retailPrice > 0 ? (
            <Text style={styles.hint}>
              Обычная цена:{" "}
              <Text style={styles.retailPrice}>{formatPriceRub(retailPrice)}</Text>
            </Text>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: footerPaddingBottom }]}>
          <AppButton
            label={
              isSubmitting
                ? CREATE_PRODUCT_UI.WHOLESALE_MODAL_PENDING
                : CREATE_PRODUCT_UI.WHOLESALE_MODAL_SAVE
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
