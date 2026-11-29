import { CATALOG_SEARCH_QUERY_MAX_LENGTH } from "@molha/api-contract";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { ThemedRefreshControl } from "@/shared/ui/ThemedRefreshControl";

import { useUserAccess } from "@/entities/access/model/useUserAccess";
import {
  canSellerDeleteProduct,
  canSellerEditProduct,
  canSellerToggleCatalogVisibility,
} from "@/entities/product/lib/getProductModerationUi";
import { getSellerProductsLimit } from "@/entities/product/lib/sellerProductsLimit";
import { isSellerProductLoyaltyPointsOvercommitted } from "@/entities/product/lib/isSellerProductLoyaltyPointsOvercommitted";
import { SellerProductsLimitModal } from "@/entities/product/ui/SellerProductsLimitModal";
import {
  CATALOG_SORT_NEWEST,
  type MyProductsCatalogSort,
  type MyProductsModerationFilter,
} from "@/entities/product/model/productConstants";
import { useMyProductsInfiniteQuery } from "@/entities/product/model/useMyProductsInfiniteQuery";
import { useMyProductsTotalQuery } from "@/entities/product/model/useMyProductsTotalQuery";
import { useProductPromotionTariffsQuery } from "@/entities/product/model/useProductPromotionTariffsQuery";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { useMyLoyaltyPointsStatusQuery } from "@/entities/user/model/useMyLoyaltyPointsStatusQuery";
import { buildCatalogGridRows } from "@/features/catalog-grid/lib/buildCatalogGridRows";
import { resolveCatalogGridListContentStyle } from "@/features/catalog-grid/lib/catalogGridLayout";
import { AssignProductToSellerShelfModal } from "@/entities/seller-shelf/ui/AssignProductToSellerShelfModal";
import { MyProductsCatalogToolbar } from "@/features/my-products-catalog-toolbar/ui/MyProductsCatalogToolbar";
import { useMyProductsPageActions } from "@/features/my-products-page/model/useMyProductsPageActions";
import { MyProductsCatalogGridRowItem } from "@/features/my-products-page/ui/MyProductsCatalogGridRowItem";
import { MyProductsShelvesPanel } from "@/features/my-products-page/ui/MyProductsShelvesPanel";
import { MyProductsSearchBar } from "@/features/my-products-search/ui/MyProductsSearchBar";
import { usePlaceProductPress } from "@/features/place-product/model/usePlaceProductPress";
import { ProductPromotionModal } from "@/features/product-promotion/ui/ProductPromotionModal";
import { useProfileAccountNestedListScroll } from "@/features/profile-tab/model/ProfileAccountScrollContext";
import { ProfileAccountList } from "@/features/profile-tab/ui/ProfileAccountList";
import { ProfileMobileNavSheet } from "@/features/profile-tab/ui/ProfileMobileNavSheet";
import { ProfileMobileSectionToggle } from "@/features/profile-tab/ui/ProfileMobileSectionToggle";
import { MY_PRODUCTS_PAGE_UI, MY_PROFILE_PAGE_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";
import {
  MY_PRODUCTS_PAGE_LAYOUT,
  resolveProfileHubMainReservedWidth,
} from "@/shared/lib/guestProfileLayout";
import {
  useProductGridLayout,
  type ProductGridLayoutResolvers,
} from "@/shared/model/useProductGridLayout";
import { useProfileAdaptiveLayout } from "@/shared/model/useProfileAdaptiveLayout";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useMyProductsPageStyles } from "@/shared/theme/sellerFlowStyles";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

/** web `.my-products-catalog-section__list` override `gap: 0.75rem` */
const MY_PRODUCTS_CATALOG_LIST_GAP = MY_PRODUCTS_PAGE_LAYOUT.listGap;

const myProductsGridResolvers: ProductGridLayoutResolvers = {
  resolveColumns: () => 1,
  resolveGap: () => MY_PRODUCTS_CATALOG_LIST_GAP,
};

