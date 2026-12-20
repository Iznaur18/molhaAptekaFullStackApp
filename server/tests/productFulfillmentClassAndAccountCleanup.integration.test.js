import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";

import {
  ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED,
  ACCOUNT_MEDIA_FILE_PENDING_REVIEW,
  IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE,
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
} from "@molha/api-contract";
import { ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED } from "../constants/mediaUploadCoordinationConstants.js";
import {
  AccountMediaCleanupJobModel,
  OrderModel,
  ProductModel,
  PublicUploadModel,
  UserModel,
} from "../models/index.js";
import { persistAccountMediaCleanupBeforeDelete } from "../services/account-media/persistAccountMediaCleanupBeforeDelete.js";
import { enqueueAccountMediaCleanupJob } from "../services/account-media/accountMediaCleanupJob.js";
import { deleteConfirmedMediaFileInIsolatedTest } from "../services/account-media/isolatedConfirmedMediaDelete.js";
import { resolveIosPhysicalOrderPaymentEligibility } from "../services/payments/resolveIosPhysicalOrderPaymentEligibility.js";
import { UPLOADS_DIR, ensureUploadsDir } from "../services/upload/uploadsDir.js";
import { startHttpTestServer, stopHttpTestServer } from "./helpers/httpTestApp.js";
import {
  buildOrderBody,
  createProductViaApi,
  ensureProductCategoryTreeSeeded,
  parseSuccessData,
  registerUserAndGetCookie,
  setUserRole,
  verifyUserEmail,
} from "./helpers/integrationTestHelpers.js";
import {
  clearMongoCollections,
  connectMongoTestReplSet,
  disconnectMongoTestReplSet,
} from "./helpers/mongoTestDb.js";

process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? "integration-test-jwt-secret-min-32-chars";
process.env.NODE_ENV = "test";

/** @type {import('node:http').Server | null} */
let server = null;
/** @type {(path: string, init?: RequestInit) => Promise<Response>} */
let request = async () => new Response();

before(async () => {
  ensureUploadsDir();
  await connectMongoTestReplSet();
  const testServer = await startHttpTestServer();
  server = testServer.server;
  request = testServer.request;
});

afterEach(async () => {
  await clearMongoCollections();
});

after(async () => {
  if (server) {
    await stopHttpTestServer(server);
  }
  await disconnectMongoTestReplSet();
});

const jsonHeaders = (cookie) => ({
  "Content-Type": "application/json",
  Cookie: cookie,
});

const registerVerified = async (suffix) => {
  const session = await registerUserAndGetCookie(request, suffix);
  await verifyUserEmail(`int-${suffix}@example.com`);
  return session;
};

const approveWithClass = async (productId, fulfillmentClass) => {
  const moderator = await registerVerified(`m${Date.now()}`);
  await setUserRole(moderator.user._id, "moderator");
  const response = await request(`/product/${productId}/moderation/approve`, {
    method: "PATCH",
    headers: jsonHeaders(moderator.cookie),
    body: JSON.stringify(
      fulfillmentClass ? { productFulfillmentClass: fulfillmentClass } : {},
    ),
  });
  assert.equal(response.status, 200, await response.clone().text());
  return parseSuccessData(response);
};

const createApproved = async (sellerCookie, overrides, fulfillmentClass) => {
  await ensureProductCategoryTreeSeeded();
  const product = await createProductViaApi(request, sellerCookie, overrides);
  await approveWithClass(String(product._id), fulfillmentClass);
  return ProductModel.findById(product._id).lean();
};

const placeOrder = async (buyerCookie, productId) => {
  await parseSuccessData(
    await request("/cart", {
      method: "PUT",
      headers: jsonHeaders(buyerCookie),
      body: JSON.stringify({ items: { [productId]: 1 } }),
    }),
  );
  return parseSuccessData(
    await request("/order", {
      method: "POST",
      headers: jsonHeaders(buyerCookie),
      body: JSON.stringify(buildOrderBody(productId)),
    }),
  );
};

test("продавец не может выставить productFulfillmentClass", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerVerified("ff-seller-write");
  const product = await createProductViaApi(request, seller.cookie, {
    productName: "Электронные весы",
    productFulfillmentClass: "physical",
  });
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(stored.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
});

