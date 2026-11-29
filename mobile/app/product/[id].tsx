import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { isProductPurchasableViaCart } from "@molha/api-contract";

import { resolveProductImageUrls } from "@/entities/product/lib/resolveProductImageUrls";
import { resolveProductPreviewVideoUrl } from "@/entities/product/lib/resolveProductPreviewVideoUrl";
import { getProductSellerId } from "@/entities/product/lib/getProductSellerId";
import { setProductInstallmentEnabled } from "@/entities/installment/lib/setProductInstallmentEnabled";
import {
  buildAffiliateManageToggleBody,
  resolveAffiliateEnableLoyaltyGate,
} from "@izibuy/shared-lib";
import {
  canSellerDeleteProduct,
  canSellerEditProduct,
  canSellerToggleCatalogVisibility,
} from "@/entities/product/lib/getProductModerationUi";
import { getProductPurchaseLimit } from "@/entities/product/lib/getProductPurchaseLimit";
import { resolveProductPurchaseBlockState } from "@/entities/product/lib/resolveProductPurchaseBlockState";
import { resolveProductSellerClosedPurchaseState } from "@/entities/product/lib/resolveProductSellerClosedPurchaseState";
import { useCatalogProductQuery } from "@/entities/product/model/useCatalogProductQuery";
import { useMyProductMutations } from "@/entities/product/model/useMyProductMutations";
import { useProductDetailTabs } from "@/entities/product/model/useProductDetailTabs";
import { useProductPromotionTariffsQuery } from "@/entities/product/model/useProductPromotionTariffsQuery";
import { useRecordProductViewMutation } from "@/entities/product/model/useRecordProductViewMutation";
import { useRequestProductPromotionMutation } from "@/entities/product/model/useRequestProductPromotionMutation";
import { useMyProductReportStatusQuery } from "@/entities/product-report/model/useMyProductReportStatusQuery";
import { useMyLoyaltyPointsStatusQuery } from "@/entities/user/model/useMyLoyaltyPointsStatusQuery";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { useUserAccess } from "@/entities/access/model/useUserAccess";
import { ProductDealActions } from "@/entities/deal-request/ui/ProductDealActions";
import { ProductDetailPurchaseActions } from "@/features/product-detail/ui/ProductDetailPurchaseActions";
import { ProductDetailMediaSection } from "@/features/product-detail/ui/ProductDetailMediaSection";
import { ProductDetailTabBar } from "@/features/product-detail/ui/ProductDetailTabBar";
import { ProductDetailsDetailsTab } from "@/features/product-detail/ui/ProductDetailsDetailsTab";
import {
  ProductAuctionTab,
  type ProductAuctionDockFooter,
} from "@/features/product-detail/ui/ProductAuctionTab";
import {
  ProductInstallmentTab,
  type ProductInstallmentDockFooter,
} from "@/features/product-detail/ui/ProductInstallmentTab";
import { ProductCompareTab } from "@/features/product-detail/ui/ProductCompareTab";
import { ProductQaTab } from "@/features/product-detail/ui/ProductQaTab";
import { ProductReviewsTab } from "@/features/product-detail/ui/ProductReviewsTab";
import {
  isProductSimilarScrollNearEnd,
  ProductSimilarTab,
} from "@/features/product-detail/ui/ProductSimilarTab";
import { ProductDetailsPageEnterShell } from "@/features/product-detail/ui/ProductDetailsPageEnterShell";
import { ProductDetailsSkeleton } from "@/features/product-detail/ui/ProductDetailsSkeleton";
import { ProductPromotionModal } from "@/features/product-promotion/ui/ProductPromotionModal";
import { useProductPromotionManageSupport } from "@/features/product-promotion/model/useProductPromotionManageSupport";
import { ReportProductModal } from "@/features/product-report/ui/ReportProductModal";
import { invalidatePromoReturnStreak } from "@/entities/promo-return-streak/model/usePromoReturnStreak";
import {
  catalogQueryKeys,
  loyaltyPointsQueryKeys,
  myProductsQueryKeys,
} from "@/shared/api";
import {
  API_CLIENT_UI,
  INSTALLMENT_UI,
  PRODUCT_CARD_UI,
  PRODUCT_PROMOTION_UI,
  PRODUCT_REPORT_UI,
} from "@/shared/config";
import { confirmDestructiveAction } from "@/shared/lib/confirmDestructiveAction";
import { formatApiErrorMessage } from "@/shared/lib";
import { useVisualViewportKeyboardBottomInset } from "@/shared/lib/useVisualViewportKeyboardBottomInset";
import { useProductDetailPageLayout } from "@/shared/model/useProductDetailPageLayout";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useProductDetailScreenStyles } from "@/shared/theme/catalogProductStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ScreenErrorState } from "@/shared/ui/ScreenStates";

