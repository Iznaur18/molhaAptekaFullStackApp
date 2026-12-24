import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import bcrypt from "bcrypt";

import { PRODUCT_MODERATION_APPROVED } from "../constants/productModerationConstants.js";
import { ProductModel, UserModel } from "../models/index.js";
import { listClassifiedApprovedProducts } from "../services/product/productModerationQueue.js";
import {
  clearMongoCollections,
  connectMongoTestReplSet,
  disconnectMongoTestReplSet,
} from "./helpers/mongoTestDb.js";

const CATALOG_SIZE = 6700;
const PAGE_LIMIT = 20;
const PERF_BUDGET_MS = 4000;

before(async () => {
  await connectMongoTestReplSet();
});

after(async () => {
  await clearMongoCollections();
  await disconnectMongoTestReplSet();
});

test("classified list на 6700 approved укладывается в бюджет и не отдаёт весь каталог", async () => {
  const seller = await UserModel.create({
    userName: `perf${Date.now()}`,
    email: `perf-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash("secret12", 4),
    isEmailVerified: true,
  });
  const docs = Array.from({ length: CATALOG_SIZE }, (_, index) => ({
    productName: `Perf товар ${index}`,
    productDescription: "Изолированный набор классификации",
    productPrice: 100,
    productSeller: seller._id,
    productCategory: "electronics",
    productModerationStatus: PRODUCT_MODERATION_APPROVED,
    productFulfillmentClass: index % 17 === 0 ? "physical" : "unknown",
    productFulfillmentClassConfirmedHash: index % 17 === 0 ? "stale-hash" : "",
    productImageUrls: ["https://example.com/product.jpg"],
  }));
  const inserted = await ProductModel.insertMany(docs);
  assert.equal(inserted.length, CATALOG_SIZE);

  const storedCount = await ProductModel.countDocuments({
    productModerationStatus: PRODUCT_MODERATION_APPROVED,
  });
  assert.equal(storedCount, CATALOG_SIZE);

  const started = Date.now();
  const unknownPage = await listClassifiedApprovedProducts({
    page: 1,
    limit: PAGE_LIMIT,
    productFulfillmentClass: "unknown",
  });
  const elapsedMs = Date.now() - started;

  assert.equal(unknownPage.total, CATALOG_SIZE);
  assert.equal(unknownPage.products.length, PAGE_LIMIT);
  assert.equal(unknownPage.limit, PAGE_LIMIT);
  assert.ok(
    unknownPage.products.every((row) => row.productFulfillmentClass === "unknown"),
  );
  assert.ok(
    elapsedMs < PERF_BUDGET_MS,
    `classified list ${elapsedMs}ms превысил ${PERF_BUDGET_MS}ms`,
  );
  console.log(`CLASSIFIED_LIST_6700_MS=${elapsedMs}`);
});
