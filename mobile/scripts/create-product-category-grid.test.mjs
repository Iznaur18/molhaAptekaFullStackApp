import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { resolveGridTileWidth } from "../shared/lib/resolveGridTileWidth.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readMobile = (p) => readFileSync(join(ROOT, p), "utf8");

test("create-product category grid measures itself (wizard pad ≠ screen gutter)", () => {
  const picker = readMobile(
    "features/create-product/ui/CreateProductCategoryPicker.tsx",
  );
  const hook = readMobile(
    "features/create-product/lib/useCreateProductCategoryGridLayout.ts",
  );
  const screen = readMobile("features/create-product/ui/CreateProductScreen.tsx");

  assert.match(picker, /useCreateProductCategoryGridLayout/);
  assert.match(picker, /onLayout=\{gridLayout\.onGridLayout\}/);
  assert.doesNotMatch(picker, /useCatalogBrowserGridLayout\(\)/);
  assert.match(hook, /onGridLayout/);
  assert.match(hook, /measuredWidth/);
  assert.match(hook, /resolveCatalogBrowserGridColumns/);
  // Wizard body pad 20 vs screen gutter 8 — нельзя кормить плитки screen contentWidth.
  assert.match(screen, /paddingHorizontal:\s*20/);
});

test("measured 312px host keeps 3 columns without overflow", () => {
  const columns = 3;
  const gap = 6;
  const hostWidth = 312;
  const tileWidth = resolveGridTileWidth(hostWidth, columns, gap);
  const rowWidth = tileWidth * columns + gap * (columns - 1);

  assert.equal(tileWidth, 100);
  assert.ok(rowWidth <= hostWidth);
});
