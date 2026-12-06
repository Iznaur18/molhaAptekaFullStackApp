import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import {
  PRODUCT_MEDIA_DISPLAY_ASPECT_RATIO,
  resolveProductMediaDisplayHeight,
} from "../../packages/design-tokens/src/productMedia.ts";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

const LAYOUT = {
  bottomPadding: 10,
  contentInsetX: 10,
  bodyGap: 4,
  headingHeight: 40,
  priceHeight: 21,
  metaHeight: 16,
  sellerRowHeight: 16,
};

const resolveContentBelowImageHeight = (layout) =>
  layout.bodyGap +
  layout.priceHeight +
  layout.bodyGap +
  layout.headingHeight +
  layout.bodyGap +
  layout.metaHeight +
  layout.bodyGap +
  layout.sellerRowHeight;

const resolveTotalHeight = (tileWidth, layout = LAYOUT) =>
  tileWidth + resolveContentBelowImageHeight(layout) + layout.bottomPadding;

test("product media display aspect ratio is square", () => {
  assert.equal(PRODUCT_MEDIA_DISPLAY_ASPECT_RATIO, 1);
  assert.equal(resolveProductMediaDisplayHeight(180), 180);
});

test("catalog-grid text stack height: price then 2-line title, meta without rating", () => {
  // bodyGap*4 + price21 + heading40 + meta16 + seller16 = 109
  assert.equal(resolveContentBelowImageHeight(LAYOUT), 109);
});

test("catalog-grid total height follows tile width", () => {
  // Фото 1:1 = tileWidth (без +2×inset bleed), как web bleed-x: 0.
  assert.equal(resolveTotalHeight(180), 299);
  assert.equal(resolveTotalHeight(238), 357);
  assert.equal(resolveTotalHeight(258), 377);
});

test("catalogProductStyles uses shared product media aspect ratio for catalog grid", () => {
  const source = readFileSync(
    join(REPO_ROOT, "mobile/shared/theme/catalogProductStyles.ts"),
    "utf8",
  );

  assert.match(source, /PRODUCT_MEDIA_DISPLAY_ASPECT_RATIO/);
  assert.match(source, /imageWrapCatalogGrid:[\s\S]*marginHorizontal: 0/);
  assert.match(
    source,
    /imageWrapCatalogGrid:[\s\S]*aspectRatio: PRODUCT_MEDIA_DISPLAY_ASPECT_RATIO/,
  );
  assert.match(source, /contentPressableCatalogGrid:[\s\S]*gap: MCL\.bodyGap/);
  assert.match(source, /cardRootCatalogGrid:[\s\S]*maxHeight: MCL\.priceHeight/);
  assert.match(source, /cardCurrentCatalogGrid:[\s\S]*lineHeight: MCL\.priceHeight/);
  assert.match(
    source,
    /contentCatalogGrid:[\s\S]*height: resolveProductCardCatalogGridContentBelowImageHeight/,
  );
  assert.match(source, /contentPressableCatalogGrid:[\s\S]*alignItems: "flex-start"/);
  assert.match(source, /cardRootCatalogGrid:[\s\S]*flexDirection: "row"/);
  assert.doesNotMatch(source, /cardRootCatalogGrid:\s*\{[^}]*overflow:/);
});

test("ProductCard catalog-grid uses web mobile catalog spacing tokens", () => {
  const card = readFileSync(
    join(REPO_ROOT, "mobile/entities/product/ui/ProductCard.tsx"),
    "utf8",
  );
  const layout = readFileSync(
    join(REPO_ROOT, "mobile/entities/product/lib/productCardMobileCatalogLayout.ts"),
    "utf8",
  );
  const priceDisplay = readFileSync(
    join(REPO_ROOT, "mobile/entities/product/ui/ProductPriceDisplay.tsx"),
    "utf8",
  );

  assert.match(layout, /contentInsetX: 10/);
  assert.match(layout, /PRODUCT_CARD_RADIUS = 24/);
  assert.match(layout, /imageTopRadius: PRODUCT_CARD_RADIUS - 1/);
  assert.match(layout, /priceColumnGap: 5\.6/);
  assert.match(layout, /resolveProductCardCatalogGridImageHeight/);
  assert.match(priceDisplay, /\[styles\.cardRoot, styles\.cardRootCatalogGrid\]/);
  assert.match(card, /catalogGridTileWidth/);
  assert.match(card, /resolveProductCardCatalogGridTotalHeight/);
  assert.match(card, /contentPressableCatalogGrid/);
  assert.match(card, /variant={isCatalogGrid \? "catalog-grid" : "card"}/);
  assert.match(card, /numberOfLines=\{2\}/);
  assert.match(layout, /headingHeight: 40/);
  assert.match(layout, /metaHeight: 16/);
});
