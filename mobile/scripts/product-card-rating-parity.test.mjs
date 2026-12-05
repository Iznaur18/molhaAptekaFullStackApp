import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

const readMobileFile = (relativePath) =>
  readFileSync(join(REPO_ROOT, "mobile", relativePath), "utf8");

const readClientFile = (relativePath) =>
  readFileSync(join(REPO_ROOT, "client", relativePath), "utf8");

test("product card rating lives in status badges row (web ↔ mobile)", () => {
  const webCss = readClientFile(
    "src/entities/product/ui/product-card/ProductCardBadges.css",
  );
  const webContent = readClientFile(
    "src/entities/product/ui/product-card/ProductCardStandardContent.jsx",
  );
  const mobileBadges = readMobileFile(
    "entities/product/ui/ProductCatalogStatusBadges.tsx",
  );
  const mobileStyles = readMobileFile(
    "entities/product/lib/productStatusBadgeStyles.ts",
  );
  const card = readMobileFile("entities/product/ui/ProductCard.tsx");

  assert.match(
    webCss,
    /product-card__rating-badge[\s\S]*background:\s*var\(--iz-color-warning-surface\)/,
  );
  assert.match(webContent, /product-card__rating-badge/);
  assert.match(webContent, /reviewRatingBadgeLabel/);
  assert.doesNotMatch(webContent, /product-card__rating-score/);
  assert.doesNotMatch(webContent, /MessageSquare/);

  assert.match(mobileBadges, /key: "rating"/);
  assert.match(mobileBadges, /formatProductReviewRatingBadgeLabel/);
  assert.match(mobileStyles, /\| "rating"/);
  assert.match(card, /ProductCatalogStatusBadges/);
  assert.doesNotMatch(card, /ProductCardRatingRow/);
});
