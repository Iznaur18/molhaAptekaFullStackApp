import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";

import {
  PUBLIC_UPLOAD_FOREIGN_MESSAGE,
  PUBLIC_UPLOAD_PURPOSE_IMAGE,
  PUBLIC_UPLOAD_REUPLOAD_MESSAGE,
} from "../constants/publicUploadConstants.js";
import { PAYMENT_PURPOSE_ORDER } from "../constants/yookassaConstants.js";
import {
  InstallmentContractModel,
  OrderModel,
  PaymentModel,
  ProductModel,
  PublicUploadModel,
  UserModel,
  UserStoryModel,
} from "../models/index.js";
import { startHttpTestServer, stopHttpTestServer } from "./helpers/httpTestApp.js";
import {
  approveProductViaApi,
  buildOrderBody,
  confirmUserData,
  createProductViaApi,
  enablePremiumUser,
  ensureProductCategoryTreeSeeded,
  parseErrorMessage,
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
import { rememberPublicUploadOwner } from "../services/upload/publicUploadOwnership.js";
import { UPLOADS_DIR, ensureUploadsDir } from "../services/upload/uploadsDir.js";

process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? "integration-test-jwt-secret-min-32-chars";
process.env.NODE_ENV = "test";
process.env.UPLOAD_STORAGE = "disk";

const JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]);

/** @type {import('node:http').Server | null} */
let server = null;
/** @type {(path: string, init?: RequestInit) => Promise<Response>} */
let request = async () => new Response();

const jsonHeaders = (cookie) => ({
  "Content-Type": "application/json",
  Cookie: cookie,
});

const registerVerified = async (suffix) => {
  const session = await registerUserAndGetCookie(request, suffix);
  await verifyUserEmail(`int-${suffix}@example.com`);
  await enablePremiumUser(session.user._id);
  return session;
};

const writeJpeg = async (filename) => {
  ensureUploadsDir();
  await fs.writeFile(path.join(UPLOADS_DIR, filename), JPEG_BYTES);
};

const fileExists = async (filename) => {
  try {
    await fs.access(path.join(UPLOADS_DIR, filename));
    return true;
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return false;
    }
    throw error;
  }
};

before(async () => {
  ensureUploadsDir();
  await connectMongoTestReplSet();
  const testServer = await startHttpTestServer();
  server = testServer.server;
  request = testServer.request;
});

afterEach(async () => {
  await clearMongoCollections();
  process.env.UPLOAD_STORAGE = "disk";
});

after(async () => {
  if (server) {
    await stopHttpTestServer(server);
  }
  await disconnectMongoTestReplSet();
});