export const MyProductsPage = () => {
  const router = useRouter();
  const styles = useMyProductsPageStyles();
  const { isDrawerLayout } = useProfileAdaptiveLayout();
  const { outerScrollOwns, scrollEnabled, registerNearEndHandler } =
    useProfileAccountNestedListScroll();
  const productGrid = useProductGridLayout(undefined, myProductsGridResolvers, {
    reservedLeadingWidth: resolveProfileHubMainReservedWidth(isDrawerLayout),
  });
  const { centeredContentStyle, contentPaddingBottom } = useScreenLayout();
  const isAuthorized = useIsAuthorized();
  const sessionQuery = useAuthSessionQuery();
  const { isAdmin } = useUserAccess();
  const placeProduct = usePlaceProductPress();
  const [navSheetVisible, setNavSheetVisible] = useState(false);
  const [assignShelfProduct, setAssignShelfProduct] = useState<
    (Record<string, unknown> & { _id: string }) | null
  >(null);

  const [catalogSort, setCatalogSort] =
    useState<MyProductsCatalogSort>(CATALOG_SORT_NEWEST);
  const [moderationFilter, setModerationFilter] =
    useState<MyProductsModerationFilter>("");
  // Draft / submitted — паритет web useShellUiState: без debounce, только «Найти».
  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");

  const productsQuery = useMyProductsInfiniteQuery({
    enabled: isAuthorized,
    search: submittedSearch,
    sort: catalogSort,
    moderationStatus: moderationFilter,
  });
  const myProductsTotalQuery = useMyProductsTotalQuery({ enabled: isAuthorized });
  const loyaltyPointsQuery = useMyLoyaltyPointsStatusQuery(isAuthorized);

  const hasSearchQuery = submittedSearch.trim() !== "";
  const isSearchPending =
    hasSearchQuery && productsQuery.isFetching && !productsQuery.isFetchingNextPage;

  const handleSearchTermChange = useCallback((next: string) => {
    const capped =
      typeof next === "string" ? next.slice(0, CATALOG_SEARCH_QUERY_MAX_LENGTH) : next;
    setSearchTerm(capped);
    if (String(capped).trim() === "") {
      setSubmittedSearch("");
    }
  }, []);

  const handleSearchSubmit = useCallback(() => {
    setSubmittedSearch(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    if (!outerScrollOwns) {
      registerNearEndHandler(null);
      return;
    }

    registerNearEndHandler(() => {
      if (productsQuery.hasNextPage && !productsQuery.isFetchingNextPage) {
        void productsQuery.fetchNextPage();
      }
    });

    return () => registerNearEndHandler(null);
  }, [
    outerScrollOwns,
    productsQuery.fetchNextPage,
    productsQuery.hasNextPage,
    productsQuery.isFetchingNextPage,
    registerNearEndHandler,
  ]);

  const sellerProductsLimit = useMemo(() => {
    if (isAdmin) {
      return null;
    }
    return getSellerProductsLimit(sessionQuery.data?.user);
  }, [isAdmin, sessionQuery.data?.user]);

  const isModerationTrusted =
    sessionQuery.data?.user?.productModerationTrusted === true;

  const myProductsTotal = myProductsTotalQuery.myProductsTotal;

  const pageActions = useMyProductsPageActions();
  const promotionTariffsQuery = useProductPromotionTariffsQuery(
    pageActions.promotionModalVisible,
  );

  const catalogGridRows = useMemo(
    () =>
      buildCatalogGridRows(productsQuery.products, productGrid.columns, {
        isMineMode: true,
      }),
    [productGrid.columns, productsQuery.products],
  );

  const loyaltyPointsBalance = loyaltyPointsQuery.data?.loyaltyPointsBalance ?? 0;
  const loyaltyPointsReserved = loyaltyPointsQuery.data?.loyaltyPointsReserved ?? 0;

  const resolveLoyaltyOvercommitted = useMemo(
    () => (product: Record<string, unknown> & { _id: string }) =>
      isSellerProductLoyaltyPointsOvercommitted(product, {
        loyaltyPointsBalance,
        loyaltyPointsReserved,
        sellerProducts: productsQuery.products,
      }),
    [loyaltyPointsBalance, loyaltyPointsReserved, productsQuery.products],
  );

  const emptyMessage = hasSearchQuery
    ? MY_PRODUCTS_PAGE_UI.EMPTY_BY_QUERY
    : moderationFilter !== ""
      ? MY_PRODUCTS_PAGE_UI.EMPTY_BY_FILTER
      : MY_PRODUCTS_PAGE_UI.EMPTY;

  const promotionProduct = pageActions.promotionProduct;
  const promotionProductName =
    String(promotionProduct?.productName ?? "").trim() || "Без названия";
  const promotionProductPrice = Number(promotionProduct?.productPrice) || 0;

  if (!isAuthorized) {
    return (
      <View style={styles.centered}>
        <Text style={styles.hint}>{MY_PRODUCTS_PAGE_UI.LOGIN_HINT}</Text>
        <Pressable style={styles.button} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.buttonText}>{MY_PRODUCTS_PAGE_UI.LOGIN_BUTTON}</Text>
        </Pressable>
      </View>
    );
  }

  // Поиск не должен сносить бар: full-page loader только до первого списка без query.
  if (productsQuery.isPending && !hasSearchQuery) {
    return <ScreenLoadingState message={MY_PRODUCTS_PAGE_UI.LOADING} />;
  }

  if (productsQuery.isError && !hasSearchQuery) {
    return (
      <ScreenErrorState
        message={formatApiErrorMessage(
          productsQuery.error,
          MY_PRODUCTS_PAGE_UI.FETCH_FALLBACK,
        )}
        onRetry={() => productsQuery.refetch()}
      />
    );
  }

  return (
    <>
      <ProfileAccountList
        key={productGrid.listKey}
        data={catalogGridRows}
        keyExtractor={(item) => item.key}
        style={[
          styles.container,
          scrollEnabled ? styles.listFlex : null,
          isDrawerLayout ? centeredContentStyle : null,
        ]}
        contentContainerStyle={[
          styles.list,
          !isDrawerLayout ? styles.listInAccountShell : null,
          resolveCatalogGridListContentStyle(productGrid.gap),
          { paddingBottom: outerScrollOwns ? 0 : contentPaddingBottom },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <ProfileMobileSectionToggle
              activeLabel={MY_PROFILE_PAGE_UI.TAB_MY_PRODUCTS}
              onPress={() => setNavSheetVisible(true)}
            />

            <MyProductsSearchBar
              value={searchTerm}
              onChange={handleSearchTermChange}
              onSubmit={handleSearchSubmit}
              isPending={isSearchPending}
            />

            <MyProductsShelvesPanel />

            <MyProductsCatalogToolbar
              catalogSort={catalogSort}
              onCatalogSortChange={(value) =>
                setCatalogSort(value as MyProductsCatalogSort)
              }
              moderationFilter={moderationFilter}
              onModerationFilterChange={(value) =>
                setModerationFilter(value as MyProductsModerationFilter)
              }
              myProductsTotal={myProductsTotal}
              sellerProductsLimit={sellerProductsLimit}
              isAdmin={isAdmin}
              isModerationTrusted={isModerationTrusted}
            />

            {pageActions.catalogNotice ? (
              <Text
                style={[styles.banner, styles.noticeBanner]}
                accessibilityRole="text"
              >
                {pageActions.catalogNotice}
              </Text>
            ) : null}
            {pageActions.catalogError ? (
              <Text
                style={[styles.banner, styles.errorBanner]}
                accessibilityRole="alert"
              >
                {pageActions.catalogError}
              </Text>
            ) : null}
            {productsQuery.isError && hasSearchQuery ? (
              <Text
                style={[styles.banner, styles.errorBanner]}
                accessibilityRole="alert"
              >
                {formatApiErrorMessage(
                  productsQuery.error,
                  MY_PRODUCTS_PAGE_UI.FETCH_FALLBACK,
                )}
              </Text>
            ) : null}
          </View>
        }
        refreshControl={
          <ThemedRefreshControl
            refreshing={productsQuery.isRefetching}
            onRefresh={() => {
              void productsQuery.refetch();
              void myProductsTotalQuery.refetch();
            }}
          />
        }
        onEndReached={
          scrollEnabled
            ? () => {
                if (productsQuery.hasNextPage && !productsQuery.isFetchingNextPage) {
                  void productsQuery.fetchNextPage();
                }
              }
            : undefined
        }
        onEndReachedThreshold={scrollEnabled ? 0.4 : undefined}
        ListEmptyComponent={
          <View style={styles.centered}>
            <Text style={styles.hint}>{emptyMessage}</Text>
            {!hasSearchQuery ? (
              <Pressable
                style={styles.button}
                onPress={placeProduct.handlePlaceProductPress}
              >
                <Text style={styles.buttonText}>
                  {MY_PRODUCTS_PAGE_UI.CREATE_BUTTON}
                </Text>
              </Pressable>
            ) : null}
          </View>
        }
        ListFooterComponent={
          productsQuery.isFetchingNextPage ? (
            <ActivityIndicator style={styles.footerLoader} />
          ) : null
        }
        renderItem={({ item, index }) => (
          <MyProductsCatalogGridRowItem
            row={item}
            columns={productGrid.columns}
            gap={productGrid.gap}
            contentWidth={productGrid.contentWidth}
            tileWidth={productGrid.tileWidth}
            rowIndex={index}
            onEditProduct={pageActions.handleEditProduct}
            onCopyProduct={placeProduct.handleCopyProductPress}
            onPromoteProduct={pageActions.handlePromoteProduct}
            onAssignToShelf={setAssignShelfProduct}
            onDeleteProduct={pageActions.handleDeleteProduct}
            resolveLoyaltyOvercommitted={resolveLoyaltyOvercommitted}
          />
        )}
      />

      <ProfileMobileNavSheet
        visible={navSheetVisible}
        activeSectionId="my-products"
        onClose={() => setNavSheetVisible(false)}
        onOverviewPress={() => router.replace("/(tabs)/me")}
      />

      <AssignProductToSellerShelfModal
        product={assignShelfProduct}
        onClose={() => setAssignShelfProduct(null)}
        onSuccess={(message) => {
          pageActions.setCatalogError("");
          pageActions.setCatalogNotice(message);
        }}
        onError={(message) => {
          pageActions.setCatalogNotice("");
          pageActions.setCatalogError(message);
        }}
      />

      <ProductPromotionModal
        visible={pageActions.promotionModalVisible}
        product={promotionProduct}
        productName={promotionProductName}
        productPrice={promotionProductPrice}
        tiers={promotionTariffsQuery.data?.tiers ?? []}
        durations={promotionTariffsQuery.data?.durations ?? []}
        isTariffsLoading={promotionTariffsQuery.isPending}
        tariffsError={
          promotionTariffsQuery.error instanceof Error
            ? promotionTariffsQuery.error
            : null
        }
        isSubmitting={pageActions.isPromotionSubmitting}
        errorMessage={pageActions.promotionErrorMessage}
        loyaltyPointsAvailable={Math.max(
          0,
          loyaltyPointsBalance - loyaltyPointsReserved,
        )}
        onRetryTariffs={() => void promotionTariffsQuery.refetch()}
        onClose={pageActions.handleClosePromotionModal}
        onSubmit={pageActions.handleSubmitPromotion}
        onTopUpPoints={pageActions.handleTopUpPromotionPoints}
        onSetProductAvailability={pageActions.handleSetMyProductAvailability}
        onSetProductAuction={pageActions.handleSetProductAuction}
        onSetProductOriginality={pageActions.handleSetProductOriginality}
        onSetProductOutOfStock={pageActions.handleSetProductOutOfStock}
        onSetProductWholesale={pageActions.handleSetProductWholesale}
        onSetProductBuyNFree={pageActions.handleSetProductBuyNFree}
        onSetProductRental={pageActions.handleSetProductRental}
        onSetProductFlashSale={pageActions.handleSetProductFlashSale}
        onSetProductQa={pageActions.handleSetProductQa}
        onSetProductAffiliate={pageActions.handleSetProductAffiliate}
        onSetProductLoyaltyPoints={pageActions.handleSetProductLoyaltyPoints}
        onSetProductInstallment={pageActions.handleSetProductInstallment}
        onWholesaleSaved={pageActions.handleWholesaleSaved}
        onDeleteProduct={pageActions.handleDeleteProduct}
        isAvailabilityTogglePending={pageActions.isAvailabilityTogglePending}
        isAuctionTogglePending={pageActions.isAuctionTogglePending}
        isOriginalityTogglePending={pageActions.isOriginalityTogglePending}
        isOutOfStockTogglePending={pageActions.isOutOfStockTogglePending}
        isWholesaleTogglePending={pageActions.isWholesaleTogglePending}
        isBuyNFreeTogglePending={pageActions.isBuyNFreeTogglePending}
        isRentalTogglePending={pageActions.isRentalTogglePending}
        isFlashSaleTogglePending={pageActions.isFlashSaleTogglePending}
        isQaTogglePending={pageActions.isQaTogglePending}
        isAffiliateTogglePending={pageActions.isAffiliateTogglePending}
        isLoyaltyTogglePending={pageActions.isLoyaltyTogglePending}
        isInstallmentTogglePending={pageActions.isInstallmentTogglePending}
        isDeletePending={pageActions.isDeletePending}
        manageErrorMessage={pageActions.manageErrorMessage}
        canManageEdit={
          promotionProduct != null &&
          (isAdmin || canSellerEditProduct(promotionProduct))
        }
        canManageDelete={
          promotionProduct != null &&
          (isAdmin || canSellerDeleteProduct(promotionProduct))
        }
        canManageToggleVisibility={
          promotionProduct != null &&
          (isAdmin || canSellerToggleCatalogVisibility(promotionProduct))
        }
        sellerRaffleActive={pageActions.sellerRaffleActive}
        onToggleRaffleParticipation={pageActions.handleToggleRaffleParticipation}
        isRaffleParticipationPending={pageActions.isRaffleParticipationPending}
        onInstallmentProgramSaved={pageActions.handleInstallmentProgramSaved}
      />

      <SellerProductsLimitModal
        visible={placeProduct.limitModalVisible}
        onClose={placeProduct.closeLimitModal}
        isPremiumUser={placeProduct.isPremiumUser}
        limit={placeProduct.sellerProductsLimit}
        hasPersonalOverride={placeProduct.hasPersonalOverride}
      />
    </>
  );
};
