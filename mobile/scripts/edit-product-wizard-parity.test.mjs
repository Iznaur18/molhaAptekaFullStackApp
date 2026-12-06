import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const read = (relativePath) => readFileSync(path.join(root, relativePath), "utf8");

const editScreen = read("features/edit-product/ui/EditProductScreen.tsx");
const wizardScreen = read("features/create-product/ui/CreateProductScreen.tsx");
const modalShell = read("shared/ui/ProductModalShell.tsx");

assert.match(editScreen, /ProductWizardScreen mode="edit"/);
assert.match(wizardScreen, /ProductModalShell/);
assert.match(wizardScreen, /CREATE_PRODUCT_UI\.EDIT_TITLE/);
assert.match(wizardScreen, /WIZARD_STEP_OF\(stepIndex \+ 1, steps\.length\)/);
assert.match(wizardScreen, /resolveProductWizardStepIds/);
assert.match(wizardScreen, /CreateProductDealTermsFields/);
assert.match(wizardScreen, /CreateProductWizardInstagramLinkCard/);
assert.match(modalShell, /MODAL_BACKDROP_SCRIM|useProductModalShellStyles/);
assert.match(modalShell, /headerAddon/);
assert.match(modalShell, /hideTitle/);
assert.match(modalShell, /fullScreen/);
assert.match(modalShell, /FULL_HEIGHT_WIDE_BREAKPOINT_PX/);
assert.match(modalShell, /bodyContentFullScreenPhone/);
assert.match(modalShell, /footerFullScreen/);
assert.match(wizardScreen, /fullScreen/);

console.log("edit-product-wizard-parity.test.mjs: ok");
