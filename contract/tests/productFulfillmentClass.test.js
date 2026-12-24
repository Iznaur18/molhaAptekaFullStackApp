import assert from "node:assert/strict";
import test from "node:test";

import {
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  classifiedModerationProductsQuerySchema,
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

test("query classified принимает класс и отсекает чужое значение", () => {
  const parsed = classifiedModerationProductsQuerySchema.parse({
    page: "2",
    limit: "20",
    productFulfillmentClass: "unknown",
    q: "  весы  ",
  });
  assert.equal(parsed.page, 2);
  assert.equal(parsed.productFulfillmentClass, "unknown");
  assert.equal(parsed.q, "весы");
  assert.equal(
    classifiedModerationProductsQuerySchema.safeParse({
      productFulfillmentClass: "goods",
    }).success,
    false,
  );
});
