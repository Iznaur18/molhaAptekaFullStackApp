import { Feather } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isSellerSafeDealApproved, SELLER_QR_SOURCE_VALUE } from "@molha/api-contract";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedRefreshControl } from "@/shared/ui/ThemedRefreshControl";

import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { SellerFortuneWheelGame } from "@/entities/seller-fortune-wheel/ui/SellerFortuneWheelGame";
import { SellerLuckyBoxGame } from "@/entities/seller-lucky-box/ui/SellerLuckyBoxGame";
import { buildOneCShelfRows } from "@/entities/seller-shelf/lib/buildOneCShelfRows";
import { fetchPublicSellerShelves } from "@/entities/seller-shelf/api/sellerShelfApi";
import { sellerShelfQueryKeys } from "@/entities/seller-shelf/model/sellerShelfQueryKeys";
import { usePublicSellerOneCShelvesQuery } from "@/entities/seller-shelf/model/usePublicSellerOneCShelvesQuery";
import { userProfileQueryKeys } from "@/entities/user/model/userProfileQueryKeys";
import { useSellerProductsInfiniteQuery } from "@/entities/user/model/useSellerProductsInfiniteQuery";
import { useUserProfileQuery } from "@/entities/user/model/useUserProfileQuery";
import { ProfileOverviewBanner } from "@/entities/user/ui/ProfileOverviewBanner";
import { SellerProfileQuickStats } from "@/entities/user/ui/SellerProfileQuickStats";
import { SellerQrButton } from "@/entities/user/ui/SellerQrButton";
import { SellerShareLinkButton } from "@/entities/user/ui/SellerShareLinkButton";
import { SellerSocialLinksButton } from "@/entities/user/ui/SellerSocialLinksButton";
import { getSellerSocialLinks } from "@/entities/user/lib/getSellerSocialLinks";
import { pickUserProfilePhotoUrl } from "@/entities/user/lib/pickUserProfilePhotoUrl";
import { resolveUserProfileBackgroundFromUser } from "@/entities/user/lib/resolveUserProfileBackgroundFromUser";
import { useTrackSellerQrScan } from "@/entities/seller-qr/model/useSellerQrAnalytics";
import { UserPremiumDisplayName } from "@/entities/user/ui/UserPremiumDisplayName";
import { UserFollowButton } from "@/features/user-follow/ui/UserFollowButton";
import { buildCatalogGridRows } from "@/features/catalog-grid/lib/buildCatalogGridRows";
import { resolveCatalogGridListContentStyle } from "@/features/catalog-grid/lib/catalogGridLayout";
import { CatalogGridRowItem } from "@/features/catalog-grid/ui/CatalogGridRowItem";
import { CatalogAnimatedFlatList } from "@/features/catalog-grid/ui/CatalogAnimatedFlatList";
import { CatalogScrollAnimationProvider } from "@/features/catalog-grid/model/CatalogScrollAnimationContext";
import { useViewerRegion } from "@/entities/region/model/ViewerRegionProvider";
import {
  SELLER_PRODUCTS_PAGE_UI,
  USER_LIST_ROW_UI,
  PRODUCT_CARD_UI,
} from "@/shared/config";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { SELLER_PRODUCTS_PAGE_LAYOUT as L } from "@/features/seller-products-page/lib/sellerProductsPageLayout";
import { formatApiErrorMessage } from "@/shared/lib";
import { navigateBackOrHome } from "@/shared/lib/navigateBackOrHome";
import { useProductGridLayout } from "@/shared/model/useProductGridLayout";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useSellerGamesStyles } from "@/shared/theme/sellerGamesStyles";
import { useSellerProductsPageStyles } from "@/shared/theme/sellerFlowStyles";
import { MobileBottomNavOverlay } from "@/shared/ui/MobileBottomNavOverlay";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

