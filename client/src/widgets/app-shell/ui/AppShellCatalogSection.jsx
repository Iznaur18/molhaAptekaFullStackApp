import { lazy, Suspense, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import { HomeCuratedProductListsSection } from "../../../entities/curated-product-list/ui/HomeCuratedProductListsSection.jsx";
import { CuratedProductListCarouselSkeleton } from "../../../entities/curated-product-list/ui/CuratedProductListCarouselSkeleton.jsx";
import { BoostProductsHomeSection } from "../../../entities/product/ui/BoostProductsHomeSection.jsx";
import { filterSellerStoreTilesBySearch } from "../../../entities/seller-personal-category/lib/filterSellerStoreTilesBySearch.js";
import { SellerPersonalCategoriesGrid } from "../../../entities/seller-personal-category/ui/SellerPersonalCategoriesGrid.jsx";
import { CuratedCategoryListCarouselSkeleton } from "../../../entities/curated-category-list/ui/CuratedCategoryListCarouselSkeleton.jsx";
import { CatalogBrowserBreadcrumb } from "../../../entities/product-category-display/ui/CatalogBrowserBreadcrumb.jsx";
import { CatalogBrowserLanding } from "../../../entities/product-category-display/ui/CatalogBrowserLanding.jsx";
import { CatalogSubcategoryPicker } from "../../../entities/product-category-display/ui/CatalogSubcategoryPicker.jsx";
import { useProductPromotionBoostProductsQuery } from "../../../entities/product/model/useProductPromotionBoostProductsQuery.js";
import { useSellerPersonalCategoryCatalogTilesQuery } from "../../../entities/seller-personal-category/model/useSellerPersonalCategoryCatalogTilesQuery.js";
import { useSellerPersonalCategoryHomeShelvesQuery } from "../../../entities/seller-personal-category/model/useSellerPersonalCategoryHomeShelvesQuery.js";
import { useSiteHeaderBannerSlidesQuery } from "../../../entities/site-header-banner/model/useSiteHeaderBannerSlidesQuery.js";
import { HOME_PAGE_UI } from "../../../shared/config/appUiCopy.js";
import { IS_HOME_SELLER_SHELF_ROWS_ENABLED } from "../../../shared/config/featureFlags.js";
import { buildRafflePath } from "../../../shared/lib/rafflePaths.js";
import { InlineErrorBanner } from "../../../shared/ui/InlineErrorBanner/InlineErrorBanner.jsx";
import { SearchInput } from "../../../shared/ui/SearchInput/SearchInput.jsx";

import { CatalogGridSkeleton } from "../../catalog-product-grid/ui/CatalogGridSkeleton.jsx";
import { HomeCatalogGrid } from "../../catalog-product-grid/ui/HomeCatalogGrid.jsx";

import "../../../entities/product-category-display/ui/CatalogFeedTilesGrid.css";
import "./HomeFeedSellersSearch.css";

const LazyRaffleFeaturedHomeSection = lazy(() =>
  import("../../../entities/raffle/ui/RaffleFeaturedHomeSection.jsx").then(
    (module) => ({ default: module.RaffleFeaturedHomeSection }),
  ),
);
const LazyUserStoriesStrip = lazy(() =>
  import("../../../entities/user-story/ui/UserStoriesStrip.jsx").then((module) => ({
    default: module.UserStoriesStrip,
  })),
);
const LazySiteHeaderBannerCarousel = lazy(() =>
  import("../../../entities/site-header-banner/ui/SiteHeaderBannerCarousel.jsx").then(
    (module) => ({ default: module.SiteHeaderBannerCarousel }),
  ),
);
const LazyMyProductsCatalogSection = lazy(() =>
  import("../../my-products-page/ui/MyProductsCatalogSection.jsx").then((module) => ({
    default: module.MyProductsCatalogSection,
  })),
);
/** @typedef {import('../../../entities/product/model/types.js').ProductFromApi} ProductFromApi */

/** Надписи-переключатели над лентой главного экрана (curated-категории убраны → /catalog). */
const HOME_FEED_SECTION_TABS = [
  { id: "home", label: HOME_PAGE_UI.CATALOG_HOME_SECTION },
  { id: "sellers", label: HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS },
];

/**
 * @param {{
 *   catalogStatus: { kind: string; message?: string };
 *   products: ProductFromApi[];
 *   isHomeCatalogMainView: boolean;
 *   featuredRaffles: import('../../../entities/raffle/model/types.js').RaffleFromApi[];
 *   getFeaturedRaffleManage: (raffle: import('../../../entities/raffle/model/types.js').RaffleFromApi) => object | null;
 *   userStoriesFeed: import('../../../entities/user-story/model/types.js').UserStoriesFeedFromApi;
 *   isAuthorized: boolean;
 *   currentUserId: string | null;
 *   onUserStoriesRefresh: () => void;
 *   onSellerNameClick: (userId: string) => void;
 *   catalogMainView: string;
 *   activeCatalogBrowserCategory: string | null;
 *   selectedProductCategory: string | null;
 *   hasProductSearchQuery: boolean;
 *   appliedProductSearchTerm?: string;
 *   isMineMode: boolean;
 *   deletingProductId: string | null;
 *   onDeleteMyProduct: (productId: string) => void;
 *   onEditMyProduct: (product: ProductFromApi) => void;
 *   onCopyMyProduct: (product: ProductFromApi) => void;
 *   onPromoteMyProduct: (product: ProductFromApi) => void;
 *   myProductsCatalogError: string;
 *   myProductsCatalogNotice: string;
 *   onMyProductsCatalogNotice?: (message: string) => void;
 *   onMyProductsCatalogError?: (message: string) => void;
 *   onOpenProductDetails: (product: ProductFromApi) => void;
 *   onSetMyProductAvailability: (productId: string, available: boolean) => void;
 *   onSetMyProductAuction: (productId: string, isAuction: boolean) => void;
 *   togglingAvailabilityProductId: string | null;
 *   togglingAuctionProductId: string | null;
 *   isPremiumUser: boolean;
 *   sellerLoyaltyPointsBalance: number;
 *   sellerLoyaltyPointsReserved: number;
 *   onRequestLoginAddToCart: () => void;
 *   catalogSentinelRef: import('react').RefObject<HTMLElement | null>;
 *   catalogHasMore: boolean;
 *   isCatalogLoadingMore: boolean;
 *   catalogLoadMoreError: string | null;
 *   onRetryCatalogLoadMore: () => void;
 *   myProductsModerationFilter: string;
 *   catalogFollowingOnly: boolean;
 *   catalogAuctionOnly: boolean;
 *   catalogInstallmentOnly: boolean;
 *   catalogSaleOnly: boolean;
 *   catalogRentalOnly?: boolean;
 *   catalogAffiliateOnly?: boolean;
 *   catalogWholesaleOnly?: boolean;
 *   catalogOriginalOnly?: boolean;
 *   catalogNear?: boolean;
 *   showFullWidthTier3Banners?: boolean;
 *   viewerRegionCode?: string | null;
 *   sellerRaffleActive: boolean;
 *   onToggleRaffleParticipation: (productId: string, participate: boolean) => void;
 *   raffleParticipationPendingProductId: string | null;
 *   homeCuratedProductLists: import('../../../entities/curated-product-list/model/types.js').HomeCuratedProductListFromApi[];
 *   showCuratedProductLists: boolean;
 *   isCuratedProductListsLoading: boolean;
 *   showCuratedCategoryLists: boolean;
 *   onSellerPersonalCategoryClick: (tile: { _id: string; sellerId: string; labelRu: string }) => void;
 *   isUserDataConfirmed?: boolean;
 *   onPlaceProductClick?: () => void;
 *   isCatalogHomeRoute?: boolean;
 *   productSearchTerm?: string;
 *   setProductSearchTerm?: (next: string) => void;
 *   homeFeedSectionTab?: "home" | "sellers";
 *   setHomeFeedSectionTab?: (tab: "home" | "sellers") => void;
 * }} props
 */
export function AppShellCatalogGridSection({
  catalogStatus,
  products,
  isHomeCatalogMainView,
  featuredRaffles,
  getFeaturedRaffleManage,
  userStoriesFeed,
  isAuthorized,
  currentUserId,
  onUserStoriesRefresh,
  onSellerNameClick,
  catalogMainView,
  activeCatalogBrowserCategory,
  selectedProductCategory,
  hasProductSearchQuery,
  appliedProductSearchTerm = "",
  isMineMode,
  deletingProductId,
  onDeleteMyProduct,
  onEditMyProduct,
  onCopyMyProduct,
  onPromoteMyProduct,
  myProductsCatalogError,
  myProductsCatalogNotice,
  onMyProductsCatalogNotice,
  onMyProductsCatalogError,
  onOpenProductDetails,
  onSetMyProductAvailability,
  onSetMyProductAuction,
  togglingAvailabilityProductId,
  togglingAuctionProductId,
  isPremiumUser,
  sellerLoyaltyPointsBalance,
  sellerLoyaltyPointsReserved,
  onRequestLoginAddToCart,
  catalogSentinelRef,
  catalogHasMore,
  isCatalogLoadingMore,
  catalogLoadMoreError,
  onRetryCatalogLoadMore,
  myProductsModerationFilter,
  catalogFollowingOnly,
  catalogAuctionOnly,
  catalogInstallmentOnly,
  catalogSaleOnly,
  catalogRentalOnly = false,
  catalogAffiliateOnly = false,
  catalogWholesaleOnly = false,
  catalogOriginalOnly = false,
  catalogNear = false,
  showFullWidthTier3Banners = false,
  viewerRegionCode = null,
  sellerRaffleActive,
  onToggleRaffleParticipation,
  raffleParticipationPendingProductId,
  homeCuratedProductLists,
  showCuratedProductLists,
  isCuratedProductListsLoading = false,
  showCuratedCategoryLists = false,
  onSellerPersonalCategoryClick,
  isUserDataConfirmed = false,
  onPlaceProductClick,
  isCatalogHomeRoute = false,
  productSearchTerm = "",
  setProductSearchTerm = () => {},
  homeFeedSectionTab = "home",
  setHomeFeedSectionTab = () => {},
}) {
  const navigate = useNavigate();
  // Ряд «Буст продвижение» живёт там же, где подборки товаров: на чистой главной.
  const showBoostProductsRow =
    !isMineMode && isHomeCatalogMainView && showCuratedProductLists;
  const boostProductsQuery = useProductPromotionBoostProductsQuery({
    enabled: showBoostProductsRow,
    regionCode: viewerRegionCode ?? "",
  });
  const boostProducts = boostProductsQuery.data ?? [];
  const showHomeSellerShelves =
    IS_HOME_SELLER_SHELF_ROWS_ENABLED &&
    !isMineMode &&
    isHomeCatalogMainView &&
    homeFeedSectionTab === "home";
  const homeSellerShelvesQuery = useSellerPersonalCategoryHomeShelvesQuery({
    enabled: showHomeSellerShelves,
    regionCode: viewerRegionCode ?? "",
  });
  const homeSellerShelves = showHomeSellerShelves
    ? (homeSellerShelvesQuery.data ?? [])
    : [];
  const siteHeaderBannerSlidesQuery = useSiteHeaderBannerSlidesQuery({
    enabled: isHomeCatalogMainView,
    regionCode: viewerRegionCode ?? "",
  });
  const siteHeaderBannerSlides = isHomeCatalogMainView
    ? (siteHeaderBannerSlidesQuery.data ?? [])
    : [];
  // Оплаченные плитки продавцов — только на вкладке «Продавцы».
  const sellerStoreTilesQuery = useSellerPersonalCategoryCatalogTilesQuery({
    enabled:
      !isMineMode &&
      isCatalogHomeRoute &&
      showCuratedCategoryLists &&
      homeFeedSectionTab === "sellers",
    regionCode: viewerRegionCode ?? "",
  });
  const sellerStoreTiles = sellerStoreTilesQuery.data ?? [];
  const sellerSearchTerm = homeFeedSectionTab === "sellers" ? productSearchTerm : "";
  const filteredSellerStoreTiles = useMemo(
    () => filterSellerStoreTilesBySearch(sellerStoreTiles, sellerSearchTerm),
    [sellerSearchTerm, sellerStoreTiles],
  );

  useEffect(() => {
    const isSellersTabOpen =
      !isMineMode &&
      isHomeCatalogMainView &&
      showCuratedCategoryLists &&
      homeFeedSectionTab === "sellers";
    if (!isSellersTabOpen && !hasProductSearchQuery) {
      setProductSearchTerm("");
    }
  }, [
    hasProductSearchQuery,
    homeFeedSectionTab,
    isHomeCatalogMainView,
    isMineMode,
    setProductSearchTerm,
    showCuratedCategoryLists,
  ]);

  if (isMineMode) {
    return (
      <Suspense fallback={<CatalogGridSkeleton />}>
        <LazyMyProductsCatalogSection
          catalogStatus={catalogStatus}
          products={products}
          isAuthorized={isAuthorized}
          isUserDataConfirmed={isUserDataConfirmed}
          deletingProductId={deletingProductId}
          onEditMyProduct={onEditMyProduct}
          onCopyMyProduct={onCopyMyProduct}
          onDeleteMyProduct={onDeleteMyProduct}
          onPromoteMyProduct={onPromoteMyProduct}
          myProductsCatalogError={myProductsCatalogError}
          myProductsCatalogNotice={myProductsCatalogNotice}
          onMyProductsCatalogNotice={onMyProductsCatalogNotice}
          onMyProductsCatalogError={onMyProductsCatalogError}
          onOpenProductDetails={onOpenProductDetails}
          togglingAvailabilityProductId={togglingAvailabilityProductId}
          togglingAuctionProductId={togglingAuctionProductId}
          catalogSentinelRef={catalogSentinelRef}
          catalogHasMore={catalogHasMore}
          isCatalogLoadingMore={isCatalogLoadingMore}
          catalogLoadMoreError={catalogLoadMoreError}
          onRetryCatalogLoadMore={onRetryCatalogLoadMore}
          myProductsModerationFilter={myProductsModerationFilter}
          hasProductSearchQuery={hasProductSearchQuery}
          sellerLoyaltyPointsBalance={sellerLoyaltyPointsBalance}
          sellerLoyaltyPointsReserved={sellerLoyaltyPointsReserved}
          onPlaceProductClick={onPlaceProductClick}
        />
      </Suspense>
    );
  }

  const isCatalogInitialLoading =
    catalogStatus.kind === "loading" && products.length === 0;

  if (catalogStatus.kind === "error") {
    return <InlineErrorBanner>{catalogStatus.message}</InlineErrorBanner>;
  }

  // Вкладки «Главная / Продавцы» — там же, где витрины на главной.
  const canShowSectionTabs = isHomeCatalogMainView && showCuratedCategoryLists;
  const visibleHomeFeedSectionTabs = canShowSectionTabs
    ? HOME_FEED_SECTION_TABS
    : HOME_FEED_SECTION_TABS.slice(0, 1);
  const activeHomeFeedSectionTab = canShowSectionTabs ? homeFeedSectionTab : "home";
  const isSellersTabActive = activeHomeFeedSectionTab === "sellers";
  const isHomeProductFeedTabActive = activeHomeFeedSectionTab === "home";

  return (
    <>
      {isHomeCatalogMainView ? (
        <Suspense fallback={null}>
          <LazyUserStoriesStrip
            rings={userStoriesFeed.rings}
            canPublish={userStoriesFeed.canPublish}
            showStrip={userStoriesFeed.showStrip}
            isAuthorized={isAuthorized}
            currentUserId={currentUserId}
            onRefresh={onUserStoriesRefresh}
            onOpenProfile={onSellerNameClick}
            onRequestLogin={onRequestLoginAddToCart}
          />
        </Suspense>
      ) : null}
      {siteHeaderBannerSlides.length > 0 ? (
        <Suspense fallback={null}>
          <LazySiteHeaderBannerCarousel slides={siteHeaderBannerSlides} />
        </Suspense>
      ) : null}
      {isHomeCatalogMainView && featuredRaffles.length > 0 ? (
        <Suspense fallback={null}>
          <LazyRaffleFeaturedHomeSection
            raffles={featuredRaffles}
            onOpenProducts={(raffleId) => navigate(buildRafflePath(raffleId))}
            getManage={getFeaturedRaffleManage}
          />
        </Suspense>
      ) : null}
      {showBoostProductsRow && boostProductsQuery.isError ? (
        <InlineErrorBanner>{boostProductsQuery.error.message}</InlineErrorBanner>
      ) : null}
      {showHomeSellerShelves && homeSellerShelvesQuery.isError ? (
        <InlineErrorBanner>{homeSellerShelvesQuery.error.message}</InlineErrorBanner>
      ) : null}
      {/* Платное место — первым, над подборками админа. */}
      {showBoostProductsRow ? (
        <BoostProductsHomeSection
          products={boostProducts}
          onOpenProduct={onOpenProductDetails}
          isAuthorized={isAuthorized}
          onRequestLogin={onRequestLoginAddToCart}
          currentUserId={currentUserId}
        />
      ) : null}
      {showCuratedProductLists && homeCuratedProductLists.length > 0 ? (
        <HomeCuratedProductListsSection
          lists={homeCuratedProductLists}
          onOpenProduct={onOpenProductDetails}
        />
      ) : showCuratedProductLists && isCuratedProductListsLoading ? (
        <CuratedProductListCarouselSkeleton />
      ) : null}
      {isHomeCatalogMainView ? (
        <h2 className="home-feed-section-title home-feed-section-tabs">
          {visibleHomeFeedSectionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="home-feed-section-tab"
              aria-pressed={activeHomeFeedSectionTab === tab.id}
              onClick={() =>
                setHomeFeedSectionTab(/** @type {"home" | "sellers"} */ (tab.id))
              }
            >
              {tab.label}
            </button>
          ))}
        </h2>
      ) : null}
      {isSellersTabActive ? (
        sellerStoreTilesQuery.isPending ? (
          <CuratedCategoryListCarouselSkeleton />
        ) : sellerStoreTilesQuery.isError ? (
          <InlineErrorBanner>{sellerStoreTilesQuery.error.message}</InlineErrorBanner>
        ) : sellerStoreTiles.length > 0 ? (
          <div className="home-feed-sellers">
            <div className="home-feed-sellers__search">
              <SearchInput
                value={productSearchTerm}
                onChange={setProductSearchTerm}
                placeholder={
                  HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS_SEARCH_PLACEHOLDER
                }
                ariaLabel={HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS_SEARCH_ARIA}
                clearAriaLabel={
                  HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS_SEARCH_CLEAR_ARIA
                }
                pendingAriaLabel={HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS_SEARCH_ARIA}
                showLeadingIcon
              />
            </div>
            {filteredSellerStoreTiles.length > 0 ? (
              <section
                className="catalog-browser-landing__categories"
                aria-label={HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS}
              >
                <SellerPersonalCategoriesGrid
                  tiles={filteredSellerStoreTiles}
                  isLoading={false}
                  errorMessage={null}
                  onTileClick={onSellerPersonalCategoryClick}
                />
              </section>
            ) : (
              <p className="home-feed-section-empty">
                {HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS_SEARCH_EMPTY}
              </p>
            )}
          </div>
        ) : (
          <p className="home-feed-section-empty">
            {HOME_PAGE_UI.CATALOG_HOME_SECTION_SELLERS_EMPTY}
          </p>
        )
      ) : null}
      {/* Лента остаётся смонтированной: её дозагрузка привязана к sentinel-ref. */}
      <div className="home-feed-section-panel" hidden={!isHomeProductFeedTabActive}>
        {isCatalogInitialLoading ? (
          <CatalogGridSkeleton
            withActionButton={catalogMainView === "catalog" && !isMineMode}
          />
        ) : (
          <HomeCatalogGrid
            products={products}
            selectedProductCategory={
              catalogMainView === "catalog-browser"
                ? activeCatalogBrowserCategory
                : selectedProductCategory
            }
            hasQuery={hasProductSearchQuery}
            searchQuery={appliedProductSearchTerm}
            isMineMode={isMineMode}
            deletingProductId={deletingProductId}
            onSellerNameClick={onSellerNameClick}
            onDeleteMyProduct={onDeleteMyProduct}
            onEditMyProduct={onEditMyProduct}
            onPromoteMyProduct={onPromoteMyProduct}
            myProductsCatalogError={myProductsCatalogError}
            myProductsCatalogNotice={myProductsCatalogNotice}
            onOpenProductDetails={onOpenProductDetails}
            onSetMyProductAvailability={onSetMyProductAvailability}
            onSetMyProductAuction={onSetMyProductAuction}
            togglingAvailabilityProductId={togglingAvailabilityProductId}
            togglingAuctionProductId={togglingAuctionProductId}
            isAuthorized={isAuthorized}
            isPremiumUser={isPremiumUser}
            currentUserId={currentUserId}
            sellerLoyaltyPointsBalance={sellerLoyaltyPointsBalance}
            sellerLoyaltyPointsReserved={sellerLoyaltyPointsReserved}
            onRequestLoginAddToCart={onRequestLoginAddToCart}
            // «В корзину» под карточками — только на главном экране.
            showAddToCart={catalogMainView === "catalog" && !isMineMode}
            catalogSentinelRef={catalogSentinelRef}
            catalogHasMore={catalogHasMore}
            isCatalogLoadingMore={isCatalogLoadingMore}
            catalogLoadMoreError={catalogLoadMoreError}
            onRetryCatalogLoadMore={onRetryCatalogLoadMore}
            myProductsModerationFilter={myProductsModerationFilter}
            catalogFollowingOnly={catalogFollowingOnly}
            catalogAuctionOnly={catalogAuctionOnly}
            catalogInstallmentOnly={catalogInstallmentOnly}
            catalogSaleOnly={catalogSaleOnly}
            catalogRentalOnly={catalogRentalOnly}
            catalogAffiliateOnly={catalogAffiliateOnly}
            catalogWholesaleOnly={catalogWholesaleOnly}
            catalogOriginalOnly={catalogOriginalOnly}
            catalogNear={catalogNear}
            showFullWidthTier3Banners={showFullWidthTier3Banners}
            viewerRegionCode={viewerRegionCode}
            homeSellerShelves={homeSellerShelves}
            sellerRaffleActive={sellerRaffleActive}
            onToggleRaffleParticipation={onToggleRaffleParticipation}
            raffleParticipationPendingProductId={raffleParticipationPendingProductId}
          />
        )}
      </div>
    </>
  );
}