test("владелец публикует свою сторис, чужой файл и legacy отклоняются", async () => {
  const owner = await registerVerified("media-owner");
  const stranger = await registerVerified("media-stranger");
  const ownedName = "owned-story.jpg";
  const legacyName = "legacy-story.jpg";
  await writeJpeg(ownedName);
  await writeJpeg(legacyName);
  await PublicUploadModel.create({
    filename: ownedName,
    uploaderId: owner.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  const created = await parseSuccessData(
    await request("/user/stories", {
      method: "POST",
      headers: jsonHeaders(owner.cookie),
      body: JSON.stringify({
        mediaType: "image",
        mediaUrl: `/uploads/${ownedName}`,
        captionText: "своя сторис",
      }),
    }),
  );
  assert.ok(created.story?._id);

  const stolen = await request("/user/stories", {
    method: "POST",
    headers: jsonHeaders(stranger.cookie),
    body: JSON.stringify({
      mediaType: "image",
      mediaUrl: `/uploads/${ownedName}`,
      captionText: "чужой файл",
    }),
  });
  assert.equal(stolen.status, 403);
  assert.equal(await parseErrorMessage(stolen), PUBLIC_UPLOAD_FOREIGN_MESSAGE);

  const deletedOwn = await request(`/user/stories/${created.story._id}`, {
    method: "DELETE",
    headers: { Cookie: owner.cookie },
  });
  assert.equal(deletedOwn.status, 200);
  assert.equal(await fileExists(ownedName), true);

  const legacy = await request("/user/stories", {
    method: "POST",
    headers: jsonHeaders(owner.cookie),
    body: JSON.stringify({
      mediaType: "image",
      mediaUrl: `/uploads/${legacyName}`,
      captionText: "старый файл",
    }),
  });
  assert.equal(legacy.status, 403);
  assert.equal(await parseErrorMessage(legacy), PUBLIC_UPLOAD_REUPLOAD_MESSAGE);

  const privateUrl = await request("/user/stories", {
    method: "POST",
    headers: jsonHeaders(owner.cookie),
    body: JSON.stringify({
      mediaType: "image",
      mediaUrl: "/upload/private/selfie.jpg",
      captionText: "приватный файл",
    }),
  });
  assert.equal(privateUrl.status, 400);
});

test("загрузка пишет владельца из сессии, подмена uploaderId не проходит", async () => {
  const owner = await registerVerified("upload-owner");
  const stranger = await registerVerified("upload-stranger");
  const form = new FormData();
  form.append("image", new Blob([JPEG_BYTES], { type: "image/jpeg" }), "story.jpg");
  form.append("uploaderId", String(stranger.user._id));

  const uploaded = await parseSuccessData(
    await request("/upload", {
      method: "POST",
      headers: { Cookie: owner.cookie },
      body: form,
    }),
  );
  const row = await PublicUploadModel.findOne({ filename: uploaded.filename }).lean();
  assert.ok(row);
  assert.equal(String(row.uploaderId), String(owner.user._id));
  assert.notEqual(String(row.uploaderId), String(stranger.user._id));
});

test("ошибка записи владельца не считается успешной загрузкой", async () => {
  await assert.rejects(
    () =>
      rememberPublicUploadOwner({
        filename: "",
        uploaderId: "aaaaaaaaaaaaaaaaaaaaaaaa",
        purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
      }),
    (error) => error instanceof Error && error.message === "Не удалось сохранить файл",
  );
});

test("удаление сторис и аккаунта не трогает чужой файл, заказы и платежи", async () => {
  const owner = await registerVerified("keep-owner");
  const stranger = await registerVerified("keep-stranger");
  const ownedName = "keep-owned.jpg";
  const strangerName = "keep-stranger.jpg";
  await writeJpeg(ownedName);
  await writeJpeg(strangerName);
  await PublicUploadModel.create({
    filename: ownedName,
    uploaderId: owner.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });
  await PublicUploadModel.create({
    filename: strangerName,
    uploaderId: stranger.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  await ensureProductCategoryTreeSeeded();
  const product = await createProductViaApi(request, owner.cookie, {
    productName: "Товар с общим фото",
    productImageUrls: [`/uploads/${ownedName}`],
  });
  const moderator = await registerVerified("keep-mod");
  await setUserRole(moderator.user._id, "moderator");
  await approveProductViaApi(request, moderator.cookie, String(product._id));
  await confirmUserData(stranger.user._id);

  const ownerStory = await parseSuccessData(
    await request("/user/stories", {
      method: "POST",
      headers: jsonHeaders(owner.cookie),
      body: JSON.stringify({
        mediaType: "image",
        mediaUrl: `/uploads/${ownedName}`,
        captionText: "общая картинка",
      }),
    }),
  );
  const strangerStory = await parseSuccessData(
    await request("/user/stories", {
      method: "POST",
      headers: jsonHeaders(stranger.cookie),
      body: JSON.stringify({
        mediaType: "image",
        mediaUrl: `/uploads/${strangerName}`,
        captionText: "своя картинка",
      }),
    }),
  );

  await parseSuccessData(
    await request("/cart", {
      method: "PUT",
      headers: jsonHeaders(stranger.cookie),
      body: JSON.stringify({ items: { [String(product._id)]: 1 } }),
    }),
  );
  const orderData = await parseSuccessData(
    await request("/order", {
      method: "POST",
      headers: jsonHeaders(stranger.cookie),
      body: JSON.stringify(buildOrderBody(String(product._id))),
    }),
  );
  const order = orderData.order;
  const payment = await PaymentModel.create({
    userId: stranger.user._id,
    purpose: PAYMENT_PURPOSE_ORDER,
    amountRub: 100,
    idempotenceKey: "keep-payment-1",
  });
  const contract = await InstallmentContractModel.create({
    productId: product._id,
    programId: product._id,
    planId: product._id,
    buyerUserId: stranger.user._id,
    sellerUserId: owner.user._id,
    quantity: 1,
    planTitle: "test",
    monthsCount: 2,
    monthlyPaymentRub: 50,
    totalAmountRub: 100,
    productNameAtContract: "Товар",
    productUnitPriceAtContract: 100,
    finalDueAt: new Date(Date.now() + 86400000),
  });
  await UserModel.updateOne(
    { _id: owner.user._id },
    { $set: { userLoyaltyPoints: 17 } },
  );

  const deletedStory = await request(`/user/stories/${strangerStory.story._id}`, {
    method: "DELETE",
    headers: { Cookie: stranger.cookie },
  });
  assert.equal(deletedStory.status, 200);
  assert.equal(await fileExists(ownedName), true);
  assert.equal(await fileExists(strangerName), true);

  const deletedAccount = await request(`/user/${stranger.user._id}`, {
    method: "DELETE",
    headers: { Cookie: stranger.cookie },
  });
  assert.equal(deletedAccount.status, 200);
  assert.equal(await fileExists(ownedName), true);
  assert.equal(await fileExists(strangerName), true);
  assert.ok(await UserModel.findById(owner.user._id).lean());
  assert.equal((await UserModel.findById(owner.user._id).lean()).userLoyaltyPoints, 17);
  assert.ok(await OrderModel.findById(order._id).lean());
  assert.ok(await PaymentModel.findById(payment._id).lean());
  assert.ok(await InstallmentContractModel.findById(contract._id).lean());
  assert.ok(await UserStoryModel.findById(ownerStory.story._id).lean());
  const keptProduct = await ProductModel.findById(product._id).lean();
  assert.deepEqual(keptProduct.productImageUrls, [`/uploads/${ownedName}`]);
});

test("S3: отсутствие объекта отклоняет новую сторис", async () => {
  process.env.UPLOAD_STORAGE = "s3";
  delete process.env.S3_BUCKET;
  const owner = await registerVerified("s3-owner");
  await PublicUploadModel.create({
    filename: "s3-missing.jpg",
    uploaderId: owner.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  const missing = await request("/user/stories", {
    method: "POST",
    headers: jsonHeaders(owner.cookie),
    body: JSON.stringify({
      mediaType: "image",
      mediaUrl: "/uploads/s3-missing.jpg",
      captionText: "нет объекта",
    }),
  });
  assert.equal(missing.status, 400);
});
