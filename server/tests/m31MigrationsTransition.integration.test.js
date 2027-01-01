import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import mongoose from "mongoose";

import {
  ACCOUNT_MEDIA_FILE_PENDING_REVIEW,
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
} from "@molha/api-contract";

import {
  AccountMediaCleanupJobModel,
  InstallmentContractModel,
  OrderModel,
  PaymentModel,
  PrivateUploadModel,
  ProductModel,
  PublicUploadModel,
} from "../models/index.js";
import { MIGRATIONS } from "../scripts/migrations/index.js";
import {
  connectMongoTestReplSet,
  disconnectMongoTestReplSet,
} from "./helpers/mongoTestDb.js";

const PRODUCTION_LAST_MIGRATION_ID = "20261020-services-repair-subcategories";

const applyPendingMigrations = async () => {
  const db = mongoose.connection.db;
  const meta = db.collection("app_migrations");
  const pendingStart =
    MIGRATIONS.findIndex((row) => row.id === PRODUCTION_LAST_MIGRATION_ID) + 1;
  const pending = MIGRATIONS.slice(pendingStart);
  for (const migration of pending) {
    const already = await meta.findOne({ _id: migration.id });
    if (already) {
      continue;
    }
    await migration.up({ db, isApply: true });
    await meta.insertOne({
      _id: migration.id,
      appliedAt: new Date(),
    });
  }
  return pending.map((row) => row.id);
};

before(async () => {
  await connectMongoTestReplSet();
});

after(async () => {
  await disconnectMongoTestReplSet();
});