export default function ProductDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useProductDetailScreenStyles();
  const { centeredContentStyle } = useScreenLayout();
  const pageLayout = useProductDetailPageLayout();
  const queryClient = useQueryClient();
  const keyboardBottomInset = useVisualViewportKeyboardBottomInset();
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = Array.isArray(id) ? id[0] : (id ?? "");
  const productQuery = useCatalogProductQuery(productId);
  const isAuthorized = useIsAuthorized();
  const sessionQuery = useAuthSessionQuery();
  const recordViewMutation = useRecordProductViewMutation();
  const recordProductViewRef = useRef(recordViewMutation.mutate);
  recordProductViewRef.current = recordViewMutation.mutate;
  const requestPromotionMutation = useRequestProductPromotionMutation();
  const { patchMutation, deleteMutation } = useMyProductMutations();
  const { isAdmin } = useUserAccess();
  const reportStatusQuery = useMyProductReportStatusQuery({
    productId,
    enabled: isAuthorized,
  });
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [promotionModalVisible, setPromotionModalVisible] = useState(false);
  const [installmentDock, setInstallmentDock] =
    useState<ProductInstallmentDockFooter | null>(null);
  const [auctionDock, setAuctionDock] = useState<ProductAuctionDockFooter | null>(null);
  const [promotionErrorMessage, setPromotionErrorMessage] = useState("");
  const [manageErrorMessage, setManageErrorMessage] = useState("");
  const [isAvailabilityTogglePending, setIsAvailabilityTogglePending] = useState(false);
  const [isAuctionTogglePending, setIsAuctionTogglePending] = useState(false);
  const [isOriginalityTogglePending, setIsOriginalityTogglePending] = useState(false);
  const [isOutOfStockTogglePending, setIsOutOfStockTogglePending] = useState(false);
  const [isWholesaleTogglePending, setIsWholesaleTogglePending] = useState(false);
  const [isBuyNFreeTogglePending, setIsBuyNFreeTogglePending] = useState(false);
  const [isAffiliateTogglePending, setIsAffiliateTogglePending] = useState(false);
  const [isLoyaltyTogglePending, setIsLoyaltyTogglePending] = useState(false);
  const [isInstallmentTogglePending, setIsInstallmentTogglePending] = useState(false);
  const [reportSuccessMessage, setReportSuccessMessage] = useState("");
  const [viewerCount, setViewerCount] = useState<number | null>(null);

  const promotionTariffsQuery = useProductPromotionTariffsQuery(promotionModalVisible);
  const product = productQuery.data as Record<string, unknown> | undefined;
  const currentUserId = sessionQuery.data?.user?._id ?? null;
  const isViewerOwnProduct =
    Boolean(currentUserId) &&
    getProductSellerId(product) != null &&
    getProductSellerId(product) === String(currentUserId);
  const loyaltyPointsQuery = useMyLoyaltyPointsStatusQuery(
    isAuthorized && (promotionModalVisible || isViewerOwnProduct),
  );

  const syncPromotionProduct = useCallback(
    (updated: Record<string, unknown> & { _id: string }) => {
      queryClient.setQueryData(catalogQueryKeys.product(productId), (prev) =>
        prev && typeof prev === "object"
          ? { ...(prev as Record<string, unknown>), ...updated }
          : prev,
      );
    },
    [productId, queryClient],
  );

  const {
    activeTab,
    setActiveTab,
    tabs,
    showTabs,
    isOwnProduct,
    auctionUi,
    installmentActive,
    topStatFieldKeys,
    handleAuctionShortcut,
    handleInstallmentShortcut,
    handleCompareShortcut,
    handleQaShortcut,
    showQaTab,
    showCompareTab,
  } = useProductDetailTabs({
    product,
    currentUserId,
  });

  const promotionProduct =
    isOwnProduct && product?._id != null
      ? (product as Record<string, unknown> & { _id: string })
      : null;

  const manageSupport = useProductPromotionManageSupport({
    product: promotionProduct,
    syncProduct: syncPromotionProduct,
    setManageErrorMessage,
    enabled: promotionModalVisible && isOwnProduct,
  });

  useEffect(() => {
    if (!isAuthorized || !productId || isOwnProduct) {
      return;
    }
    recordProductViewRef.current(productId, {
      onSuccess: (result) => {
        setViewerCount(result.uniqueViewerCount);
      },
    });
  }, [isAuthorized, isOwnProduct, productId]);

  const handleInstallmentDockChange = useCallback(
    (footer: ProductInstallmentDockFooter | null) => {
      setInstallmentDock((prev) => {
        if (footer === null) {
          return prev === null ? prev : null;
        }
        if (
          prev !== null &&
          prev.disabled === footer.disabled &&
          prev.label === footer.label
        ) {
          return prev;
        }
        return footer;
      });
    },
    [],
  );

  const handleAuctionDockChange = useCallback(
    (footer: ProductAuctionDockFooter | null) => {
      setAuctionDock((prev) => {
        if (footer === null) {
          return prev === null ? prev : null;
        }
        if (
          prev !== null &&
          prev.disabled === footer.disabled &&
          prev.label === footer.label
        ) {
          return prev;
        }
        return footer;
      });
    },
    [],
  );

  useEffect(() => {
    if (activeTab !== "installment") {
      setInstallmentDock(null);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "auction") {
      setAuctionDock(null);
    }
  }, [activeTab]);

  const handleClosePromotionModal = useCallback(() => {
    setPromotionModalVisible(false);
    setPromotionErrorMessage("");
    setManageErrorMessage("");
  }, []);

  const handleInstallmentProgramSaved = useCallback(
    async (productPatch?: Record<string, unknown>) => {
      manageSupport.handleInstallmentProgramSaved(productPatch);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: myProductsQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: catalogQueryKeys.all }),
      ]);
      handleClosePromotionModal();
      router.replace("/hub/my-products");
    },
    [handleClosePromotionModal, manageSupport, queryClient, router],
  );

  const isSimilarTab = activeTab === "similar";
  const similarLoadMoreRef = useRef<(() => void) | null>(null);
  const similarLoadMoreLockUntilRef = useRef(0);

  const handleRegisterSimilarLoadMore = useCallback((loadMore: (() => void) | null) => {
    similarLoadMoreRef.current = loadMore;
  }, []);

  const handleProductScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!isSimilarTab) {
        return;
      }
      const now = Date.now();
      if (now < similarLoadMoreLockUntilRef.current) {
        return;
      }
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      if (
        isProductSimilarScrollNearEnd({
          contentOffsetY: contentOffset.y,
          contentHeight: contentSize.height,
          layoutHeight: layoutMeasurement.height,
        })
      ) {
        similarLoadMoreLockUntilRef.current = now + 800;
        similarLoadMoreRef.current?.();
      }
    },
    [isSimilarTab],
  );

  if (productQuery.isPending) {
    return (
      <View style={{ flex: 1 }}>
        <ProductDetailsSkeleton />
      </View>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <View style={{ flex: 1 }}>
        <ScreenErrorState
          message={formatApiErrorMessage(
            productQuery.error,
            API_CLIENT_UI.FETCH_CATALOG_PRODUCT_FALLBACK,
          )}
          onRetry={() => productQuery.refetch()}
        />
      </View>
    );
  }

  const productRecord: Record<string, unknown> = {
    ...(product as Record<string, unknown>),
    ...(viewerCount != null ? { uniqueViewerCount: viewerCount } : {}),
  };

  const imageUrls = resolveProductImageUrls(productRecord);
  const previewVideoUrl = resolveProductPreviewVideoUrl(productRecord);
  const name = String(productRecord.productName ?? "").trim() || "Без названия";
  const isAvailable = productRecord.productIsAvailable !== false;
  const hasPendingReport = reportStatusQuery.data?.hasPendingReport ?? false;
  const loyaltyPointsBalance = loyaltyPointsQuery.data?.loyaltyPointsBalance ?? 0;
  const productPrice = Number(productRecord.productPrice) || 0;
  const purchaseLimit = getProductPurchaseLimit(productRecord);
  const isProductOutOfStock = productRecord.productOutOfStock === true;
  const { isPurchaseBlocked, blockedLabel } =
    resolveProductPurchaseBlockState(productRecord);
  const { isSellerClosed, closedLabel: sellerClosedLabel } =
    resolveProductSellerClosedPurchaseState(productRecord);
  // Авто, недвижимость и услуги в корзину не кладут: кнопки покупки у них нет
  // вовсе, в том числе «Нет в наличии» и «У нас закрыто» — они про заказ
  // (паритет web `resolveProductPurchaseButtonState.js`).
  const viaCart = isProductPurchasableViaCart(productRecord);
  const canShowAddToCart =
    viaCart &&
    !isOwnProduct &&
    isAvailable &&
    purchaseLimit > 0 &&
    !isProductOutOfStock &&
    !isPurchaseBlocked &&
    !isSellerClosed;
  const showOutOfStockPurchaseButton = viaCart && !isOwnProduct && isProductOutOfStock;
  const showBlockedPurchaseButton = !isOwnProduct && isPurchaseBlocked;
  const showSellerClosedPurchaseButton =
    viaCart &&
    !isOwnProduct &&
    isSellerClosed &&
    !isPurchaseBlocked &&
    !isProductOutOfStock;
  // Своё объявление: на месте «В корзину» неактивная «Свой товар», как на сайте.
  const showOwnProductPurchaseButton = isOwnProduct;
  const showManageActions = (isOwnProduct || isAdmin) && activeTab === "details";
  const hasOpenSalesLocked = productRecord.hasOpenSales === true;
  const showMobilePurchaseDock =
    !pageLayout.isPageSplit &&
    activeTab === "details" &&
    (canShowAddToCart ||
      showOutOfStockPurchaseButton ||
      showBlockedPurchaseButton ||
      showSellerClosedPurchaseButton ||
      showOwnProductPurchaseButton ||
      auctionUi.auctionActive ||
      installmentActive);
  // Авто, недвижимость, услуги: в панели вместо «В корзину» — заявка и телефон
  // (паритет web `showMobileDealDock`).
  const showMobileDealDock =
    !pageLayout.isPageSplit &&
    activeTab === "details" &&
    !showMobilePurchaseDock &&
    !viaCart &&
    !isOwnProduct;
  const showInstallmentDock =
    !pageLayout.isPageSplit && activeTab === "installment" && installmentDock != null;
  const showAuctionDock =
    !pageLayout.isPageSplit && activeTab === "auction" && auctionDock != null;
  /** Без bottom nav: dock «Назад» + CTA у нижнего края (safe-area в padding). */
  const showAnyMobileDock =
    showMobilePurchaseDock ||
    showMobileDealDock ||
    showInstallmentDock ||
    showAuctionDock;
  const scrollPaddingBottom = pageLayout.resolveScrollPaddingBottom(
    insets.bottom,
    showAnyMobileDock,
    0,
  );
  const handleDockBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };
  const dockBottomStyle = {
    bottom: 0,
    paddingBottom: Math.max(10.4, insets.bottom),
  };
  const isAltTab =
    activeTab === "reviews" ||
    activeTab === "qa" ||
    activeTab === "similar" ||
    activeTab === "compare" ||
    activeTab === "auction" ||
    activeTab === "installment";

  const handleAdminDelete = () => {
    if (!isAdmin || hasOpenSalesLocked || deleteMutation.isPending) {
      return;
    }
    confirmDestructiveAction({
      title: PRODUCT_CARD_UI.DELETE_PRODUCT,
      message: PRODUCT_CARD_UI.DELETE_CONFIRM_QUESTION,
      confirmLabel: PRODUCT_CARD_UI.DELETE_CONFIRM_YES,
      cancelLabel: PRODUCT_CARD_UI.DELETE_CONFIRM_CANCEL,
      onConfirm: () => {
        void (async () => {
          try {
            await deleteMutation.mutateAsync(productId);
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)");
            }
          } catch (error) {
            Alert.alert(
              PRODUCT_CARD_UI.DELETE_PRODUCT,
              formatApiErrorMessage(error, API_CLIENT_UI.DELETE_MY_PRODUCT_FALLBACK),
            );
          }
        })();
      },
    });
  };

  const handleReportPress = () => {
    if (!isAuthorized) {
      router.push("/(auth)/login");
      return;
    }
    setReportSuccessMessage("");
    setReportModalVisible(true);
  };

  const handleReportSubmitted = () => {
    setReportSuccessMessage(PRODUCT_REPORT_UI.SUCCESS);
    void reportStatusQuery.refetch();
  };

  const handleOpenPromotionModal = () => {
    setPromotionErrorMessage("");
    setManageErrorMessage("");
    setPromotionModalVisible(true);
  };

  const handleSubmitPromotion = async (
    tier: number,
    tariffCode: string,
    options?: { payWithPoints?: boolean },
  ) => {
    const payWithPoints = options?.payWithPoints === true;
    setPromotionErrorMessage("");
    try {
      const result = await requestPromotionMutation.mutateAsync({
        productId,
        tier,
        tariffCode,
        paymentMethod: payWithPoints ? "points" : "sbp",
      });
      await Promise.all([
        productQuery.refetch(),
        queryClient.invalidateQueries({ queryKey: loyaltyPointsQueryKeys.status() }),
        queryClient.invalidateQueries({ queryKey: catalogQueryKeys.all }),
        invalidatePromoReturnStreak(queryClient),
      ]);
      handleClosePromotionModal();
      const fallbackMessage = payWithPoints
        ? PRODUCT_PROMOTION_UI.SUCCESS_POINTS
        : PRODUCT_PROMOTION_UI.SUCCESS_DEFAULT;
      Alert.alert(result.message ?? fallbackMessage);
    } catch (error) {
      setPromotionErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.REQUEST_PRODUCT_PROMOTION_FALLBACK,
      );
    }
  };

  const handleTopUpPromotionPoints = () => {
    handleClosePromotionModal();
    router.push("/hub/loyalty-points" as never);
  };

  const handleSetMyProductAvailability = async (
    targetProductId: string,
    isAvailable: boolean,
  ) => {
    setIsAvailabilityTogglePending(true);
    setManageErrorMessage("");
    try {
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body: { productIsAvailable: isAvailable },
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsAvailabilityTogglePending(false);
    }
  };

  const handleSetProductAuction = async (
    targetProductId: string,
    auctionEnabled: boolean,
  ) => {
    setIsAuctionTogglePending(true);
    setManageErrorMessage("");
    try {
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body: { productAuctionEnabled: auctionEnabled },
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsAuctionTogglePending(false);
    }
  };

  const handleSetProductOriginality = async (
    targetProductId: string,
    isOriginal: boolean,
  ) => {
    setIsOriginalityTogglePending(true);
    setManageErrorMessage("");
    try {
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body: { productIsOriginal: isOriginal },
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsOriginalityTogglePending(false);
    }
  };

  const handleSetProductOutOfStock = async (
    targetProductId: string,
    outOfStock: boolean,
  ) => {
    setIsOutOfStockTogglePending(true);
    setManageErrorMessage("");
    try {
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body: { productOutOfStock: outOfStock },
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsOutOfStockTogglePending(false);
    }
  };

  const handleSetProductWholesale = async (
    targetProductId: string,
    wholesaleEnabled: boolean,
  ) => {
    setIsWholesaleTogglePending(true);
    setManageErrorMessage("");
    try {
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body: { productWholesaleEnabled: wholesaleEnabled },
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsWholesaleTogglePending(false);
    }
  };

  const handleSetProductBuyNFree = async (
    targetProductId: string,
    buyNFreeEnabled: boolean,
  ) => {
    setIsBuyNFreeTogglePending(true);
    setManageErrorMessage("");
    try {
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body: { productBuyNFreeEnabled: buyNFreeEnabled },
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsBuyNFreeTogglePending(false);
    }
  };

  const handleSetProductAffiliate = async (
    targetProductId: string,
    affiliateEnabled: boolean,
  ) => {
    setIsAffiliateTogglePending(true);
    setManageErrorMessage("");
    try {
      if (affiliateEnabled && productRecord?.affiliateEnabled !== true) {
        const gate = resolveAffiliateEnableLoyaltyGate({
          productPrice: productRecord?.productPrice,
          affiliatePercent: productRecord?.affiliatePercent,
          loyaltyPointsBalance: loyaltyPointsQuery.data?.loyaltyPointsBalance ?? 0,
          loyaltyPointsReserved: loyaltyPointsQuery.data?.loyaltyPointsReserved ?? 0,
        });
        if (!gate.ok) {
          setManageErrorMessage(gate.message);
          return;
        }
      }
      const body = buildAffiliateManageToggleBody(productRecord, affiliateEnabled);
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body,
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsAffiliateTogglePending(false);
    }
  };

  const handleSetProductLoyaltyPoints = async (
    targetProductId: string,
    loyaltyPointsPerUnit: number,
  ) => {
    const nextPoints = Math.max(0, Math.floor(Number(loyaltyPointsPerUnit)) || 0);
    setIsLoyaltyTogglePending(true);
    setManageErrorMessage("");
    try {
      const updated = await patchMutation.mutateAsync({
        productId: targetProductId,
        body: { loyaltyPointsPerUnit: nextPoints },
      });
      syncPromotionProduct(updated as Record<string, unknown> & { _id: string });
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
    } finally {
      setIsLoyaltyTogglePending(false);
    }
  };

  const handleWholesaleSaved = (updated: Record<string, unknown> & { _id: string }) => {
    syncPromotionProduct(updated);
  };

  const handleSetProductInstallment = async (
    targetProductId: string,
    installmentEnabled: boolean,
  ) => {
    setIsInstallmentTogglePending(true);
    setManageErrorMessage("");
    try {
      const result = await setProductInstallmentEnabled(
        targetProductId,
        installmentEnabled,
      );
      if (result.needsSetup) {
        return { needsSetup: true };
      }
      const nextEnabled = result.productInstallmentEnabled === true;
      syncPromotionProduct({
        _id: targetProductId,
        productInstallmentEnabled: nextEnabled,
      } as Record<string, unknown> & { _id: string });
      await queryClient.invalidateQueries({ queryKey: myProductsQueryKeys.all });
      return { productInstallmentEnabled: nextEnabled };
    } catch (error) {
      setManageErrorMessage(
        error instanceof Error
          ? error.message
          : API_CLIENT_UI.PATCH_MY_PRODUCT_FALLBACK,
      );
      return undefined;
    } finally {
      setIsInstallmentTogglePending(false);
    }
  };

  const detailsTabProps = {
    product: productRecord,
    topStatFieldKeys,
    onOpenInstallmentTab: handleInstallmentShortcut,
    onOpenCompareTab: handleCompareShortcut,
    onOpenQaTab: handleQaShortcut,
    onOpenAuctionTab: handleAuctionShortcut,
    showQaTab,
    showCompareTab,
    isOwnProduct,
    auctionActive: auctionUi.auctionActive,
    canShowAddToCart,
    showOutOfStockPurchaseButton,
    showBlockedPurchaseButton,
    blockedPurchaseLabel: blockedLabel,
    showSellerClosedPurchaseButton,
    sellerClosedPurchaseLabel: sellerClosedLabel,
    showOwnProductPurchaseButton,
    showInlinePurchaseActions: pageLayout.isPageSplit,
    isAuthorized,
    onRequestLogin: () => {
      router.push("/(auth)/login");
    },
  };

  const renderAltTabPanel = () => (
    <>
      {activeTab === "reviews" ? (
        <ProductReviewsTab
          productId={productId}
          isAuthorized={isAuthorized}
          isUserDataConfirmed={sessionQuery.data?.user?.isUserDataConfirmed === true}
          isOwnProduct={isOwnProduct}
        />
      ) : null}
      {activeTab === "qa" ? (
        <ProductQaTab
          productId={productId}
          isAuthorized={isAuthorized}
          isOwnProduct={isOwnProduct}
        />
      ) : null}
      {activeTab === "compare" ? (
        <ProductCompareTab productId={productId} enabled />
      ) : null}
      {activeTab === "auction" ? (
        <ProductAuctionTab
          productId={productId}
          auctionActive={auctionUi.auctionActive}
          completedOnce={auctionUi.completedOnce}
          isAuthorized={isAuthorized}
          isUserDataConfirmed={sessionQuery.data?.user?.isUserDataConfirmed === true}
          isOwnProduct={isOwnProduct}
          dockSubmit={!pageLayout.isPageSplit}
          onDockFooterChange={handleAuctionDockChange}
          isPurchaseBlocked={isPurchaseBlocked || showSellerClosedPurchaseButton}
          blockedPurchaseLabel={isPurchaseBlocked ? blockedLabel : sellerClosedLabel}
        />
      ) : null}
      {activeTab === "installment" ? (
        <ProductInstallmentTab
          productId={productId}
          product={productRecord}
          productPrice={productPrice}
          installmentEnabled={productRecord.productInstallmentEnabled === true}
          isAuthorized={isAuthorized}
          isUserDataConfirmed={sessionQuery.data?.user?.isUserDataConfirmed === true}
          isOwnProduct={isOwnProduct}
          defaultUser={sessionQuery.data?.user ?? null}
          dockSubmit={!pageLayout.isPageSplit}
          onDockFooterChange={handleInstallmentDockChange}
          isPurchaseBlocked={isPurchaseBlocked || showSellerClosedPurchaseButton}
          blockedPurchaseLabel={isPurchaseBlocked ? blockedLabel : sellerClosedLabel}
        />
      ) : null}
    </>
  );

  const renderManageActions = () =>
    showManageActions ? (
      <View style={styles.mobileInlineActions}>
        {isOwnProduct ? (
          <AppButton
            label={PRODUCT_CARD_UI.PROMOTION_BUTTON}
            variant="contrast"
            onPress={handleOpenPromotionModal}
            disabled={deleteMutation.isPending}
            style={styles.sellerActionButton}
          />
        ) : null}
        {isOwnProduct || isAdmin ? (
          <AppButton
            label={PRODUCT_CARD_UI.EDIT_PRODUCT}
            variant="outline"
            onPress={() => router.push(`/edit-product/${productId}`)}
            disabled={deleteMutation.isPending}
            style={styles.sellerActionButton}
          />
        ) : null}
        {isAdmin ? (
          <AppButton
            label={
              deleteMutation.isPending
                ? PRODUCT_CARD_UI.DELETE_PRODUCT_PENDING
                : PRODUCT_CARD_UI.DELETE_PRODUCT
            }
            variant="outline"
            onPress={handleAdminDelete}
            disabled={hasOpenSalesLocked || deleteMutation.isPending}
            style={styles.sellerActionButton}
          />
        ) : null}
        {hasOpenSalesLocked && isAdmin ? (
          <Text style={styles.reportSuccess}>
            {PRODUCT_CARD_UI.OPEN_SALES_LOCKED_HINT}
          </Text>
        ) : null}
      </View>
    ) : null;

  return (
    <ProductDetailsPageEnterShell>
      <View
        style={[styles.screen, { paddingTop: insets.top }, pageLayout.pageShellStyle]}
      >
        <View style={[styles.scrollArea, centeredContentStyle]}>
          <KeyboardAvoidingView
            style={styles.scrollArea}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
          >
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={[
                styles.container,
                pageLayout.isPageSplit && styles.containerSplit,
                !showMobilePurchaseDock &&
                  !showMobileDealDock &&
                  !showInstallmentDock &&
                  !showAuctionDock &&
                  styles.containerNoDock,
                { paddingBottom: scrollPaddingBottom },
                keyboardBottomInset > 0 ? { paddingBottom: keyboardBottomInset } : null,
              ]}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={Platform.OS !== "web"}
              automaticallyAdjustsScrollIndicatorInsets={Platform.OS !== "web"}
              onScroll={handleProductScroll}
              scrollEventThrottle={16}
            >
              {pageLayout.isPageSplit ? (
                <View style={styles.pageWideLayout}>
                  <View style={styles.pageWideTop}>
                    <View style={styles.pageWideGallery}>
                      <ProductDetailMediaSection
                        product={productRecord}
                        productId={productId}
                        imageUrls={imageUrls}
                        previewVideoUrl={previewVideoUrl}
                        isOwnProduct={isOwnProduct}
                        onReportPress={handleReportPress}
                        reportDisabled={isAuthorized && hasPendingReport}
                        heroSize={pageLayout.heroSize}
                        isSplitLayout
                      />
                    </View>
                    <View style={styles.pageWideRail}>
                      <ProductDetailsDetailsTab
                        {...detailsTabProps}
                        presentation="split-rail"
                      />
                    </View>
                  </View>

                  {showTabs ? (
                    <View style={styles.pageWideTabs}>
                      <ProductDetailTabBar
                        tabs={tabs}
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                        layout="wide"
                      />
                    </View>
                  ) : null}

                  {isAltTab ? (
                    <View
                      style={[
                        styles.tabPanel,
                        styles.pageWideAltPanel,
                        styles.tabPanelSplit,
                      ]}
                    >
                      {isSimilarTab ? (
                        <ProductSimilarTab
                          product={productRecord}
                          excludeProductId={productId}
                          enabled
                          variant="detailTab"
                          onRegisterLoadMore={handleRegisterSimilarLoadMore}
                        />
                      ) : (
                        renderAltTabPanel()
                      )}
                    </View>
                  ) : null}

                  {activeTab === "details" ? (
                    <ProductDetailsDetailsTab
                      {...detailsTabProps}
                      presentation="split-rest"
                    />
                  ) : null}

                  {renderManageActions()}

                  {reportSuccessMessage ? (
                    <Text style={styles.reportSuccess}>{reportSuccessMessage}</Text>
                  ) : null}
                </View>
              ) : (
                <>
                  <ProductDetailMediaSection
                    product={productRecord}
                    productId={productId}
                    imageUrls={imageUrls}
                    previewVideoUrl={previewVideoUrl}
                    isOwnProduct={isOwnProduct}
                    onReportPress={handleReportPress}
                    reportDisabled={isAuthorized && hasPendingReport}
                    heroSize={pageLayout.heroSize}
                  />
                  {showTabs ? (
                    <ProductDetailTabBar
                      tabs={tabs}
                      activeTab={activeTab}
                      onTabChange={setActiveTab}
                    />
                  ) : null}

                  {isAltTab ? (
                    <View style={[styles.tabPanel, styles.tabPanelInset]}>
                      {isSimilarTab ? (
                        <ProductSimilarTab
                          product={productRecord}
                          excludeProductId={productId}
                          enabled
                          variant="detailTab"
                          onRegisterLoadMore={handleRegisterSimilarLoadMore}
                        />
                      ) : (
                        renderAltTabPanel()
                      )}
                    </View>
                  ) : (
                    <View style={styles.tabPanel}>
                      <ProductDetailsDetailsTab
                        {...detailsTabProps}
                        presentation="default"
                      />
                    </View>
                  )}

                  {renderManageActions()}

                  {reportSuccessMessage ? (
                    <Text style={styles.reportSuccess}>{reportSuccessMessage}</Text>
                  ) : null}
                </>
              )}
            </ScrollView>
          </KeyboardAvoidingView>

          {showMobilePurchaseDock && keyboardBottomInset === 0 ? (
            <View
              style={[styles.purchaseDock, styles.purchaseDockInner, dockBottomStyle]}
            >
              <ProductDetailPurchaseActions
                productId={productId}
                product={productRecord}
                canShowAddToCart={canShowAddToCart}
                showOutOfStockPurchaseButton={showOutOfStockPurchaseButton}
                showBlockedPurchaseButton={showBlockedPurchaseButton}
                blockedPurchaseLabel={blockedLabel}
                showSellerClosedPurchaseButton={showSellerClosedPurchaseButton}
                showOwnProductPurchaseButton={showOwnProductPurchaseButton}
                sellerClosedPurchaseLabel={sellerClosedLabel}
                variant="dock"
                onBack={handleDockBack}
              />
            </View>
          ) : null}

          {showMobileDealDock && keyboardBottomInset === 0 ? (
            <View
              style={[styles.purchaseDock, styles.purchaseDockInner, dockBottomStyle]}
            >
              <ProductDetailPurchaseActions
                productId={productId}
                product={productRecord}
                canShowAddToCart={false}
                variant="dock"
                onBack={handleDockBack}
              >
                <ProductDealActions
                  product={productRecord}
                  isOwnProduct={false}
                  variant="dock"
                />
              </ProductDetailPurchaseActions>
            </View>
          ) : null}

          {showInstallmentDock && installmentDock && keyboardBottomInset === 0 ? (
            <View style={[styles.installmentDock, dockBottomStyle]}>
              <AppButton
                label={installmentDock.label}
                variant="primary"
                onPress={installmentDock.onSubmit}
                disabled={installmentDock.disabled}
                style={styles.installmentDockButton}
                accessibilityLabel={INSTALLMENT_UI.SUBMIT}
              />
            </View>
          ) : null}

          {showAuctionDock && auctionDock && keyboardBottomInset === 0 ? (
            <View style={[styles.installmentDock, dockBottomStyle]}>
              <AppButton
                label={auctionDock.label}
                variant="contrast"
                onPress={auctionDock.onSubmit}
                disabled={auctionDock.disabled}
                style={styles.installmentDockButton}
                accessibilityLabel={auctionDock.label}
              />
            </View>
          ) : null}
        </View>

        <ReportProductModal
          visible={reportModalVisible}
          productId={productId}
          productName={name}
          hasPendingReport={hasPendingReport}
          onClose={() => setReportModalVisible(false)}
          onSubmitted={handleReportSubmitted}
        />

        <ProductPromotionModal
          visible={promotionModalVisible}
          product={
            isOwnProduct
              ? (productRecord as Record<string, unknown> & { _id: string })
              : null
          }
          productName={name}
          productPrice={productPrice}
          tiers={promotionTariffsQuery.data?.tiers ?? []}
          durations={promotionTariffsQuery.data?.durations ?? []}
          isTariffsLoading={promotionTariffsQuery.isPending}
          tariffsError={
            promotionTariffsQuery.error instanceof Error
              ? promotionTariffsQuery.error
              : null
          }
          isSubmitting={requestPromotionMutation.isPending}
          errorMessage={promotionErrorMessage}
          loyaltyPointsAvailable={Math.max(
            0,
            loyaltyPointsBalance -
              (loyaltyPointsQuery.data?.loyaltyPointsReserved ?? 0),
          )}
          onRetryTariffs={() => void promotionTariffsQuery.refetch()}
          onClose={handleClosePromotionModal}
          onSubmit={handleSubmitPromotion}
          onTopUpPoints={handleTopUpPromotionPoints}
          onSetProductAvailability={
            isOwnProduct ? handleSetMyProductAvailability : undefined
          }
          onSetProductAuction={isOwnProduct ? handleSetProductAuction : undefined}
          onSetProductOriginality={
            isOwnProduct ? handleSetProductOriginality : undefined
          }
          onSetProductOutOfStock={isOwnProduct ? handleSetProductOutOfStock : undefined}
          onSetProductWholesale={isOwnProduct ? handleSetProductWholesale : undefined}
          onSetProductBuyNFree={isOwnProduct ? handleSetProductBuyNFree : undefined}
          onSetProductAffiliate={isOwnProduct ? handleSetProductAffiliate : undefined}
          onSetProductLoyaltyPoints={
            isOwnProduct ? handleSetProductLoyaltyPoints : undefined
          }
          onSetProductInstallment={
            isOwnProduct ? handleSetProductInstallment : undefined
          }
          onWholesaleSaved={isOwnProduct ? handleWholesaleSaved : undefined}
          onDeleteProduct={
            isOwnProduct || isAdmin
              ? async (id) => {
                  try {
                    await deleteMutation.mutateAsync(id);
                    handleClosePromotionModal();
                    if (router.canGoBack()) {
                      router.back();
                    } else {
                      router.replace("/(tabs)");
                    }
                  } catch (error) {
                    setManageErrorMessage(
                      formatApiErrorMessage(
                        error,
                        API_CLIENT_UI.DELETE_MY_PRODUCT_FALLBACK,
                      ),
                    );
                  }
                }
              : undefined
          }
          isAvailabilityTogglePending={isAvailabilityTogglePending}
          isAuctionTogglePending={isAuctionTogglePending}
          isOriginalityTogglePending={isOriginalityTogglePending}
          isOutOfStockTogglePending={isOutOfStockTogglePending}
          isWholesaleTogglePending={isWholesaleTogglePending}
          isBuyNFreeTogglePending={isBuyNFreeTogglePending}
          isAffiliateTogglePending={isAffiliateTogglePending}
          isLoyaltyTogglePending={isLoyaltyTogglePending}
          isInstallmentTogglePending={isInstallmentTogglePending}
          isDeletePending={deleteMutation.isPending}
          manageErrorMessage={manageErrorMessage}
          canManageEdit={
            (isOwnProduct || isAdmin) &&
            (isAdmin || canSellerEditProduct(productRecord))
          }
          canManageDelete={
            (isOwnProduct || isAdmin) &&
            (isAdmin || canSellerDeleteProduct(productRecord))
          }
          canManageToggleVisibility={
            isOwnProduct && (isAdmin || canSellerToggleCatalogVisibility(productRecord))
          }
          sellerRaffleActive={manageSupport.sellerRaffleActive}
          onToggleRaffleParticipation={manageSupport.handleToggleRaffleParticipation}
          isRaffleParticipationPending={manageSupport.isRaffleParticipationPending}
          onInstallmentProgramSaved={handleInstallmentProgramSaved}
        />
      </View>
    </ProductDetailsPageEnterShell>
  );
}
