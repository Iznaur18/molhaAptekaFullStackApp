/**
 * Локальный превью: 20 товаров с активным «Бустом» (GOLD) в RU-MOW.
 * Идемпотентно: upsert по productName prefix.
 *
 *   node scripts/seedBoostPreview20.mjs
 */
import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

import { PRODUCT_MODERATION_APPROVED } from "../constants/productModerationConstants.js";
import { PRODUCT_PROMOTION_TIER_GOLD } from "../constants/productPromotionConstants.js";
import { ProductModel, UserModel } from "../models/index.js";
import { buildProductSearchBlobFromFields } from "../utils/buildProductSearchBlob.js";

const COUNT = 20;
const REGION = "RU-MOW";
const SELLER_EMAIL = "boost-preview-seller@seed.local";
const SELLER_USERNAME = "boostpreview";
const SEED_PASSWORD = "DemoSeedPass12!";
const NAME_PREFIX = "Boost preview ·";
const DAY_MS = 24 * 60 * 60 * 1000;

const PICKUP = {
  id: "boost-preview-pickup",
  label: "Склад",
  address: "Москва, Тверская улица, д. 7",
  lat: 55.757,
  lon: 37.615,
  isDefault: true,
};

const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/molhaApteka";

/**
 * Картинки только из локальных `/uploads/` — picsum/внешние CDN на Expo Go
 * часто не грузятся (редиректы).
 * @returns {Promise<string[]>}
 */
async function loadLocalUploadUrls() {
  const rows = await ProductModel.find({
    productName: { $not: new RegExp(`^${NAME_PREFIX}`) },
    productImageUrls: { $elemMatch: { $regex: "^/uploads/" } },
  })
    .select("productImageUrls")
    .limit(40)
    .lean();

  const urls = [];
  for (const row of rows) {
    const list = Array.isArray(row.productImageUrls) ? row.productImageUrls : [];
    for (const raw of list) {
      const url = String(raw ?? "").trim();
      if (url.startsWith("/uploads/") && !urls.includes(url)) {
        urls.push(url);
      }
    }
  }
  return urls;
}

async function main() {
  await mongoose.connect(mongoUri);

  const localImages = await loadLocalUploadUrls();
  if (localImages.length === 0) {
    throw new Error(
      "Нет товаров с /uploads/… — сначала загрузите обычные товары с фото",
    );
  }

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
  const seller = await UserModel.findOneAndUpdate(
    { email: SELLER_EMAIL },
    {
      $set: {
        email: SELLER_EMAIL,
        passwordHash,
        userName: SELLER_USERNAME,
        userFullName: "Boost Preview",
        isEmailVerified: true,
        isActiveUser: true,
        isUserDataConfirmed: true,
        userRole: "user",
        userRegionCode: REGION,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const now = new Date();
  const promoUntil = new Date(now.getTime() + 14 * DAY_MS);
  const ids = [];

  for (let i = 1; i <= COUNT; i += 1) {
    const productName = `${NAME_PREFIX} товар ${String(i).padStart(2, "0")}`;
    const productDescription = `Демо-товар для проверки ряда «Срочная продажа» и sheet «Все» (${i}/${COUNT}).`;
    const productPrice = 990 + i * 1110;
    const payload = {
      productName,
      productDescription,
      productSearchBlob: buildProductSearchBlobFromFields({
        productName,
        productDescription,
        productCategory: "electronics",
      }),
      productImageUrls: [localImages[(i - 1) % localImages.length]],
      productPrice,
      productOldPrice: productPrice + 2000,
      productCategory: "electronics",
      productModerationStatus: PRODUCT_MODERATION_APPROVED,
      productIsAvailable: true,
      productStockQuantity: 50,
      productOutOfStock: false,
      productListingOrigin: "own",
      productIsOriginal: true,
      productRegionCode: REGION,
      productSaleCity: "Москва",
      productPickupEnabled: true,
      productDeliveryEnabled: false,
      productPickupLocations: [PICKUP],
      productPickupAddress: PICKUP.address,
      productPickupLat: PICKUP.lat,
      productPickupLon: PICKUP.lon,
      productPickupLocation: {
        type: "Point",
        coordinates: [PICKUP.lon, PICKUP.lat],
      },
      productSeller: seller._id,
      catalogPromotionTier: PRODUCT_PROMOTION_TIER_GOLD,
      catalogPromotionActivatedAt: new Date(now.getTime() - i * 1000),
      catalogPromotionExpiresAt: promoUntil,
      averageRating: 4.1 + (i % 9) * 0.1,
      reviewCount: 2 + i,
      uniqueViewerCount: 40 + i * 7,
      soldQuantity: i,
    };

    const doc = await ProductModel.findOneAndUpdate(
      { productSeller: seller._id, productName },
      { $set: payload },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    ids.push(String(doc._id));
  }

  const activeBoost = await ProductModel.countDocuments({
    catalogPromotionTier: PRODUCT_PROMOTION_TIER_GOLD,
    catalogPromotionExpiresAt: { $gt: now },
    productRegionCode: REGION,
    productModerationStatus: PRODUCT_MODERATION_APPROVED,
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        createdOrUpdated: ids.length,
        region: REGION,
        activeBoostInRegion: activeBoost,
        sampleIds: ids.slice(0, 3),
      },
      null,
      2,
    ),
  );

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  try {
    await mongoose.disconnect();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
