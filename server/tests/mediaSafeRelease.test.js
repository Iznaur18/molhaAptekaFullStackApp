import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";

import { buildUploadImageThumbnailFilename } from "@izibuy/shared-lib";

import {
  ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED,
  MEDIA_RELEASE_MODE_ROLLBACK,
  MEDIA_RELEASE_OUTCOME_ALREADY_DELETED,
  MEDIA_RELEASE_OUTCOME_DELETED,
  MEDIA_RELEASE_OUTCOME_FAILED,
  MEDIA_RELEASE_OUTCOME_KEPT_LEGACY,
  MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED,
  MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN,
  MEDIA_RELEASE_OUTCOME_KEPT_SHARED,
  MEDIA_RELEASE_OUTCOME_KEPT_UNOWNED,
  MEDIA_UPLOAD_STATUS_ACTIVE,
  MEDIA_UPLOAD_STATUS_DELETED,
  MEDIA_UPLOAD_STATUS_PENDING_DELETE,
  isMediaPhysicalDeleteEnabled,
} from "../constants/mediaUploadCoordinationConstants.js";
import { PRIVATE_UPLOAD_SUBDIR } from "../constants/privateUploadConstants.js";
import {
  PUBLIC_UPLOAD_PURPOSE_IMAGE,
  PUBLIC_UPLOAD_PURPOSE_VIDEO,
} from "../constants/publicUploadConstants.js";
import {
  OrderModel,
  PrivateUploadModel,
  ProductModel,
  PublicUploadModel,
  UserDataConfirmationRequestModel,
  UserModel,
} from "../models/index.js";
import { patchMyProduct } from "../services/product/patchMyProduct.js";
import {
  rememberImportedPublicUploadOwner,
  rememberPublicUploadOwner,
} from "../services/upload/publicUploadOwnership.js";
import { retryPendingPhysicalDeletes } from "../services/upload/retryPendingPhysicalDeletes.js";
import { safelyReleaseUploadFile } from "../services/upload/safelyReleaseUploadFile.js";
import { withCoordinatedMediaLinks } from "../services/upload/withCoordinatedMediaLinks.js";
import { UPLOADS_DIR, ensureUploadsDir } from "../services/upload/uploadsDir.js";
import { startHttpTestServer, stopHttpTestServer } from "./helpers/httpTestApp.js";
import {
  buildTestProductPayload,
  createProductViaApi,
  ensureProductCategoryTreeSeeded,
  parseErrorMessage,
  parseSuccessData,
  registerUserAndGetCookie,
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
process.env.UPLOAD_STORAGE = "disk";
process.env.MEDIA_PHYSICAL_DELETE_ENABLED = "true";

let createdNameSeq = 0;
const createdFilename = (ext = "jpg") => {
  createdNameSeq += 1;
  return `${Date.now()}-${createdNameSeq.toString(16).padStart(32, "0")}.${ext}`;
};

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

const publicPath = (filename) => path.join(UPLOADS_DIR, filename);
const privatePath = (filename) =>
  path.join(UPLOADS_DIR, PRIVATE_UPLOAD_SUBDIR, filename);

const writePublic = async (filename) => {
  ensureUploadsDir();
  await fs.writeFile(publicPath(filename), JPEG_BYTES);
};

const writePrivate = async (filename) => {
  ensureUploadsDir();
  await fs.mkdir(path.join(UPLOADS_DIR, PRIVATE_UPLOAD_SUBDIR), { recursive: true });
  await fs.writeFile(privatePath(filename), JPEG_BYTES);
};

const exists = async (filePath) => {
  try {
    await fs.access(filePath);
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

const registerSeller = async (suffix) => {
  const session = await registerUserAndGetCookie(request, suffix);
  await verifyUserEmail(`int-${suffix}@example.com`);
  return session;
};

before(async () => {
  ensureUploadsDir();
  await connectMongoTestReplSet();
  const testServer = await startHttpTestServer();
  server = testServer.server;
  request = testServer.request;
});

afterEach(async () => {
  process.env.MEDIA_PHYSICAL_DELETE_ENABLED = "true";
  process.env.UPLOAD_STORAGE = "disk";
  await clearMongoCollections();
});

after(async () => {
  if (server) {
    await stopHttpTestServer(server);
  }
  await disconnectMongoTestReplSet();
});

test("ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED остаётся false", () => {
  assert.equal(ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED, false);
});

test("MEDIA_PHYSICAL_DELETE_ENABLED по умолчанию выключен", () => {
  const previous = process.env.MEDIA_PHYSICAL_DELETE_ENABLED;
  delete process.env.MEDIA_PHYSICAL_DELETE_ENABLED;
  assert.equal(isMediaPhysicalDeleteEnabled(), false);
  process.env.MEDIA_PHYSICAL_DELETE_ENABLED = previous;
});

test("owned файл без ссылок удаляется, повтор идемпотентен", async () => {
  const seller = await registerSeller("rel-owned");
  const filename = "rel-owned.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  const first = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
  });
  assert.equal(first.outcome, MEDIA_RELEASE_OUTCOME_DELETED);
  assert.equal(await exists(publicPath(filename)), false);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_DELETED);

  const second = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
  });
  assert.equal(second.outcome, MEDIA_RELEASE_OUTCOME_ALREADY_DELETED);
});

