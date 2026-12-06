import {
  PRODUCT_POINTS_PER_BUYER_LIMIT_DEFAULT,
  PRODUCT_POINTS_PER_BUYER_LIMIT_MAX,
  PRODUCT_POINTS_PRICE_MAX,
  PRODUCT_POINTS_PRICE_MIN,
  isProductPointsSaleActive,
  normalizeProductPointsPerBuyerLimit,
} from "@molha/api-contract";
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
import { CheckboxBox } from "@/shared/ui/AppCheckbox";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

type CatalogProduct = Record<string, unknown> & { _id: string };

type ProductPointsSaleModalProps = {
  visible: boolean;
  product: CatalogProduct | null;
  onClose: () => void;
  onSaved?: (product: CatalogProduct) => void;
  /** Внутри другого Modal на iOS — отдельный RN Modal не открывается. */
  embedded?: boolean;
};

const PRICE_MAX_LENGTH = String(PRODUCT_POINTS_PRICE_MAX).length;
const LIMIT_MAX_LENGTH = String(PRODUCT_POINTS_PER_BUYER_LIMIT_MAX).length;

/**
 * Продажа за баллы — bottom sheet как web `wholesale-price-modal` /
 * `ProductPointsSaleModal`.
 */
export const ProductPointsSaleModal = ({
  visible,
  product,
  onClose,
  onSaved,
  embedded = false,
}: ProductPointsSaleModalProps) => {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const { patchMutation } = useMyProductMutations();

  const [price, setPrice] = useState("");
  const [limit, setLimit] = useState(String(PRODUCT_POINTS_PER_BUYER_LIMIT_DEFAULT));
  const [noLimit, setNoLimit] = useState(false);
  const [error, setError] = useState("");

  const productId = product?._id != null ? String(product._id) : "";
  const isSubmitting = patchMutation.isPending;
  const isEnabled = isProductPointsSaleActive(product);

  const sheetSlideDistance = useMemo(() => Dimensions.get("window").height, []);
  const { modalVisible, backdropAnimatedStyle, sheetAnimatedStyle } =
    useWholesalePriceSheetAnimation(visible, sheetSlideDistance);

  useEffect(() => {
    if (!visible || !product) {
      return;
    }
    setError("");
    setPrice(
      product.productPointsPrice != null ? String(product.productPointsPrice) : "",
    );
    const currentLimit = normalizeProductPointsPerBuyerLimit(
      product.productPointsPerBuyerLimit,
    );
    setNoLimit(currentLimit == null);
    setLimit(String(currentLimit ?? PRODUCT_POINTS_PER_BUYER_LIMIT_DEFAULT));
  }, [product, visible]);

  const save = async (body: Record<string, unknown>) => {
    try {
      const updated = await patchMutation.mutateAsync({ productId, body });
      onSaved?.(updated as CatalogProduct);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : CREATE_PRODUCT_UI.POINTS_SALE_MODAL_ERROR_PRICE,
      );
    }
  };

  const handleSave = async () => {
    setError("");
    const nextPrice = Math.floor(Number(price));
    if (
      !Number.isFinite(nextPrice) ||
      nextPrice < PRODUCT_POINTS_PRICE_MIN ||
      nextPrice > PRODUCT_POINTS_PRICE_MAX
    ) {
      setError(CREATE_PRODUCT_UI.POINTS_SALE_MODAL_ERROR_PRICE);
      return;
    }
    const nextLimit = noLimit ? null : Math.floor(Number(limit));
    if (
      nextLimit != null &&
      (!Number.isFinite(nextLimit) ||
        nextLimit < 1 ||
        nextLimit > PRODUCT_POINTS_PER_BUYER_LIMIT_MAX)
    ) {
      setError(CREATE_PRODUCT_UI.POINTS_SALE_MODAL_ERROR_LIMIT);
      return;
    }
    await save({
      productPointsSaleEnabled: true,
      productPointsPrice: nextPrice,
      productPointsPerBuyerLimit: nextLimit,
    });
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
        accessibilityLabel={CREATE_PRODUCT_UI.POINTS_SALE_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{CREATE_PRODUCT_UI.POINTS_SALE_MODAL_TITLE}</Text>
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
          <View style={styles.fieldRow}>
            <View style={styles.fieldHalf}>
              <Text style={styles.label}>
                {CREATE_PRODUCT_UI.POINTS_SALE_MODAL_PRICE_LABEL}
              </Text>
              <TextInput
                style={styles.input}
                value={price}
                keyboardType="number-pad"
                editable={!isSubmitting}
                maxLength={PRICE_MAX_LENGTH}
                placeholderTextColor={theme.colors.textMuted}
                onChangeText={(text) => {
                  setPrice(keepDigitsOnly(text).replace(/^0+(?=\d)/, ""));
                }}
                {...textInputFocusScrollProps}
              />
            </View>
            <View style={styles.fieldHalf}>
              <Text style={styles.label}>
                {CREATE_PRODUCT_UI.POINTS_SALE_MODAL_LIMIT_LABEL}
              </Text>
              <TextInput
                style={styles.input}
                value={noLimit ? "" : limit}
                keyboardType="number-pad"
                editable={!isSubmitting && !noLimit}
                maxLength={LIMIT_MAX_LENGTH}
                placeholderTextColor={theme.colors.textMuted}
                onChangeText={(text) => {
                  setLimit(keepDigitsOnly(text).replace(/^0+(?=\d)/, ""));
                }}
                {...textInputFocusScrollProps}
              />
            </View>
          </View>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: noLimit, disabled: isSubmitting }}
            disabled={isSubmitting}
            onPress={() => setNoLimit((prev) => !prev)}
            style={styles.checkboxRow}
          >
            <CheckboxBox checked={noLimit} disabled={isSubmitting} />
            <Text style={styles.checkboxLabel}>
              {CREATE_PRODUCT_UI.POINTS_SALE_MODAL_NO_LIMIT}
            </Text>
          </Pressable>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Text style={styles.hint}>{CREATE_PRODUCT_UI.POINTS_SALE_MODAL_HINT}</Text>
        </ScrollView>

        <View
          style={[
            styles.footer,
            isEnabled ? styles.footerSplit : null,
            { paddingBottom: footerPaddingBottom },
          ]}
        >
          {isEnabled ? (
            <AppButton
              label={CREATE_PRODUCT_UI.POINTS_SALE_MODAL_DISABLE}
              variant="secondary"
              disabled={actionsDisabled}
              onPress={() => {
                setError("");
                void save({ productPointsSaleEnabled: false });
              }}
              style={styles.footerButtonSplit}
            />
          ) : null}
          <AppButton
            label={
              isSubmitting
                ? CREATE_PRODUCT_UI.POINTS_SALE_MODAL_PENDING
                : isEnabled
                  ? CREATE_PRODUCT_UI.POINTS_SALE_MODAL_UPDATE
                  : CREATE_PRODUCT_UI.POINTS_SALE_MODAL_SAVE
            }
            variant="primary"
            disabled={actionsDisabled}
            onPress={() => {
              void handleSave();
            }}
            style={isEnabled ? styles.footerButtonSplit : styles.footerButton}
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