export const SellerProductsPage = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useSellerProductsPageStyles();
  const gamesStyles = useSellerGamesStyles();
  const theme = useAppTheme();
  const productGrid = useProductGridLayout();
  const { centeredContentStyle, contentPaddingBottom } = useScreenLayout();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ userId?: string; src?: string }>();
  const sellerId = String(params.userId ?? "").trim();

  const sessionQuery = useAuthSessionQuery();
  const isAuthorized = useIsAuthorized();
  const { viewerRegionCode } = useViewerRegion();
  const currentUserId =
    sessionQuery.data?.user?._id != null ? String(sessionQuery.data.user._id) : null;
  const isSessionReady = !sessionQuery.isPending;

  const [selectedShelfId, setSelectedShelfId] = useState<string | null>(null);
  /** Путь по категориям 1С: [корень, подкатегория, …] — паритет web. */
  const [onecPath, setOnecPath] = useState<string[]>([]);
  const selectedOnecGroupId =
    onecPath.length > 0 ? onecPath[onecPath.length - 1] : null;

  const profileQuery = useUserProfileQuery({
    userId: sellerId,
    enabled: isSessionReady && sellerId.length > 0,
  });
  const shelvesQuery = useQuery({
    queryKey: sellerShelfQueryKeys.publicBySeller(sellerId),
    queryFn: () => fetchPublicSellerShelves(sellerId),
    enabled: isSessionReady && sellerId.length > 0,
  });
  const onecShelvesQuery = usePublicSellerOneCShelvesQuery({
    sellerId,
    enabled: isSessionReady && sellerId.length > 0,
  });
  const catalogQuery = useSellerProductsInfiniteQuery({
    sellerId,
    enabled: isSessionReady && sellerId.length > 0,
    shelfId: selectedShelfId,
    onecGroupId: selectedOnecGroupId,
  });

  useEffect(() => {
    setSelectedShelfId(null);
    setOnecPath([]);
  }, [sellerId]);

  const seller = profileQuery.data as Record<string, unknown> | undefined;
  const isSelf = currentUserId != null && sellerId === currentUserId;
  const displayName =
    String(seller?.userName ?? "").trim() || USER_LIST_ROW_UI.MISSING_NAME;
  const photoUrl = useMemo(
    () => (seller ? pickUserProfilePhotoUrl(seller) : null) ?? "",
    [seller],
  );
  // Как web `showProfileBanner`: есть фон или фото — три кнопки стоят на баннере.
  const hasProfileBanner = useMemo(() => {
    if (!seller) {
      return false;
    }
    const background = resolveUserProfileBackgroundFromUser(seller);
    return (
      background.kind === "preset" || background.kind === "image" || Boolean(photoUrl)
    );
  }, [photoUrl, seller]);
  const socialLinks = useMemo(() => getSellerSocialLinks(seller), [seller]);
  const handleAddSocialLink = useCallback(() => {
    router.push("/profile/edit");
  }, [router]);

  // Витрину открыли по напечатанному QR-коду — засчитываем переход, как сайт.
  useTrackSellerQrScan({
    sellerId,
    isSelf,
    cameFromQr: params.src === SELLER_QR_SOURCE_VALUE,
    enabled: isSessionReady && seller != null,
  });

  const storefrontActions = (placement: "banner" | "meta") => (
    <>
      {placement === "meta" ? (
        <SellerShareLinkButton
          sellerId={sellerId}
          sellerName={displayName}
          variant="meta"
        />
      ) : null}
      <SellerSocialLinksButton
        links={socialLinks}
        isSelf={isSelf}
        onAddLink={isSelf ? handleAddSocialLink : undefined}
        variant={placement}
      />
      <SellerQrButton
        sellerId={sellerId}
        sellerName={displayName}
        avatarUrl={photoUrl}
        variant={placement}
        isOwn={isSelf}
      />
      {/* На баннере «Поделиться» крайняя справа — порядок web-слотов first/second/third. */}
      {placement === "banner" ? (
        <SellerShareLinkButton
          sellerId={sellerId}
          sellerName={displayName}
          variant="banner"
        />
      ) : null}
    </>
  );

  const handleFollowChange = useCallback(
    (patch: { isFollowing: boolean }) => {
      queryClient.setQueryData(userProfileQueryKeys.byId(sellerId), (old) => {
        if (!old || typeof old !== "object") {
          return old;
        }
        return { ...old, isFollowing: patch.isFollowing };
      });
    },
    [queryClient, sellerId],
  );

  const handleLoadMore = useCallback(() => {
    if (catalogQuery.hasNextPage && !catalogQuery.isFetchingNextPage) {
      void catalogQuery.fetchNextPage();
    }
  }, [catalogQuery]);

  const catalogGridRows = useMemo(
    () =>
      buildCatalogGridRows(catalogQuery.products, productGrid.columns, {
        showFullWidthTier3Banners: true,
        viewerRegionCode,
      }),
    [catalogQuery.products, productGrid.columns, viewerRegionCode],
  );

  const shelves = shelvesQuery.data?.shelves ?? [];
  const onecShelves = onecShelvesQuery.data ?? [];
  const onecRows = useMemo(
    () => buildOneCShelfRows(onecShelves, onecPath),
    [onecShelves, onecPath],
  );
  const hasShelfFilters = shelves.length > 0 || onecShelves.length > 0;
  const isAllShelvesActive = selectedShelfId == null && onecPath.length === 0;

  if (!sellerId) {
    return (
      <ScreenErrorState
        message={SELLER_PRODUCTS_PAGE_UI.FETCH_PROFILE_FALLBACK}
        onRetry={() => router.back()}
      />
    );
  }

  if (!isSessionReady) {
    return <ScreenLoadingState message={SELLER_PRODUCTS_PAGE_UI.LOADING} />;
  }

  // Витрина открыта всем, как на сайте: профиль, товары, полки и телефон
  // сервер отдаёт без входа. Гостя на вход ведут только подписка и избранное.

  const isPageLoading =
    profileQuery.isPending ||
    (catalogQuery.phase === "loading" && catalogQuery.products.length === 0);

  if (isPageLoading) {
    return <ScreenLoadingState message={SELLER_PRODUCTS_PAGE_UI.LOADING} />;
  }

  const pageError = profileQuery.isError
    ? formatApiErrorMessage(
        profileQuery.error,
        SELLER_PRODUCTS_PAGE_UI.FETCH_PROFILE_FALLBACK,
      )
    : catalogQuery.phase === "error"
      ? catalogQuery.error
      : "";

  if (pageError) {
    return (
      <ScreenErrorState
        message={pageError}
        onRetry={() => {
          void profileQuery.refetch();
          void catalogQuery.refetch();
        }}
      />
    );
  }

  const isFollowing = seller?.isFollowing === true;

  return (
    <CatalogScrollAnimationProvider>
      <View
        style={[styles.container, centeredContentStyle, { paddingTop: insets.top }]}
      >
        <CatalogAnimatedFlatList
          key={productGrid.listKey}
          style={styles.listFlex}
          data={catalogGridRows}
          keyExtractor={(item) => item.key}
          numColumns={1}
          contentContainerStyle={[
            styles.list,
            resolveCatalogGridListContentStyle(productGrid.gap),
            // contentPaddingBottom уже включает safe-area + высоту floating nav.
            { paddingBottom: contentPaddingBottom },
          ]}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <ThemedRefreshControl
              refreshing={catalogQuery.isRefetching || profileQuery.isRefetching}
              onRefresh={() => {
                void profileQuery.refetch();
                void catalogQuery.refetch();
              }}
            />
          }
          ListHeaderComponent={
            <View
              style={[styles.header, { marginBottom: L.screenGap - productGrid.gap }]}
            >
              <View style={styles.nav}>
                <Pressable
                  style={({ pressed }) => [
                    styles.navBack,
                    pressed ? styles.navBackPressed : null,
                  ]}
                  onPress={() => navigateBackOrHome(router)}
                  accessibilityRole="button"
                  accessibilityLabel={SELLER_PRODUCTS_PAGE_UI.BACK_ARIA}
                  hitSlop={8}
                >
                  <Feather name="chevron-left" size={22} color={theme.colors.action} />
                </Pressable>
                <Text style={styles.navTitle} numberOfLines={1}>
                  {SELLER_PRODUCTS_PAGE_UI.TITLE}
                </Text>
              </View>

              {seller ? (
                <>
                  <ProfileOverviewBanner
                    user={seller}
                    bannerAction={storefrontActions("banner")}
                    bannerFooter={
                      hasProfileBanner ? (
                        <SellerProfileQuickStats
                          seller={seller}
                          userId={sellerId}
                          hidePhoneUntilReveal={!isSelf}
                          variant="onBanner"
                        />
                      ) : null
                    }
                  />

                  {!hasProfileBanner ? (
                    <SellerProfileQuickStats
                      seller={seller}
                      userId={sellerId}
                      hidePhoneUntilReveal={!isSelf}
                    />
                  ) : null}

                  <View style={styles.sellerMetaZone}>
                    <View style={styles.sellerMetaNameHost}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.sellerMetaName,
                          pressed ? styles.sellerMetaNamePressed : null,
                        ]}
                        onPress={() => router.push(`/user/${sellerId}`)}
                        accessibilityRole="button"
                        accessibilityLabel={PRODUCT_CARD_UI.SELLER_PROFILE_ARIA(
                          displayName,
                        )}
                      >
                        <UserPremiumDisplayName
                          name={displayName}
                          isPremium={seller.isPremiumUser === true}
                          isUserDataConfirmed={seller.isUserDataConfirmed === true}
                          hasSafeDeal={isSellerSafeDealApproved(seller)}
                          textStyle={styles.sellerName}
                          singleLine
                        />
                      </Pressable>
                    </View>
                    {isSelf && !hasProfileBanner ? (
                      <View style={styles.sellerMetaActions}>
                        {storefrontActions("meta")}
                      </View>
                    ) : null}
                    {!isSelf ? (
                      <View style={styles.sellerMetaActions}>
                        {/* С баннером эти кнопки уже стоят на нём. */}
                        {!hasProfileBanner ? storefrontActions("meta") : null}
                        <UserFollowButton
                          targetUserId={sellerId}
                          isFollowing={isFollowing}
                          isAuthorized={isAuthorized}
                          isSelf={isSelf}
                          layout="sellerMeta"
                          onFollowChange={handleFollowChange}
                        />
                      </View>
                    ) : null}
                  </View>

                  {/* Игры продавца — паритет web: между мета-зоной и полками. */}
                  {getMobilePlatformFeatureAccess().luckyBoxEnabled ||
                  getMobilePlatformFeatureAccess().fortuneWheelEnabled ? (
                    <View style={gamesStyles.gamesRow}>
                      {getMobilePlatformFeatureAccess().luckyBoxEnabled ? (
                        <SellerLuckyBoxGame
                          sellerId={sellerId}
                          isAuthorized={isAuthorized}
                          isSelf={isSelf}
                        />
                      ) : null}
                      {getMobilePlatformFeatureAccess().fortuneWheelEnabled ? (
                        <SellerFortuneWheelGame
                          sellerId={sellerId}
                          isAuthorized={isAuthorized}
                          isSelf={isSelf}
                        />
                      ) : null}
                    </View>
                  ) : null}

                  {hasShelfFilters ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.shelvesRow}
                      accessibilityRole="toolbar"
                      accessibilityLabel={SELLER_PRODUCTS_PAGE_UI.SHELF_FILTER_ARIA}
                    >
                      <Pressable
                        onPress={() => {
                          setSelectedShelfId(null);
                          setOnecPath([]);
                        }}
                        style={[
                          styles.shelfChip,
                          isAllShelvesActive ? styles.shelfChipActive : null,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isAllShelvesActive }}
                      >
                        <Text
                          style={[
                            styles.shelfChipText,
                            isAllShelvesActive ? styles.shelfChipTextActive : null,
                          ]}
                        >
                          {SELLER_PRODUCTS_PAGE_UI.SHELF_FILTER_ALL}
                        </Text>
                      </Pressable>
                      {shelves.map((shelf) => {
                        const active = selectedShelfId === shelf._id;
                        return (
                          <Pressable
                            key={shelf._id}
                            onPress={() => {
                              setSelectedShelfId(shelf._id);
                              setOnecPath([]);
                            }}
                            style={[
                              styles.shelfChip,
                              active ? styles.shelfChipActive : null,
                            ]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                          >
                            <Text
                              style={[
                                styles.shelfChipText,
                                active ? styles.shelfChipTextActive : null,
                              ]}
                            >
                              {shelf.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                      {onecShelves.map((shelf) => {
                        const active = onecPath[0] === shelf.id;
                        return (
                          <Pressable
                            key={`onec-${shelf.id}`}
                            onPress={() => {
                              setSelectedShelfId(null);
                              setOnecPath(onecPath[0] === shelf.id ? [] : [shelf.id]);
                            }}
                            style={[
                              styles.shelfChip,
                              active ? styles.shelfChipActive : null,
                            ]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                          >
                            <Text
                              style={[
                                styles.shelfChipText,
                                active ? styles.shelfChipTextActive : null,
                              ]}
                            >
                              {shelf.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  ) : null}

                  {onecRows.slice(1).map((row) => {
                    const allActive = onecPath.length === row.level;
                    return (
                      <ScrollView
                        key={`onec-level-${row.level}`}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={[
                          styles.shelvesRow,
                          styles.shelvesRowNested,
                        ]}
                        accessibilityRole="toolbar"
                        accessibilityLabel={row.parentName || undefined}
                      >
                        <Pressable
                          onPress={() => setOnecPath(onecPath.slice(0, row.level))}
                          style={[
                            styles.shelfChip,
                            allActive ? styles.shelfChipActive : null,
                          ]}
                          accessibilityRole="button"
                          accessibilityState={{ selected: allActive }}
                        >
                          <Text
                            style={[
                              styles.shelfChipText,
                              allActive ? styles.shelfChipTextActive : null,
                            ]}
                          >
                            {SELLER_PRODUCTS_PAGE_UI.SHELF_FILTER_ALL}
                          </Text>
                        </Pressable>
                        {row.items.map((item) => {
                          const active = onecPath[row.level] === item.id;
                          return (
                            <Pressable
                              key={item.id}
                              onPress={() =>
                                setOnecPath(
                                  onecPath[row.level] === item.id
                                    ? onecPath.slice(0, row.level)
                                    : [...onecPath.slice(0, row.level), item.id],
                                )
                              }
                              style={[
                                styles.shelfChip,
                                active ? styles.shelfChipActive : null,
                              ]}
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                            >
                              <Text
                                style={[
                                  styles.shelfChipText,
                                  active ? styles.shelfChipTextActive : null,
                                ]}
                              >
                                {item.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    );
                  })}
                </>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.hint}>{SELLER_PRODUCTS_PAGE_UI.EMPTY}</Text>
          }
          ListFooterComponent={
            catalogQuery.isFetchingNextPage ? (
              <ActivityIndicator style={styles.footerLoader} />
            ) : null
          }
          renderItem={({ item, index }) => (
            <CatalogGridRowItem
              row={item}
              columns={productGrid.columns}
              gap={productGrid.gap}
              contentWidth={productGrid.contentWidth}
              tileWidth={productGrid.tileWidth}
              rowIndex={index}
            />
          )}
        />
        {/* Паритет web AppShell: bottom nav на `/seller/:id`. */}
        <MobileBottomNavOverlay />
      </View>
    </CatalogScrollAnimationProvider>
  );
};