test("status active не доказывает владельца: чужой файл сохраняется", async () => {
  const owner = await registerSeller("rel-owner");
  const stranger = await registerSeller("rel-stranger");
  const filename = "rel-unowned.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: owner.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_ACTIVE,
  });

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(stranger.user._id),
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_UNOWNED);
  assert.equal(await exists(publicPath(filename)), true);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_ACTIVE);
  assert.equal(row.lastReleaseOutcome, MEDIA_RELEASE_OUTCOME_KEPT_UNOWNED);
});

test("legacy без реестра не удаляется в owned-режиме", async () => {
  const seller = await registerSeller("rel-legacy");
  const filename = "rel-legacy.jpg";
  await writePublic(filename);

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_LEGACY);
  assert.equal(await exists(publicPath(filename)), true);
});

test("общий файл сохраняется, пока есть потребитель", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("rel-share");
  const filename = "rel-share.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });
  await createProductViaApi(request, seller.cookie, {
    productImageUrls: [`/uploads/${filename}`],
  });
  await createProductViaApi(request, seller.cookie, {
    productName: "Второй общий",
    productImageUrls: [`/uploads/${filename}`],
  });

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_SHARED);
  assert.equal(await exists(publicPath(filename)), true);
});

test("rollback только что созданного orphan без реестра сохраняет файл", async () => {
  const seller = await registerSeller("rel-rollback");
  const filename = createdFilename();
  await writePublic(filename);

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
    createdInThisRequest: true,
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN);
  assert.equal(await exists(publicPath(filename)), true);
});

test("идентификатор deleted нельзя снова зарегистрировать и прикрепить", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("rel-reuse");
  const filename = "rel-reuse.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_DELETED,
    deletedAt: new Date(),
  });

  await assert.rejects(() =>
    rememberPublicUploadOwner({
      filename,
      uploaderId: String(seller.user._id),
      purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    }),
  );

  const blocked = await request("/product", {
    method: "POST",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify(
      buildTestProductPayload({
        productName: "Нельзя deleted",
        productImageUrls: [`/uploads/${filename}`],
      }),
    ),
  });
  assert.equal(blocked.status, 409);
  assert.match(await parseErrorMessage(blocked), /нельзя прикрепить/);
});

test("частичный сбой unlink оставляет pendingDelete и retry завершает удаление", async () => {
  const seller = await registerSeller("rel-partial");
  const filename = "rel-partial.jpg";
  const filePath = publicPath(filename);
  ensureUploadsDir();
  await fs.mkdir(filePath);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  await assert.rejects(() =>
    safelyReleaseUploadFile({
      mediaUrl: `/uploads/${filename}`,
      ownerUserId: String(seller.user._id),
    }),
  );

  const failed = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(failed.status, MEDIA_UPLOAD_STATUS_PENDING_DELETE);
  assert.ok(failed.physicalDeleteStartedAt);
  assert.equal(failed.lastReleaseOutcome, MEDIA_RELEASE_OUTCOME_FAILED);
  assert.equal(await exists(filePath), true);

  await fs.rmdir(filePath);
  await writePublic(filename);
  await retryPendingPhysicalDeletes();
  const done = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(done.status, MEDIA_UPLOAD_STATUS_DELETED);
  assert.equal(await exists(filePath), false);
});

