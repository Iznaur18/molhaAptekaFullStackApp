import { ProductModel } from "../../models/index.js";

/**
 * Аддитивное поле отпечатка подтверждения класса. Physical не проставляет
 * и исторические заказы не трогает.
 */
export const up = async () => {
  await ProductModel.updateMany(
    {
      $or: [
        { productFulfillmentClassConfirmedHash: { $exists: false } },
        { productFulfillmentClassConfirmedHash: null },
      ],
    },
    { $set: { productFulfillmentClassConfirmedHash: "" } },
  );
  await ProductModel.createIndexes();
};
