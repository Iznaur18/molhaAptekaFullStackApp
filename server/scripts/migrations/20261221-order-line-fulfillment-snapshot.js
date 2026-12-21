import { OrderModel } from "../../models/index.js";

/**
 * Поля снимка аддитивные. Старые заказы не заполняются текущей категорией.
 */
export const up = async () => {
  await OrderModel.createIndexes();
};
