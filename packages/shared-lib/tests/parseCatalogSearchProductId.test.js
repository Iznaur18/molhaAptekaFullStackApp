import assert from "node:assert/strict";
import { test } from "node:test";

import { parseCatalogSearchProductId } from "../dist/parseCatalogSearchProductId.js";

const ID = "507f1f77bcf86cd799439011";

test("parseCatalogSearchProductId: exact ObjectId", () => {
  assert.equal(parseCatalogSearchProductId(ID), ID);
  assert.equal(parseCatalogSearchProductId(`  ${ID.toUpperCase()}  `), ID);
});

test("parseCatalogSearchProductId: /product/:id path and URL", () => {
  assert.equal(parseCatalogSearchProductId(`/product/${ID}`), ID);
  assert.equal(
    parseCatalogSearchProductId(`https://gitorg.ru/product/${ID}?aff=x`),
    ID,
  );
  assert.equal(
    parseCatalogSearchProductId(`http://127.0.0.1:5173/product/${ID}#hash`),
    ID,
  );
});

test("parseCatalogSearchProductId: rejects non-ids", () => {
  assert.equal(parseCatalogSearchProductId(""), null);
  assert.equal(parseCatalogSearchProductId("витамин"), null);
  assert.equal(parseCatalogSearchProductId("/product/my"), null);
  assert.equal(parseCatalogSearchProductId(`${ID}x`), null);
  assert.equal(parseCatalogSearchProductId(`product ${ID}`), null);
});