test("снимок physical пишется в заказ и не меняется после смены категории", async () => {
  const seller = await registerVerified("ff-snap-seller");
  const buyer = await registerVerified("ff-snap-buyer");
  const product = await createApproved(
    seller.cookie,
    { productName: "Электронные весы" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  assert.equal(product.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_PHYSICAL);

  const orderData = await placeOrder(buyer.cookie, String(product._id));
  assert.equal(
    orderData.order.items[0].productFulfillmentClassAtOrder,
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );

  await ProductModel.updateOne(
    { _id: product._id },
    {
      $set: {
        productCategory: "digital",
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_DIGITAL,
      },
    },
  );

  const storedOrder = await OrderModel.findById(orderData.order._id).lean();
  assert.equal(
    storedOrder.items[0].productFulfillmentClassAtOrder,
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );

  const eligibility = await resolveIosPhysicalOrderPaymentEligibility({
    userId: String(buyer.user._id),
    orderId: String(orderData.order._id),
  });
  assert.equal(eligibility.allowed, true);
});

test("цифровой и неизвестный заказ не проходят iOS-оплату", async () => {
  const seller = await registerVerified("ff-dig-seller");
  const buyer = await registerVerified("ff-dig-buyer");
  const digital = await createApproved(
    seller.cookie,
    { productName: "Скачиваемая электронная книга" },
    PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  );
  const digitalOrder = await placeOrder(buyer.cookie, String(digital._id));
  const digitalPay = await request(
    `/payments/order/${digitalOrder.order._id}/ios-physical`,
    {
      method: "POST",
      headers: jsonHeaders(buyer.cookie),
      body: JSON.stringify({ returnUrl: "/me?tab=orders" }),
    },
  );
  assert.equal(digitalPay.status, 403);

  const unknownSeller = await registerVerified("ff-unk-seller");
  const unknown = await createApproved(
    unknownSeller.cookie,
    { productName: "Неизвестный товар" },
    null,
  );
  assert.equal(unknown.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
  const unknownOrder = await placeOrder(buyer.cookie, String(unknown._id));
  const eligibility = await parseSuccessData(
    await request(`/order/${unknownOrder.order._id}/ios-physical-payment`, {
      headers: { Cookie: buyer.cookie },
    }),
  );
  assert.equal(eligibility.allowed, false);
  assert.equal(eligibility.reason, IOS_PHYSICAL_PAYMENT_UNCONFIRMED_MESSAGE);
});

test("смешанный заказ на iOS не проходит внешний платёж", async () => {
  const seller = await registerVerified("ff-mix-seller");
  const buyer = await registerVerified("ff-mix-buyer");
  const physical = await createApproved(
    seller.cookie,
    { productName: "Электронная читалка" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const digital = await createApproved(
    seller.cookie,
    { productName: "Электронная книга файл" },
    PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  );

  await parseSuccessData(
    await request("/cart", {
      method: "PUT",
      headers: jsonHeaders(buyer.cookie),
      body: JSON.stringify({
        items: { [String(physical._id)]: 1, [String(digital._id)]: 1 },
      }),
    }),
  );
  const orderData = await parseSuccessData(
    await request("/order", {
      method: "POST",
      headers: jsonHeaders(buyer.cookie),
      body: JSON.stringify({
        ...buildOrderBody(String(physical._id)),
        items: [
          { productId: String(physical._id), quantity: 1 },
          { productId: String(digital._id), quantity: 1 },
        ],
      }),
    }),
  );

  const pay = await request(`/payments/order/${orderData.order._id}/ios-physical`, {
    method: "POST",
    headers: jsonHeaders(buyer.cookie),
    body: JSON.stringify({ returnUrl: "/me?tab=orders" }),
  });
  assert.equal(pay.status, 403);
});

test("старый заказ без снимка не заполняется текущей категорией", async () => {
  const seller = await registerVerified("ff-legacy-seller");
  const buyer = await registerVerified("ff-legacy-buyer");
  const product = await createApproved(
    seller.cookie,
    { productName: "Старый товар" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const orderData = await placeOrder(buyer.cookie, String(product._id));
  await OrderModel.updateOne(
    { _id: orderData.order._id },
    { $unset: { "items.0.productFulfillmentClassAtOrder": 1 } },
  );
  await ProductModel.updateOne(
    { _id: product._id },
    { $set: { productCategory: "electronics" } },
  );

  const eligibility = await resolveIosPhysicalOrderPaymentEligibility({
    userId: String(buyer.user._id),
    orderId: String(orderData.order._id),
  });
  assert.equal(eligibility.allowed, true);

  await ProductModel.updateOne(
    { _id: product._id },
    {
      $set: {
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
        productFulfillmentClassConfirmedAt: null,
      },
    },
  );
  const denied = await resolveIosPhysicalOrderPaymentEligibility({
    userId: String(buyer.user._id),
    orderId: String(orderData.order._id),
  });
  assert.equal(denied.allowed, false);
});

test("удаление аккаунта сохраняет кандидатов до удаления User", async () => {
  assert.equal(ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED, false);
  const seller = await registerVerified("ff-del-seller");
  const filename = `ff-del-${Date.now()}.jpg`;
  await fs.writeFile(path.join(UPLOADS_DIR, filename), Buffer.from([0xff, 0xd8, 0xff]));
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: "image",
  });
  await UserModel.updateOne(
    { _id: seller.user._id },
    { $set: { userAvatarUrl: `https://example.com/uploads/${filename}` } },
  );

  const deleted = await request(`/user/${seller.user._id}`, {
    method: "DELETE",
    headers: { Cookie: seller.cookie },
  });
  assert.equal(deleted.status, 200);
  assert.equal(await UserModel.findById(seller.user._id).lean(), null);

  const job = await AccountMediaCleanupJobModel.findOne({
    userId: seller.user._id,
  }).lean();
  assert.ok(job);
  assert.equal(
    job.files.some((file) => file.filename === filename),
    true,
  );
  assert.equal(job.physicalDeleteActivated, false);
  const stillThere = await fs
    .stat(path.join(UPLOADS_DIR, filename))
    .then(() => true)
    .catch(() => false);
  assert.equal(stillThere, true);
});

test("повторная постановка задания идемпотентна", async () => {
  const user = await registerVerified("ff-job-user");
  const first = await persistAccountMediaCleanupBeforeDelete(String(user.user._id));
  const second = await enqueueAccountMediaCleanupJob({
    userId: String(user.user._id),
    files: [],
  });
  assert.equal(String(first._id), String(second._id));
});

test("оператор сохраняет файл по документированному основанию", async () => {
  const admin = await registerVerified("ff-admin");
  await setUserRole(admin.user._id, "admin");
  const owner = await registerVerified("ff-owner");
  const filename = `ff-keep-${Date.now()}.jpg`;
  await PublicUploadModel.create({
    filename,
    uploaderId: owner.user._id,
    purpose: "image",
  });
  const job = await enqueueAccountMediaCleanupJob({
    userId: String(owner.user._id),
    files: [
      {
        filename,
        kind: "public",
        ownershipBasis: "registry_uploader",
        source: "public_upload",
      },
    ],
  });
  assert.equal(job.files[0].state, ACCOUNT_MEDIA_FILE_PENDING_REVIEW);

  const reviewed = await parseSuccessData(
    await request(`/staff/account-media-cleanup/${job._id}/files`, {
      method: "PATCH",
      headers: jsonHeaders(admin.cookie),
      body: JSON.stringify({
        filename,
        action: "keep_documented",
        reason: "Файл нужен для открытой сделки",
      }),
    }),
  );
  assert.equal(reviewed.job.files[0].state, ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED);
  assert.equal(reviewed.job.actions.at(-1).action, "keep_documented");
});

test("изолированный unlink не трогает файл с живой ссылкой", async () => {
  const owner = await UserModel.create({
    userName: "ff_iso_owner",
    email: `ff-iso-${Date.now()}@t.local`,
    passwordHash: "h",
    userAvatarUrl: "",
  });
  const filename = `ff-iso-${Date.now()}.jpg`;
  const filePath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(filePath, Buffer.from([0xff, 0xd8, 0xff]));
  await UserModel.updateOne(
    { _id: owner._id },
    { $set: { userAvatarUrl: `https://example.com/uploads/${filename}` } },
  );
  const kept = await deleteConfirmedMediaFileInIsolatedTest({
    filename,
    kind: "public",
  });
  assert.equal(kept.deleted, false);

  await UserModel.updateOne({ _id: owner._id }, { $set: { userAvatarUrl: "" } });
  const removed = await deleteConfirmedMediaFileInIsolatedTest({
    filename,
    kind: "public",
  });
  assert.equal(removed.deleted, true);
});
