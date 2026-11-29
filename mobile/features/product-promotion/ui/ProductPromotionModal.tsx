import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  calculateProductPromotionAmountRub,
  formatProductPromotionTierRatePercent,
  PRODUCT_PROMOTION_TIER_BANNER,
  PRODUCT_PROMOTION_TIER_GOLD,
  PRODUCT_PROMOTION_TIER_TOP,
} from "@/entities/product/lib/calculateProductPromotionPointsCost";
import {
  getProductPromotionTierChrome,
  resolveProductPromotionDurationChipStyle,
  resolveProductPromotionTierCardStyle,
} from "@/entities/product/lib/productPromotionTierChrome";
import type {
  ProductPromotionDuration,
  ProductPromotionTier,
} from "@/entities/product/api/fetchProductPromotionTariffs";
import { applyPromoReturnStreakDiscount } from "@/entities/promo-return-streak/lib/promoReturnStreakPricing";
import { useActivePromoReturnStreakDiscountPercent } from "@/entities/promo-return-streak/model/useActivePromoReturnStreakDiscountPercent";
import { useProductPromotionModalTab } from "@/features/product-promotion/model/useProductPromotionModalTab";
import { ProductPromotionManageTab } from "@/features/product-promotion/ui/ProductPromotionManageTab";
import { InstallmentProgramModal } from "@/entities/installment/ui/InstallmentProgramModal";
import { WholesalePriceModal } from "@/entities/product/ui/WholesalePriceModal";
import { ProductRentalManageModal } from "@/entities/product/ui/ProductRentalManageModal";
import { ProductFlashSaleModal } from "@/entities/product/ui/ProductFlashSaleModal";
import { ProductPromoCodesModal } from "@/entities/product/ui/ProductPromoCodesModal";
import { AffiliatePercentModal } from "@/entities/product/ui/AffiliatePercentModal";
import { ProductLoyaltyPointsModal } from "@/entities/product/ui/ProductLoyaltyPointsModal";
import { ProductBuyNFreeModal } from "@/entities/product/ui/ProductBuyNFreeModal";
import { ProductPointsSaleModal } from "@/entities/product/ui/ProductPointsSaleModal";
import {
  PRODUCT_POINTS_SALE_PROMOTION_FORBIDDEN_MESSAGE,
  isProductPointsSaleActive,
} from "@molha/api-contract";
import { ProductOutOfStockLabelModal } from "@/entities/product/ui/ProductOutOfStockLabelModal";
import { ProductManageToggleRow } from "@/entities/product/ui/ProductManageToggleRow";
import { ProductPromotionModalTabs } from "@/features/product-promotion/ui/ProductPromotionModalTabs";
import { PRODUCT_CARD_UI, PRODUCT_PROMOTION_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useProductPromotionModalStyles } from "@/shared/theme/modalChromeStyles";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

const TIER_BADGE_LABELS: Record<number, string> = {
  [PRODUCT_PROMOTION_TIER_GOLD]: PRODUCT_CARD_UI.PROMOTED_BADGE,
  [PRODUCT_PROMOTION_TIER_TOP]: PRODUCT_CARD_UI.PROMOTION_TOP_BADGE,
  [PRODUCT_PROMOTION_TIER_BANNER]: PRODUCT_CARD_UI.PROMOTION_BANNER_BADGE,
};

type CatalogProduct = Record<string, unknown> & { _id: string };

