import mongoose from "mongoose";
import GroupBuy from "../../models/GroupBuyModel.js";

import {
  ORDER_STATUS_CONFIRMED,
  ORDER_STATUS_DELIVERED,
  ORDER_STATUS_PENDING,
  ORDER_STATUS_SHIPPED,
} from "../../constants/orderConstants.js";
import {
  PRODUCT_STOCK_INSUFFICIENT_MESSAGE,
  PRODUCT_STOCK_PATCH_BELOW_RESERVED_MESSAGE,
  PRODUCT_STOCK_PATCH_INVALID_MESSAGE,
  PRODUCT_STOCK_QUANTITY_MAX,
  PRODUCT_STOCK_QUANTITY_MIN,
  PRODUCT_STOCK_REQUIRED_WHEN_AVAILABLE_MESSAGE,
} from "../../constants/productStockConstants.js";
import { PRODUCT_MODERATION_APPROVED } from "../../constants/productModerationConstants.js";
import { ORDER_STOCK_RESERVING_STATUSES } from "../../constants/orderConstants.js";
import { OrderModel, ProductModel, RaffleModel } from "../../models/index.js";
import { RAFFLE_STATUS_COMPLETED } from "../../constants/raffleConstants.js";
import { recalculateRaffleSalesProgress } from "../raffle/raffleHelpers.js";

/**
 * Раньше здесь был список из трёх статусов, и появление ступеней сборки его
 * молча обошло: после «Принят» позиция переставала держать остаток, и тот же
 * товар можно было продать второй раз.
 */
export const STOCK_RESERVATION_ITEM_STATUSES = ORDER_STOCK_RESERVING_STATUSES;

/** В каталоге: есть сток или временно «нет в наличии» (серая карточка). */
export const CATALOG_STOCK_OR_OUT_OF_STOCK_VISIBLE_MATCH = {
  $or: [{ productOutOfStock: true }, { productStockQuantity: { $gt: 0 } }],
};

/** @param {{ productOutOfStock?: boolean | null; productStockQuantity?: number | null } | null | undefined} product */
export const isProductTemporarilyOutOfStock = (product) =>
  product?.productOutOfStock === true;

/** @param {{ productOutOfStock?: boolean | null; productStockQuantity?: number | null } | null | undefined} product */
export const isProductCatalogStockVisible = (product) =>
  isProductTemporarilyOutOfStock(product) || Number(product?.productStockQuantity) > 0;

/**
 * @param {unknown} raw
 * @returns {number | null}
 */
export const parseProductStockQuantityInput = (raw) => {
  if (raw === undefined || raw === null || raw === "") {
    return null;
  }
  const value = Math.floor(Number(raw));
  if (!Number.isFinite(value)) {
    return null;
  }
  return value;
};

/**
 * @param {boolean} listedInCatalog
 * @param {unknown} rawStock
 */
export const resolveProductStockQuantityForWrite = (listedInCatalog, rawStock) => {
  if (!listedInCatalog) {
    return 0;
  }
  const parsed = parseProductStockQuantityInput(rawStock);
  if (
    parsed == null ||
    parsed < PRODUCT_STOCK_QUANTITY_MIN ||
    parsed > PRODUCT_STOCK_QUANTITY_MAX
  ) {
    throw new Error(PRODUCT_STOCK_REQUIRED_WHEN_AVAILABLE_MESSAGE);
  }
  return parsed;
};

/**
 * @param {string[]} productIds
 * @param {import('mongoose').ClientSession | null} [session]
 * @returns {Promise<Record<string, number>>}
 */
export const getReservedQuantityByProductIds = async (productIds, session = null) => {
  const ids = [
    ...new Set(
      productIds.map((id) => String(id)).filter((id) => mongoose.isValidObjectId(id)),
    ),
  ];
  if (ids.length === 0) {
    return {};
  }

  const objectIds = ids.map((id) => new mongoose.Types.ObjectId(id));
  const aggregation = OrderModel.aggregate([
    // Предварительный $match ДО $unwind — обязателен. Оптимизатор не умеет
    // переносить $match через $unwind по разворачиваемому полю, поэтому без
    // этой стадии пайплайн шёл COLLSCAN'ом по всей коллекции заказов на
    // каждой странице каталога и на каждом создании заказа.
    // Индекс: items_productId_created.
    { $match: { "items.productId": { $in: objectIds } } },
    { $unwind: "$items" },
    {
      $match: {
        "items.productId": { $in: objectIds },
        // Отменённая по «Не вручён» позиция держит остаток, пока посылка
        // не вернулась к продавцу.
        $or: [
          { "items.status": { $in: STOCK_RESERVATION_ITEM_STATUSES } },
          { "items.awaitingCarrierReturn": true },
        ],
      },
    },
    {
      $group: {
        _id: "$items.productId",
        reservedQuantity: { $sum: "$items.quantity" },
      },
    },
  ]);
  if (session) {
    aggregation.session(session);
  }
  const rows = await aggregation;

  return Object.fromEntries(
    rows.map((row) => [String(row._id), Number(row.reservedQuantity) || 0]),
  );
};