test("после начала физического удаления файл не возвращается в active", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("rel-no-revive");
  const filename = "rel-no-revive.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
    physicalDeleteStartedAt: new Date(),
    linkSeq: 1,
  });

  const blocked = await request("/product", {
    method: "POST",
    headers: jsonHeaders(seller.cookie),
    body: JSON.stringify(
      buildTestProductPayload({
        productName: "Нельзя pending",
        productImageUrls: [`/uploads/${filename}`],
      }),
    ),
  });
  assert.equal(blocked.status, 409);

  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_PENDING_DELETE);
});

test("конкурентный writer и safe release не оставляют ссылку на удаляемый файл", async () => {
  const seller = await registerSeller("rel-race");
  const filename = "rel-race.jpg";
  const mediaUrl = `/uploads/${filename}`;
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_ACTIVE,
    linkSeq: 0,
  });

  for (let attempt = 0; attempt < 8; attempt += 1) {
    await ProductModel.deleteMany({ productSeller: seller.user._id });
    await writePublic(filename);
    await PublicUploadModel.updateOne(
      { filename },
      {
        $set: {
          status: MEDIA_UPLOAD_STATUS_ACTIVE,
          linkSeq: 0,
          pendingDeleteAt: null,
          physicalDeleteStartedAt: null,
          deletedAt: null,
          lastReleaseOutcome: "",
          lastDeleteError: "",
        },
      },
    );

    const writer = withCoordinatedMediaLinks([mediaUrl], (session) =>
      ProductModel.create(
        [
          {
            productName: `Гонка ${attempt}`,
            productPrice: 10,
            productSeller: seller.user._id,
            productCategory: "electronics",
            productImageUrls: [mediaUrl],
          },
        ],
        { session },
      ),
    ).then(
      () => "writer_ok",
      () => "writer_rejected",
    );

    const releaser = safelyReleaseUploadFile({
      mediaUrl,
      ownerUserId: String(seller.user._id),
    }).then(
      (result) => result.outcome,
      () => MEDIA_RELEASE_OUTCOME_FAILED,
    );

    const [writerResult, releaseOutcome] = await Promise.all([writer, releaser]);
    const products = await ProductModel.find({ productImageUrls: mediaUrl }).lean();
    const row = await PublicUploadModel.findOne({ filename }).lean();

    if (products.length > 0) {
      assert.equal(writerResult, "writer_ok");
      assert.notEqual(row.status, MEDIA_UPLOAD_STATUS_DELETED);
      assert.equal(await exists(publicPath(filename)), true);
    }
    if (row.status === MEDIA_UPLOAD_STATUS_DELETED) {
      assert.equal(products.length, 0);
      assert.equal(writerResult, "writer_rejected");
    }
    void releaseOutcome;
  }
});

test("удаление товара освобождает owned preview video", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("rel-product");
  const imageName = "rel-product.jpg";
  const videoName = "rel-product.mp4";
  await writePublic(imageName);
  await writePublic(videoName);
  await PublicUploadModel.create({
    filename: imageName,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });
  await PublicUploadModel.create({
    filename: videoName,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_VIDEO,
  });

  const created = await createProductViaApi(request, seller.cookie, {
    productImageUrls: [`/uploads/${imageName}`],
    productPreviewVideoUrl: `/uploads/${videoName}`,
  });

  const deleted = await request(`/product/${created._id}`, {
    method: "DELETE",
    headers: { Cookie: seller.cookie },
  });
  assert.equal(deleted.status, 200);
  assert.equal(await exists(publicPath(videoName)), false);
  const videoRow = await PublicUploadModel.findOne({ filename: videoName }).lean();
  assert.equal(videoRow.status, MEDIA_UPLOAD_STATUS_DELETED);
});