/**
 * @param {{
 *   isCatalogBrowserLanding: boolean;
 *   isCatalogSubcategoryPickerActive: boolean;
 *   subcategoryPickerTrail: Array<{ id: string; labelRu: string }>;
 *   subcategoryPickerLoadError: string | null;
 *   resolvingLandingCategoryKey: string | null;
 *   resolvingPickerCategoryId: string | null;
 *   onSubcategoryPickerBack: () => void;
 *   onSubcategoryPickerViewAll: (categoryId: string) => void;
 *   onSubcategoryPickerCategoryClick: (node: import('../../../entities/product-category-tree/model/types.js').ProductCategoryNode) => void;
 *   onEditCategoryNodeClick: (payload: { categoryId: string; fallbackLabel: string }) => void;
 *   categoryRoots: import('../../../entities/product-category-tree/model/types.js').ProductCategoryNode[];
 *   categoryDisplays: import('../../../entities/product-category-display/model/types.js').ProductCategoryDisplayFromApi[];
 *   feedTileDisplays: import('../../../entities/product-category-display/model/types.js').ProductCatalogFeedTileDisplayFromApi[];
 *   isAdmin: boolean;
 *   categoryDisplaysStatus: { kind: string; message?: string };
 *   onFeedTileClick: (tile: import('../../../entities/product-category-display/lib/buildCatalogFeedTiles.js').CatalogFeedTile) => void;
 *   onCategoryClick: (item: import('../../../entities/product-category-display/model/types.js').ResolvedProductCategoryDisplay) => void;
 *   onPersonalCategoryTileClick?: (tile: { _id: string; sellerId: string; labelRu: string }) => void;
 *   personalCategoryTiles?: Array<{ _id: string; sellerId: string; labelRu: string; imageUrl?: string | null }>;
 *   personalCategoryTilesLoading?: boolean;
 *   personalCategoryTilesError?: string | null;
 *   onEditCategoryClick: (slug: import('../../../entities/product/model/types.js').ProductCategory) => void;
 *   onEditFeedTileClick: (tileKey: string) => void;
 *   selectedCategoryLabel: string | null;
 *   activeCatalogFeedLabel: string | null;
 *   catalogBreadcrumbItems?: Array<{ categoryId?: string; slug?: string; labelRu: string }> | null;
 *   onCatalogRootClick?: (() => void) | null;
 *   onCatalogBreadcrumbItemClick?: ((item: { categoryId?: string; slug?: string; labelRu: string }) => void) | null;
 *   catalogGridSectionProps: import('./AppShellCatalogSection.jsx').AppShellCatalogGridSection extends never ? never : Parameters<typeof AppShellCatalogGridSection>[0];
 * }} props
 */
