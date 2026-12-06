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

import { resolveProductLoyaltyPointsPerUnit } from "@/entities/product/lib/resolveProductLoyaltyPointsPerUnit";
import { resolveSellerMaxLoyaltyPointsPerUnit } from "@/entities/product/lib/resolveSellerMaxLoyaltyPointsPerUnit";
import { WHOLESALE_PRICE_SHEET_LAYOUT as WS } from "@/entities/product/lib/wholesalePriceSheetLayout";
import { useWholesalePriceSheetAnimation } from "@/entities/product/model/useWholesalePriceSheetAnimation";
import { useMyProductMutations } from "@/entities/product/model/useMyProductMutations";
import { useMyProductsInfiniteQuery } from "@/entities/product/model/useMyProductsInfiniteQuery";
import { useMyLoyaltyPointsStatusQuery } from "@/entities/user/model/useMyLoyaltyPointsStatusQuery";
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

type ProductLoyaltyPointsModalProps = {
  visible: boolean;
  product: CatalogProduct | null;
  onClose: () => void;
  onSaved?: (product: CatalogProduct) => void;
  /** Внутри другого Modal на iOS — отдельный RN Modal не открывается. */
  embedded?: boolean;
};

const LOYALTY_POINTS_MAX_LENGTH = 8;

/**
 * Баллы покупателю — bottom sheet как web `wholesale-price-modal`.
 */
export const ProductLoyaltyPointsModal = ({
  visible,
  product,
  onClose,
  onSaved,
  embedded = false,
}: ProductLoyaltyPointsModalProps) => {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const { patchMutation } = useMyProductMutations();
  const loyaltyStatusQuery = useMyLoyaltyPointsStatusQuery(visible);
  const sellerProductsQuery = useMyProductsInfiniteQuery({ enabled: visible });

  const [points, setPoints] = useState("0");
  const [error, setError] = useState("");

  const productId = product?._id != null ? String(product._id) : "";
  const isSubmitting = patchMutation.isPending;

  const sheetSlideDistance = useMemo(() => Dimensions.get("window").height, []);
  const { modalVisible, backdropAnimatedStyle, sheetAnimatedStyle } =
    useWholesalePriceSheetAnimation(visible, sheetSlideDistance);

  useEffect(() => {
    if (
      !visible ||
      !sellerProductsQuery.hasNextPage ||
      sellerProductsQuery.isFetchingNextPage
    ) {
      return;
    }
    void sellerProductsQuery.fetchNextPage();
  }, [
    sellerProductsQuery.data,
    sellerProductsQuery.fetchNextPage,
    sellerProductsQuery.hasNextPage,
    sellerProductsQuery.isFetchingNextPage,
    visible,
  ]);

  const budget = useMemo(
    () =>
      resolveSellerMaxLoyaltyPointsPerUnit({
        loyaltyPointsBalance: loyaltyStatusQuery.data?.loyaltyPointsBalance ?? 0,
        loyaltyPointsReserved: loyaltyStatusQuery.data?.loyaltyPointsReserved ?? 0,
        sellerProducts: sellerProductsQuery.products,
        editingProductId: productId || null,
      }),
    [
      loyaltyStatusQuery.data?.loyaltyPointsBalance,
      loyaltyStatusQuery.data?.loyaltyPointsReserved,
      productId,
      sellerProductsQuery.products,
    ],
  );

  const fieldDisabled = budget.maxPerUnit <= 0;

  useEffect(() => {
    if (!visible || !product) {
      return;
    }
    setError("");
    setPoints(String(resolveProductLoyaltyPointsPerUnit(product)));
  }, [product, visible]);

  const handleSave = async () => {
    setError("");
    const nextPoints = Math.floor(Number(points));
    if (!Number.isFinite(nextPoints) || nextPoints < 0) {
      setError(CREATE_PRODUCT_UI.LOYALTY_MODAL_ERROR_REQUIRED);
      return;
    }
    if (nextPoints > budget.maxPerUnit) {
      setError(
        CREATE_PRODUCT_UI.ERROR_LOYALTY_POINTS_MAX(
          budget.maxPerUnit,
          budget.catalogCommitted,
        ),
      );
      return;
    }

    try {
      const updated = await patchMutation.mutateAsync({
        productId,
        body: { loyaltyPointsPerUnit: nextPoints },
      });
      onSaved?.(updated as CatalogProduct);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : CREATE_PRODUCT_UI.LOYALTY_MODAL_ERROR_REQUIRED,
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
        accessibilityLabel={CREATE_PRODUCT_UI.LOYALTY_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{CREATE_PRODUCT_UI.LOYALTY_MODAL_TITLE}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
            <Text style={styles.close}>{CREATE_PRODUCT_UI.LOYALTY_MODAL_CLOSE}</Text>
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
              {CREATE_PRODUCT_UI.LOYALTY_MODAL_POINTS_LABEL}
            </Text>
            <TextInput
              style={styles.input}
              value={points}
              keyboardType="number-pad"
              editable={!isSubmitting && !fieldDisabled}
              maxLength={LOYALTY_POINTS_MAX_LENGTH}
              placeholderTextColor={theme.colors.textMuted}
              onChangeText={(text) => {
                const digits = keepDigitsOnly(text);
                setPoints(digits.replace(/^0+(?=\d)/, ""));
              }}
              {...textInputFocusScrollProps}
            />
          </View>

          <Text style={styles.hint}>
            {fieldDisabled
              ? CREATE_PRODUCT_UI.HINT_LOYALTY_POINTS_ZERO_BALANCE
              : CREATE_PRODUCT_UI.HINT_LOYALTY_POINTS_PER_UNIT(
                  budget.available,
                  budget.catalogCommitted,
                  budget.maxPerUnit,
                )}
          </Text>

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
                ? CREATE_PRODUCT_UI.LOYALTY_MODAL_PENDING
                : CREATE_PRODUCT_UI.LOYALTY_MODAL_SAVE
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
