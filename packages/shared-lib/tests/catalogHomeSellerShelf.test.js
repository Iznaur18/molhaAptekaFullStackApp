import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CATALOG_HOME_SELLER_SHELF_ROW_INTERVAL,
  insertHomeSellerShelvesIntoCatalogRows,
  interleaveHomeSellerShelfMarkers,
  isHomeSellerShelfMarker,
} from "../dist/catalogHomeSellerShelf.js";

test("CATALOG_HOME_SELLER_SHELF_ROW_INTERVAL is 5", () => {
  assert.equal(CATALOG_HOME_SELLER_SHELF_ROW_INTERVAL, 5);
});

test("interleaveHomeSellerShelfMarkers inserts after every 5 product rows", () => {
  const products = Array.from({ length: 12 }, (_, i) => ({ _id: `p${i + 1}` }));
  const shelves = [
    { sellerId: "a", labelRu: "A" },
    { sellerId: "b", labelRu: "B" },
  ];

  const result = interleaveHomeSellerShelfMarkers(products, shelves, 2, {
    enabled: true,
  });

  const markers = result.filter(isHomeSellerShelfMarker);
  assert.equal(markers.length, 1);
  assert.equal(markers[0].shelf.sellerId, "a");
  assert.equal(result[9]._id, "p10");
  assert.equal(isHomeSellerShelfMarker(result[10]), true);
  assert.equal(result[11]._id, "p11");
});

test("interleaveHomeSellerShelfMarkers round-robins shelves", () => {
  const products = Array.from({ length: 20 }, (_, i) => ({ _id: `p${i + 1}` }));
  const shelves = [{ sellerId: "a" }, { sellerId: "b" }];

  const result = interleaveHomeSellerShelfMarkers(products, shelves, 2, {
    enabled: true,
  });
  const markers = result.filter(isHomeSellerShelfMarker);
  assert.equal(markers.length, 2);
  assert.equal(markers[0].shelf.sellerId, "a");
  assert.equal(markers[1].shelf.sellerId, "b");
});

test("interleaveHomeSellerShelfMarkers ignores full-width items in row count", () => {
  const items = [
    { _id: "p1" },
    { _id: "p2" },
    { _id: "banner", full: true },
    { _id: "p3" },
    { _id: "p4" },
    { _id: "p5" },
    { _id: "p6" },
    { _id: "p7" },
    { _id: "p8" },
    { _id: "p9" },
    { _id: "p10" },
  ];
  const shelves = [{ sellerId: "a" }];

  const result = interleaveHomeSellerShelfMarkers(items, shelves, 2, {
    enabled: true,
    isFullWidthItem: (item) => item.full === true,
  });

  const markers = result.filter(isHomeSellerShelfMarker);
  assert.equal(markers.length, 1);
});

test("insertHomeSellerShelvesIntoCatalogRows inserts after product-cells", () => {
  const rows = [
    { kind: "product-cells", key: "1" },
    { kind: "product-cells", key: "2" },
    { kind: "tier3-banner", key: "t" },
    { kind: "product-cells", key: "3" },
    { kind: "product-cells", key: "4" },
    { kind: "product-cells", key: "5" },
  ];
  const shelves = [{ sellerId: "s1" }];

  const result = insertHomeSellerShelvesIntoCatalogRows(rows, shelves, {
    enabled: true,
    buildShelfRow: (shelf, slot) => ({
      kind: "seller-shelf",
      key: `shelf-${slot}`,
      shelf,
    }),
  });

  assert.equal(
    result.some((row) => row.kind === "seller-shelf"),
    true,
  );
  const shelfIndex = result.findIndex((row) => row.kind === "seller-shelf");
  assert.equal(result[shelfIndex - 1].key, "5");
});
