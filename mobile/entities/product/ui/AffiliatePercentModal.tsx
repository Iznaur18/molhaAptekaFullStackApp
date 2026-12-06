import {
  AFFILIATE_MANAGE_DEFAULT_PERCENT,
  AFFILIATE_PERCENT_MIN,
  isProductAffiliateConfigured,
  resolveAffiliateEnableLoyaltyGate,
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
import { useMyLoyaltyPointsStatusQuery } from "@/entities/user/model/useMyLoyaltyPointsStatusQuery";
import { CREATE_PRODUCT_UI } from "@/shared/config";
import { keepDigitsOnly } from "@/shared/lib/rubPriceInput";
import { textInputFocusScrollProps } from "@/shared/lib/scrollTextInputIntoViewOnFocus";
import { useAnimatedKeyboardBottomPaddingStyle } from "@/shared/lib/useAnimatedKeyboardBottomPaddingStyle";
import { useKeyboardBottomInset } from "@/shared/lib/useKeyboardBottomInset";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useWholesalePriceSheetStyles } from "@/shared/theme/wholesalePriceSheetStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ModalSectionTabs } from "@/shared/ui/ModalSectionTabs";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

type CatalogProduct = Record<string, unknown> & { _id: string };

type AffiliatePayoutMode = "points" | "rubDebt";

const AFFILIATE_PAYOUT_TABS = [
  {
    id: "points" as const,
    label: CREATE_PRODUCT_UI.AFFILIATE_MODAL_PAYOUT_POINTS,
  },
  {
    id: "rubDebt" as const,
    label: CREATE_PRODUCT_UI.AFFILIATE_MODAL_PAYOUT_RUB_DEBT,
  },
] as const;

type AffiliatePercentModalProps = {
  visible: boolean;
  product: CatalogProduct | null;
  onClose: () => void;
  onSaved?: (product: CatalogProduct) => void;
  /** Внутри другого Modal на iOS — отдельный RN Modal не открывается. */
  embedded?: boolean;
};

/**
 * Партнёрская услуга — bottom sheet как web `wholesale-price-modal`.
 */
export const AffiliatePercentModal = ({
  visible,
  product,
  onClose,
  onSaved,
  embedded = false,
}: AffiliatePercentModalProps) => {
  const styles = useWholesalePriceSheetStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const keyboardBottomInset = useKeyboardBottomInset();
  const keyboardPaddingStyle = useAnimatedKeyboardBottomPaddingStyle();
  const { patchMutation } = useMyProductMutations();
  const loyaltyStatusQuery = useMyLoyaltyPointsStatusQuery(visible);

  const [percent, setPercent] = useState(String(AFFILIATE_MANAGE_DEFAULT_PERCENT));
  const [payoutMode, setPayoutMode] = useState<AffiliatePayoutMode>("points");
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
    setPayoutMode(product.affiliatePayoutMode === "rubDebt" ? "rubDebt" : "points");
    const existing = Math.floor(Number(product.affiliatePercent) || 0);
    setPercent(
      String(
        existing >= AFFILIATE_PERCENT_MIN ? existing : AFFILIATE_MANAGE_DEFAULT_PERCENT,
      ),
    );
  }, [product, visible]);

  const handleSave = async () => {
    setError("");
    const nextPercent = Math.floor(Number(percent));
    if (
      !Number.isFinite(nextPercent) ||
      !isProductAffiliateConfigured({ affiliatePercent: nextPercent })
    ) {
      setError(CREATE_PRODUCT_UI.AFFILIATE_MODAL_ERROR_REQUIRED);
      return;
    }

    if (product?.affiliateEnabled !== true) {
      const gate = resolveAffiliateEnableLoyaltyGate({
        productPrice: product?.productPrice,
        affiliatePercent: nextPercent,
        loyaltyPointsBalance: loyaltyStatusQuery.data?.loyaltyPointsBalance ?? 0,
        loyaltyPointsReserved: loyaltyStatusQuery.data?.loyaltyPointsReserved ?? 0,
        affiliatePayoutMode: payoutMode,
      });
      if (!gate.ok) {
        setError(gate.message);
        return;
      }
    }

    try {
      const updated = await patchMutation.mutateAsync({
        productId,
        body: {
          affiliatePercent: nextPercent,
          affiliateEnabled: true,
          affiliatePayoutMode: payoutMode,
        },
      });
      onSaved?.(updated as CatalogProduct);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : CREATE_PRODUCT_UI.AFFILIATE_MODAL_ERROR_REQUIRED,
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
        accessibilityLabel={CREATE_PRODUCT_UI.AFFILIATE_MODAL_CLOSE}
      />
      <Animated.View style={[styles.panel, sheetAnimatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{CREATE_PRODUCT_UI.AFFILIATE_MODAL_TITLE}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
            <Text style={styles.close}>{CREATE_PRODUCT_UI.AFFILIATE_MODAL_CLOSE}</Text>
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
              {CREATE_PRODUCT_UI.AFFILIATE_MODAL_PERCENT_LABEL}
            </Text>
            <TextInput
              style={styles.input}
              value={percent}
              keyboardType="number-pad"
              editable={!isSubmitting}
              maxLength={2}
              placeholderTextColor={theme.colors.textMuted}
              onChangeText={(text) => setPercent(keepDigitsOnly(text))}
              {...textInputFocusScrollProps}
            />
            <ModalSectionTabs
              variant="segment"
              tabs={AFFILIATE_PAYOUT_TABS}
              activeTabId={payoutMode}
              onTabChange={(tabId) => {
                setPayoutMode(tabId as AffiliatePayoutMode);
              }}
              ariaLabel={CREATE_PRODUCT_UI.AFFILIATE_MODAL_PAYOUT_ARIA}
            />
          </View>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Text style={styles.hint}>{CREATE_PRODUCT_UI.AFFILIATE_MODAL_HINT}</Text>
          <Text style={styles.hint}>
            {CREATE_PRODUCT_UI.AFFILIATE_MODAL_BUDGET_HINT}
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: footerPaddingBottom }]}>
          <AppButton
            label={
              isSubmitting
                ? CREATE_PRODUCT_UI.AFFILIATE_MODAL_PENDING
                : CREATE_PRODUCT_UI.AFFILIATE_MODAL_SAVE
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
