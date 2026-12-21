import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, afterEach, before, test } from "node:test";

import { PUBLIC_UPLOAD_PURPOSE_IMAGE } from "../constants/publicUploadConstants.js";
import {
  MEDIA_UPLOAD_STATUS_ACTIVE,
  MEDIA_UPLOAD_STATUS_PENDING_DELETE,
} from "../constants/mediaUploadCoordinationConstants.js";
import {
  AccountMediaCleanupJobModel,
  OrderModel,
  PrivateUploadModel,
  ProductModel,
  PublicUploadModel,
  UserModel,
} from "../models/index.js";
import {
  enqueueAccountMediaCleanupJob,
  processAccountMediaCleanupJobs,
} from "../services/account-media/accountMediaCleanupJob.js";
import { markOwnedUploadPendingDelete } from "../services/upload/markOwnedUploadPendingDelete.js";
import { withCoordinatedMediaLinks } from "../services/upload/withCoordinatedMediaLinks.js";
import { UPLOADS_DIR, ensureUploadsDir } from "../services/upload/uploadsDir.js";
import { startHttpTestServer, stopHttpTestServer } from "./helpers/httpTestApp.js";
import {
  createProductViaApi,
  ensureProductCategoryTreeSeeded,
  buildTestProductPayload,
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
  await clearMongoCollections();
});

after(async () => {
  if (server) {
    await stopHttpTestServer(server);
  }
  await disconnectMongoTestReplSet();
});

test("legacy URL без реестра принимается и файл не удаляется", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("coord-legacy");
  const legacyName = "coord-legacy.jpg";
  await writeJpeg(legacyName);

  const created = await createProductViaApi(request, seller.cookie, {
    productImageUrls: [`/uploads/${legacyName}`],
  });
  assert.deepEqual(created.productImageUrls, [`/uploads/${legacyName}`]);
  assert.equal(await PublicUploadModel.findOne({ filename: legacyName }), null);
  assert.equal(await fileExists(legacyName), true);
});

test("два товара могут ссылаться на одно зарегистрированное фото", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("coord-share");
  const filename = "coord-share.jpg";
  await writeJpeg(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  const first = await createProductViaApi(request, seller.cookie, {
    productName: "Первый общий",
    productImageUrls: [`/uploads/${filename}`],
  });
  const second = await createProductViaApi(request, seller.cookie, {
    productName: "Второй общий",
    productImageUrls: [`/uploads/${filename}`],
  });

  assert.equal(first.productImageUrls[0], `/uploads/${filename}`);
  assert.equal(second.productImageUrls[0], `/uploads/${filename}`);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.status ?? MEDIA_UPLOAD_STATUS_ACTIVE, MEDIA_UPLOAD_STATUS_ACTIVE);
  assert.ok((row.linkSeq ?? 0) >= 2);
  const marked = await markOwnedUploadPendingDelete({
    filename,
    kind: "public",
    ownerUserId: String(seller.user._id),
  });
  assert.equal(marked.outcome, "kept_shared");
  assert.equal(await fileExists(filename), true);
});

test("откат транзакции не оставляет ссылку и не двигает pendingDelete", async () => {
  const seller = await registerSeller("coord-abort");
  const filename = "coord-abort.jpg";
  await writeJpeg(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_ACTIVE,
    linkSeq: 0,
  });

  await assert.rejects(() =>
    withCoordinatedMediaLinks([`/uploads/${filename}`], async (session) => {
      await ProductModel.create(
        [
          {
            productName: "Откат",
            productPrice: 10,
            productSeller: seller.user._id,
            productCategory: "electronics",
            productImageUrls: [`/uploads/${filename}`],
          },
        ],
        { session },
      );
      throw new Error("force-abort");
    }),
  );

  assert.equal(await ProductModel.countDocuments({ productName: "Откат" }), 0);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.equal(row.linkSeq, 0);
  assert.equal(row.status, MEDIA_UPLOAD_STATUS_ACTIVE);
  assert.equal(await fileExists(filename), true);
});

test("конкурентный writer и pendingDelete не дают ссылку на pendingDelete", async () => {
  const seller = await registerSeller("coord-race");
  const filename = "coord-race.jpg";
  const mediaUrl = `/uploads/${filename}`;
  await writeJpeg(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_ACTIVE,
    linkSeq: 0,
  });

  for (let attempt = 0; attempt < 12; attempt += 1) {
    await ProductModel.deleteMany({ productSeller: seller.user._id });
    await PublicUploadModel.updateOne(
      { filename },
      {
        $set: {
          status: MEDIA_UPLOAD_STATUS_ACTIVE,
          linkSeq: 0,
          pendingDeleteAt: null,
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

    const deleter = markOwnedUploadPendingDelete({
      filename,
      kind: "public",
      ownerUserId: String(seller.user._id),
    });

    const [writerResult, deleterResult] = await Promise.all([writer, deleter]);
    const products = await ProductModel.find({
      productImageUrls: mediaUrl,
    }).lean();
    const row = await PublicUploadModel.findOne({ filename }).lean();

    if (row.status === MEDIA_UPLOAD_STATUS_PENDING_DELETE) {
      assert.equal(products.length, 0, `attempt ${attempt}: ссылка при pendingDelete`);
      assert.equal(writerResult, "writer_rejected");
    }
    if (products.length > 0) {
      assert.notEqual(row.status, MEDIA_UPLOAD_STATUS_PENDING_DELETE);
      assert.equal(writerResult, "writer_ok");
    }
    assert.equal(
      products.length > 0 && row.status === MEDIA_UPLOAD_STATUS_PENDING_DELETE,
      false,
    );
    void deleterResult;
    assert.equal(await fileExists(filename), true);
  }
});

test("pendingDelete отклоняет новую ссылку, legacy без владельца не помечается", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("coord-block");
  const filename = "coord-block.jpg";
  await writeJpeg(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_ACTIVE,
    linkSeq: 0,
  });

  const marked = await markOwnedUploadPendingDelete({
    filename,
    kind: "public",
    ownerUserId: String(seller.user._id),
  });
  assert.equal(marked.outcome, "pendingDelete");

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
  assert.match(await parseErrorMessage(blocked), /нельзя прикрепить/);

  const legacy = await markOwnedUploadPendingDelete({
    filename: "no-registry.jpg",
    kind: "public",
    ownerUserId: String(seller.user._id),
  });
  assert.equal(legacy.outcome, "kept_legacy");
  assert.equal(await fileExists(filename), true);
});

