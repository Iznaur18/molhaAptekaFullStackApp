import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";

import bcrypt from "bcrypt";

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
  IntroAdCampaignModel,
  OneCCategoryMappingModel,
  OrderModel,
  PrivateUploadModel,
  ProductModel,
  PublicUploadModel,
  RaffleModel,
  SellerPersonalCategoryCampaignModel,
  SiteHeaderBannerCampaignModel,
  UserDataConfirmationRequestModel,
  UserModel,
} from "../models/index.js";
import { persistAccountMediaCleanupBeforeDelete } from "../services/account-media/persistAccountMediaCleanupBeforeDelete.js";
import {
  enqueueAccountMediaCleanupJob,
  recoverAccountMediaCleanupAfterUserGone,
} from "../services/account-media/accountMediaCleanupJob.js";
import { collectAccountMediaCandidates } from "../services/account-media/collectAccountMediaCandidates.js";
import { deleteConfirmedMediaFileInIsolatedTest } from "../services/account-media/isolatedConfirmedMediaDelete.js";
import { resolveIosPhysicalOrderPaymentEligibility } from "../services/payments/resolveIosPhysicalOrderPaymentEligibility.js";
import {
  classifyApprovedProductFulfillment,
  resolveEffectiveProductFulfillmentClass,
} from "../services/product/productFulfillmentClass.js";
import { buildProductModerationFingerprint } from "../services/product/productContentFingerprint.js";
import { UPLOADS_DIR, ensureUploadsDir } from "../services/upload/uploadsDir.js";
import { createOneCCatalogApplier } from "../services/onec/exchange/applyOneCCatalogProducts.js";
import { remapOneCProductsForSeller } from "../services/onec/exchange/onecCategoryMappings.js";
import { createOneCOffersApplier } from "../services/onec/exchange/applyOneCOffers.js";
import {
  buildCookieHeader,
  startHttpTestServer,
  stopHttpTestServer,
} from "./helpers/httpTestApp.js";
import {
  buildOrderBody,
  createProductViaApi,
  ensureProductCategoryTreeSeeded,
  parseSuccessData,
  setUserRole,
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
/** @type {{ user: { _id: string }; cookie: string } | null} */
let moderatorSession = null;

before(async () => {
  ensureUploadsDir();
  await connectMongoTestReplSet();
  const testServer = await startHttpTestServer();
  server = testServer.server;
  request = testServer.request;
});

afterEach(async () => {
  moderatorSession = null;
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

const TEST_PASSWORD = "secret12";

const registerVerified = async (suffix) => {
  const safe = String(suffix)
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
  const email = `int-${suffix}-${Date.now()}@example.com`;
  const user = await UserModel.create({
    userName: `intuser${safe}${String(Date.now()).slice(-6)}`,
    email,
    passwordHash: await bcrypt.hash(TEST_PASSWORD, 4),
    isEmailVerified: true,
  });
  const response = await request("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });
  assert.equal(response.status, 200, await response.clone().text());
  return {
    cookie: buildCookieHeader(response.headers),
    user: { _id: String(user._id) },
  };
};

const approveWithClass = async (productId, fulfillmentClass) => {
  if (!moderatorSession) {
    moderatorSession = await registerVerified(`m${Date.now()}`);
    await setUserRole(moderatorSession.user._id, "moderator");
  }
  const stored = await ProductModel.findById(productId).lean();
  const response = await request(`/product/${productId}/moderation/approve`, {
    method: "PATCH",
    headers: jsonHeaders(moderatorSession.cookie),
    body: JSON.stringify({
      productModerationContentHash: buildProductModerationFingerprint(stored),
      ...(fulfillmentClass ? { productFulfillmentClass: fulfillmentClass } : {}),
    }),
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

  const pay = await request(`/payments/order/${orderData.order._id}/ios-physical`, {
    method: "POST",
    headers: jsonHeaders(buyer.cookie),
    body: JSON.stringify({ returnUrl: "/me?tab=orders" }),
  });
  assert.notEqual(pay.status, 403, await pay.clone().text());
  const payBody = await pay.json();
  assert.notEqual(payBody.message, "Этот товар нельзя купить в этом приложении");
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

test("physical теряет силу после изменения содержимого без смены категории", async () => {
  const seller = await registerVerified("g1-content-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Электронные весы" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  assert.equal(product.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_PHYSICAL);
  assert.ok(product.productFulfillmentClassConfirmedHash);

  const patched = await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productDescription: "Новое описание весов" }),
  });
  assert.equal(patched.status, 200, await patched.clone().text());
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(stored.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
});

test("цена и остаток не сбрасывают подтверждение physical", async () => {
  const seller = await registerVerified("g1-price-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Электронная читалка" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const patched = await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productPrice: 150, productStockQuantity: 7 }),
  });
  assert.equal(patched.status, 200, await patched.clone().text());
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(
    resolveEffectiveProductFulfillmentClass(stored),
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
});

test("trusted seller: правка содержимого сбрасывает physical", async () => {
  const seller = await registerVerified("g1-trust-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Доверенные весы" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  await UserModel.updateOne(
    { _id: seller.user._id },
    { $set: { productModerationTrusted: true } },
  );
  const patched = await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productName: "Доверенные весы v2" }),
  });
  assert.equal(patched.status, 200, await patched.clone().text());
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(stored.productModerationStatus, "approved");
  assert.equal(stored.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
});

test("повторная модерация изменённой карточки может снова подтвердить physical", async () => {
  const seller = await registerVerified("g1-remod-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Карточка на повтор" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productDescription: "Изменённое описание" }),
  });
  const pending = await ProductModel.findById(product._id).lean();
  assert.equal(pending.productModerationStatus, "pending");
  const reapproved = await approveWithClass(
    String(product._id),
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  assert.equal(
    reapproved.product.productFulfillmentClass,
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
});