/**
 * @param {{ _id?: unknown; productStockQuantity?: unknown }} product
 * @param {Record<string, number>} reservedByProductId
 */
export const getProductAvailablePurchaseQuantity = (product, reservedByProductId) => {
  const stock = Math.max(0, Math.floor(Number(product.productStockQuantity) || 0));
  const reserved = reservedByProductId[String(product._id)] ?? 0;
  return Math.max(0, stock - reserved);
};

/**
 * @param {string} productId
 */
export const getMinimumAllowedProductStockQuantity = async (productId) => {
  const reservedById = await getReservedQuantityByProductIds([productId]);
  return reservedById[String(productId)] ?? 0;
};

/**
 * @param {string} productId
 * @param {number} nextStock
 */
export const assertProductStockPatchAllowed = async (productId, nextStock) => {
  const parsed = Math.floor(Number(nextStock));
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > PRODUCT_STOCK_QUANTITY_MAX) {
    throw new Error(PRODUCT_STOCK_PATCH_INVALID_MESSAGE);
  }
  const minAllowed = await getMinimumAllowedProductStockQuantity(productId);
  if (parsed < minAllowed) {
    throw new Error(PRODUCT_STOCK_PATCH_BELOW_RESERVED_MESSAGE);
  }
  return parsed;
};

/**
 * @param {Array<{ productId: string; quantity: number }>} items
 * @param {string} buyerUserId
 * @param {import('mongoose').ClientSession | null} [session]
 */
export const assertOrderItemsWithinAvailableStock = async (
  items,
  buyerUserId,
  session = null,
) => {
  const productIds = [...new Set(items.map((item) => String(item.productId)))];
  const productsQuery = ProductModel.find({
    _id: { $in: productIds },
    productModerationStatus: PRODUCT_MODERATION_APPROVED,
    productIsAvailable: { $ne: false },
    productOutOfStock: { $ne: true },
    productStockQuantity: { $gt: 0 },
  }).select("_id productStockQuantity productSeller");
  if (session) {
    productsQuery.session(session);
  }
  const products = await productsQuery.lean();

  if (products.length !== productIds.length) {
    throw new Error("Один или несколько товаров не найдены или недоступны");
  }

  for (const product of products) {
    if (String(product.productSeller) === String(buyerUserId)) {
      throw new Error("Нельзя купить свой товар");
    }
  }

  const reservedById = await getReservedQuantityByProductIds(productIds, session);
  const requestedById = items.reduce((acc, item) => {
    const id = String(item.productId);
    acc[id] = (acc[id] ?? 0) + item.quantity;
    return acc;
  }, {});

  for (const product of products) {
    const id = String(product._id);
    const available = getProductAvailablePurchaseQuantity(product, reservedById);
    const requested = requestedById[id] ?? 0;
    if (requested > available) {
      throw new Error(PRODUCT_STOCK_INSUFFICIENT_MESSAGE);
    }
  }
};

/**
 * Авторитетная проверка остатка ВНУТРИ транзакции создания заказа.
 *
 * Инкремент `stockReserveGuardTick` на документах товаров — это точка сериализации:
 * две параллельные транзакции, оформляющие один и тот же товар, конфликтуют на общем
 * документе (WriteConflict). `withTransaction` ретраит проигравшую транзакцию, и её
 * повторная проверка `assertOrderItemsWithinAvailableStock` уже видит зафиксированный
 * конкурентный заказ в reserved → корректно падает при оверселле последней единицы.
 *
 * Без активной сессии (dev без replica set) деградирует до обычной проверки.
 *
 * @param {Array<{ productId: string; quantity: number }>} items
 * @param {string} buyerUserId
 * @param {import('mongoose').ClientSession | null} [session]
 */