type ProductPromotionModalProps = {
  visible: boolean;
  product?: CatalogProduct | null;
  productName?: string;
  productPrice?: number;
  tiers: ProductPromotionTier[];
  durations: ProductPromotionDuration[];
  isTariffsLoading?: boolean;
  tariffsError?: Error | null;
  isSubmitting?: boolean;
  errorMessage?: string;
  loyaltyPointsAvailable?: number;
  onRetryTariffs?: () => void;
  onClose: () => void;
  onSubmit: (
    tier: number,
    tariffCode: string,
    options?: { payWithPoints?: boolean },
  ) => void | Promise<void>;
  onTopUpPoints?: () => void;
  onSetProductAvailability?: (
    productId: string,
    productIsAvailable: boolean,
  ) => void | Promise<void>;
  onSetProductAuction?: (
    productId: string,
    productAuctionEnabled: boolean,
  ) => void | Promise<void>;
  onSetProductOriginality?: (
    productId: string,
    productIsOriginal: boolean,
  ) => void | Promise<void>;
  onSetProductOutOfStock?: (
    productId: string,
    productOutOfStock: boolean,
  ) => void | Promise<void>;
  onSetProductWholesale?: (
    productId: string,
    productWholesaleEnabled: boolean,
  ) => void | Promise<void>;
  onSetProductBuyNFree?: (
    productId: string,
    productBuyNFreeEnabled: boolean,
  ) => void | Promise<void>;
  onSetProductRental?: (
    productId: string,
    productRentalEnabled: boolean,
  ) => void | Promise<void>;
  onSetProductFlashSale?: (
    productId: string,
    productFlashSaleEnabled: boolean,
  ) => void | Promise<void>;
  onSetProductAffiliate?: (
    productId: string,
    affiliateEnabled: boolean,
  ) => void | Promise<void>;
  onSetProductLoyaltyPoints?: (
    productId: string,
    loyaltyPointsPerUnit: number,
  ) => void | Promise<void>;
  onSetProductInstallment?: (
    productId: string,
    productInstallmentEnabled: boolean,
  ) => void | Promise<void | { needsSetup?: boolean }>;
  onWholesaleSaved?: (product: CatalogProduct) => void;
  isAvailabilityTogglePending?: boolean;
  isAuctionTogglePending?: boolean;
  isOriginalityTogglePending?: boolean;
  isOutOfStockTogglePending?: boolean;
  isWholesaleTogglePending?: boolean;
  isBuyNFreeTogglePending?: boolean;
  isRentalTogglePending?: boolean;
  isFlashSaleTogglePending?: boolean;
  isQaTogglePending?: boolean;
  onSetProductQa?: (
    productId: string,
    productQaEnabled: boolean,
  ) => void | Promise<void>;
  isAffiliateTogglePending?: boolean;
  isLoyaltyTogglePending?: boolean;
  isInstallmentTogglePending?: boolean;
  isDeletePending?: boolean;
  manageErrorMessage?: string;
  canManageEdit?: boolean;
  canManageDelete?: boolean;
  canManageToggleVisibility?: boolean;
  sellerRaffleActive?: boolean;
  onToggleRaffleParticipation?: (product: CatalogProduct, enabled: boolean) => void;
  isRaffleParticipationPending?: boolean;
  onDeleteProduct?: (productId: string) => void | Promise<void>;
  onInstallmentProgramSaved?: (productPatch?: Record<string, unknown>) => void;
};

