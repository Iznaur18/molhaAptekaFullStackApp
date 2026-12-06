import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const MOBILE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLIENT_ROOT = join(MOBILE_ROOT, "..", "client");

const readFile = (root, relativePath) => readFileSync(join(root, relativePath), "utf8");

test("product details feature cards match web chrome and lucide icons", () => {
  const layout = readFile(
    MOBILE_ROOT,
    "entities/product/lib/productDetailsFeatureCardLayout.ts",
  );
  const card = readFile(
    MOBILE_ROOT,
    "entities/product/ui/ProductDetailsFeatureCard.tsx",
  );
  const compare = readFile(
    MOBILE_ROOT,
    "features/product-detail/ui/ProductDetailsCompareTeaser.tsx",
  );
  const detailsTab = readFile(
    MOBILE_ROOT,
    "features/product-detail/ui/ProductDetailsDetailsTab.tsx",
  );
  const webPriceCss = readFile(
    CLIENT_ROOT,
    "src/entities/product/ui/product-details-modal/ProductDetailsModalPrice.css",
  );
  const styles = readFile(MOBILE_ROOT, "shared/theme/catalogProductStyles.ts");
  const webCss = readFile(
    CLIENT_ROOT,
    "src/entities/product/ui/product-details-modal/ProductDetailsFeatureCard.css",
  );
  const webCompare = readFile(
    CLIENT_ROOT,
    "src/entities/product/ui/product-details-modal/ProductDetailsCompareTeaser.jsx",
  );

  assert.match(layout, /cardBorderRadius: 14/);
  assert.match(layout, /iconSize: 44/);
  assert.match(layout, /chevronSize: 18/);
  assert.match(card, /ChevronRight/);
  assert.match(card, /useProductDetailsFeatureCardStyles/);
  assert.match(card, /cardPressed/);
  assert.match(compare, /GitCompareArrows/);
  assert.match(compare, /productDetailsLucideIcons/);
  assert.match(compare, /ProductDetailsFeatureCard/);
  assert.match(styles, /useProductDetailsFeatureCardStyles/);
  assert.match(webCss, /border-radius: 0\.875rem/);
  assert.match(webCss, /width: 2\.75rem/);
  assert.match(webCss, /background:\s*var\(--iz-color-ink\)/);
  assert.match(webCompare, /GitCompareArrows/);
  assert.match(webPriceCss, /\.product-details-modal__feature-cards/);
  assert.match(webCss, /padding:\s*0\.75rem 0\.875rem/);
  assert.match(layout, /cardPaddingVertical: 12/);
  assert.match(layout, /cardPaddingHorizontal: 14/);
  assert.match(layout, /titleFontSize: 15\.2/);
  assert.match(styles, /backgroundColor:\s*layout\.isDim/);
  assert.match(styles, /theme\.colors\.ink/);
  assert.match(detailsTab, /styles\.featureCards/);
  assert.match(detailsTab, /ProductDetailsCompareTeaser/);
  assert.match(detailsTab, /ProductDetailsQaTeaser/);
});

test("affiliate share button flashes check icon like web", () => {
  const mobile = readFile(
    MOBILE_ROOT,
    "entities/product/ui/ProductAffiliateShareButton.tsx",
  );
  const web = readFile(
    CLIENT_ROOT,
    "src/entities/product/ui/product-details-modal/ProductAffiliateShareButton.jsx",
  );

  assert.match(mobile, /COPIED_ICON_MS = 1600/);
  assert.match(mobile, /icon=\{copied \? Check : Share2\}/);
  assert.doesNotMatch(mobile, /AFFILIATE_SHARE_COPIED/);
  assert.match(web, /COPIED_ICON_MS = 1600/);
  assert.match(web, /icon=\{copied \? Check : Share2\}/);
});