test("переход с production-схемы, повтор миграций и сохранность данных", async () => {
  assert.equal(MIGRATIONS.length, 62);
  const db = mongoose.connection.db;
  const buyerId = new mongoose.Types.ObjectId();
  const sellerId = new mongoose.Types.ObjectId();
  const goodsId = new mongoose.Types.ObjectId();
  const digitalId = new mongoose.Types.ObjectId();
  const orderId = new mongoose.Types.ObjectId();
  const paymentId = new mongoose.Types.ObjectId();
  const installmentId = new mongoose.Types.ObjectId();
  const publicUploadId = new mongoose.Types.ObjectId();
  const privateUploadId = new mongoose.Types.ObjectId();
  const cleanupJobId = new mongoose.Types.ObjectId();

  await db.collection("app_migrations").insertMany(
    MIGRATIONS.filter((row) => row.id <= PRODUCTION_LAST_MIGRATION_ID).map((row) => ({
      _id: row.id,
      appliedAt: new Date("2026-10-20T12:02:52.279Z"),
    })),
  );

  await db.collection(ProductModel.collection.collectionName).insertMany([
    {
      _id: goodsId,
      productName: "Старый товар каталога",
      productDescription: "До миграции",
      productPrice: 1500,
      productStockQuantity: 4,
      productCategory: "pharmacy",
      productSeller: sellerId,
      productImageUrls: ["/uploads/old-goods.jpg"],
    },
    {
      _id: digitalId,
      productName: "Старый цифровой товар",
      productDescription: "Цифровой корень",
      productPrice: 300,
      productStockQuantity: 1,
      productCategory: "digital",
      productSeller: sellerId,
      productImageUrls: ["/uploads/old-digital.jpg"],
    },
  ]);

  await db.collection(OrderModel.collection.collectionName).insertOne({
    _id: orderId,
    userBuyerId: buyerId,
    items: [
      {
        productId: goodsId,
        quantity: 1,
        unitPriceAtOrder: 1500,
        productNameAtOrder: "Старый товар каталога",
      },
    ],
    totalAmount: 1500,
    deliveryAddress: "Тестовая улица 1",
    fulfillmentMethod: "pickup",
    status: "pending",
  });

  await db.collection(PaymentModel.collection.collectionName).insertOne({
    _id: paymentId,
    userId: buyerId,
    purpose: "order",
    amountRub: 1500,
    status: "succeeded",
    orderId,
    idempotenceKey: "m31-payment-keep",
    appliedAt: new Date("2026-10-01T00:00:00.000Z"),
    appliedAmount: 1500,
  });

  await db.collection(InstallmentContractModel.collection.collectionName).insertOne({
    _id: installmentId,
    productId: goodsId,
    programId: new mongoose.Types.ObjectId(),
    planId: new mongoose.Types.ObjectId(),
    buyerUserId: buyerId,
    sellerUserId: sellerId,
    orderId,
    quantity: 1,
    planTitle: "3 месяца",
    monthsCount: 3,
    monthlyPaymentRub: 500,
    totalAmountRub: 1500,
    productNameAtContract: "Старый товар каталога",
    productUnitPriceAtContract: 1500,
    status: "active",
    finalDueAt: new Date("2027-01-01T00:00:00.000Z"),
    payments: [],
  });

  await db.collection(PublicUploadModel.collection.collectionName).insertOne({
    _id: publicUploadId,
    filename: "old-goods.jpg",
    uploaderId: sellerId,
    purpose: "image",
  });
  await db.collection(PrivateUploadModel.collection.collectionName).insertOne({
    _id: privateUploadId,
    filename: "old-passport.jpg",
    uploaderId: buyerId,
    purpose: "passport-selfie",
  });
  await db.collection(AccountMediaCleanupJobModel.collection.collectionName).insertOne({
    _id: cleanupJobId,
    userId: sellerId,
    status: "queued",
    files: [
      {
        filename: "old-goods.jpg",
        kind: "public",
        ownershipBasis: "registry_uploader",
        source: "legacy",
        state: "pending",
      },
    ],
    physicalDeleteActivated: false,
    actions: [],
  });

  const firstIds = await applyPendingMigrations();
  assert.deepEqual(firstIds, [
    "20261220-public-upload-ugc-report-indexes",
    "20261220-media-upload-coordination",
    "20261220-media-safe-release",
    "20261221-product-fulfillment-class",
    "20261221-order-line-fulfillment-snapshot",
    "20261221-account-media-cleanup-operator",
    "20261222-product-fulfillment-confirmed-hash",
    "20270101-group-buy",
  ]);

  const goods = await db
    .collection(ProductModel.collection.collectionName)
    .findOne({ _id: goodsId });
  const digital = await db
    .collection(ProductModel.collection.collectionName)
    .findOne({ _id: digitalId });
  const order = await db
    .collection(OrderModel.collection.collectionName)
    .findOne({ _id: orderId });
  const payment = await db
    .collection(PaymentModel.collection.collectionName)
    .findOne({ _id: paymentId });
  const installment = await db
    .collection(InstallmentContractModel.collection.collectionName)
    .findOne({ _id: installmentId });
  const publicUpload = await db
    .collection(PublicUploadModel.collection.collectionName)
    .findOne({ _id: publicUploadId });
  const privateUpload = await db
    .collection(PrivateUploadModel.collection.collectionName)
    .findOne({ _id: privateUploadId });
  const cleanup = await db
    .collection(AccountMediaCleanupJobModel.collection.collectionName)
    .findOne({ _id: cleanupJobId });

  assert.equal(goods.productName, "Старый товар каталога");
  assert.equal(goods.productPrice, 1500);
  assert.equal(goods.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
  assert.equal(goods.productFulfillmentClassConfirmedHash, "");
  assert.equal(digital.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_DIGITAL);
  assert.equal(order.items[0].unitPriceAtOrder, 1500);
  assert.equal(order.items[0].productFulfillmentClassAtOrder, undefined);
  assert.equal(payment.amountRub, 1500);
  assert.equal(payment.idempotenceKey, "m31-payment-keep");
  assert.equal(installment.totalAmountRub, 1500);
  assert.equal(installment.status, "active");
  assert.equal(publicUpload.filename, "old-goods.jpg");
  assert.equal(publicUpload.status, "active");
  assert.equal(privateUpload.filename, "old-passport.jpg");
  assert.equal(privateUpload.status, "active");
  assert.equal(cleanup.files[0].state, ACCOUNT_MEDIA_FILE_PENDING_REVIEW);
  assert.equal(cleanup.physicalDeleteActivated, false);

  const oldAppProduct = await ProductModel.findById(goodsId).lean();
  assert.equal(oldAppProduct.productName, "Старый товар каталога");
  await db
    .collection(ProductModel.collection.collectionName)
    .updateOne({ _id: goodsId }, { $set: { productPrice: 1400 } });
  const afterOldWrite = await db
    .collection(ProductModel.collection.collectionName)
    .findOne({ _id: goodsId });
  assert.equal(afterOldWrite.productPrice, 1400);
  assert.equal(
    afterOldWrite.productFulfillmentClass,
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
  assert.equal(afterOldWrite.productFulfillmentClassConfirmedHash, "");

  const OldProduct = mongoose.model(
    "M31OldProductCompat",
    new mongoose.Schema(
      {
        productName: String,
        productPrice: Number,
      },
      { collection: ProductModel.collection.collectionName, strict: true },
    ),
  );
  const oldDoc = await OldProduct.findById(goodsId);
  oldDoc.productPrice = 1390;
  await oldDoc.save();
  const afterOldSave = await db
    .collection(ProductModel.collection.collectionName)
    .findOne({ _id: goodsId });
  assert.equal(afterOldSave.productPrice, 1390);
  assert.equal(afterOldSave.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);

  const secondIds = await applyPendingMigrations();
  assert.deepEqual(secondIds, firstIds);
  assert.equal(await db.collection("app_migrations").countDocuments(), 62);
  const groupIndexes = await db.collection("groupbuys").indexes();
  assert.ok(
    groupIndexes.some(
      (index) =>
        index.unique &&
        index.key.productId === 1 &&
        index.partialFilterExpression?.active === true,
    ),
  );
  const replayGoods = await db
    .collection(ProductModel.collection.collectionName)
    .findOne({ _id: goodsId });
  assert.equal(replayGoods.productName, "Старый товар каталога");
  assert.equal(replayGoods.productPrice, 1390);
  const replayPayment = await db
    .collection(PaymentModel.collection.collectionName)
    .findOne({ _id: paymentId });
  assert.equal(replayPayment.amountRub, 1500);
});