export const ProductPromotionModal = ({
  visible,
  product = null,
  productName = "",
  productPrice = 0,
  tiers,
  durations,
  isTariffsLoading = false,
  tariffsError = null,
  isSubmitting = false,
  errorMessage = "",
  loyaltyPointsAvailable = 0,
  onRetryTariffs,
  onClose,
  onSubmit,
  onTopUpPoints,
  onSetProductAvailability,
  onSetProductAuction,
  onSetProductOriginality,
  onSetProductOutOfStock,
  onSetProductWholesale,
  onSetProductBuyNFree,
  onSetProductRental,
  onSetProductFlashSale,
  onSetProductQa,
  onSetProductAffiliate,
  onSetProductLoyaltyPoints,
  onSetProductInstallment,
  onWholesaleSaved,
  onDeleteProduct,
  isAvailabilityTogglePending = false,
  isAuctionTogglePending = false,
  isOriginalityTogglePending = false,
  isOutOfStockTogglePending = false,
  isWholesaleTogglePending = false,
  isBuyNFreeTogglePending = false,
  isRentalTogglePending = false,
  isFlashSaleTogglePending = false,
  isQaTogglePending = false,
  isAffiliateTogglePending = false,
  isLoyaltyTogglePending = false,
  isInstallmentTogglePending = false,
  isDeletePending = false,
  manageErrorMessage = "",
  canManageEdit = true,
  canManageDelete = false,
  canManageToggleVisibility = true,
  sellerRaffleActive = false,
  onToggleRaffleParticipation,
  isRaffleParticipationPending = false,
  onInstallmentProgramSaved,
}: ProductPromotionModalProps) => {
  const styles = useProductPromotionModalStyles();
  const theme = useAppTheme();
  const resolvedProductName =
    String(product?.productName ?? productName).trim() || "Без названия";
  const resolvedProductPrice =
    product?.productPrice != null ? Number(product.productPrice) || 0 : productPrice;
  const showManageSection =
    product != null &&
    (typeof onSetProductAvailability === "function" ||
      typeof onSetProductAuction === "function" ||
      typeof onSetProductOriginality === "function" ||
      typeof onSetProductOutOfStock === "function" ||
      typeof onDeleteProduct === "function");
  const { activeTabId, setActiveTabId, isPromotionTab } = useProductPromotionModalTab({
    visible,
    showManageTab: showManageSection,
  });

  const defaultTier = tiers[0]?.tier ?? PRODUCT_PROMOTION_TIER_GOLD;
  const defaultDuration = durations[0]?.code ?? "";
  const [selectedTier, setSelectedTier] = useState(defaultTier);
  const [selectedDurationCode, setSelectedDurationCode] = useState(defaultDuration);
  const [payWithPoints, setPayWithPoints] = useState(false);
  const [isInstallmentProgramOpen, setIsInstallmentProgramOpen] = useState(false);
  const [isWholesaleOpen, setIsWholesaleOpen] = useState(false);
  const [isBuyNFreeOpen, setIsBuyNFreeOpen] = useState(false);
  const [isPointsSaleOpen, setIsPointsSaleOpen] = useState(false);
  // Товар за баллы не продвигается (решение 21.10.2026): вместо формы оплаты —
  // объяснение, кнопки оплаты нет вовсе.
  const isPointsSale = isProductPointsSaleActive(product);
  const [isOutOfStockLabelOpen, setIsOutOfStockLabelOpen] = useState(false);
  const [isRentalOpen, setIsRentalOpen] = useState(false);
  const [isFlashSaleOpen, setIsFlashSaleOpen] = useState(false);
  const [isPromoCodesOpen, setIsPromoCodesOpen] = useState(false);
  const [isAffiliateOpen, setIsAffiliateOpen] = useState(false);
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false);
  const bodyScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (!visible) {
      setIsInstallmentProgramOpen(false);
      setIsWholesaleOpen(false);
      setIsBuyNFreeOpen(false);
      setIsPointsSaleOpen(false);
      setIsOutOfStockLabelOpen(false);
      setIsRentalOpen(false);
      setIsFlashSaleOpen(false);
      setIsPromoCodesOpen(false);
      setIsAffiliateOpen(false);
      setIsLoyaltyOpen(false);
      return;
    }
    setSelectedTier(defaultTier);
    setSelectedDurationCode(defaultDuration);
    setPayWithPoints(false);
  }, [defaultDuration, defaultTier, visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    bodyScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [activeTabId, visible]);

  const selectedDuration = useMemo(
    () => durations.find((item) => item.code === selectedDurationCode) ?? null,
    [durations, selectedDurationCode],
  );

  const selectedTierMeta = useMemo(
    () => tiers.find((item) => item.tier === selectedTier) ?? null,
    [selectedTier, tiers],
  );

  const selectedAmountRub = useMemo(() => {
    if (!selectedDuration) {
      return 0;
    }
    return calculateProductPromotionAmountRub({
      productPrice: resolvedProductPrice,
      tier: selectedTier,
      durationCode: selectedDuration.code,
    });
  }, [resolvedProductPrice, selectedDuration, selectedTier]);

  const streakDiscountPercent = useActivePromoReturnStreakDiscountPercent({
    enabled: visible,
  });
  const chargeAmountRub = useMemo(
    () => applyPromoReturnStreakDiscount(selectedAmountRub, streakDiscountPercent),
    [selectedAmountRub, streakDiscountPercent],
  );
  const showStreakDiscount =
    streakDiscountPercent > 0 && chargeAmountRub < selectedAmountRub;
  const selectedAmountPoints = chargeAmountRub;
  const hasEnoughPoints = loyaltyPointsAvailable >= selectedAmountPoints;
  const showInsufficientHint =
    payWithPoints && selectedDuration != null && !hasEnoughPoints;
  const canSubmit =
    Boolean(selectedDuration) &&
    !isSubmitting &&
    tiers.length > 0 &&
    !(payWithPoints && !hasEnoughPoints);

  const handleSubmit = () => {
    if (!selectedDuration || isSubmitting || tiers.length === 0) {
      return;
    }
    if (payWithPoints && !hasEnoughPoints) {
      return;
    }
    void onSubmit(selectedTier, selectedDuration.code, { payWithPoints });
  };

  const renderPromotionBody = () => {
    if (isTariffsLoading) {
      return <ScreenLoadingState message={PRODUCT_PROMOTION_UI.LOADING_TARIFFS} />;
    }

    if (tariffsError) {
      return (
        <ScreenErrorState message={tariffsError.message} onRetry={onRetryTariffs} />
      );
    }

    return (
      <>
        <View style={[styles.overviewCard, styles.overviewCardOk]}>
          <View>
            <Text style={styles.overviewProductLabel}>
              {PRODUCT_PROMOTION_UI.PRODUCT_LABEL}
            </Text>
            <Text style={styles.overviewProductName} numberOfLines={2}>
              {resolvedProductName}
            </Text>
          </View>
        </View>

        <View>
          <Text style={styles.sectionTitle}>{PRODUCT_PROMOTION_UI.TIER_LABEL}</Text>
          <View style={styles.tierGrid}>
            {tiers.map((tier) => {
              const isSelected = selectedTier === tier.tier;
              const ratePercent = formatProductPromotionTierRatePercent(tier.tier);
              const tierStyle = resolveProductPromotionTierCardStyle(
                tier.tier,
                isSelected,
                theme.colors,
              );
              const chrome = getProductPromotionTierChrome(tier.tier, theme.colors);
              return (
                <Pressable
                  key={tier.tier}
                  style={[styles.tierCard, tierStyle.card]}
                  disabled={isSubmitting}
                  onPress={() => setSelectedTier(tier.tier)}
                >
                  {isSelected ? (
                    <View
                      style={[styles.tierCheck, { backgroundColor: chrome.accent }]}
                    >
                      <MaterialIcons
                        name="check"
                        size={14}
                        color={theme.colors.onContrast}
                      />
                    </View>
                  ) : null}
                  <Text
                    style={[
                      styles.tierBadge,
                      { backgroundColor: tierStyle.badge.backgroundColor },
                      tierStyle.badgeText,
                    ]}
                  >
                    {TIER_BADGE_LABELS[tier.tier] ?? tier.title}
                  </Text>
                  {ratePercent ? (
                    <Text style={styles.tierRate}>
                      {PRODUCT_PROMOTION_UI.TIER_RATE_HINT(ratePercent)}
                    </Text>
                  ) : null}
                  <Text style={styles.tierDescription}>{tier.description}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.planCard}>
          <Text style={styles.sectionTitle}>{PRODUCT_PROMOTION_UI.DURATION_LABEL}</Text>
          <View style={styles.durationRow}>
            {durations.map((duration) => {
              const listAmountRub = calculateProductPromotionAmountRub({
                productPrice: resolvedProductPrice,
                tier: selectedTier,
                durationCode: duration.code,
              });
              const amountRub = applyPromoReturnStreakDiscount(
                listAmountRub,
                streakDiscountPercent,
              );
              const isSelected = selectedDurationCode === duration.code;
              const durationStyle = resolveProductPromotionDurationChipStyle(
                isSelected,
                selectedTier,
                theme.colors,
              );
              return (
                <Pressable
                  key={duration.code}
                  style={[styles.durationChip, durationStyle.chip]}
                  disabled={isSubmitting}
                  onPress={() => setSelectedDurationCode(duration.code)}
                >
                  <Text style={styles.durationTitle}>{duration.title}</Text>
                  <Text style={[styles.durationPrice, durationStyle.price]}>
                    {PRODUCT_PROMOTION_UI.DURATION_PRICE_RUB(amountRub)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {selectedDuration && selectedTierMeta ? (
            <>
              <View style={styles.planDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  {PRODUCT_PROMOTION_UI.SUMMARY_TIER}
                </Text>
                <Text style={styles.summaryValueStrong}>{selectedTierMeta.title}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  {PRODUCT_PROMOTION_UI.SUMMARY_DURATION}
                </Text>
                <Text style={styles.summaryValueStrong}>
                  {PRODUCT_PROMOTION_UI.TARIFF_DURATION(selectedDuration.durationHours)}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryTotalRow]}>
                <Text style={styles.summaryValueBold}>
                  {PRODUCT_PROMOTION_UI.TOTAL_LABEL}
                </Text>
                <Text
                  style={[
                    styles.summaryTotalValue,
                    selectedTier === PRODUCT_PROMOTION_TIER_BANNER && {
                      color: theme.colors.danger,
                    },
                  ]}
                >
                  {payWithPoints
                    ? PRODUCT_PROMOTION_UI.TOTAL_POINTS(selectedAmountPoints)
                    : PRODUCT_PROMOTION_UI.TOTAL_RUB(chargeAmountRub)}
                </Text>
              </View>
              {showStreakDiscount ? (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    {PRODUCT_PROMOTION_UI.STREAK_DISCOUNT_BADGE(streakDiscountPercent)}
                  </Text>
                  <Text style={styles.summaryValueStrong}>
                    {PRODUCT_PROMOTION_UI.STREAK_LIST_PRICE(
                      selectedAmountRub,
                      payWithPoints ? "баллов" : "руб.",
                    )}
                  </Text>
                </View>
              ) : null}
            </>
          ) : null}

          <View style={styles.payToggle}>
            <ProductManageToggleRow
              title={PRODUCT_PROMOTION_UI.PAY_WITH_POINTS_LABEL}
              description={`${PRODUCT_PROMOTION_UI.PAY_WITH_POINTS_HINT}. ${PRODUCT_PROMOTION_UI.POINTS_BALANCE(loyaltyPointsAvailable)}`}
              checked={payWithPoints}
              disabled={isSubmitting}
              onCheckedChange={(next) => {
                setPayWithPoints(next);
              }}
            />
          </View>

          {showInsufficientHint ? (
            <Text style={styles.pointsHint} accessibilityRole="text">
              {PRODUCT_PROMOTION_UI.INSUFFICIENT_POINTS(
                selectedAmountPoints,
                loyaltyPointsAvailable,
              )}{" "}
              {typeof onTopUpPoints === "function" ? (
                <Text
                  style={styles.topUpLink}
                  onPress={isSubmitting ? undefined : onTopUpPoints}
                  accessibilityRole="link"
                >
                  {PRODUCT_PROMOTION_UI.TOP_UP_POINTS}
                </Text>
              ) : null}
            </Text>
          ) : null}
        </View>

        {errorMessage ? (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Text style={styles.error}>{errorMessage}</Text>
          </View>
        ) : null}
      </>
    );
  };

  const renderBody = () => {
    if (isPromotionTab && isPointsSale) {
      return (
        <Text style={styles.tierDescription} accessibilityRole="text">
          {PRODUCT_POINTS_SALE_PROMOTION_FORBIDDEN_MESSAGE}
        </Text>
      );
    }
    if (isPromotionTab) {
      return renderPromotionBody();
    }

    if (product == null || !showManageSection) {
      return null;
    }

    return (
      <ProductPromotionManageTab
        product={product}
        onSetAvailability={onSetProductAvailability}
        onSetAuction={onSetProductAuction}
        onSetOriginality={onSetProductOriginality}
        onSetOutOfStock={onSetProductOutOfStock}
        onSetWholesale={onSetProductWholesale}
        onSetBuyNFree={onSetProductBuyNFree}
        onSetRental={onSetProductRental}
        onSetFlashSale={onSetProductFlashSale}
        onSetQa={onSetProductQa}
        onSetAffiliate={onSetProductAffiliate}
        onSetLoyaltyPoints={onSetProductLoyaltyPoints}
        onSetInstallment={onSetProductInstallment}
        onDelete={onDeleteProduct}
        isAvailabilityTogglePending={isAvailabilityTogglePending}
        isAuctionTogglePending={isAuctionTogglePending}
        isOriginalityTogglePending={isOriginalityTogglePending}
        isOutOfStockTogglePending={isOutOfStockTogglePending}
        isWholesaleTogglePending={isWholesaleTogglePending}
        isBuyNFreeTogglePending={isBuyNFreeTogglePending}
        isRentalTogglePending={isRentalTogglePending}
        isFlashSaleTogglePending={isFlashSaleTogglePending}
        isQaTogglePending={isQaTogglePending}
        isAffiliateTogglePending={isAffiliateTogglePending}
        isLoyaltyTogglePending={isLoyaltyTogglePending}
        isInstallmentTogglePending={isInstallmentTogglePending}
        isDeletePending={isDeletePending}
        errorMessage={manageErrorMessage}
        canEdit={canManageEdit}
        canDelete={canManageDelete}
        canToggleVisibility={canManageToggleVisibility}
        sellerRaffleActive={sellerRaffleActive}
        onToggleRaffleParticipation={onToggleRaffleParticipation}
        isRaffleParticipationPending={isRaffleParticipationPending}
        onOpenInstallmentProgram={() => setIsInstallmentProgramOpen(true)}
        onOpenWholesaleSettings={() => setIsWholesaleOpen(true)}
        onOpenBuyNFreeSettings={() => setIsBuyNFreeOpen(true)}
        onOpenPointsSaleSettings={() => setIsPointsSaleOpen(true)}
        onOpenOutOfStockSettings={() => setIsOutOfStockLabelOpen(true)}
        onOpenRentalSettings={() => setIsRentalOpen(true)}
        onOpenFlashSaleSettings={() => setIsFlashSaleOpen(true)}
        onOpenPromoCodesSettings={() => setIsPromoCodesOpen(true)}
        onOpenAffiliateSettings={() => setIsAffiliateOpen(true)}
        onOpenLoyaltySettings={() => setIsLoyaltyOpen(true)}
        isSubmitting={isSubmitting}
      />
    );
  };

  return (
    <>
      <Modal
        visible={visible}
        animationType={Platform.OS === "web" ? "none" : "slide"}
        transparent
        onRequestClose={onClose}
      >
        <View style={styles.overlay} pointerEvents="box-none">
          <ModalSheetGradientBackdrop />
          <View style={styles.card} pointerEvents="auto">
            <View style={styles.headerRow}>
              <Text style={styles.title}>{PRODUCT_PROMOTION_UI.MODAL_TITLE}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={PRODUCT_PROMOTION_UI.CLOSE}
                disabled={isSubmitting}
                style={({ pressed }) => [
                  styles.closeCircleButton,
                  pressed && styles.closeCircleButtonPressed,
                  isSubmitting && styles.buttonDisabled,
                ]}
                onPress={onClose}
              >
                <MaterialIcons name="close" size={18} color={theme.colors.textMuted} />
              </Pressable>
            </View>

            {showManageSection ? (
              <View style={styles.headerAddon}>
                <ProductPromotionModalTabs
                  activeTabId={activeTabId}
                  onTabChange={(tabId) => setActiveTabId(tabId as typeof activeTabId)}
                  showManageTab={showManageSection}
                />
              </View>
            ) : null}

            {isPromotionTab ? (
              <ScrollView
                ref={bodyScrollRef}
                style={styles.bodyScroll}
                contentContainerStyle={styles.body}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
              >
                {renderBody()}
              </ScrollView>
            ) : (
              <ScrollView
                style={styles.bodyScroll}
                contentContainerStyle={styles.body}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
              >
                {renderBody()}
              </ScrollView>
            )}

            {isPromotionTab && !isPointsSale ? (
              <View style={styles.footer}>
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    styles.primaryButtonFull,
                    pressed && styles.buttonPressed,
                    (isTariffsLoading || Boolean(tariffsError) || !canSubmit) &&
                      styles.buttonDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={isTariffsLoading || Boolean(tariffsError) || !canSubmit}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={theme.colors.onContrast} />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {payWithPoints
                        ? PRODUCT_PROMOTION_UI.SUBMIT_POINTS
                        : PRODUCT_PROMOTION_UI.SUBMIT_RUB}
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}
          </View>
          {isInstallmentProgramOpen && product?._id != null ? (
            <InstallmentProgramModal
              embedded
              visible
              productId={String(product._id)}
              productName={resolvedProductName}
              productPrice={resolvedProductPrice}
              onClose={() => setIsInstallmentProgramOpen(false)}
              onSaved={onInstallmentProgramSaved}
            />
          ) : null}
          {isWholesaleOpen ? (
            <WholesalePriceModal
              embedded
              visible
              product={product}
              onClose={() => setIsWholesaleOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
          {isPointsSaleOpen ? (
            <ProductPointsSaleModal
              embedded
              visible
              product={product}
              onClose={() => setIsPointsSaleOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
          {isBuyNFreeOpen ? (
            <ProductBuyNFreeModal
              embedded
              visible
              product={product}
              onClose={() => setIsBuyNFreeOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
          {isOutOfStockLabelOpen ? (
            <ProductOutOfStockLabelModal
              embedded
              visible
              product={product}
              onClose={() => setIsOutOfStockLabelOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
          {isRentalOpen ? (
            <ProductRentalManageModal
              embedded
              visible
              product={product}
              onClose={() => setIsRentalOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
          {isFlashSaleOpen ? (
            <ProductFlashSaleModal
              embedded
              visible
              product={product}
              onClose={() => setIsFlashSaleOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
          {isPromoCodesOpen ? (
            <ProductPromoCodesModal
              embedded
              visible
              product={product}
              onClose={() => setIsPromoCodesOpen(false)}
              onSaved={(payload) => {
                if (product) {
                  onWholesaleSaved?.({
                    ...product,
                    productHasActivePromoCodes: payload.productHasActivePromoCodes,
                  });
                }
              }}
            />
          ) : null}
          {isAffiliateOpen ? (
            <AffiliatePercentModal
              embedded
              visible
              product={product}
              onClose={() => setIsAffiliateOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
          {isLoyaltyOpen ? (
            <ProductLoyaltyPointsModal
              embedded
              visible
              product={product}
              onClose={() => setIsLoyaltyOpen(false)}
              onSaved={onWholesaleSaved}
            />
          ) : null}
        </View>
      </Modal>
    </>
  );
};