export function AppShellCatalogSection({
  isCatalogBrowserLanding,
  isCatalogSubcategoryPickerActive = false,
  subcategoryPickerTrail = [],
  subcategoryPickerLoadError = null,
  resolvingLandingCategoryKey = null,
  resolvingPickerCategoryId = null,
  onSubcategoryPickerBack,
  onSubcategoryPickerViewAll,
  onSubcategoryPickerCategoryClick,
  onEditCategoryNodeClick,
  categoryRoots,
  categoryDisplays,
  feedTileDisplays,
  isAdmin,
  categoryDisplaysStatus,
  onFeedTileClick,
  onCategoryClick,
  onPersonalCategoryTileClick,
  personalCategoryTiles = [],
  personalCategoryTilesLoading = false,
  personalCategoryTilesError = null,
  onEditCategoryClick,
  onEditFeedTileClick,
  selectedCategoryLabel,
  activeCatalogFeedLabel,
  catalogBreadcrumbItems = null,
  onCatalogRootClick = null,
  onCatalogBreadcrumbItemClick = null,
  catalogGridSectionProps,
}) {
  if (isCatalogSubcategoryPickerActive) {
    return (
      <CatalogSubcategoryPicker
        trail={subcategoryPickerTrail}
        displays={categoryDisplays}
        isAdmin={isAdmin}
        loadError={subcategoryPickerLoadError}
        resolvingCategoryId={resolvingPickerCategoryId}
        onBack={onSubcategoryPickerBack}
        onViewAll={onSubcategoryPickerViewAll}
        onCategoryClick={onSubcategoryPickerCategoryClick}
        onEditCategoryClick={onEditCategoryNodeClick}
      />
    );
  }

  if (isCatalogBrowserLanding) {
    return (
      <CatalogBrowserLanding
        displays={categoryDisplays}
        feedTileDisplays={feedTileDisplays}
        categoryRoots={categoryRoots}
        isAdmin={isAdmin}
        isLoading={categoryDisplaysStatus.kind === "loading"}
        errorMessage={
          categoryDisplaysStatus.kind === "error"
            ? categoryDisplaysStatus.message
            : null
        }
        onFeedTileClick={onFeedTileClick}
        onCategoryClick={onCategoryClick}
        onPersonalCategoryTileClick={onPersonalCategoryTileClick}
        personalCategoryTiles={personalCategoryTiles}
        personalCategoryTilesLoading={personalCategoryTilesLoading}
        personalCategoryTilesError={personalCategoryTilesError}
        onEditCategoryClick={onEditCategoryClick}
        pendingCategoryKey={resolvingLandingCategoryKey}
        onEditFeedTileClick={onEditFeedTileClick}
      />
    );
  }

  const breadcrumbCurrentLabel = selectedCategoryLabel ?? activeCatalogFeedLabel;

  return (
    <>
      {breadcrumbCurrentLabel ? (
        <CatalogBrowserBreadcrumb
          items={catalogBreadcrumbItems}
          label={breadcrumbCurrentLabel}
          onCatalogRootClick={onCatalogRootClick}
          onItemClick={onCatalogBreadcrumbItemClick}
        />
      ) : null}
      <AppShellCatalogGridSection {...catalogGridSectionProps} />
    </>
  );
}
