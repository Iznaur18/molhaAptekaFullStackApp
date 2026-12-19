import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const MOBILE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const readMobileFile = (relativePath) =>
  readFileSync(join(MOBILE_ROOT, relativePath), "utf8");

test("my products page uses catalog toolbar, grid and seller card footer", () => {
  const page = readMobileFile("features/my-products-page/ui/MyProductsPage.tsx");
  const tabBar = readMobileFile("shared/ui/MobileBottomTabBar.tsx");
  const toolbar = readMobileFile(
    "features/my-products-catalog-toolbar/ui/MyProductsCatalogToolbar.tsx",
  );
  const gridRow = readMobileFile(
    "features/my-products-page/ui/MyProductsCatalogGridRowItem.tsx",
  );
  const productCard = readMobileFile("entities/product/ui/ProductCard.tsx");
  const sellerToolbar = readMobileFile(
    "entities/product/ui/ProductCardSellerToolbar.tsx",
  );

  assert.match(page, /ProfileMobileSectionToggle/);
  assert.match(page, /MyProductsCatalogToolbar/);
  assert.match(page, /ListHeaderComponent/);
  assert.doesNotMatch(page, /styles\.createButton/);
  assert.match(page, /buildCatalogGridRows/);
  assert.match(page, /MyProductsCatalogGridRowItem/);
  assert.match(page, /handleCopyProductPress/);
  assert.match(page, /SellerProductsLimitModal/);
  assert.match(tabBar, /SellerProductsLimitModal/);
  assert.match(tabBar, /usePlaceProductPress/);
  assert.match(page, /sellerRaffleActive/);
  assert.match(page, /handleInstallmentProgramSaved/);
  assert.match(page, /useMyProductsPageActions/);
  assert.match(page, /moderationStatus: moderationFilter/);
  assert.doesNotMatch(page, /cardWrap/);
  assert.doesNotMatch(page, /cardActions/);

  assert.match(toolbar, /CATALOG_SORT_OPTIONS_MY_PRODUCTS/);
  assert.match(toolbar, /MY_PRODUCTS_MODERATION_FILTER_OPTIONS/);
  assert.match(toolbar, /formatSellerProductsQuota/);

  assert.match(gridRow, /MyProductCatalogCard/);
  assert.match(gridRow, /onEditProduct/);
  assert.match(gridRow, /onCopyProduct/);
  assert.match(gridRow, /onPromoteProduct/);
  assert.match(gridRow, /width: "100%"/);
  assert.match(gridRow, /resolveFlexGridItemWidthStyle/);
  assert.doesNotMatch(gridRow, /layout="catalog-grid"/);

  assert.match(page, /myProductsGridResolvers/);
  assert.match(page, /resolveColumns: \(\) => 1/);
  assert.match(page, /resolveProfileHubMainReservedWidth/);
  assert.match(page, /listInAccountShell/);
  assert.match(page, /contentWidth=\{productGrid\.contentWidth\}/);
  assert.match(page, /MY_PRODUCTS_CATALOG_LIST_GAP/);
  assert.match(page, /useProfileAccountNestedListScroll/);
  assert.match(page, /ProfileAccountList/);
  assert.match(page, /registerNearEndHandler/);
  assert.doesNotMatch(page, /resolveListStyle/);
  assert.doesNotMatch(page, /scrollEnabled=\{scrollEnabled\}/);
  assert.doesNotMatch(page, /CatalogAnimatedFlatList/);
  assert.match(page, /MY_PRODUCTS_PAGE_LAYOUT/);

  const shelves = readMobileFile(
    "features/my-products-page/ui/MyProductsShelvesPanel.tsx",
  );
  assert.match(shelves, /MY_PRODUCTS_PAGE_LAYOUT/);
  assert.match(shelves, /shelvesPaddingY/);
  assert.doesNotMatch(shelves, /marginBottom:\s*8/);

  const pageStyles = readMobileFile("shared/theme/sellerFlowStyles.ts");
  assert.match(pageStyles, /stackGap/);
  assert.match(pageStyles, /paddingTop:\s*0/);

  const myProductCard = readMobileFile("entities/product/ui/MyProductCatalogCard.tsx");
  assert.match(myProductCard, /onCopyProduct/);
  assert.match(myProductCard, /ProductCardSellerToolbar/);
  assert.match(myProductCard, /variant="compact"/);
  assert.match(myProductCard, /getProductModerationBadgeLabel/);
  assert.match(myProductCard, /buildMyProductCompactCardFeatureBadges/);
  assert.match(myProductCard, /ProductCompactCardStatusPill/);
  assert.match(myProductCard, /resolveProductPromotionCompactBadge/);
  assert.match(myProductCard, /ProductCompactCardMediaThumb/);
  assert.match(myProductCard, /HorizontalOverflowRow/);
  assert.doesNotMatch(myProductCard, /<ScrollView[\s\S]*horizontal/);

  assert.match(productCard, /ProductCardSellerToolbar/);
  assert.match(productCard, /getProductModerationBadgeLabel/);
  assert.match(productCard, /ProductCardModerationPendingOverlay/);
  assert.match(productCard, /isLoyaltyPointsOvercommitted/);
  assert.match(productCard, /showWishlistToggle/);

  assert.match(sellerToolbar, /PROMOTION_BUTTON/);
  assert.match(sellerToolbar, /EDIT_PRODUCT/);
  assert.match(sellerToolbar, /onCopy/);
  assert.match(
    readMobileFile("entities/product/ui/MyProductCompactCardOverflowMenu.tsx"),
    /PRODUCT_CARD_UI\.COPY_PRODUCT/,
  );
  assert.match(sellerToolbar, /variant\?: "default" \| "compact"/);

  const createScreen = readMobileFile(
    "features/create-product/ui/CreateProductScreen.tsx",
  );
  assert.match(createScreen, /useFocusEffect/);
  assert.match(createScreen, /peekCreateProductLaunch/);
  assert.match(createScreen, /getCreateProductLaunchSeq/);
  assert.match(createScreen, /createProductWizardFormFromCopiedProduct/);
});

test("my products infinite query passes sort and moderation filters", () => {
  const query = readMobileFile("entities/product/model/useMyProductsInfiniteQuery.ts");

  assert.match(query, /moderationStatus/);
  assert.match(query, /sort:/);
});