test("замена preview video сохраняет новый файл и освобождает старый", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("rel-replace");
  const imageName = "rel-replace.jpg";
  const oldVideo = "rel-replace-old.mp4";
  const nextVideo = "rel-replace-new.mp4";
  await writePublic(imageName);
  await writePublic(oldVideo);
  await writePublic(nextVideo);
  await PublicUploadModel.create({
    filename: imageName,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });
  await PublicUploadModel.create({
    filename: oldVideo,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_VIDEO,
  });
  await PublicUploadModel.create({
    filename: nextVideo,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_VIDEO,
  });

  const created = await createProductViaApi(request, seller.cookie, {
    productImageUrls: [`/uploads/${imageName}`],
    productPreviewVideoUrl: `/uploads/${oldVideo}`,
  });

  const patched = await parseSuccessData(
    await request(`/product/${created._id}`, {
      method: "PATCH",
      headers: jsonHeaders(seller.cookie),
      body: JSON.stringify({ productPreviewVideoUrl: `/uploads/${nextVideo}` }),
    }),
  );
  assert.equal(patched.product.productPreviewVideoUrl, `/uploads/${nextVideo}`);
  assert.equal(await exists(publicPath(oldVideo)), false);
  assert.equal(await exists(publicPath(nextVideo)), true);
});

test("удаление аккаунта не трогает селфи из снимка заказа", async () => {
  const buyer = await registerSeller("rel-selfie");
  const filename = "rel-selfie.webp";
  await writePrivate(filename);
  await PrivateUploadModel.create({
    filename,
    uploaderId: buyer.user._id,
    purpose: "passport-selfie",
  });
  await UserDataConfirmationRequestModel.create({
    userId: buyer.user._id,
    status: "approved",
    passport: {
      lastName: "Иванов",
      firstName: "Иван",
      middleName: "Иванович",
      birthDate: "1990-01-01",
      series: "1234",
      number: "567890",
      issuedBy: "УФМС",
      departmentCode: "123-456",
      issuedAt: "2010-01-01",
    },
    passportSelfiePhotoUrl: `/upload/private/${filename}`,
  });
  const order = await OrderModel.create({
    userBuyerId: buyer.user._id,
    items: [
      {
        productId: buyer.user._id,
        quantity: 1,
        unitPriceAtOrder: 10,
        productNameAtOrder: "x",
      },
    ],
    totalAmount: 10,
    paymentMethod: "cashOnDelivery",
    deliveryAddress: "Москва, тестовый адрес заказа 1",
    buyerPassportShare: {
      passport: { series: "0000" },
      passportSelfiePhotoUrl: `/upload/private/${filename}`,
    },
  });

  const deleted = await request(`/user/${buyer.user._id}`, {
    method: "DELETE",
    headers: { Cookie: buyer.cookie },
  });
  assert.equal(deleted.status, 200);
  assert.equal(await exists(privatePath(filename)), true);
  const keptOrder = await OrderModel.findById(order._id).lean();
  assert.equal(
    keptOrder.buyerPassportShare.passportSelfiePhotoUrl,
    `/upload/private/${filename}`,
  );
  assert.equal(
    await UserDataConfirmationRequestModel.countDocuments({
      userId: buyer.user._id,
    }),
    0,
  );
});

test("при выключенном gate owned файл остаётся active и снова линкуется", async () => {
  process.env.MEDIA_PHYSICAL_DELETE_ENABLED = "false";
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("rel-gate");
  const filename = "rel-gate.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED);
  assert.equal(await exists(publicPath(filename)), true);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_ACTIVE);
  assert.equal(row.pendingDeleteAt ?? null, null);
  assert.equal(row.physicalDeleteStartedAt ?? null, null);

  const skipped = await retryPendingPhysicalDeletes();
  assert.equal(skipped.skipped, true);
  assert.equal(await exists(publicPath(filename)), true);

  const created = await createProductViaApi(request, seller.cookie, {
    productImageUrls: [`/uploads/${filename}`],
  });
  assert.equal(created.productImageUrls[0], `/uploads/${filename}`);
});

test("rollback unpublished orphan сохраняет файл при обоих выключенных флагах", async () => {
  process.env.MEDIA_PHYSICAL_DELETE_ENABLED = "false";
  assert.equal(ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED, false);
  const seller = await registerSeller("rel-rb-gate");
  const filename = createdFilename();
  await writePublic(filename);

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
    createdInThisRequest: true,
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN);
  assert.equal(await exists(publicPath(filename)), true);
});

