import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";

import { UGC_PUBLICATION_BLOCKED_MESSAGE } from "@molha/api-contract";

import { ORDER_STATUS_CONFIRMED } from "../constants/orderConstants.js";
import { PRODUCT_QUESTION_STATUS_HIDDEN } from "../constants/productQuestionConstants.js";
import { PRODUCT_REVIEW_STATUS_HIDDEN } from "../constants/productReviewConstants.js";
import {
  OrderModel,
  ProductModel,
  ProductQuestionModel,
  ProductReviewModel,
  PublicUploadModel,
  UgcReportModel,
  UserDataConfirmationRequestModel,
  UserModel,
  UserStoryModel,
} from "../models/index.js";
import { startHttpTestServer, stopHttpTestServer } from "./helpers/httpTestApp.js";
import {
  approveProductViaApi,
  buildOrderBody,
  confirmUserData,
  createProductViaApi,
  ensureProductCategoryTreeSeeded,
  parseErrorMessage,
  parseSuccessData,
  enablePremiumUser,
  registerUserAndGetCookie,
  setUserRole,
  verifyUserEmail,
} from "./helpers/integrationTestHelpers.js";
import {
  clearMongoCollections,
  connectMongoTestReplSet,
  disconnectMongoTestReplSet,
} from "./helpers/mongoTestDb.js";
import { UPLOADS_DIR, ensureUploadsDir } from "../services/upload/uploadsDir.js";

const STORY_JPEG_NAME = "ugc-story.jpg";
const STORY_JPEG_URL = `https://example.com/uploads/${STORY_JPEG_NAME}`;
const STORY_JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? "integration-test-jwt-secret-min-32-chars";
process.env.NODE_ENV = "test";

/** @type {import('node:http').Server | null} */
let server = null;
/** @type {(path: string, init?: RequestInit) => Promise<Response>} */
let request = async () => new Response();

