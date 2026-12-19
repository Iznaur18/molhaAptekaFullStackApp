import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const editScreen = readFileSync(
  join(root, "features/edit-product/ui/EditProductScreen.tsx"),
  "utf8",
);
const wizard = readFileSync(
  join(root, "features/create-product/ui/CreateProductScreen.tsx"),
  "utf8",
);
const pickupFields = readFileSync(
  join(root, "entities/product/ui/ProductPickupLocationFields.tsx"),
  "utf8",
);
const copy = readFileSync(join(root, "shared/config/appUiCopy.ts"), "utf8");

describe("edit product region parity", () => {
  it("wires productRegionCode from pickup address in edit screen", () => {
    assert.match(editScreen, /ProductWizardScreen/);
    assert.match(editScreen, /mode="edit"/);
    assert.match(wizard, /productRegionCode/);
    assert.match(wizard, /getRuRegionByCode/);
    assert.match(wizard, /ProductPickupLocationFields/);
    assert.match(pickupFields, /productRegionCode/);
    assert.match(
      wizard,
      /getRuRegionByCode\(form\.productRegionCode\)\?\.name \|\|[\s\S]*form\.productRegionCode \|\|[\s\S]*"—"/,
    );
    assert.match(copy, /HINT_SALE_REGION_FROM_ADDRESS/);
    assert.match(
      readFileSync(
        join(
          root,
          "../client/src/entities/product/ui/create-product-sections/CreateProductReviewSection.jsx",
        ),
        "utf8",
      ),
      /HINT_SALE_REGION_FROM_ADDRESS/,
    );
  });
});
