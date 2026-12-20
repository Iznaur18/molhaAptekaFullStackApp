import assert from "node:assert/strict";
import test from "node:test";

import {
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  isServerDigitalCategorySlug,
  normalizeProductFulfillmentClass,
} from "../src/productFulfillmentClass.js";

test("отсутствие класса не считается physical", () => {
  assert.equal(
    normalizeProductFulfillmentClass(undefined),
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
  assert.equal(normalizeProductFulfillmentClass(""), PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
  assert.equal(
    normalizeProductFulfillmentClass("goods"),
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
  assert.equal(normalizeProductFulfillmentClass("physical"), "physical");
});

test("цифровой слаг не доказывает физичность", () => {
  assert.equal(isServerDigitalCategorySlug("digital"), true);
  assert.equal(isServerDigitalCategorySlug("books-ebooks"), true);
  assert.equal(isServerDigitalCategorySlug("electronics"), false);
});