test("снимок паспорта в заказе считается потребителем файла", async () => {
  const buyer = await registerSeller("coord-order");
  const filename = "coord-order-selfie.jpg";
  await PrivateUploadModel.create({
    filename,
    uploaderId: buyer.user._id,
    purpose: "passport-selfie",
  });
  await OrderModel.create({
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

  const marked = await markOwnedUploadPendingDelete({
    filename,
    kind: "private",
    ownerUserId: String(buyer.user._id),
  });
  assert.equal(marked.outcome, "kept_shared");
  const order = await OrderModel.findOne({ userBuyerId: buyer.user._id }).lean();
  assert.equal(
    order.buyerPassportShare.passportSelfiePhotoUrl,
    `/upload/private/${filename}`,
  );
});

test("cleanup job переживает рестарт и не удаляет файл", async () => {
  const seller = await registerSeller("coord-job");
  const filename = "coord-job.jpg";
  await writeJpeg(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  const job = await enqueueAccountMediaCleanupJob({
    userId: String(seller.user._id),
    files: [{ filename, kind: "public" }],
  });
  job.status = "running";
  await job.save();

  const skipped = await processAccountMediaCleanupJobs();
  assert.equal(skipped.skipped, true);
  const afterRestart = await AccountMediaCleanupJobModel.findById(job._id).lean();
  assert.equal(afterRestart.status, "running");
  assert.notEqual(afterRestart.status, "completed");
  assert.equal(afterRestart.physicalDeleteActivated, false);
  const row = await PublicUploadModel.findOne({ filename }).lean();
  assert.notEqual(row.status, MEDIA_UPLOAD_STATUS_PENDING_DELETE);
  assert.equal(await fileExists(filename), true);

  await Promise.all([
    processAccountMediaCleanupJobs(),
    processAccountMediaCleanupJobs(),
  ]);
  const afterRetry = await AccountMediaCleanupJobModel.findById(job._id).lean();
  assert.equal(afterRetry.status, "running");
  assert.equal(await fileExists(filename), true);
});

test("аватар и правка товара проходят координацию, URL не меняется", async () => {
  await ensureProductCategoryTreeSeeded();
  const seller = await registerSeller("coord-edit");
  const filename = "coord-edit.jpg";
  await writeJpeg(filename);
  await PublicUploadModel.create({
    filename,
    uploaderId: seller.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
  });

  const patchedUser = await parseSuccessData(
    await request(`/user/${seller.user._id}`, {
      method: "PATCH",
      headers: jsonHeaders(seller.cookie),
      body: JSON.stringify({ userAvatarUrl: `/uploads/${filename}` }),
    }),
  );
  assert.equal(patchedUser.user.userAvatarUrl, `/uploads/${filename}`);

  const created = await createProductViaApi(request, seller.cookie, {
    productImageUrls: [`/uploads/${filename}`],
  });
  const patched = await parseSuccessData(
    await request(`/product/${created._id}`, {
      method: "PATCH",
      headers: jsonHeaders(seller.cookie),
      body: JSON.stringify({
        productImageUrls: [`/uploads/${filename}`],
      }),
    }),
  );
  assert.equal(patched.product.productImageUrls[0], `/uploads/${filename}`);
  const user = await UserModel.findById(seller.user._id).lean();
  assert.equal(user.userAvatarUrl, `/uploads/${filename}`);
  assert.equal(await fileExists(filename), true);
});

test("pendingDelete отклоняет аватар при регистрации, файл на диске остаётся", async () => {
  const filename = "coord-register.jpg";
  await writeJpeg(filename);
  const owner = await registerSeller("coord-reg-owner");
  await PublicUploadModel.create({
    filename,
    uploaderId: owner.user._id,
    purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
    linkSeq: 1,
  });

  const blocked = await request("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "int-coord-reg-block@example.com",
      password: "secret12",
      passwordConfirm: "secret12",
      userName: "intusercoordregblock",
      avatarUrl: `https://gitorg.test/uploads/${filename}`,
    }),
  });
  assert.equal(blocked.status, 409);
  assert.match(await parseErrorMessage(blocked), /нельзя прикрепить/);
  assert.equal(await fileExists(filename), true);
});
