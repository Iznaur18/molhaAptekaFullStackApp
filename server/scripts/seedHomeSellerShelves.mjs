/**
 * Локальный превью: 3 продавца с активной личной категорией + товары
 * для полок на главной (home-shelves).
 *
 * Идемпотентно: upsert по email / productName.
 *
 *   node scripts/seedHomeSellerShelves.mjs
 */
import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

import { PRODUCT_MODERATION_APPROVED } from "../constants/productModerationConstants.js";
import { SELLER_PERSONAL_CATEGORY_STATUS_ACTIVE } from "../constants/sellerPersonalCategoryConstants.js";
import {
  ProductModel,
  SellerPersonalCategoryCampaignModel,
  SellerPersonalCategoryModel,
  UserModel,
} from "../models/index.js";
import { buildProductSearchBlobFromFields } from "../utils/buildProductSearchBlob.js";

const REGION = "RU-MOW";
const SEED_PASSWORD = "DemoSeedPass12!";
const PRODUCTS_PER_SELLER = 8;
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_DAYS = 30;

const SELLERS = [
  {
    key: "alpha",
    email: "pc-shelf-alpha@seed.local",
    userName: "pcshelfalpha",
    userFullName: "ПК Полка Альфа",
    labelRu: "Лавка Альфа",
    category: "electronics",
  },
  {
    key: "beta",
    email: "pc-shelf-beta@seed.local",
    userName: "pcshelfbeta",
    userFullName: "ПК Полка Бета",
    labelRu: "Магазин Бета",
    category: "fashion",
  },
  {
    key: "gamma",
    email: "pc-shelf-gamma@seed.local",
    userName: "pcshelfgamma",
    userFullName: "ПК Полка Гамма",
    labelRu: "Склад Гамма",
    category: "home",
  },
];

const PICKUP = {
  id: "pc-shelf-pickup",
  label: "Склад",
  address: "Москва, Тверская улица, д. 7",
  lat: 55.757,
  lon: 37.615,
  isDefault: true,
};

const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/molhaApteka";

async function loadLocalUploadUrls() {
  const rows = await ProductModel.find({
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
  const now = new Date();
  const activeUntil = new Date(now.getTime() + ACTIVE_DAYS * DAY_MS);
  const summary = [];

  for (let sellerIndex = 0; sellerIndex < SELLERS.length; sellerIndex += 1) {
    const spec = SELLERS[sellerIndex];
    const imageUrl = localImages[sellerIndex % localImages.length];

    const seller = await UserModel.findOneAndUpdate(
      { email: spec.email },
      {
        $set: {
          email: spec.email,
          passwordHash,
          userName: spec.userName,
          userFullName: spec.userFullName,
          userAvatarUrl: imageUrl,
          isEmailVerified: true,
          isActiveUser: true,
          isUserDataConfirmed: true,
          userRole: "user",
          userRegionCode: REGION,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const campaign = await SellerPersonalCategoryCampaignModel.findOneAndUpdate(
      {
        sellerId: seller._id,
        labelRu: spec.labelRu,
        status: SELLER_PERSONAL_CATEGORY_STATUS_ACTIVE,
      },
      {
        $set: {
          sellerId: seller._id,
          status: SELLER_PERSONAL_CATEGORY_STATUS_ACTIVE,
          labelRu: spec.labelRu,
          imageUrl,
          tariffCode: "30d",
          regionCode: REGION,
          durationHours: ACTIVE_DAYS * 24,
          amountPoints: 0,
          activatedAt: now,
          activeUntil,
          pointsChargedAt: now,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const personalCategory = await SellerPersonalCategoryModel.findOneAndUpdate(
      { sellerId: seller._id },
      {
        $set: {
          sellerId: seller._id,
          labelRu: spec.labelRu,
          imageUrl,
          regionCode: REGION,
          activeUntil,
          activeCampaignId: campaign._id,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    campaign.personalCategoryId = personalCategory._id;
    await campaign.save();

    const productIds = [];
    for (let i = 1; i <= PRODUCTS_PER_SELLER; i += 1) {
      const productName = `ПК полка · ${spec.labelRu} · товар ${String(i).padStart(2, "0")}`;
      const productDescription = `Демо-товар полки «${spec.labelRu}» (${i}/${PRODUCTS_PER_SELLER}).`;
      const productPrice = 790 + sellerIndex * 500 + i * 310;
      const productImage = localImages[(sellerIndex * 3 + i) % localImages.length];

      const doc = await ProductModel.findOneAndUpdate(
        { productSeller: seller._id, productName },
        {
          $set: {
            productName,
            productDescription,
            productSearchBlob: buildProductSearchBlobFromFields({
              productName,
              productDescription,
              productCategory: spec.category,
            }),
            productImageUrls: [productImage],
            productPrice,
            productOldPrice: productPrice + 1500,
            productCategory: spec.category,
            productModerationStatus: PRODUCT_MODERATION_APPROVED,
            productIsAvailable: true,
            productStockQuantity: 40,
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
            sellerPersonalCategoryId: personalCategory._id,
            averageRating: 4.2 + ((sellerIndex + i) % 6) * 0.1,
            reviewCount: 3 + i,
            uniqueViewerCount: 20 + i * 5,
            soldQuantity: i,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      productIds.push(String(doc._id));
    }

    summary.push({
      sellerId: String(seller._id),
      userName: spec.userName,
      labelRu: spec.labelRu,
      personalCategoryId: String(personalCategory._id),
      products: productIds.length,
    });
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        region: REGION,
        password: SEED_PASSWORD,
        shelves: summary,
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