test("конкурентная классификация отклоняется если карточка уже изменилась", async () => {
  const seller = await registerVerified("g1-race-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Гонка классификации" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  if (!moderatorSession) {
    moderatorSession = await registerVerified(`m${Date.now()}`);
    await setUserRole(moderatorSession.user._id, "moderator");
  }
  const originalFindById = ProductModel.findById.bind(ProductModel);
  ProductModel.findById = async (...args) => {
    const doc = await originalFindById(...args);
    if (doc) {
      await ProductModel.updateOne(
        { _id: doc._id },
        { $set: { productDescription: "Параллельная правка" } },
      );
    }
    return doc;
  };
  try {
    await assert.rejects(
      () =>
        classifyApprovedProductFulfillment({
          productId: String(product._id),
          productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
          productModerationContentHash: buildProductModerationFingerprint(product),
          actorUserId: String(moderatorSession.user._id),
        }),
      (error) => error?.statusCode === 409,
    );
  } finally {
    ProductModel.findById = originalFindById;
  }
});

test("1С: цена и остаток сохраняют подтверждение, имя требует повторного", async () => {
  const seller = await registerVerified("g1-1c-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Товар 1С" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const guid = `1c-${Date.now()}`;
  await ProductModel.updateOne(
    { _id: product._id },
    { $set: { productFromOneC: true, product1cGuid: guid } },
  );

  const offers = createOneCOffersApplier({
    sellerId: String(product.productSeller),
    priceTypeIds: [],
    warehouseIds: [],
    onIssue: () => {},
  });
  await offers.applyBatch([
    {
      externalId: guid,
      name: product.productName,
      article: "",
      prices: [{ priceTypeId: "", value: 333 }],
      warehouseQuantities: [{ warehouseId: "", quantity: 11 }],
    },
  ]);
  const afterOffer = await ProductModel.findById(product._id).lean();
  assert.equal(afterOffer.productPrice, 333);
  assert.equal(afterOffer.productStockQuantity, 11);
  assert.equal(
    resolveEffectiveProductFulfillmentClass(afterOffer),
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );

  const catalog = createOneCCatalogApplier({
    sellerId: String(product.productSeller),
    resolver: {
      resolve: async () => ({
        mapped: true,
        categoryWrite: {
          productCategoryId: afterOffer.productCategoryId,
          categoryPathIds: afterOffer.categoryPathIds,
          categoryPathSlugs: [],
          categoryBreadcrumbRu: afterOffer.categoryBreadcrumbRu,
          productCategory: afterOffer.productCategory,
          productDealType: afterOffer.productDealType,
          categorySearchKeywords: [],
          categoryPathLabelRu: [],
        },
      }),
    },
    sellerDefaults: {},
    resolveImagePath: () => null,
    onIssue: () => {},
  });
  await catalog.applyBatch([
    {
      externalId: guid,
      name: "Товар 1С новое имя",
      description: afterOffer.productDescription,
      article: afterOffer.productArticle ?? "",
      groupIds: ["g1"],
      characteristics: afterOffer.productCharacteristics ?? [],
      imagePaths: [],
      deleted: false,
    },
  ]);
  const afterContent = await ProductModel.findById(product._id).lean();
  assert.equal(afterContent.productName, "Товар 1С новое имя");
  assert.equal(afterContent.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
});

test("снимок physical без согласованного dealType не проходит iOS", async () => {
  const seller = await registerVerified("g1-snap-seller");
  const buyer = await registerVerified("g1-snap-buyer");
  const product = await createApproved(
    seller.cookie,
    { productName: "Весы для снимка" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const orderData = await placeOrder(buyer.cookie, String(product._id));
  await OrderModel.updateOne(
    { _id: orderData.order._id },
    { $set: { "items.0.productDealTypeAtOrder": "service" } },
  );
  const eligibility = await resolveIosPhysicalOrderPaymentEligibility({
    userId: String(buyer.user._id),
    orderId: String(orderData.order._id),
  });
  assert.equal(eligibility.allowed, false);
});

test("повторная постановка добавляет новые файлы без дублей", async () => {
  const user = await UserModel.create({
    userName: "g2_merge_user",
    email: `g2-merge-${Date.now()}@t.local`,
    passwordHash: "h",
  });
  const firstName = `g2-a-${Date.now()}.jpg`;
  const secondName = `g2-b-${Date.now()}.jpg`;
  const first = await enqueueAccountMediaCleanupJob({
    userId: String(user._id),
    files: [
      {
        filename: firstName,
        kind: "public",
        ownershipBasis: "registry_uploader",
        source: "public_upload",
      },
    ],
  });
  const second = await enqueueAccountMediaCleanupJob({
    userId: String(user._id),
    files: [
      {
        filename: firstName,
        kind: "public",
        ownershipBasis: "deal_document",
        source: "order_passport",
      },
      {
        filename: secondName,
        kind: "public",
        ownershipBasis: "registry_uploader",
        source: "public_upload",
      },
    ],
  });
  assert.equal(String(first._id), String(second._id));
  assert.equal(second.files.length, 2);
  const mergedFirst = second.files.find((file) => file.filename === firstName);
  assert.equal(mergedFirst.ownershipBasis, "deal_document");
  assert.equal(mergedFirst.state, ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED);
});

test("сбой после hard-delete User восстанавливает accountDeletedAt", async () => {
  const owner = await UserModel.create({
    userName: "g2_recover_owner",
    email: `g2-recover-${Date.now()}@t.local`,
    passwordHash: "h",
  });
  await enqueueAccountMediaCleanupJob({
    userId: String(owner._id),
    files: [],
  });
  await UserModel.findByIdAndDelete(owner._id);
  const recovered = await recoverAccountMediaCleanupAfterUserGone(String(owner._id));
  assert.ok(recovered?.accountDeletedAt);
});

test("паспортный документ сделки важнее обычного ownership", async () => {
  const owner = await UserModel.create({
    userName: "g2_passport_owner",
    email: `g2-pass-${Date.now()}@t.local`,
    passwordHash: "h",
  });
  const filename = `g2-pass-${Date.now()}.jpg`;
  await PrivateUploadModel.create({
    filename,
    uploaderId: owner._id,
    purpose: "passport-selfie",
  });
  await UserDataConfirmationRequestModel.create({
    userId: owner._id,
    passport: { fullName: "Test" },
    status: "pending",
    passportSelfiePhotoUrl: `/upload/private/${filename}`,
  });
  const files = await collectAccountMediaCandidates(String(owner._id));
  const row = files.find((file) => file.filename === filename);
  assert.equal(row?.ownershipBasis, "deal_document");
});

test("чужой и shared файл не удаляются изолированным unlink при живой ссылке", async () => {
  const owner = await UserModel.create({
    userName: "g2_shared_owner",
    email: `g2-shared-${Date.now()}@t.local`,
    passwordHash: "h",
    userAvatarUrl: "",
  });
  const stranger = await UserModel.create({
    userName: "g2_shared_other",
    email: `g2-other-${Date.now()}@t.local`,
    passwordHash: "h",
    userAvatarUrl: "",
  });
  const filename = `g2-shared-${Date.now()}.jpg`;
  const filePath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(filePath, Buffer.from([0xff, 0xd8, 0xff]));
  await UserModel.updateOne(
    { _id: stranger._id },
    { $set: { userAvatarUrl: `https://example.com/uploads/${filename}` } },
  );
  const kept = await deleteConfirmedMediaFileInIsolatedTest({
    filename,
    kind: "public",
  });
  assert.equal(kept.deleted, false);
  const stillThere = await fs
    .stat(filePath)
    .then(() => true)
    .catch(() => false);
  assert.equal(stillThere, true);
  await UserModel.updateOne({ _id: owner._id }, { $set: { userAvatarUrl: "" } });
});

test("список кандидатов включает превью, рекламу, баннеры, розыгрыш и документы курьера", async () => {
  const owner = await UserModel.create({
    userName: "g2_collect_owner",
    email: `g2-collect-${Date.now()}@t.local`,
    passwordHash: "h",
    courierProfile: {
      vehiclePhotoFrontUrl: "/upload/private/g2-courier-front.jpg",
      driverLicensePhotoUrl: "/upload/private/g2-courier-license.jpg",
    },
  });
  await ProductModel.create({
    productSeller: owner._id,
    productName: "Товар с видео",
    productDescription: "desc",
    productPrice: 100,
    productCategory: "electronics",
    productImageUrls: ["https://example.com/uploads/g2-product.jpg"],
    productPreviewVideoUrl: "https://example.com/uploads/g2-preview.mp4",
  });
  await RaffleModel.create({
    sellerId: owner._id,
    title: "Розыгрыш",
    prizeImageUrl: "https://example.com/uploads/g2-raffle.jpg",
    prizeVideoUrl: "https://example.com/uploads/g2-raffle.mp4",
    targetSales: 10,
  });
  await SiteHeaderBannerCampaignModel.create({
    advertiserId: owner._id,
    status: "pending",
    imageUrl: "https://example.com/uploads/g2-banner.jpg",
    imageAlt: "Баннер",
  });
  await IntroAdCampaignModel.create({
    advertiserId: owner._id,
    status: "pending",
    videoMp4Url: "https://example.com/uploads/g2-intro.mp4",
    videoWebmUrl: "https://example.com/uploads/g2-intro.webm",
    posterUrl: "https://example.com/uploads/g2-intro.jpg",
  });
  await SellerPersonalCategoryCampaignModel.create({
    sellerId: owner._id,
    status: "pending",
    labelRu: "Полка",
    imageUrl: "https://example.com/uploads/g2-shelf.jpg",
    tariffCode: "basic",
    durationHours: 24,
    amountPoints: 0,
  });

  const files = await collectAccountMediaCandidates(String(owner._id));
  const names = new Set(files.map((file) => file.filename));
  for (const filename of [
    "g2-product.jpg",
    "g2-preview.mp4",
    "g2-raffle.jpg",
    "g2-raffle.mp4",
    "g2-banner.jpg",
    "g2-intro.mp4",
    "g2-intro.webm",
    "g2-intro.jpg",
    "g2-shelf.jpg",
    "g2-courier-front.jpg",
    "g2-courier-license.jpg",
  ]) {
    assert.equal(names.has(filename), true, filename);
  }
});

test("операторский API очистки доступен только админу", async () => {
  const moderator = await registerVerified("g2-mod-denied");
  await setUserRole(moderator.user._id, "moderator");
  const denied = await request("/staff/account-media-cleanup", {
    headers: { Cookie: moderator.cookie },
  });
  assert.equal(denied.status, 403);
});

test("оператор сохраняет файл по документированному основанию", async () => {
  const admin = await registerVerified("ff-admin");
  await setUserRole(admin.user._id, "admin");
  const owner = await UserModel.create({
    userName: "ff_owner_keep",
    email: `ff-owner-${Date.now()}@t.local`,
    passwordHash: "h",
  });
  const filename = `ff-keep-${Date.now()}.jpg`;
  await PublicUploadModel.create({
    filename,
    uploaderId: owner._id,
    purpose: "image",
  });
  const job = await enqueueAccountMediaCleanupJob({
    userId: String(owner._id),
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

test("approve со старым отпечатком возвращает 409 и не одобряет карточку", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerVerified("m31-stale-seller");
  const product = await createProductViaApi(request, seller.cookie, {
    productName: "Карточка до правки",
  });
  if (!moderatorSession) {
    moderatorSession = await registerVerified(`m${Date.now()}`);
    await setUserRole(moderatorSession.user._id, "moderator");
  }
  const pending = await parseSuccessData(
    await request("/product/moderation/pending?limit=100", {
      headers: { Cookie: moderatorSession.cookie },
    }),
  );
  const viewed = pending.products.find(
    (row) => String(row._id) === String(product._id),
  );
  assert.ok(viewed?.productModerationContentHash);
  const patched = await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productDescription: "Правка после просмотра staff" }),
  });
  assert.equal(patched.status, 200, await patched.clone().text());
  const stale = await request(`/product/${product._id}/moderation/approve`, {
    method: "PATCH",
    headers: jsonHeaders(moderatorSession.cookie),
    body: JSON.stringify({
      productModerationContentHash: viewed.productModerationContentHash,
      productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
    }),
  });
  assert.equal(stale.status, 409, await stale.clone().text());
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(stored.productModerationStatus, "pending");
  const refreshed = await parseSuccessData(
    await request("/product/moderation/pending?limit=100", {
      headers: { Cookie: moderatorSession.cookie },
    }),
  );
  const nextView = refreshed.products.find(
    (row) => String(row._id) === String(product._id),
  );
  assert.notEqual(
    nextView.productModerationContentHash,
    viewed.productModerationContentHash,
  );
  await approveWithClass(String(product._id), PRODUCT_FULFILLMENT_CLASS_PHYSICAL);
  const approved = await ProductModel.findById(product._id).lean();
  assert.equal(approved.productModerationStatus, "approved");
});

test("GET classified: без сессии 401, продавец 403, pending не попадает", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerVerified("m42-list-seller");
  const pending = await createProductViaApi(request, seller.cookie, {
    productName: "Ещё на проверке",
  });
  const approved = await createApproved(
    seller.cookie,
    { productName: "Уже одобрен без класса" },
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
  const unauth = await request(
    "/product/moderation/classified?productFulfillmentClass=unknown",
  );
  assert.equal(unauth.status, 401, await unauth.clone().text());
  const sellerList = await request(
    "/product/moderation/classified?productFulfillmentClass=unknown",
    { headers: { Cookie: seller.cookie } },
  );
  assert.equal(sellerList.status, 403, await sellerList.clone().text());
  if (!moderatorSession) {
    moderatorSession = await registerVerified(`m${Date.now()}`);
    await setUserRole(moderatorSession.user._id, "moderator");
  }
  const listed = await parseSuccessData(
    await request(
      "/product/moderation/classified?productFulfillmentClass=unknown&limit=100",
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  const ids = listed.products.map((row) => String(row._id));
  assert.equal(ids.includes(String(approved._id)), true);
  assert.equal(ids.includes(String(pending._id)), false);
  const viewed = listed.products.find(
    (row) => String(row._id) === String(approved._id),
  );
  assert.equal(viewed.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_UNKNOWN);
  assert.ok(viewed.productModerationContentHash);
});

test("PATCH fulfillment-class классифицирует одобренный товар и фильтр видит physical", async () => {
  const seller = await registerVerified("m42-class-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Весы для классификации" },
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
  if (!moderatorSession) {
    moderatorSession = await registerVerified(`m${Date.now()}`);
    await setUserRole(moderatorSession.user._id, "moderator");
  }
  const listed = await parseSuccessData(
    await request(
      "/product/moderation/classified?productFulfillmentClass=unknown&limit=100",
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  const viewed = listed.products.find((row) => String(row._id) === String(product._id));
  assert.ok(viewed?.productModerationContentHash);
  const classified = await parseSuccessData(
    await request(`/product/${product._id}/moderation/fulfillment-class`, {
      method: "PATCH",
      headers: jsonHeaders(moderatorSession.cookie),
      body: JSON.stringify({
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
        productModerationContentHash: viewed.productModerationContentHash,
      }),
    }),
  );
  assert.equal(
    classified.product.productFulfillmentClass,
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const physical = await parseSuccessData(
    await request(
      "/product/moderation/classified?productFulfillmentClass=physical&limit=100",
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  assert.equal(
    physical.products.some((row) => String(row._id) === String(product._id)),
    true,
  );
  const stale = await request(`/product/${product._id}/moderation/fulfillment-class`, {
    method: "PATCH",
    headers: jsonHeaders(moderatorSession.cookie),
    body: JSON.stringify({
      productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_DIGITAL,
      productModerationContentHash: "stale-hash",
    }),
  });
  assert.equal(stale.status, 409, await stale.clone().text());
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(stored.productFulfillmentClass, PRODUCT_FULFILLMENT_CLASS_PHYSICAL);
  const priced = await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productPrice: 150 }),
  });
  assert.equal(priced.status, 200, await priced.clone().text());
  const afterPrice = await ProductModel.findById(product._id).lean();
  assert.equal(
    resolveEffectiveProductFulfillmentClass(afterPrice),
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const renamed = await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productName: "Весы после правки имени" }),
  });
  assert.equal(renamed.status, 200, await renamed.clone().text());
  const afterName = await ProductModel.findById(product._id).lean();
  assert.equal(
    resolveEffectiveProductFulfillmentClass(afterName),
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
});

test("фильтр unknown включает stale physical и совпадает с total/пагинацией", async () => {
  const seller = await registerVerified("m421-stale-seller");
  const stale = await createApproved(
    seller.cookie,
    { productName: "Устаревший physical" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const fresh = await createApproved(
    seller.cookie,
    { productName: "Живой physical" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  await ProductModel.updateOne(
    { _id: stale._id },
    { $set: { productName: "Устаревший physical после правки" } },
  );
  if (!moderatorSession) {
    moderatorSession = await registerVerified(`m${Date.now()}`);
    await setUserRole(moderatorSession.user._id, "moderator");
  }
  const unknownPage = await parseSuccessData(
    await request(
      "/product/moderation/classified?productFulfillmentClass=unknown&limit=1&page=1",
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  assert.equal(unknownPage.total, 1);
  assert.equal(unknownPage.totalPages, 1);
  assert.equal(unknownPage.products.length, 1);
  assert.equal(String(unknownPage.products[0]._id), String(stale._id));
  assert.equal(
    unknownPage.products[0].productFulfillmentClass,
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
  const physical = await parseSuccessData(
    await request(
      "/product/moderation/classified?productFulfillmentClass=physical&limit=20",
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  const physicalIds = physical.products.map((row) => String(row._id));
  assert.equal(physical.total, 1);
  assert.equal(physicalIds.includes(String(fresh._id)), true);
  assert.equal(physicalIds.includes(String(stale._id)), false);
  const searched = await parseSuccessData(
    await request(
      "/product/moderation/classified?productFulfillmentClass=unknown&q=Устаревший",
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  assert.equal(searched.total, 1);
  assert.equal(String(searched.products[0]._id), String(stale._id));

  const byId = await parseSuccessData(
    await request(
      `/product/moderation/classified?productFulfillmentClass=unknown&q=${String(stale._id).toUpperCase()}`,
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  assert.equal(byId.total, 1);
  assert.equal(String(byId.products[0]._id), String(stale._id));

  const wrongClass = await parseSuccessData(
    await request(
      `/product/moderation/classified?productFulfillmentClass=unknown&q=${fresh._id}`,
      { headers: { Cookie: moderatorSession.cookie } },
    ),
  );
  assert.equal(wrongClass.total, 0);
  assert.deepEqual(wrongClass.products, []);
});

test("PATCH fulfillment-class: rejected 409, unknown class, category reset", async () => {
  const seller = await registerVerified("m421-guard-seller");
  const pending = await createProductViaApi(request, seller.cookie, {
    productName: "Отклонят до классификации",
  });
  if (!moderatorSession) {
    moderatorSession = await registerVerified(`m${Date.now()}`);
    await setUserRole(moderatorSession.user._id, "moderator");
  }
  const rejected = await request(`/product/${pending._id}/moderation/reject`, {
    method: "PATCH",
    headers: jsonHeaders(moderatorSession.cookie),
    body: JSON.stringify({ productModerationComment: "нет" }),
  });
  assert.equal(rejected.status, 200, await rejected.clone().text());
  const storedRejected = await ProductModel.findById(pending._id).lean();
  const rejectClassify = await request(
    `/product/${pending._id}/moderation/fulfillment-class`,
    {
      method: "PATCH",
      headers: jsonHeaders(moderatorSession.cookie),
      body: JSON.stringify({
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
        productModerationContentHash: buildProductModerationFingerprint(storedRejected),
      }),
    },
  );
  assert.equal(rejectClassify.status, 409, await rejectClassify.clone().text());
  const product = await createApproved(
    seller.cookie,
    { productName: "Сброс класса" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const viewedHash = buildProductModerationFingerprint(product);
  const unknownSave = await parseSuccessData(
    await request(`/product/${product._id}/moderation/fulfillment-class`, {
      method: "PATCH",
      headers: jsonHeaders(moderatorSession.cookie),
      body: JSON.stringify({
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
        productModerationContentHash: viewedHash,
      }),
    }),
  );
  assert.equal(
    unknownSave.product.productFulfillmentClass,
    PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
  );
  const rephysical = await parseSuccessData(
    await request(`/product/${product._id}/moderation/fulfillment-class`, {
      method: "PATCH",
      headers: jsonHeaders(moderatorSession.cookie),
      body: JSON.stringify({
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
        productModerationContentHash: viewedHash,
      }),
    }),
  );
  assert.equal(
    rephysical.product.productFulfillmentClass,
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const bogus = await request(`/product/${product._id}/moderation/fulfillment-class`, {
    method: "PATCH",
    headers: jsonHeaders(moderatorSession.cookie),
    body: JSON.stringify({
      productFulfillmentClass: "goods",
      productModerationContentHash: viewedHash,
    }),
  });
  assert.equal(bogus.status, 400, await bogus.clone().text());
  const categoryPatch = await request(`/product/${product._id}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productCategory: "digital" }),
  });
  assert.equal(categoryPatch.status, 200, await categoryPatch.clone().text());
  const afterCategory = await ProductModel.findById(product._id).lean();
  assert.notEqual(
    resolveEffectiveProductFulfillmentClass(afterCategory),
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
});

test("повторная запись неизменившегося mapping 1С не сбрасывает physical", async () => {
  const seller = await registerVerified("m31-map-seller");
  const product = await createApproved(
    seller.cookie,
    { productName: "Сопоставленный товар 1С" },
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  const groupId = "m31-group-vitamins";
  await ProductModel.updateOne(
    { _id: product._id },
    {
      $set: {
        productFromOneC: true,
        product1cGroupId: groupId,
      },
    },
  );
  await OneCCategoryMappingModel.create({
    sellerId: product.productSeller,
    externalId: groupId,
    name: "Витамины",
    categoryId: product.productCategoryId,
  });
  const remapped = await remapOneCProductsForSeller(String(product.productSeller));
  assert.equal(remapped, 0);
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(
    resolveEffectiveProductFulfillmentClass(stored),
    PRODUCT_FULFILLMENT_CLASS_PHYSICAL,
  );
  assert.equal(
    stored.productFulfillmentClassConfirmedHash,
    product.productFulfillmentClassConfirmedHash,
  );
});

test("конкурентное объединение кандидатов cleanup не теряет файлы", async () => {
  const user = await registerVerified("m31-merge-user");
  const userId = String(user.user._id);
  await enqueueAccountMediaCleanupJob({
    userId,
    files: [
      {
        filename: "keep-a.jpg",
        kind: "public",
        ownershipBasis: "registry_uploader",
        source: "seed",
      },
    ],
  });
  const incoming = Array.from({ length: 8 }, (_, index) => ({
    filename: `race-${index}.jpg`,
    kind: "public",
    ownershipBasis: "registry_uploader",
    source: "race",
  }));
  await Promise.all(
    incoming.map((file) =>
      enqueueAccountMediaCleanupJob({
        userId,
        files: [file],
      }),
    ),
  );
  const job = await AccountMediaCleanupJobModel.findOne({ userId }).lean();
  const names = new Set(job.files.map((file) => file.filename));
  assert.equal(names.has("keep-a.jpg"), true);
  for (const file of incoming) {
    assert.equal(names.has(file.filename), true, file.filename);
  }
  assert.equal(job.files.length, 9);
  assert.equal(job.physicalDeleteActivated, false);
});
