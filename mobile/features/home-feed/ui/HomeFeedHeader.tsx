import { useQueryClient } from "@tanstack/react-query";
import { memo, useCallback } from "react";

import { useHomeCuratedProductListsQuery } from "@/entities/curated-product-list/model/useHomeCuratedProductListsQuery";
import { useProductPromotionBoostProductsQuery } from "@/entities/product/model/useProductPromotionBoostProductsQuery";
import { BoostProductsHomeSection } from "@/entities/product/ui/BoostProductsHomeSection";
import { useFeaturedRafflesQuery } from "@/entities/raffle/model/useFeaturedRafflesQuery";
import { useViewerRegion } from "@/entities/region/model/ViewerRegionProvider";
import { useSellerPersonalCategoryHomeShelvesQuery } from "@/entities/seller-personal-category/model/useSellerPersonalCategoryHomeShelvesQuery";
import { useUserStoriesFeedQuery } from "@/entities/user-story/model/useUserStoriesFeedQuery";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { HomeCatalogSiteHeaderBannerRow } from "@/features/home-feed/ui/HomeCatalogSiteHeaderBannerRow";
import { HomeCuratedListsSection } from "@/features/home-feed/ui/HomeCuratedListsSection";
import { HomeCuratedListsSectionSkeleton } from "@/features/home-feed/ui/HomeCuratedListsSectionSkeleton";
import { HomeFeaturedRafflesSection } from "@/features/home-feed/ui/HomeFeaturedRafflesSection";
import { UserStoriesStrip } from "@/features/home-feed/ui/UserStoriesStrip";
import { userStoriesQueryKeys } from "@/shared/api";
import {
  API_CLIENT_UI,
  IS_HOME_SELLER_SHELF_ROWS_ENABLED,
  SELLER_PERSONAL_CATEGORY_PAGE_UI,
} from "@/shared/config";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { formatApiErrorMessage } from "@/shared/lib";
import { InlineErrorBanner } from "@/shared/ui/InlineErrorBanner";

type HomeFeedHeaderProps = {
  enabled: boolean;
  showCuratedLists: boolean;
};

export const HomeFeedHeader = memo(
  ({ enabled, showCuratedLists }: HomeFeedHeaderProps) => {
    const queryClient = useQueryClient();
    const { viewerRegionCode } = useViewerRegion();
    const sessionQuery = useAuthSessionQuery();
    const storiesQuery = useUserStoriesFeedQuery(enabled);
    const showBoostProductsRow = enabled && showCuratedLists;
    const boostProductsQuery = useProductPromotionBoostProductsQuery({
      enabled: showBoostProductsRow,
      regionCode: viewerRegionCode ?? "",
    });
    const showHomeSellerShelves = enabled && IS_HOME_SELLER_SHELF_ROWS_ENABLED;
    const homeSellerShelvesQuery = useSellerPersonalCategoryHomeShelvesQuery({
      enabled: showHomeSellerShelves,
      regionCode: viewerRegionCode ?? "",
    });
    const curatedQuery = useHomeCuratedProductListsQuery({
      enabled: enabled && showCuratedLists,
      regionCode: viewerRegionCode,
    });
    const rafflesEnabled = getMobilePlatformFeatureAccess().rafflesEnabled;
    const rafflesQuery = useFeaturedRafflesQuery({
      enabled: enabled && rafflesEnabled,
      regionCode: viewerRegionCode,
    });

    const feed = storiesQuery.data;
    const isAuthorized = sessionQuery.data?.user != null;
    const currentUserId =
      sessionQuery.data?.user?._id != null ? String(sessionQuery.data.user._id) : null;

    const handleStoriesChanged = useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: userStoriesQueryKeys.all });
    }, [queryClient]);

    if (!enabled) {
      return null;
    }

    const boostErrorMessage =
      showBoostProductsRow && boostProductsQuery.isError
        ? formatApiErrorMessage(
            boostProductsQuery.error,
            API_CLIENT_UI.FETCH_PRODUCT_PROMOTION_BOOST_PRODUCTS_FALLBACK,
          )
        : null;
    const homeSellerShelvesErrorMessage =
      showHomeSellerShelves && homeSellerShelvesQuery.isError
        ? formatApiErrorMessage(
            homeSellerShelvesQuery.error,
            SELLER_PERSONAL_CATEGORY_PAGE_UI.FETCH_HOME_SHELVES_FALLBACK,
          )
        : null;

    return (
      <>
        <UserStoriesStrip
          rings={feed?.rings ?? []}
          showStrip={feed?.showStrip !== false}
          canPublish={feed?.canPublish === true}
          isAuthorized={isAuthorized}
          currentUserId={currentUserId}
          onPublished={handleStoriesChanged}
        />
        <HomeCatalogSiteHeaderBannerRow visible={enabled} />
        {rafflesEnabled ? (
          <HomeFeaturedRafflesSection raffles={rafflesQuery.data ?? []} />
        ) : null}
        {boostErrorMessage ? (
          <InlineErrorBanner>{boostErrorMessage}</InlineErrorBanner>
        ) : null}
        {homeSellerShelvesErrorMessage ? (
          <InlineErrorBanner>{homeSellerShelvesErrorMessage}</InlineErrorBanner>
        ) : null}
        {showBoostProductsRow ? (
          <BoostProductsHomeSection products={boostProductsQuery.data ?? []} />
        ) : null}
        {showCuratedLists ? (
          curatedQuery.isPending ? (
            <HomeCuratedListsSectionSkeleton />
          ) : (
            <HomeCuratedListsSection lists={curatedQuery.data ?? []} />
          )
        ) : null}
      </>
    );
  },
);

HomeFeedHeader.displayName = "HomeFeedHeader";