test("rollback не удаляет уже опубликованный общий файл", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("rel-rb-shared");
  const filename = "rel-rb-shared.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });
  await createProductViaApi(request, seller.cookie, {
    productImageUrls: [`/uploads/${filename}`],
  });

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller.user._id),
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
    createdInThisRequest: true,
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_SHARED);
  assert.equal(await exists(publicPath(filename)), true);
});

test("pendingDelete без physicalDeleteStartedAt retry не трогает", async () => {
  const seller = await registerSeller("rel-gap");
  const filename = "rel-gap.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
    physicalDeleteStartedAt: null,
  });

  await retryPendingPhysicalDeletes();
  assert.equal(await exists(publicPath(filename)), true);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_PENDING_DELETE);
});

test("рестарт после pendingDelete+startedAt завершает unlink", async () => {
  const seller = await registerSeller("rel-restart");
  const filename = "rel-restart.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
    physicalDeleteStartedAt: new Date(),
  });

  await retryPendingPhysicalDeletes();
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_DELETED);
  assert.equal(await exists(publicPath(filename)), false);
});

test("сбой превью после удаления оригинала чинится retry", async () => {
  const seller = await registerSeller("rel-thumb");
  const filename = "rel-thumb.jpg";
  const thumbnail = buildUploadImageThumbnailFilename(filename);
  await writePublic(filename);
  await fs.mkdir(publicPath(thumbnail));
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  await assert.rejects(() =>
    safelyReleaseUploadFile({
      mediaUrl: `/uploads/${filename}`,
      ownerUserId: String(seller.user._id),
    }),
  );
  assert.equal(await exists(publicPath(filename)), false);
  const failed = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(failed.status, MEDIA_UPLOAD_STATUS_PENDING_DELETE);
  assert.equal(failed.lastReleaseOutcome, MEDIA_RELEASE_OUTCOME_FAILED);

  await fs.rmdir(publicPath(thumbnail));
  await retryPendingPhysicalDeletes();
  const done = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(done.status, MEDIA_UPLOAD_STATUS_DELETED);
});

test("два worker одновременно завершают один pendingDelete", async () => {
  const seller = await registerSeller("rel-two-workers");
  const filename = "rel-two-workers.jpg";
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
    physicalDeleteStartedAt: new Date(),
  });

  await Promise.all([retryPendingPhysicalDeletes(), retryPendingPhysicalDeletes()]);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_DELETED);
  assert.equal(await exists(publicPath(filename)), false);
});

test("новая ссылка после pendingDelete отклоняется, файл сохраняется если успели", async () => {
  const sellerId = "aaaaaaaaaaaaaaaaaaaaaaaa";
  const filename = "rel-late-link.jpg";
  const mediaUrl = `/uploads/${filename}`;
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: sellerId,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
    physicalDeleteStartedAt: new Date(),
  });
  await ProductModel.create({
    productName: "Поздняя ссылка",
    productPrice: 10,
    productSeller: sellerId,
    productCategory: "electronics",
    productImageUrls: [mediaUrl],
  });

  await assert.rejects(() =>
    withCoordinatedMediaLinks([mediaUrl], (session) =>
      ProductModel.create(
        [
          {
            productName: "Нельзя late",
            productPrice: 10,
            productSeller: sellerId,
            productCategory: "electronics",
            productImageUrls: [mediaUrl],
          },
        ],
        { session },
      ),
    ),
  );

  const result = await safelyReleaseUploadFile({
    mediaUrl,
    ownerUserId: sellerId,
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_SHARED);
  assert.equal(await exists(publicPath(filename)), true);
});

test("legacy rollback без доказательства операции не удаляет файл", async () => {
  const filename = createdFilename();
  await writePublic(filename);

  const result = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: "aaaaaaaaaaaaaaaaaaaaaaaa",
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
  });
  assert.equal(result.outcome, MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN);
  assert.equal(await exists(publicPath(filename)), true);
});