export const guardOrderItemsStockInTransaction = async (
  items,
  buyerUserId,
  session = null,
) => {
  if (session) {
    const productObjectIds = [...new Set(items.map((item) => String(item.productId)))]
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (productObjectIds.length > 0) {
      await ProductModel.updateMany(
        { _id: { $in: productObjectIds } },
        { $inc: { stockReserveGuardTick: 1 } },
        { session },
      );
    }
  }

  await assertOrderItemsWithinAvailableStock(items, buyerUserId, session);
};

/**
 * @param {import('mongoose').Types.ObjectId | string} productId
 */
export const clearProductRaffleParticipation = async (productId) => {
  const product = await ProductModel.findById(productId).select(
    "activeRaffleId raffleParticipationEnabledAt",
  );
  if (!product?.raffleParticipationEnabledAt) {
    return;
  }
  const previousRaffleId = product.activeRaffleId;

  if (previousRaffleId) {
    await recalculateRaffleSalesProgress(previousRaffleId);
    const raffleAfter = await RaffleModel.findById(previousRaffleId)
      .select("status")
      .lean();
    if (raffleAfter?.status === RAFFLE_STATUS_COMPLETED) {
      return;
    }
  }

  product.activeRaffleId = null;
  product.raffleParticipationEnabledAt = null;
  await product.save();
};

/**
 * @param {import('mongoose').Types.ObjectId | string} productId
 */
export const syncProductCatalogAfterStockChange = async (productId) => {
  const product = await ProductModel.findById(productId)
    .select("productStockQuantity productModerationStatus productIsAvailable")
    .lean();
  if (!product) {
    return;
  }

  const stock = Math.max(0, Math.floor(Number(product.productStockQuantity) || 0));
  if (stock > 0) {
    return;
  }

  await ProductModel.updateOne(
    { _id: productId },
    { $set: { productStockQuantity: 0, productIsAvailable: false } },
  );
  await clearProductRaffleParticipation(productId);
};

/**
 * @param {import('mongoose').Types.ObjectId | string} productId
 * @param {number} quantity
 * @param {import('mongoose').ClientSession | null} [session]
 */
export const decrementProductStockOnItemConfirmed = async (
  productId,
  quantity,
  session = null,
) => {
  const qty = Math.max(0, Math.floor(Number(quantity)) || 0);
  if (qty === 0) {
    return;
  }

  const updateOptions = { returnDocument: "after", ...(session ? { session } : {}) };
  const updated = await ProductModel.findByIdAndUpdate(
    productId,
    { $inc: { productStockQuantity: -qty } },
    updateOptions,
  ).select("productStockQuantity");

  if (!updated) {
    return;
  }

  if ((Number(updated.productStockQuantity) || 0) < 0) {
    await ProductModel.updateOne(
      { _id: productId },
      { $set: { productStockQuantity: 0 } },
      session ? { session } : {},
    );
  }

  if (!session) {
    await syncProductCatalogAfterStockChange(productId);
  }
};

/**
 * @param {import('mongoose').Types.ObjectId | string} productId
 * @param {number} quantity
 * @param {string} previousItemStatus
 */
export const restoreProductStockOnItemCancelled = async (
  productId,
  quantity,
  previousItemStatus,
  session = null,
) => {
  const qty = Math.max(0, Math.floor(Number(quantity)) || 0);
  if (qty === 0) {
    return;
  }

  if (previousItemStatus === ORDER_STATUS_CONFIRMED) {
    await ProductModel.findByIdAndUpdate(
      productId,
      { $inc: { productStockQuantity: qty } },
      session ? { session } : {},
    );
  }
};

/**
 * @param {Record<string, unknown>[]} products
 */
export const attachProductAvailablePurchaseQuantity = async (products) => {
  if (!Array.isArray(products) || products.length === 0) {
    return products;
  }

  const ids = products.map((product) => String(product._id));
  const [reservedById, activeGroupIds] = await Promise.all([
    getReservedQuantityByProductIds(ids),
    GroupBuy.distinct("productId", {
      productId: { $in: ids },
      active: true,
      phase: { $in: ["collect", "confirm"] },
      deadline: { $gt: new Date() },
    }),
  ]);
  const activeGroups = new Set(activeGroupIds);

  return products.map((product) => ({
    ...product,
    productGroupBuyActive: activeGroups.has(String(product._id)),
    productAvailableQuantity: getProductAvailablePurchaseQuantity(
      product,
      reservedById,
    ),
  }));
};
