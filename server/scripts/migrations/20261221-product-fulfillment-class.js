import {
  PRODUCT_FULFILLMENT_CLASS_DIGITAL,
  PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
} from "@molha/api-contract";

import { ProductModel } from "../../models/index.js";

/**
 * Аддитивное поле класса исполнения. Исторические заказы не трогает.
 * Physical по категории не проставляет.
 */
export const up = async () => {
  await ProductModel.updateMany(
    {
      $or: [
        { productFulfillmentClass: { $exists: false } },
        { productFulfillmentClass: null },
        { productFulfillmentClass: "" },
      ],
      productCategory: { $in: ["digital"] },
    },
    {
      $set: {
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_DIGITAL,
        productFulfillmentClassSource: "server_digital",
        productFulfillmentClassConfirmedAt: new Date(),
      },
    },
  );

  await ProductModel.updateMany(
    {
      $or: [
        { productFulfillmentClass: { $exists: false } },
        { productFulfillmentClass: null },
        { productFulfillmentClass: "" },
      ],
    },
    {
      $set: {
        productFulfillmentClass: PRODUCT_FULFILLMENT_CLASS_UNKNOWN,
        productFulfillmentClassSource: null,
        productFulfillmentClassConfirmedAt: null,
        productFulfillmentClassConfirmedBy: null,
      },
    },
  );

  await ProductModel.createIndexes();
};