test("ссылка после подсчёта потребителей не даёт rollback unlink", async () => {
  const seller = await UserModel.create({
    userName: "rel_rb_late",
    email: `rel-rb-late-${Date.now()}@t.local`,
    passwordHash: "h",
  });
  const filename = createdFilename();
  await writePublic(filename);

  const beforeAttach = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller._id),
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
    createdInThisRequest: true,
  });
  assert.equal(beforeAttach.outcome, MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN);

  await PublicUploadModel.create({
    filename,
    uploaderId: seller._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });
  await ProductModel.create({
    productName: "Поздний потребитель",
    productPrice: 10,
    productSeller: seller._id,
    productCategory: "electronics",
    productImageUrls: [`/uploads/${filename}`],
  });

  const afterAttach = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: String(seller._id),
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
    createdInThisRequest: true,
  });
  assert.equal(afterAttach.outcome, MEDIA_RELEASE_OUTCOME_KEPT_SHARED);
  assert.equal(await exists(publicPath(filename)), true);
});

test("S3 rollback не удаляет disk-файл и не считает отсутствие объекта доказательством создания", async () => {
  process.env.UPLOAD_STORAGE = "s3";
  delete process.env.S3_BUCKET;
  const filename = createdFilename();
  await writePublic(filename);

  const withoutProof = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
  });
  assert.equal(withoutProof.outcome, MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN);
  assert.equal(await exists(publicPath(filename)), true);

  const missingObject = await safelyReleaseUploadFile({
    mediaUrl: `/uploads/${filename}`,
    ownerUserId: "aaaaaaaaaaaaaaaaaaaaaaaa",
    mode: MEDIA_RELEASE_MODE_ROLLBACK,
    createdInThisRequest: true,
  });
  assert.equal(missingObject.outcome, MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN);
  assert.equal(await exists(publicPath(filename)), true);
});

test("ошибка записи владельца импорта не подтверждает загрузку и сохраняет файл", async () => {
  const seller = await UserModel.create({
    userName: "rel_owner_fail",
    email: `rel-owner-fail-${Date.now()}@t.local`,
    passwordHash: "h",
  });
  const filename = createdFilename();
  await writePublic(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  await assert.rejects(
    () =>
      rememberImportedPublicUploadOwner({
        filename,
        uploaderId: String(seller._id),
      }),
    (error) => error instanceof Error,
  );
  assert.equal(await exists(publicPath(filename)), true);
});

test("ошибка очистки после сохранения товара не откатывает PATCH", async () => {
  process.env.MEDIA_PHYSICAL_DELETE_ENABLED = "true";
  const seller = await UserModel.create({
    userName: "rel_cleanup_fail",
    email: `rel-cleanup-fail-${Date.now()}@t.local`,
    passwordHash: "h",
  });
  const stamp = Date.now();
  const imageName = `rel-cleanup-fail-${stamp}.jpg`;
  const oldVideo = `rel-cleanup-fail-old-${stamp}.mp4`;
  const nextVideo = `rel-cleanup-fail-new-${stamp}.mp4`;
  await writePublic(imageName);
  await writePublic(nextVideo);
  await fs.rm(publicPath(oldVideo), { recursive: true, force: true });
  await fs.mkdir(publicPath(oldVideo));
  await PublicUploadModel.create({
    filename: imageName,
    uploaderId: seller._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });
  await PublicUploadModel.create({
    filename: oldVideo,
    uploaderId: seller._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_VIDEO,
  });
  await PublicUploadModel.create({
    filename: nextVideo,
    uploaderId: seller._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_VIDEO,
  });
  const product = await ProductModel.create({
    productName: "Cleanup fail",
    productPrice: 10,
    productSeller: seller._id,
    productCategory: "electronics",
    productImageUrls: [`/uploads/${imageName}`],
    productPreviewVideoUrl: `/uploads/${oldVideo}`,
  });

  await patchMyProduct({
    userId: String(seller._id),
    productId: String(product._id),
    body: { productPreviewVideoUrl: `/uploads/${nextVideo}` },
  });
  const stored = await ProductModel.findById(product._id).lean();
  assert.equal(stored.productPreviewVideoUrl, `/uploads/${nextVideo}`);
  await fs.rmdir(publicPath(oldVideo));
});