before(async () => {
  ensureUploadsDir();
  await fs.writeFile(path.join(UPLOADS_DIR, STORY_JPEG_NAME), STORY_JPEG_BYTES);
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

const createApprovedProduct = async (sellerCookie, overrides = {}) => {
  await ensureProductCategoryTreeSeeded();
  const product = await createProductViaApi(request, sellerCookie, overrides);
  const moderator = await registerVerified(`mod-${Date.now()}`);
  await setUserRole(moderator.user._id, "moderator");
  await approveProductViaApi(request, moderator.cookie, String(product._id));
  return { product, moderator };
};

const markBuyerPurchaseConfirmed = async (buyerCookie, productId) => {
  await parseSuccessData(
    await request("/cart", {
      method: "PUT",
      headers: jsonHeaders(buyerCookie),
      body: JSON.stringify({ items: { [productId]: 1 } }),
    }),
  );
  const orderData = await parseSuccessData(
    await request("/order", {
      method: "POST",
      headers: jsonHeaders(buyerCookie),
      body: JSON.stringify(buildOrderBody(productId)),
    }),
  );
  await OrderModel.updateOne(
    { _id: orderData.order._id },
    { $set: { "items.0.status": ORDER_STATUS_CONFIRMED } },
  );
  return orderData.order;
};

test("фильтр пропускает бытовые слова и режет предложение наркотика", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerVerified("filter-seller");

  const allowed = await request("/product", {
    method: "POST",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({
      productName: "Морская соль для ванны",
      productDescription: "Крепкий дубовый ствол и закладка для книги",
      productImageUrls: ["https://example.com/product.jpg"],
      productPrice: 100,
      productCategory: "electronics",
      productIsAvailable: true,
      productStockQuantity: 5,
      productListingOrigin: "own",
      productIsOriginal: true,
      productRegionCode: "RU-MOW",
      productPickupAddress: "Москва, Тверская улица, д 1",
      productPickupLat: 55.757,
      productPickupLon: 37.615,
      productDeliveryEnabled: false,
    }),
  });
  assert.ok(allowed.status === 200 || allowed.status === 201);

  const blocked = await request("/product", {
    method: "POST",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({
      productName: "Продам героин оптом",
      productDescription: "Самовывоз в центре города",
      productImageUrls: ["https://example.com/product.jpg"],
      productPrice: 100,
      productCategory: "electronics",
      productIsAvailable: true,
      productStockQuantity: 5,
      productListingOrigin: "own",
      productIsOriginal: true,
      productRegionCode: "RU-MOW",
      productPickupAddress: "Москва, Тверская улица, д 1",
      productPickupLat: 55.757,
      productPickupLon: 37.615,
      productDeliveryEnabled: false,
    }),
  });
  assert.equal(blocked.status, 400);
  assert.equal(await parseErrorMessage(blocked), UGC_PUBLICATION_BLOCKED_MESSAGE);
});

test("жалоба на отзыв: права, дубль, скрытие и пересчёт рейтинга", async () => {
  const seller = await registerVerified("rev-seller");
  const buyer = await registerVerified("rev-buyer");
  const reporter = await registerVerified("rev-reporter");
  await confirmUserData(buyer.user._id);

  const { product, moderator } = await createApprovedProduct(seller.cookie, {
    productName: "Товар для отзыва",
  });
  const productId = String(product._id);
  await markBuyerPurchaseConfirmed(buyer.cookie, productId);

  const reviewData = await parseSuccessData(
    await request(`/product/${productId}/reviews`, {
      method: "POST",
      headers: jsonHeaders(buyer.cookie),
      body: JSON.stringify({ rating: 5, text: "Отличный товар" }),
    }),
  );
  const reviewId = String(reviewData.review._id);

  const selfReport = await request(`/product/${productId}/reviews/${reviewId}/report`, {
    method: "POST",
    headers: jsonHeaders(buyer.cookie),
    body: JSON.stringify({ reportText: "свой отзыв" }),
  });
  assert.equal(selfReport.status, 400);

  const unauth = await request(`/product/${productId}/reviews/${reviewId}/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reportText: "спам" }),
  });
  assert.equal(unauth.status, 401);

  const otherSellerProduct = await createApprovedProduct(seller.cookie, {
    productName: "Другой товар",
  });
  const wrongProduct = await request(
    `/product/${String(otherSellerProduct.product._id)}/reviews/${reviewId}/report`,
    {
      method: "POST",
      headers: jsonHeaders(reporter.cookie),
      body: JSON.stringify({ reportText: "чужой товар" }),
    },
  );
  assert.equal(wrongProduct.status, 404);

  const first = await request(`/product/${productId}/reviews/${reviewId}/report`, {
    method: "POST",
    headers: jsonHeaders(reporter.cookie),
    body: JSON.stringify({ reportText: "Оскорбление в отзыве" }),
  });
  assert.equal(first.status, 200);

  const duplicate = await request(`/product/${productId}/reviews/${reviewId}/report`, {
    method: "POST",
    headers: jsonHeaders(reporter.cookie),
    body: JSON.stringify({ reportText: "ещё раз" }),
  });
  assert.equal(duplicate.status, 409);

  const staffDenied = await request("/product/ugc-reports/pending", {
    headers: { Cookie: reporter.cookie },
  });
  assert.equal(staffDenied.status, 403);

  const queue = await parseSuccessData(
    await request("/product/ugc-reports/pending", {
      headers: { Cookie: moderator.cookie },
    }),
  );
  assert.equal(queue.totalReports, 1);
  const reporterPayload = JSON.stringify(queue.groups[0].reports[0].reporter ?? {});
  assert.equal(reporterPayload.includes("@"), false);
  assert.equal(reporterPayload.includes("email"), false);
  assert.equal(
    Object.keys(queue.groups[0].reports[0].reporter ?? {})
      .sort()
      .join(","),
    "_id,userName",
  );
  const seedReportId = queue.groups[0].seedReportId;

  await parseSuccessData(
    await request(`/product/ugc-reports/${seedReportId}/resolve`, {
      method: "PATCH",
      headers: jsonHeaders(moderator.cookie),
      body: JSON.stringify({
        resolution: "hide",
        staffNote: "Скрыли оскорбительный отзыв",
      }),
    }),
  );

  const hidden = await ProductReviewModel.findById(reviewId).lean();
  assert.equal(hidden.status, PRODUCT_REVIEW_STATUS_HIDDEN);
  const freshProduct = await ProductModel.findById(productId).lean();
  assert.equal(freshProduct.reviewCount, 0);
  assert.equal(freshProduct.averageRating, 0);
});

test("жалоба на пользователя не блокирует аккаунт", async () => {
  const target = await registerVerified("user-target");
  const reporter = await registerVerified("user-reporter");
  const moderator = await registerVerified("user-mod");
  await setUserRole(moderator.user._id, "moderator");

  const selfReport = await request(`/user/${reporter.user._id}/report`, {
    method: "POST",
    headers: jsonHeaders(reporter.cookie),
    body: JSON.stringify({ reportText: "на себя" }),
  });
  assert.equal(selfReport.status, 400);

  await parseSuccessData(
    await request(`/user/${target.user._id}/report`, {
      method: "POST",
      headers: jsonHeaders(reporter.cookie),
      body: JSON.stringify({ reportText: "Подозрительное поведение" }),
    }),
  );

  const queue = await parseSuccessData(
    await request("/product/ugc-reports/pending", {
      headers: { Cookie: moderator.cookie },
    }),
  );
  await parseSuccessData(
    await request(`/product/ugc-reports/${queue.groups[0].seedReportId}/resolve`, {
      method: "PATCH",
      headers: jsonHeaders(moderator.cookie),
      body: JSON.stringify({
        resolution: "hide",
        staffNote: "Закрыли без блокировки",
      }),
    }),
  );

  const stored = await UserModel.findById(target.user._id).lean();
  assert.equal(stored.isBlockedUser, false);
  assert.equal(await UgcReportModel.countDocuments({ status: "pending" }), 0);
});

test("жалоба на вопрос скрывает вопрос и список блокировок отдаёт GET", async () => {
  const seller = await registerVerified("qa-seller");
  const buyer = await registerVerified("qa-buyer");
  const reporter = await registerVerified("qa-reporter");
  const { product, moderator } = await createApprovedProduct(seller.cookie, {
    productName: "Товар с вопросами",
  });
  const productId = String(product._id);

  const patched = await request(`/product/${productId}`, {
    method: "PATCH",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify({ productQaEnabled: true }),
  });
  assert.equal(patched.status, 200);

  const asked = await parseSuccessData(
    await request(`/product/${productId}/questions`, {
      method: "POST",
      headers: jsonHeaders(buyer.cookie),
      body: JSON.stringify({ text: "Есть ли гарантия?" }),
    }),
  );
  const questionId = String(asked.question._id);

  await parseSuccessData(
    await request(`/product/${productId}/questions/${questionId}/report`, {
      method: "POST",
      headers: jsonHeaders(reporter.cookie),
      body: JSON.stringify({ reportText: "Спам в вопросе" }),
    }),
  );

  const queue = await parseSuccessData(
    await request("/product/ugc-reports/pending", {
      headers: { Cookie: moderator.cookie },
    }),
  );
  await parseSuccessData(
    await request(`/product/ugc-reports/${queue.groups[0].seedReportId}/resolve`, {
      method: "PATCH",
      headers: jsonHeaders(moderator.cookie),
      body: JSON.stringify({
        resolution: "hide",
        staffNote: "Скрыли спам",
      }),
    }),
  );

  const question = await ProductQuestionModel.findById(questionId).lean();
  assert.equal(question.status, PRODUCT_QUESTION_STATUS_HIDDEN);

  await parseSuccessData(
    await request(`/user/${seller.user._id}/block`, {
      method: "POST",
      headers: { Cookie: reporter.cookie },
    }),
  );
  const blocked = await parseSuccessData(
    await request("/user/me/blocked-users", {
      headers: { Cookie: reporter.cookie },
    }),
  );
  assert.equal(blocked.users.length, 1);
  assert.equal(String(blocked.users[0]._id), String(seller.user._id));
});

test("удаление аккаунта чистит контент и PII, заказ сохраняет", async () => {
  const seller = await registerVerified("del-seller");
  const buyer = await registerVerified("del-buyer");
  await confirmUserData(buyer.user._id);

  const { product } = await createApprovedProduct(seller.cookie, {
    productName: "Товар для удаления",
  });
  const productId = String(product._id);
  const order = await markBuyerPurchaseConfirmed(buyer.cookie, productId);

  const otherBuyer = await registerVerified("del-other");
  await confirmUserData(otherBuyer.user._id);
  await markBuyerPurchaseConfirmed(otherBuyer.cookie, productId);
  const keptReview = await parseSuccessData(
    await request(`/product/${productId}/reviews`, {
      method: "POST",
      headers: jsonHeaders(otherBuyer.cookie),
      body: JSON.stringify({ rating: 5, text: "Чужой отзыв остаётся" }),
    }),
  );

  await parseSuccessData(
    await request(`/product/${productId}/reviews`, {
      method: "POST",
      headers: jsonHeaders(buyer.cookie),
      body: JSON.stringify({ rating: 4, text: "Нормальный товар" }),
    }),
  );
  await ProductModel.updateOne(
    { _id: productId },
    { $set: { productQaEnabled: true } },
  );
  await parseSuccessData(
    await request(`/product/${productId}/questions`, {
      method: "POST",
      headers: jsonHeaders(buyer.cookie),
      body: JSON.stringify({ text: "Когда отправите?" }),
    }),
  );
  await UserStoryModel.create({
    authorUserId: buyer.user._id,
    mediaType: "image",
    mediaUrl: "https://example.com/uploads/deleted-story.jpg",
    publishedAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
  });

  const deleted = await request(`/user/${buyer.user._id}`, {
    method: "DELETE",
    headers: { Cookie: buyer.cookie },
  });
  assert.equal(deleted.status, 200);

  assert.equal(await UserModel.findById(buyer.user._id).lean(), null);
  assert.equal(
    await ProductReviewModel.countDocuments({ authorUserId: buyer.user._id }),
    0,
  );
  assert.equal(
    await ProductQuestionModel.countDocuments({ authorUserId: buyer.user._id }),
    0,
  );
  assert.equal(
    await UserStoryModel.countDocuments({ authorUserId: buyer.user._id }),
    0,
  );
  assert.equal(
    await UserDataConfirmationRequestModel.countDocuments({
      userId: buyer.user._id,
    }),
    0,
  );

  const keptOrder = await OrderModel.findById(order._id).lean();
  assert.ok(keptOrder, "заказ должен сохраниться для отчётности");
  assert.equal(String(keptOrder.userBuyerId), String(buyer.user._id));

  const publicProfile = await request(`/user/${buyer.user._id}`);
  assert.equal(publicProfile.status, 404);
  const publicBody = await publicProfile.json();
  assert.equal(JSON.stringify(publicBody).includes("passport"), false);
  assert.equal(JSON.stringify(publicBody).includes("@example.com"), false);

  const remainingReview = await ProductReviewModel.findById(
    keptReview.review._id,
  ).lean();
  assert.ok(remainingReview, "отзыв другого покупателя должен сохраниться");
  assert.equal(String(remainingReview.authorUserId), String(otherBuyer.user._id));
  assert.ok(await UserModel.findById(seller.user._id).lean());
  assert.ok(await UserModel.findById(otherBuyer.user._id).lean());

  const freshProduct = await ProductModel.findById(productId).lean();
  assert.equal(freshProduct.reviewCount, 1);
  assert.equal(freshProduct.averageRating, 5);
  assert.equal(freshProduct.productQuestionCount, 0);
});

test("сторис: нет файла и запретная подпись отклоняются, валидное фото проходит", async () => {
  const author = await registerVerified("story-ugc");
  await enablePremiumUser(author.user._id);
  await PublicUploadModel.create({
    filename: STORY_JPEG_NAME,
    uploaderId: author.user._id,
    purpose: "image",
  });

  const missingFile = await request("/user/stories", {
    method: "POST",
    headers: jsonHeaders(author.cookie),
    body: JSON.stringify({
      mediaType: "image",
      mediaUrl: "https://example.com/uploads/missing-story.jpg",
      captionText: "обычная подпись",
    }),
  });
  assert.equal(missingFile.status, 400);

  const blockedCaption = await request("/user/stories", {
    method: "POST",
    headers: jsonHeaders(author.cookie),
    body: JSON.stringify({
      mediaType: "image",
      mediaUrl: STORY_JPEG_URL,
      captionText: "Продам героин оптом",
    }),
  });
  assert.equal(blockedCaption.status, 400);
  assert.equal(
    await parseErrorMessage(blockedCaption),
    UGC_PUBLICATION_BLOCKED_MESSAGE,
  );

  const created = await parseSuccessData(
    await request("/user/stories", {
      method: "POST",
      headers: jsonHeaders(author.cookie),
      body: JSON.stringify({
        mediaType: "image",
        mediaUrl: STORY_JPEG_URL,
        captionText: "Морская соль для ванны",
      }),
    }),
  );
  assert.ok(created.story?._id);
});
