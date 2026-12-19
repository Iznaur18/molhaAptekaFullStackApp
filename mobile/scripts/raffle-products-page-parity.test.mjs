import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const MOBILE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const readMobileFile = (relativePath) =>
  readFileSync(join(MOBILE_ROOT, relativePath), "utf8");

test("RaffleProductsPage: web parity hero/organizers/progress/manage", () => {
  const page = readMobileFile(
    "features/raffle-products-page/ui/RaffleProductsPage.tsx",
  );
  const styles = readMobileFile("shared/theme/commerceScreenStyles.ts");
  const layout = readMobileFile("entities/raffle/lib/raffleProductsPageLayout.ts");
  const media = readMobileFile("entities/raffle/ui/RafflePrizeMedia.tsx");
  const chips = readMobileFile("entities/raffle/ui/RaffleOrganizerChips.tsx");
  const route = readMobileFile("app/(tabs)/raffle/[id].tsx");
  const tabsLayout = readMobileFile("app/(tabs)/_layout.tsx");
  const homeTabRoute = readMobileFile("shared/lib/isHomeTabBarRoute.ts");

  assert.match(route, /RaffleProductsPage/);
  assert.doesNotMatch(route, /ScreenWithBack/);
  assert.match(tabsLayout, /name="raffle\/\[id\]"/);
  assert.match(homeTabRoute, /isRaffleProductsPath/);
  assert.match(layout, /mediaHeight: 300/);
  assert.match(layout, /wideBreakpoint: 900/);
  assert.match(page, /RAFFLE_PRODUCTS_PAGE_LAYOUT/);
  assert.match(page, /contentPaddingHorizontal/);
  assert.match(page, /useFeaturedRafflesQuery/);
  assert.match(page, /RaffleOrganizerChips/);
  assert.doesNotMatch(page, /pagingEnabled/);
  assert.doesNotMatch(page, /handleSwipeScrollEnd/);
  assert.match(page, /blurBackground/);
  assert.match(page, /contentFit="contain"/);
  assert.match(page, /RafflePrizeMediaSoundToggle/);
  assert.match(page, /isRaffleMediaMuted/);
  assert.match(media, /RafflePrizeMediaSoundToggle/);
  assert.match(media, /onUnmuteRejected/);
  assert.match(page, /RaffleManageActions/);
  assert.match(page, /CreateRaffleModal/);
  assert.match(page, /FeaturedRaffleWinnerCard/);
  assert.match(page, /pointerEvents="none"/);
  assert.match(chips, /resolveRaffleOrganizerDisplayName/);
  assert.match(chips, /onSelectRaffleId/);
  assert.match(styles, /organizerChips:/);
  assert.match(styles, /organizerChipActive:/);
  assert.match(styles, /swipeSoundToggle/);
  assert.match(layout, /mediaRadius: 22/);
  assert.match(styles, /borderRadius: L\.mediaRadius/);
  assert.match(styles, /paddingTop: 8/);
  assert.match(page, /productsBlock/);
  assert.match(styles, /productsBlock:/);
  assert.match(styles, /productsBlockMarginTop/);
  assert.match(styles, /manageDesktopMarginBottom/);
  assert.match(styles, /summarySideHeaderMarginTopWide/);
  assert.match(styles, /summarySideWideGap/);
  assert.match(styles, /headerCardWide:/);
  assert.match(styles, /progressWide:/);
  assert.match(layout, /summarySideHeaderMarginTopWide: 0/);
  assert.match(layout, /descriptionDesktopMarginTop: 0/);
  assert.match(styles, /summarySideChildFlush/);
  assert.match(page, /lucide-react-native\/icons\/shopping-bag/);
  assert.match(page, /lucide-react-native\/icons\/users/);
  assert.match(styles, /statBody:/);
  assert.match(styles, /statIcon:/);
  assert.match(styles, /textAlign: "left"/);
  {
    const webPage = readFileSync(
      join(MOBILE_ROOT, "../client/src/pages/raffle/ui/RaffleProductsPage.jsx"),
      "utf8",
    );
    assert.match(webPage, /ShoppingBag/);
    assert.match(webPage, /\bUsers\b/);
    assert.match(webPage, /stat-body/);
  }
  {
    const css = readFileSync(
      join(MOBILE_ROOT, "../client/src/pages/raffle/ui/RaffleProductsPage.css"),
      "utf8",
    );
    assert.match(css, /summary-description-desktop[\s\S]*margin:\s*0/);
    /* Desktop margin:0 должен быть ПОСЛЕ базового progress margin 1rem. */
    const baseIdx = css.indexOf(".raffle-products-page__progress {");
    const desktopFlushIdx = css.indexOf(
      "После базового margin — иначе 1rem снизу бьёт desktop gap",
    );
    assert.ok(baseIdx >= 0 && desktopFlushIdx > baseIdx);
  }
  assert.match(page, /Чипы на всю ширину/);
  assert.match(media, /blurBackground/);
  assert.match(media, /mediaBlurBgVideo/);
  assert.match(media, /MEDIA_BLUR_RADIUS = 28/);
});
