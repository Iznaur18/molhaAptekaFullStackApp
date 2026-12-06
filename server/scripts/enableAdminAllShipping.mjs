/**
 * Dev: включить у admin-продавца все виды доставки для теста чекаута.
 *   node scripts/enableAdminAllShipping.mjs
 *   node scripts/enableAdminAllShipping.mjs admin0n5vnx
 */
import "dotenv/config";
import mongoose from "mongoose";

import {
  ORDER_PAYMENT_METHODS,
  PRODUCT_DELIVERY_CARRIER_SELLER,
} from "@molha/api-contract";

import { ProductModel, UserModel } from "../models/index.js";
import { sealCdekSecret } from "../services/shipping/cdek/cdekCredentialsCrypto.js";
import { sealYandexDeliveryToken } from "../services/shipping/yandex/yandexDeliveryCredentialsCrypto.js";
import { isCdekOfferedBySeller } from "../services/shipping/cdek/cdekSellerCredentials.js";
import { isYandexDeliveryOfferedBySeller } from "../services/shipping/yandex/yandexDeliverySellerCredentials.js";
import { readYandexExpressState } from "../services/shipping/yandex/yandexExpress.js";

const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error("MONGO_URI не задан");
  process.exit(1);
}

const loginHint = String(process.argv[2] ?? "").trim();

await mongoose.connect(mongoUri);

const userFilter = loginHint
  ? {
      $or: [{ userName: loginHint }, { email: loginHint.toLowerCase() }],
    }
  : {
      $or: [{ userName: /^admin/i }, { email: /^admin/i }, { userRole: "admin" }],
    };

const sellers = await UserModel.find(userFilter)
  .select(
    "userName email userRole userPhoneNumber sellerFulfillmentDefaults cdekIntegration yandexDeliveryIntegration sellerPaymentMethods",
  )
  .lean();

if (sellers.length === 0) {
  console.error("Продавец не найден", loginHint || "(admin*)");
  process.exit(1);
}

const pickupFallback = {
  id: "dev-pickup-1",
  label: "Склад",
  address: "г Москва, ул E2E, д 1",
  lat: 55.7558,
  lon: 37.6173,
  isDefault: true,
};

for (const seller of sellers) {
  const phone = String(seller.userPhoneNumber ?? "").trim() || "+79990001122";
  const existingPickups = Array.isArray(
    seller.sellerFulfillmentDefaults?.pickupLocations,
  )
    ? seller.sellerFulfillmentDefaults.pickupLocations
    : [];
  const hasGeoPickup = existingPickups.some(
    (row) => Number.isFinite(row?.lat) && Number.isFinite(row?.lon),
  );
  const pickupLocations = hasGeoPickup ? existingPickups : [pickupFallback];

  await UserModel.updateOne(
    { _id: seller._id },
    {
      $set: {
        sellerPaymentMethods: [...ORDER_PAYMENT_METHODS],
        "sellerFulfillmentDefaults.pickupEnabled": true,
        "sellerFulfillmentDefaults.deliveryCarrier": PRODUCT_DELIVERY_CARRIER_SELLER,
        "sellerFulfillmentDefaults.deliveryOutsideRegionEnabled": true,
        "sellerFulfillmentDefaults.pickupLocations": pickupLocations,
        "sellerFulfillmentDefaults.updatedAt": new Date(),
        "cdekIntegration.account": "dev-cdek-account",
        "cdekIntegration.secureSealed": sealCdekSecret("dev-cdek-secure"),
        "cdekIntegration.environment": "test",
        "cdekIntegration.enabled": true,
        "cdekIntegration.validatedAt": new Date(),
        "cdekIntegration.lastError": "",
        "yandexDeliveryIntegration.tokenSealed": sealYandexDeliveryToken(
          "dev-yandex-delivery-token",
        ),
        "yandexDeliveryIntegration.tokenTail": "devtokn",
        "yandexDeliveryIntegration.environment": "test",
        "yandexDeliveryIntegration.enabled": true,
        "yandexDeliveryIntegration.validatedAt": new Date(),
        "yandexDeliveryIntegration.lastError": "",
        "yandexDeliveryIntegration.dropoffStation": {
          id: "dev-dropoff-1",
          name: "ПВЗ E2E",
          address: "г Москва, ул E2E, д 1",
          geoId: 213,
        },
        "yandexDeliveryIntegration.express.enabled": true,
        "yandexDeliveryIntegration.express.phone": phone,
      },
    },
  );

  const products = await ProductModel.updateMany(
    { productSeller: seller._id },
    {
      $set: {
        productDeliveryEnabled: true,
        productDeliveryCarrier: PRODUCT_DELIVERY_CARRIER_SELLER,
        productPickupEnabled: true,
      },
    },
  );

  const updated = await UserModel.findById(seller._id)
    .select(
      "userName cdekIntegration yandexDeliveryIntegration sellerFulfillmentDefaults sellerPaymentMethods",
    )
    .lean();

  console.log(
    JSON.stringify(
      {
        userName: updated?.userName,
        productsTouched: products.modifiedCount,
        cdek: isCdekOfferedBySeller(updated?.cdekIntegration),
        yandex: isYandexDeliveryOfferedBySeller(updated?.yandexDeliveryIntegration),
        express: readYandexExpressState(updated).ready,
        sellerDelivery:
          updated?.sellerFulfillmentDefaults?.deliveryCarrier ===
          PRODUCT_DELIVERY_CARRIER_SELLER,
        paymentMethods: updated?.sellerPaymentMethods,
      },
      null,
      2,
    ),
  );
}

await mongoose.disconnect();
console.log("ok");
