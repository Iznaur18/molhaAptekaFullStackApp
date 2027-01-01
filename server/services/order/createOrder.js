import mongoose from "mongoose";

import {
  ORDER_FULFILLMENT_PICKUP,
  PRODUCT_DELIVERY_NOT_ENABLED_FOR_ITEMS_MESSAGE,
  CATEGORY_DEAL_TYPE_NOT_PURCHASABLE_MESSAGE,
  CATEGORY_DEAL_TYPES_WITHOUT_CART,
  PRODUCT_PICKUP_MISSING_FOR_ORDER_MESSAGE,
  PRODUCT_PICKUP_NOT_ENABLED_FOR_ITEMS_MESSAGE,
  PRODUCT_POINTS_SALE_MIXED_ORDER_MESSAGE,
  PRODUCT_POINTS_SALE_OFFER_FORBIDDEN_MESSAGE,
  PRODUCT_POINTS_SALE_PREPAID_FORBIDDEN_MESSAGE,
  buildPointsPerBuyerLimitExceededMessage,
  isProductPointsSaleActive,
  normalizeProductPointsPerBuyerLimit,
  normalizeProductPointsPrice,
} from "@molha/api-contract";
import {
  PRODUCT_DELIVERY_CARRIER_GITORG,
  SHIPPING_PROVIDER_CDEK,
  SHIPPING_PROVIDER_YANDEX_DELIVERY,
  SHIPPING_PROVIDER_YANDEX_EXPRESS,
  SHIPPING_SERVICE_COURIER,
  SHIPPING_SERVICE_PICKUP_POINT,
  YANDEX_DELIVERY_CARD_ONLY_MESSAGE,
  SELLER_PAYMENT_METHOD_NOT_ACCEPTED_MESSAGE,
  buildShippingBuyerRegionBlockMessage,
  isPaymentMethodAcceptedBySeller,
  resolveShippingBuyerRegionBlock,
  resolveProductDeliveryCarrier,
} from "@molha/api-contract";

import { SHIPPING_CARRIER_DISABLED_MESSAGE } from "../../constants/loboConstants.js";
import { isCarrierAvailable } from "../shipping/shippingCarrierSettings.js";

import { resolveEffectiveProductFulfillmentClass } from "../product/productFulfillmentClass.js";
import { buildOrderLineFulfillmentSnapshot } from "./buildOrderLineFulfillmentSnapshot.js";
import { assertCreateOrderSingleSeller } from "./assertCreateOrderSingleSeller.js";
import { buildStoredShipments } from "./orderShipments.js";
import { resolveOrderFulfillmentSplit } from "./resolveOrderFulfillmentSplit.js";
import { resolveDeliveryFeesBySeller } from "../courier/courierDeliveryFee.js";
import { resolveOrderDeliveryGeo } from "./resolveOrderDeliveryGeo.js";
import { findSellerDeliveryRegionBlock } from "./sellerDeliveryRegionGuard.js";
import { resolveCdekOrderShipment } from "../shipping/cdek/resolveCdekOrderShipment.js";
import { resolveYandexDeliveryOrderShipment } from "../shipping/yandex/yandexDeliveryShipment.js";
import { resolveYandexExpressOrderShipment } from "../shipping/yandex/yandexExpress.js";
import {
  buildGoodsTotalBySeller,
  prepareSellerDeliveryBySeller,
  resolveSellerDeliveryFeesBySeller,
} from "./sellerDeliveryFee.js";
import {
  COURIER_DELIVERY_CASH_FORBIDDEN_MESSAGE,
  ORDER_PAYMENT_METHOD_CARD_ON_DELIVERY,
  ORDER_PAYMENT_METHOD_CARD_PREPAID,
  ORDER_PAYMENT_METHOD_CASH_ON_DELIVERY,
  ORDER_STATUS_CANCELLED,
  ORDER_STATUS_RETURNED,
  SELLER_PAYOUT_REQUISITES_REQUIRED_MESSAGE,
} from "../../constants/orderConstants.js";
import { ADDRESS_LINE_MAX_LENGTH } from "../../constants/dadataConstants.js";
import { USER_BLOCK_CART_ORDER_MESSAGE } from "../../constants/userBlockConstants.js";
import { PRODUCT_MODERATION_APPROVED } from "../../constants/productModerationConstants.js";
import { groupCheckout } from "../product/groupBuy.js";
import { AppError } from "../../errors/AppError.js";
import { YOOKASSA_NOT_CONFIGURED_MESSAGE } from "../../constants/yookassaConstants.js";
import {
  areAllSellersPlatformOwned,
  isOrderPrepaymentAvailable,
  ORDER_PREPAYMENT_FOREIGN_SELLER_MESSAGE,
} from "../payments/orderPrepayment.js";
import {
  CartModel,
  OrderModel,
  ProductModel,
  ProductPriceOfferModel,
  UserModel,
} from "../../models/index.js";
import { checkUserEmailVerified } from "../auth/assertEmailVerified.js";
import { normalizeProductLoyaltyPointsPerUnit } from "../loyalty/loyaltyPointsSeller.js";
import { runInTransaction, withMongoSession } from "../../utils/mongoTransaction.js";
import {
  buildOrderLineLoyaltySnapshot,
  reserveLoyaltyPointsForNewOrder,
} from "./orderLoyaltyPoints.js";
import {
  buildOrderLinePointsSnapshot,
  holdPointsForNewOrder,
} from "./orderPointsPayment.js";
import {
  finalizeOffersAfterOrderConfirmed,
  resolveAcceptedOfferForOrder,
} from "../product/productPriceOfferHelpers.js";
import {
  assertOrderItemsWithinAvailableStock,
  guardOrderItemsStockInTransaction,
} from "../product/productStock.js";
import {
  resolveProductUnitPriceWithPromo,
  resolveBuyNFreeLineTotal,
  isProductBuyNFreeActive,
  pickMostExpensiveProductIdBySeller,
} from "@izibuy/shared-lib";
import { resolveSelectedProductPickupLocation } from "../product/productPickupLocations.js";

import { buildOrderStatusFromItems } from "./orderStatus.js";
import { formatLogError, logServerEvent } from "../../utils/logServerEvent.js";
import { notifySellersAboutNewOrder } from "./notifySellersAboutNewOrder.js";
import { logMoneyEvent, logMoneyFailure } from "../loyalty/logMoneyEvent.js";
import {
  resolveAffiliateReferrerUserId,
  resolveOrderLineAffiliateAttribution,
} from "../affiliate/resolveAffiliateAttribution.js";
import {
  collectOrderedProductIdsWithPromo,
  consumeProductPromoActivationsForUser,
  listAppliedProductPromosForUser,
} from "../product/productPromoCode.js";
import { claimBuyNFreeRedemption } from "../product/productBuyNFreeProgress.js";
import { LUCKY_BOX_ORDER_PROMO_CODE } from "../../constants/sellerLuckyBoxConstants.js";
import { FORTUNE_WHEEL_ORDER_PROMO_CODE } from "../../constants/sellerFortuneWheelConstants.js";
import {
  listActiveLuckyBoxWinsForUser,
  markLuckyBoxWinsExpired,
  markLuckyBoxWinsUsed,
} from "../seller-lucky-box/sellerLuckyBox.js";
import {
  listActiveFortuneWheelWinsForUser,
  markFortuneWheelWinsExpired,
  markFortuneWheelWinsUsed,
} from "../seller-fortune-wheel/sellerFortuneWheel.js";
import { isPrizeProductPurchasable } from "../seller-game-prize/sellerGamePrizeProduct.js";
import { getSellerIdsBlockingBuyer } from "../user/userBlockHelpers.js";
import { isUserSellerClosedNow } from "@molha/api-contract";
import { USER_SELLER_CLOSED_ORDER_MESSAGE } from "../../constants/userBusinessHoursConstants.js";

const calculateTotalAmount = (items) =>
  items.reduce(
    (sum, item) =>
      sum +
      resolveBuyNFreeLineTotal({
        unitPrice: item.unitPriceAtOrder ?? 0,
        quantity: item.quantity,
        freeUnits: item.buyNFreeUnitsAtOrder ?? 0,
      }),
    0,
  );

/**
 * @param {Array<{ productId: unknown; quantity: number }>} items
 * @param {Record<string, {
 *   price: number;
 *   name: string;
 *   loyaltyPointsPerUnit: number;
 *   sellerId: string;
 *   pickupAddress: string;
 *   deliveryEnabled: boolean;
 *   affiliateEnabled: boolean;
 *   affiliatePercent: number;
 *   buyNFreeEnabled?: boolean;
 *   buyNFreeThreshold?: number | null;
 * }>} productById
 * @param {{ referrerUserId: string | null; buyerUserId: string }} affiliateCtx
 * @param {Record<string, { code: string; discountPercent: number }>} promoByProductId
 * @param {Record<string, number>} freeUnitsByProductId
 */
const buildItemsWithPriceSnapshot = (
  items,
  productById,
  affiliateCtx,
  promoByProductId = {},
  freeUnitsByProductId = {},
  pickupByProductId = null,
) => {
  /**
   * Бесплатные единицы — РАСХОДУЕМЫЙ бюджет на товар, а не флаг на строку.
   * Раньше каждая строка читала мапу заново, и заказ с двумя строками одного
   * productId получал две бесплатные единицы на один claim (totalAmount = 0).
   * @type {Record<string, number>}
   */
  const freeUnitsBudget = { ...freeUnitsByProductId };

  return items.map((item) => {
    const productKey = String(item.productId);
    const snapshot = productById[productKey];
    if (snapshot.pointsSaleActive === true) {
      return buildPointsSaleLineSnapshot(item, snapshot, pickupByProductId);
    }
    const promo = promoByProductId[productKey] ?? null;
    const unitPrice = resolveProductUnitPriceWithPromo({
      productPrice: snapshot.price,
      productWholesaleEnabled: snapshot.wholesaleEnabled === true,
      productWholesaleMinQty: snapshot.wholesaleMinQty,
      productWholesalePrice: snapshot.wholesalePrice,
      quantity: item.quantity,
      promoDiscountPercent: promo?.discountPercent ?? null,
    });
    const availableFreeUnits = Math.max(
      0,
      Math.floor(Number(freeUnitsBudget[productKey] ?? 0) || 0),
    );
    // Бюджет сам ограничивает итог («N+1» кладёт 1, приз из игры ещё 1) —
    // дополнительный потолок на строку не нужен, иначе приз сгорит впустую
    // при заказе нескольких штук того же товара.
    const freeUnits = Math.min(availableFreeUnits, item.quantity);
    freeUnitsBudget[productKey] = availableFreeUnits - freeUnits;
    const paidQuantity = Math.max(0, item.quantity - freeUnits);
    const loyalty = buildOrderLineLoyaltySnapshot({
      loyaltyPointsPerUnit: snapshot.loyaltyPointsPerUnit,
      quantity: paidQuantity,
    });
    const affiliate = resolveOrderLineAffiliateAttribution({
      referrerUserId: affiliateCtx.referrerUserId,
      buyerUserId: affiliateCtx.buyerUserId,
      sellerUserId: snapshot.sellerId,
      affiliateEnabled: snapshot.affiliateEnabled === true,
      affiliatePercent: snapshot.affiliatePercent,
      affiliatePayoutMode: snapshot.affiliatePayoutMode,
    });
    const pickup = pickupByProductId?.[productKey] ?? null;

    return {
      productId: item.productId,
      quantity: item.quantity,
      unitPriceAtOrder: unitPrice,
      buyNFreeUnitsAtOrder: freeUnits,
      buyNFreeProgressApplied: false,
      buyNFreeProgressAction: null,
      buyNFreeProgressCountBefore: 0,
      productNameAtOrder: snapshot.name,
      sellerIdAtOrder: snapshot.sellerId ?? null,
      ...buildOrderLineFulfillmentSnapshot(snapshot),
      promoCodeAtOrder: promo?.code ?? null,
      promoDiscountPercentAtOrder: promo?.discountPercent ?? null,
      pickupLocationIdAtOrder: pickup?.id ?? null,
      pickupAddressAtOrder: pickup?.address ?? null,
      pickupLatAtOrder: pickup?.lat ?? null,
      pickupLonAtOrder: pickup?.lon ?? null,
      ...loyalty,
      ...affiliate,
      ...buildOrderLinePointsSnapshot({ pointsPrice: null, quantity: item.quantity }),
    };
  });
};

/**
 * Позиция товара за баллы: рублей за товар нет, а вместе с ними нет и всего,
 * что от рублей считается — скидок, промокодов, опта, «N+1», кешбэка и
 * партнёрки (решение пользователя 21.10.2026: «ничего не может быть включено»).
 * Поля на товаре и так выключены при включении продажи за баллы, здесь —
 * вторая стена на случай товара, правленного в обход управления.
 *
 * @param {{ productId: unknown; quantity: number }} item
 * @param {Record<string, any>} snapshot
 * @param {Record<string, { id: string; address: string; lat: number | null; lon: number | null }> | null} pickupByProductId
 */
const buildPointsSaleLineSnapshot = (item, snapshot, pickupByProductId) => {
  const pickup = pickupByProductId?.[String(item.productId)] ?? null;
  return {
    productId: item.productId,
    quantity: item.quantity,
    unitPriceAtOrder: 0,
    buyNFreeUnitsAtOrder: 0,
    buyNFreeProgressApplied: false,
    buyNFreeProgressAction: null,
    buyNFreeProgressCountBefore: 0,
    productNameAtOrder: snapshot.name,
    sellerIdAtOrder: snapshot.sellerId ?? null,
    ...buildOrderLineFulfillmentSnapshot(snapshot),
    promoCodeAtOrder: null,
    promoDiscountPercentAtOrder: null,
    pickupLocationIdAtOrder: pickup?.id ?? null,
    pickupAddressAtOrder: pickup?.address ?? null,
    pickupLatAtOrder: pickup?.lat ?? null,
    pickupLonAtOrder: pickup?.lon ?? null,
    ...buildOrderLineLoyaltySnapshot({ loyaltyPointsPerUnit: 0, quantity: 0 }),
    affiliateReferrerUserId: null,
    affiliateStatus: "none",
    ...buildOrderLinePointsSnapshot({
      pointsPrice: snapshot.pointsPrice,
      quantity: item.quantity,
    }),
  };
};

/**
 * Авто, недвижимость и услуги не оформляются заказом.
 *
 * Отдельная проверка до общей выборки, а не ещё одно условие в ней: иначе
 * покупатель увидел бы «товары не найдены или недоступны» и не понял, что
 * делать дальше.
 *
 * @param {string[]} productIds
 */
export const assertProductsPurchasableViaCart = async (productIds) => {
  const blocked = await ProductModel.exists({
    _id: { $in: productIds },
    productDealType: { $in: CATEGORY_DEAL_TYPES_WITHOUT_CART },
  });
  if (blocked) {
    throw new AppError(400, CATEGORY_DEAL_TYPE_NOT_PURCHASABLE_MESSAGE);
  }
};

/**
 * Продаётся ли товар за баллы и на каких условиях — снимком на момент заказа.
 *
 * @param {Record<string, unknown>} product
 */
const buildPointsSaleSnapshot = (product) => {
  const active = isProductPointsSaleActive(product);
  return {
    pointsSaleActive: active,
    pointsPrice: active
      ? normalizeProductPointsPrice(product.productPointsPrice)
      : null,
    pointsPerBuyerLimit: normalizeProductPointsPerBuyerLimit(
      product.productPointsPerBuyerLimit,
    ),
  };
};

/**
 * Заказ либо целиком за баллы, либо целиком за рубли: у них разная судьба
 * денег (резерв баллов против эскроу рублей), и одна позиция не может жить
 * по двум правилам. Корзина разводит их по разным заказам сама.
 *
 * @param {Record<string, { pointsSaleActive?: boolean }>} productById
 * @returns {boolean} заказ за баллы
 */
const resolvePointsOrderMode = (productById) => {
  const rows = Object.values(productById);
  const pointsCount = rows.filter((row) => row?.pointsSaleActive === true).length;
  if (pointsCount > 0 && pointsCount < rows.length) {
    throw new AppError(400, PRODUCT_POINTS_SALE_MIXED_ORDER_MESSAGE);
  }
  return rows.length > 0 && pointsCount === rows.length;
};

/**
 * Лимит в одни руки для товаров за баллы: считаем штуки во всех заказах
 * покупателя, кроме отменённых и возвращённых, плюс текущий заказ.
 *
 * Проверка внутри транзакции заказа. От двух одновременных заказов одного
 * покупателя она не страхует полностью (снимок транзакции), но лимит —
 * защита продавца от перекупщика, а не от денег: баллы всё равно списываются
 * за каждую штуку.
 *
 * @param {{
 *   buyerId: string;
 *   items: Array<{ productId: unknown; quantity: number }>;
 *   productById: Record<string, { pointsPerBuyerLimit?: number | null }>;
 *   session: import("mongoose").ClientSession | null;
 * }} params
 */
const assertPointsPerBuyerLimit = async ({ buyerId, items, productById, session }) => {
  /** @type {Map<string, number>} */
  const requested = new Map();
  for (const item of items) {
    const id = String(item.productId);
    requested.set(
      id,
      (requested.get(id) ?? 0) + Math.floor(Number(item.quantity) || 0),
    );
  }
  const limited = [...requested.keys()].filter(
    (id) => productById[id]?.pointsPerBuyerLimit != null,
  );
  if (limited.length === 0) {
    return;
  }

  const objectIds = limited.map((id) => new mongoose.Types.ObjectId(id));
  const rows = await OrderModel.aggregate([
    {
      $match: {
        userBuyerId: new mongoose.Types.ObjectId(String(buyerId)),
        "items.productId": { $in: objectIds },
      },
    },
    { $unwind: "$items" },
    {
      $match: {
        "items.productId": { $in: objectIds },
        "items.status": { $nin: [ORDER_STATUS_CANCELLED, ORDER_STATUS_RETURNED] },
      },
    },
    { $group: { _id: "$items.productId", quantity: { $sum: "$items.quantity" } } },
  ]).session(session ?? null);

  /** @type {Map<string, number>} */
  const bought = new Map(
    rows.map((row) => [String(row._id), Number(row.quantity) || 0]),
  );
  for (const id of limited) {
    const limit = Number(productById[id].pointsPerBuyerLimit);
    if ((bought.get(id) ?? 0) + (requested.get(id) ?? 0) > limit) {
      throw new AppError(400, buildPointsPerBuyerLimitExceededMessage(limit));
    }
  }
};

/**
 * @param {string[]} productIds
 */
export const fetchAvailableProductsForOrder = async (productIds) => {
  await assertProductsPurchasableViaCart(productIds);

  const products = await ProductModel.find({
    _id: { $in: productIds },
    productModerationStatus: PRODUCT_MODERATION_APPROVED,
    productIsAvailable: { $ne: false },
    productOutOfStock: { $ne: true },
    productStockQuantity: { $gt: 0 },
  })
    .select(
      // productDeliveryCarrier обязателен: у ЛОБО оба старых флага сняты,
      // и без явного поля resolveProductDeliveryCarrier возвращал null —
      // заказ падал с «Доставка недоступна для одного из товаров».
      "_id productAuctionEnabled productPrice productName productDescription productImageUrls productPreviewVideoUrl productCharacteristics loyaltyPointsPerUnit productSeller productPickupAddress productPickupLat productPickupLon productPickupLocations productPickupEnabled productDeliveryEnabled productCourierDeliveryEnabled productDeliveryCarrier productRegionCode productWholesaleEnabled productWholesaleMinQty productWholesalePrice affiliateEnabled affiliatePercent affiliatePayoutMode productBuyNFreeEnabled productBuyNFreeThreshold productPointsSaleEnabled productPointsPrice productPointsPerBuyerLimit productFulfillmentClass productFulfillmentClassConfirmedHash productCategory productDealType productCategoryId",
    )
    .lean();

  /** @type {Record<string, object>} */
  const byId = {};
  for (const product of products) {
    const id = String(product._id);
    const name = String(product.productName ?? "").trim();
    byId[id] = {
      ...buildPointsSaleSnapshot(product),
      price: product.productPrice,
      auctionEnabled: product.productAuctionEnabled,
      name: name.length > 0 ? name : "Товар без названия",
      loyaltyPointsPerUnit: normalizeProductLoyaltyPointsPerUnit(
        product.loyaltyPointsPerUnit,
      ),
      sellerId: String(product.productSeller),
      pickupAddress: String(product.productPickupAddress ?? "").trim(),
      productPickupAddress: product.productPickupAddress,
      productPickupLat: product.productPickupLat,
      productPickupLon: product.productPickupLon,
      productPickupLocations: product.productPickupLocations,
      pickupEnabled: product.productPickupEnabled !== false,
      deliveryEnabled: product.productDeliveryEnabled === true,
      courierDeliveryEnabled: product.productCourierDeliveryEnabled === true,
      deliveryCarrier: resolveProductDeliveryCarrier(product),
      regionCode: String(product.productRegionCode ?? "").trim(),
      wholesaleEnabled: product.productWholesaleEnabled === true,
      wholesaleMinQty: product.productWholesaleMinQty ?? null,
      wholesalePrice: product.productWholesalePrice ?? null,
      affiliateEnabled: product.affiliateEnabled === true,
      affiliatePercent: Math.floor(Number(product.affiliatePercent) || 0),
      affiliatePayoutMode:
        product.affiliatePayoutMode === "rubDebt" ? "rubDebt" : "points",
      buyNFreeEnabled: product.productBuyNFreeEnabled === true,
      buyNFreeThreshold: product.productBuyNFreeThreshold ?? null,
      fulfillmentClass: resolveEffectiveProductFulfillmentClass(product),
      productCategory: product.productCategory,
      productDealType: product.productDealType,
      productCategoryId: product.productCategoryId ?? null,
    };
  }
  return byId;
};

/**
 * @param {string} buyerUserId
 * @param {Record<string, { sellerId: string }>} productById
 */
const assertBuyerNotBlockedForProducts = async (buyerUserId, productById) => {
  const sellerIds = Object.values(productById).map((snapshot) => snapshot.sellerId);
  const blockingSellerIds = await getSellerIdsBlockingBuyer(buyerUserId, sellerIds);
  if (blockingSellerIds.size > 0) {
    throw new AppError(403, USER_BLOCK_CART_ORDER_MESSAGE);
  }
};

/**
 * @param {Record<string, { sellerId: string }>} productById
 */
const assertSellersOpenForProducts = async (productById) => {
  const sellerIds = [
    ...new Set(Object.values(productById).map((snapshot) => snapshot.sellerId)),
  ];
  if (sellerIds.length === 0) {
    return;
  }

  const sellers = await UserModel.find({ _id: { $in: sellerIds } })
    .select("userBusinessHoursEnabled userBusinessHours userRegionCode")
    .lean();

  for (const seller of sellers) {
    if (isUserSellerClosedNow(seller)) {
      throw new AppError(403, USER_SELLER_CLOSED_ORDER_MESSAGE);
    }
  }
};

/**
 * @param {Record<string, { deliveryEnabled: boolean }>} productById
 * @param {string[]} productIds
 */

/**
 * Реквизиты продавца при курьерской доставке обязательны: покупатель стоит
 * у двери и должен куда-то перевести. При самовывозе люди встречаются лично,
 * и вопрос не возникает.
 *
 * @param {string[]} sellerIds
 */
const assertSellersHavePayoutRequisites = async (sellerIds) => {
  const sellers = await UserModel.find({ _id: { $in: sellerIds } })
    .select("sellerPayoutRequisites")
    .lean();

  /** @type {Record<string, string>} */
  const bySeller = {};
  for (const seller of sellers) {
    bySeller[String(seller._id)] = String(seller?.sellerPayoutRequisites ?? "").trim();
  }

  const missing = sellerIds.some((id) => !bySeller[id]);
  if (missing) {
    throw new AppError(400, SELLER_PAYOUT_REQUISITES_REQUIRED_MESSAGE);
  }
  return bySeller;
};

/**
 * Покупатель платит только тем способом, который продавец принимает.
 *
 * Проверяем на сервере, а не только в форме: чекаут можно позвать и мимо
 * неё, а деньги мимо кассы — это уже спор, а не опечатка. Продавец, который
 * настройку не трогал, принимает всё (см. resolveSellerPaymentMethods).
 *
 * @param {string[]} sellerIds
 * @param {string} paymentMethod
 */
const assertSellersAcceptPaymentMethod = async (sellerIds, paymentMethod) => {
  if (sellerIds.length === 0) {
    return;
  }
  const sellers = await UserModel.find({ _id: { $in: sellerIds } })
    .select("sellerPaymentMethods")
    .lean();
  for (const seller of sellers) {
    if (!isPaymentMethodAcceptedBySeller(seller, paymentMethod)) {
      throw new AppError(400, SELLER_PAYMENT_METHOD_NOT_ACCEPTED_MESSAGE);
    }
  }
};

const assertProductsSupportDelivery = (productById, productIds) => {
  for (const id of productIds) {
    const snapshot = productById[id];
    if (!snapshot?.deliveryCarrier) {
      throw new AppError(400, PRODUCT_DELIVERY_NOT_ENABLED_FOR_ITEMS_MESSAGE);
    }
  }
};

/**
 * Кто везёт отправление продавца: свободный курьер или он сам.
 *
 * Флаги на товаре взаимоисключающие, но у одного продавца могут быть товары
 * обоих видов. Смешивать их в одном отправлении нельзя: непонятно, кому его
 * предлагать.
 *
 * @param {Record<string, { sellerId?: string; courierDeliveryEnabled?: boolean }>} productById
 * @param {string[]} deliveryProductIds
 * @returns {Record<string, boolean>}
 */
const resolveDeliveryCarrierBySeller = (productById, deliveryProductIds) => {
  /** @type {Record<string, string>} */
  const bySeller = {};
  for (const id of deliveryProductIds) {
    const snapshot = productById[id];
    const sellerId = String(snapshot?.sellerId ?? "");
    if (!sellerId) continue;
    const carrier = String(snapshot?.deliveryCarrier ?? "");
    if (sellerId in bySeller && bySeller[sellerId] !== carrier) {
      throw new AppError(
        400,
        "У одного продавца нельзя смешивать разные службы доставки в одном заказе",
      );
    }
    bySeller[sellerId] = carrier;
  }
  return bySeller;
};

/**
 * @param {Record<string, { pickupEnabled: boolean }>} productById
 * @param {string[]} productIds
 */
const assertProductsSupportPickup = (productById, productIds) => {
  for (const id of productIds) {
    if (productById[id]?.pickupEnabled === false) {
      throw new AppError(400, PRODUCT_PICKUP_NOT_ENABLED_FOR_ITEMS_MESSAGE);
    }
  }
};

/**
 * @param {Record<string, object>} productById
 * @param {string[]} productIds
 * @param {Array<{ productId?: unknown; pickupLocationId?: string }> | null | undefined} pickupSelections
 */
/**
 * Одна строка адреса для самовывозного заказа.
 *
 * В поле заказа влезает лишь ADDRESS_LINE_MAX_LENGTH символов, а точек может
 * быть несколько: два грозненских адреса в сумме дают 116 символов, и заказ
 * не создавался вовсе. Реальные точки лежат на самих позициях, здесь — только
 * человекочитаемая сводка, поэтому длинный список сворачиваем в первую точку
 * и число остальных. Резать список посередине нельзя: получился бы обрывок
 * чужого адреса.
 *
 * @param {string[]} addresses
 */
export const buildPickupSummaryAddress = (addresses) => {
  const joined = addresses.join("; ");
  if (joined.length <= ADDRESS_LINE_MAX_LENGTH) return joined;

  // «всего точек: N» — без склонения, годится для любого числа.
  const suffix = `; всего точек: ${addresses.length}`;
  const head = String(addresses[0] ?? "").slice(
    0,
    ADDRESS_LINE_MAX_LENGTH - suffix.length,
  );
  return `${head}${suffix}`;
};

/**
 * Точки отправления по товарам.
 *
 * @param {Record<string, any>} productById
 * @param {string[]} productIds
 * @param {unknown} pickupSelections
 * @param {{ required?: boolean }} [options] required=false — для доставки:
 *   точка нужна как снимок «откуда забирать», но её отсутствие не повод
 *   отказать в заказе.
 */
const resolvePickupSelectionsByProductId = (
  productById,
  productIds,
  pickupSelections,
  { required = true } = {},
) => {
  /** @type {Map<string, string>} */
  const selectedIdByProduct = new Map();
  for (const row of Array.isArray(pickupSelections) ? pickupSelections : []) {
    const productId = String(row?.productId ?? "").trim();
    const locationId = String(row?.pickupLocationId ?? "").trim();
    if (productId && locationId) {
      selectedIdByProduct.set(productId, locationId);
    }
  }

  /** @type {Record<string, { id: string; address: string; lat: number | null; lon: number | null }>} */
  const pickupByProductId = {};
  const addresses = [];

  for (const id of productIds) {
    const selected = resolveSelectedProductPickupLocation(
      productById[id],
      selectedIdByProduct.get(id) ?? null,
    );
    const address = String(selected.address ?? "").trim();
    if (!address) {
      if (required) {
        throw new AppError(400, PRODUCT_PICKUP_MISSING_FOR_ORDER_MESSAGE);
      }
      continue;
    }
    pickupByProductId[id] = {
      id: selected.id,
      address,
      lat: selected.lat,
      lon: selected.lon,
    };
    if (!addresses.includes(address)) {
      addresses.push(address);
    }
  }

  return {
    pickupByProductId,
    addressForOrder: {
      displayAddress: buildPickupSummaryAddress(addresses),
      flat: "",
      fiasId: "",
    },
  };
};

const appendOrderToBuyList = async (userId, orderId, session) => {
  const user = await UserModel.findById(userId).session(session);
  if (!user) return false;

  const safeBuyList = Array.isArray(user.buyList)
    ? user.buyList.filter((id) => mongoose.isValidObjectId(id))
    : [];

  user.buyList = [...safeBuyList, orderId];
  await user.save({ validateBeforeSave: false, session });
  return true;
};

/**
 * @param {{
 *   userId: string;
 *   items: Array<{ productId: unknown; quantity: number }>;
 *   paymentMethod: string;
 *   groupBuyId?: string;
 *   priceOfferId?: string | null;
 *   fulfillmentMethod?: string;
 *   pickupSelections?: Array<{ productId: unknown; pickupLocationId: string }> | null;
 *   verifiedDeliveryAddress?: {
 *     displayAddress: string;
 *     flat?: string;
 *     fiasId: string;
 *   } | null;
 *   deliveryAddressGeo?: { lat: number; lon: number } | null;
 *   affiliateCode?: string | null;
 *   marketingAttribution?: import("@izibuy/shared-lib").MarketingAttribution | null;
 * }} input
 */
export async function createOrder({
  userId,
  items,
  paymentMethod,
  priceOfferId,
  groupBuyId,
  fulfillmentMethod = ORDER_FULFILLMENT_PICKUP,
  fulfillmentBySellerId = null,
  deliveryFeeBySellerId = null,
  pickupSelections = [],
  verifiedDeliveryAddress = null,
  deliveryAddressGeo = null,
  cdekShipment = null,
  yandexDeliveryShipment = null,
  yandexExpressShipment = null,
  affiliateCode = null,
  marketingAttribution = null,
}) {
  const emailCheck = await checkUserEmailVerified(userId);
  if (!emailCheck.ok) {
    throw new AppError(403, emailCheck.message);
  }

  const uniqueProductIds = [...new Set(items.map((item) => String(item.productId)))];

  /** @type {Record<string, { price: number; name: string; loyaltyPointsPerUnit: number; sellerId: string; pickupAddress: string; deliveryEnabled: boolean }>} */
  let productById = {};
  let linkedPriceOfferId = null;

  if (priceOfferId && groupBuyId) throw new AppError(400, "Скидки несовместимы");
  if (priceOfferId) {
    if (items.length !== 1 || items[0].quantity !== 1) {
      throw new AppError(400, "Заказ по предложению цены — одна позиция, количество 1");
    }

    const productId = String(items[0].productId);

    try {
      await assertOrderItemsWithinAvailableStock(items, userId);
      const resolved = await resolveAcceptedOfferForOrder(
        priceOfferId,
        userId,
        productId,
      );
      await assertProductsPurchasableViaCart([productId]);
      const product = await ProductModel.findById(productId)
        .select(
          "loyaltyPointsPerUnit productSeller productPickupAddress productPickupLat productPickupLon productPickupLocations productPickupEnabled productDeliveryEnabled productCourierDeliveryEnabled productRegionCode affiliateEnabled affiliatePercent affiliatePayoutMode productBuyNFreeEnabled productBuyNFreeThreshold productPointsSaleEnabled productPointsPrice",
        )
        .lean();
      if (!product) {
        throw new AppError(400, "Товар не найден");
      }
      // Предложение цены — торг в рублях; товар за баллы так не продаётся,
      // даже если предложение приняли до того, как включили продажу за баллы.
      if (isProductPointsSaleActive(product)) {
        throw new AppError(400, PRODUCT_POINTS_SALE_OFFER_FORBIDDEN_MESSAGE);
      }
      productById[productId] = {
        price: resolved.price,
        name: resolved.name,
        loyaltyPointsPerUnit: normalizeProductLoyaltyPointsPerUnit(
          product.loyaltyPointsPerUnit,
        ),
        sellerId: String(product.productSeller),
        pickupAddress: String(product.productPickupAddress ?? "").trim(),
        productPickupAddress: product.productPickupAddress,
        productPickupLat: product.productPickupLat,
        productPickupLon: product.productPickupLon,
        productPickupLocations: product.productPickupLocations,
        pickupEnabled: product.productPickupEnabled !== false,
        deliveryEnabled: product.productDeliveryEnabled === true,
        courierDeliveryEnabled: product.productCourierDeliveryEnabled === true,
        deliveryCarrier: resolveProductDeliveryCarrier(product),
        regionCode: String(product.productRegionCode ?? "").trim(),
        wholesaleEnabled: false,
        wholesaleMinQty: null,
        wholesalePrice: null,
        affiliateEnabled: product.affiliateEnabled === true,
        affiliatePercent: Math.floor(Number(product.affiliatePercent) || 0),
        affiliatePayoutMode:
          product.affiliatePayoutMode === "rubDebt" ? "rubDebt" : "points",
        buyNFreeEnabled: product.productBuyNFreeEnabled === true,
        buyNFreeThreshold: product.productBuyNFreeThreshold ?? null,
      };
      linkedPriceOfferId = priceOfferId;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      const message =
        error instanceof Error ? error.message : "Нельзя оформить заказ по предложению";
      throw new AppError(400, message);
    }
  } else {
    try {
      await assertOrderItemsWithinAvailableStock(items, userId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Нельзя оформить заказ";
      throw new AppError(400, message);
    }

    productById = await fetchAvailableProductsForOrder(uniqueProductIds);
    if (Object.keys(productById).length !== uniqueProductIds.length) {
      throw new AppError(400, "Один или несколько товаров не найдены или недоступны");
    }
  }

  await assertBuyerNotBlockedForProducts(String(userId), productById);
  await assertSellersOpenForProducts(productById);
  assertCreateOrderSingleSeller(productById);
  const preliminaryId = groupBuyId
    ? await groupCheckout(groupBuyId, userId, items, productById)
    : null;

  const isPointsOrder = resolvePointsOrderMode(productById);
  const orderSellerIds = [
    ...new Set(Object.values(productById).map((row) => String(row?.sellerId ?? ""))),
  ].filter(Boolean);

  // У заказа за баллы рублями платится только доставка — и только при
  // получении: предоплата открыла бы рублёвый эскроу на заказ без рублёвого
  // товара. Способ оплаты продавца проверяем ниже, когда станет ясно, едет
  // ли заказ вообще: за самовывоз за баллы рублей не платят.
  if (isPointsOrder && paymentMethod === ORDER_PAYMENT_METHOD_CARD_PREPAID) {
    throw new AppError(400, PRODUCT_POINTS_SALE_PREPAID_FORBIDDEN_MESSAGE);
  }
  if (!isPointsOrder) {
    await assertSellersAcceptPaymentMethod(orderSellerIds, paymentMethod);
  }

  // СДЭК везёт по договору продавца: товару не нужна своя «доставка
  // продавцом». Выбор проверяем до транзакции — это запросы во внешнюю службу.
  const orderSellerId =
    [
      ...new Set(Object.values(productById).map((row) => String(row?.sellerId ?? ""))),
    ].filter(Boolean)[0] ?? "";
  const cdekResolved = cdekShipment
    ? await resolveCdekOrderShipment({
        sellerId: orderSellerId,
        productIds: uniqueProductIds,
        selection: cdekShipment,
      })
    : null;
  // Яндекс берёт в пункте только карту: и за товар, и за доставку
  // (решение 22.09.2026). Наличные и предоплата с ним не сочетаются.
  if (
    (yandexDeliveryShipment || yandexExpressShipment) &&
    paymentMethod !== ORDER_PAYMENT_METHOD_CARD_ON_DELIVERY
  ) {
    throw new AppError(400, YANDEX_DELIVERY_CARD_ONLY_MESSAGE);
  }
  const yandexResolved = yandexDeliveryShipment
    ? await resolveYandexDeliveryOrderShipment({
        sellerId: orderSellerId,
        items,
        selection: yandexDeliveryShipment,
      })
    : null;
  /**
   * Внешняя служба продавца. СДЭК и Яндекс «в другой день» везут в пункт — его
   * адрес и становится адресом заказа. «Экспресс» везёт до двери: адрес
   * покупательский, а цену посчитаем ниже, когда проверим его координаты.
   */
  const carrierResolved = cdekResolved ?? yandexResolved;
  const expressRequested = Boolean(yandexExpressShipment);
  const carrierProvider = cdekResolved
    ? SHIPPING_PROVIDER_CDEK
    : yandexResolved
      ? SHIPPING_PROVIDER_YANDEX_DELIVERY
      : expressRequested
        ? SHIPPING_PROVIDER_YANDEX_EXPRESS
        : null;
  const carrierChosen = Boolean(carrierResolved) || expressRequested;

  const fulfillmentSplit = resolveOrderFulfillmentSplit({
    productIds: uniqueProductIds,
    productById,
    fulfillmentBySellerId: carrierChosen
      ? { [orderSellerId]: "delivery" }
      : fulfillmentBySellerId,
    fallbackFulfillment:
      carrierChosen || fulfillmentMethod === "delivery"
        ? "delivery"
        : ORDER_FULFILLMENT_PICKUP,
  });
  const resolvedFulfillment = fulfillmentSplit.orderFulfillmentMethod;

  if (isPointsOrder && fulfillmentSplit.hasDelivery) {
    await assertSellersAcceptPaymentMethod(orderSellerIds, paymentMethod);
  }

  // Проверяем каждую половину своим правилом: в смешанном заказе товар
  // самовывозного продавца не обязан поддерживать доставку, и наоборот.
  if (!carrierChosen) {
    assertProductsSupportDelivery(productById, fulfillmentSplit.deliveryProductIds);
  }
  const deliveryCarrierBySeller = carrierChosen
    ? { [orderSellerId]: carrierProvider }
    : resolveDeliveryCarrierBySeller(productById, fulfillmentSplit.deliveryProductIds);

  // Выключенной службой заказ не оформить: товар с ней мог быть создан до
  // того, как админ её погасил.
  for (const carrier of new Set(Object.values(deliveryCarrierBySeller))) {
    // СДЭК подключается продавцом, а не админом: доступность уже проверил
    // resolveCdekOrderShipment — есть ли ключ и принимает ли его служба.
    if (
      !carrier ||
      carrier === SHIPPING_PROVIDER_CDEK ||
      carrier === SHIPPING_PROVIDER_YANDEX_DELIVERY ||
      carrier === SHIPPING_PROVIDER_YANDEX_EXPRESS
    ) {
      continue;
    }
    if (!(await isCarrierAvailable(carrier))) {
      throw new AppError(409, SHIPPING_CARRIER_DISABLED_MESSAGE);
    }
  }
  /** Курьеры Gitorg — частный случай перевозчика; их читает «Обзор». */
  const courierDeliveryBySeller = Object.fromEntries(
    Object.entries(deliveryCarrierBySeller).map(([sellerId, carrier]) => [
      sellerId,
      carrier === PRODUCT_DELIVERY_CARRIER_GITORG,
    ]),
  );

  // Предоплата картой означает, что деньги придут на счёт площадки. За чужой
  // товар это уже агентская схема со сплитом, поэтому проверяем продавцов
  // здесь, а не только в UI: чекаут можно позвать и мимо формы.
  if (paymentMethod === ORDER_PAYMENT_METHOD_CARD_PREPAID) {
    if (!isOrderPrepaymentAvailable()) {
      throw new AppError(503, YOOKASSA_NOT_CONFIGURED_MESSAGE);
    }
    const sellerRefs = Object.values(productById).map((row) => ({
      sellerId: row?.sellerId,
    }));
    if (!areAllSellersPlatformOwned(sellerRefs)) {
      throw new AppError(400, ORDER_PREPAYMENT_FOREIGN_SELLER_MESSAGE);
    }
  }

  /** @type {Record<string, string>} */
  let payoutRequisitesBySeller = {};
  const courierSellerIds = Object.entries(courierDeliveryBySeller)
    .filter(([, byCourier]) => byCourier)
    .map(([sellerId]) => sellerId);

  if (courierSellerIds.length > 0) {
    // Наличные у курьера означают, что продавец их не видит и подтвердить
    // оплату не может — третье рукопожатие рассыпается.
    if (paymentMethod === ORDER_PAYMENT_METHOD_CASH_ON_DELIVERY) {
      throw new AppError(400, COURIER_DELIVERY_CASH_FORBIDDEN_MESSAGE);
    }
    payoutRequisitesBySeller =
      await assertSellersHavePayoutRequisites(courierSellerIds);
  }
  assertProductsSupportPickup(productById, fulfillmentSplit.pickupProductIds);

  /** @type {Record<string, { id: string; address: string; lat: number | null; lon: number | null }> | null} */
  let pickupByProductId = null;
  let addressForOrder = carrierResolved
    ? carrierResolved.addressForOrder
    : verifiedDeliveryAddress;

  // Точку отправления запоминаем и у доставки: курьер поедет туда, где товар
  // лежал на момент заказа, даже если продавец потом поменяет адрес.
  if (fulfillmentSplit.hasDelivery) {
    pickupByProductId = resolvePickupSelectionsByProductId(
      productById,
      fulfillmentSplit.deliveryProductIds,
      pickupSelections,
      { required: false },
    ).pickupByProductId;
  }

  if (fulfillmentSplit.hasPickup) {
    const resolvedPickup = resolvePickupSelectionsByProductId(
      productById,
      fulfillmentSplit.pickupProductIds,
      pickupSelections,
    );
    pickupByProductId = {
      ...(pickupByProductId ?? {}),
      ...resolvedPickup.pickupByProductId,
    };
    // Адрес заказа — покупательский, как только хоть что-то едет к нему.
    // Точки самовывоза при этом никуда не деваются: они лежат на позициях.
    if (!fulfillmentSplit.hasDelivery) {
      addressForOrder = resolvedPickup.addressForOrder;
    }
  }

  if (!addressForOrder?.displayAddress) {
    throw new AppError(400, "Адрес доставки обязателен");
  }

  // Служба с зоной (ЛОБО — только Чечня) должна доезжать и до покупателя:
  // регион товара проверен при выборе службы, а адрес заказа — нигде. Пункты
  // СДЭК и Яндекса сюда не попадают: у них зоны нет.
  if (fulfillmentSplit.hasDelivery) {
    for (const carrier of new Set(Object.values(deliveryCarrierBySeller))) {
      const block = resolveShippingBuyerRegionBlock(
        carrier,
        addressForOrder.regionCode,
      );
      if (block) {
        throw new AppError(400, buildShippingBuyerRegionBlockMessage(carrier, block));
      }
    }

    // Продавец мог запретить доставку в чужие регионы — это его настройка в
    // профиле, и корзина её показывает, но оформить можно и мимо корзины.
    const sellerRegionBlock = await findSellerDeliveryRegionBlock({
      items: fulfillmentSplit.deliveryProductIds.map((productId) => {
        const snapshot = productById[String(productId)];
        return {
          sellerId: snapshot?.sellerId,
          carrier: deliveryCarrierBySeller[String(snapshot?.sellerId ?? "")],
          regionCode: snapshot?.regionCode,
        };
      }),
      resolveBuyerRegionCode: () => addressForOrder.regionCode,
    });
    if (sellerRegionBlock) {
      throw new AppError(400, sellerRegionBlock.message);
    }
  }

  const orderGeo = resolveOrderDeliveryGeo({
    verifiedGeo: addressForOrder.geo,
    clientGeo: deliveryAddressGeo,
  });

  // «Экспресс»: курьер едет в точку, которую указал покупатель, — по ней и цена.
  const expressSnapshot = expressRequested
    ? await resolveYandexExpressOrderShipment({
        sellerId: orderSellerId,
        items,
        selection: yandexExpressShipment,
        deliveryAddress: addressForOrder,
        deliveryGeo: orderGeo.storedGeo,
      })
    : null;

  // Тариф и расстояние по дорогам для доставки продавцом — до транзакции:
  // это походы во внешние геосервисы, держать ради них открытую транзакцию
  // Mongo нельзя. Путь тот же, что у котировки в корзине, и кэш общий —
  // поэтому покупатель платит ровно ту сумму, которую видел.
  const sellerDeliveryPrepared = await prepareSellerDeliveryBySeller({
    fulfillmentBySellerId: fulfillmentSplit.fulfillmentBySellerId,
    deliveryCarrierBySellerId: deliveryCarrierBySeller,
    productById,
    deliveryAddress: addressForOrder,
    clientGeo: deliveryAddressGeo,
  });

  const referrerUserId = await resolveAffiliateReferrerUserId(affiliateCode);
  // Промокод — скидка в рублях; у заказа за баллы их нет.
  const appliedPromos =
    isPointsOrder || groupBuyId
      ? []
      : await listAppliedProductPromosForUser({
          userId: String(userId),
          productIds: uniqueProductIds,
        });
  /** @type {Record<string, { code: string; discountPercent: number }>} */
  const promoByProductId = {};
  for (const row of appliedPromos) {
    promoByProductId[row.productId] = {
      code: row.code,
      discountPercent: row.discountPercent,
    };
  }

  // Выигрыши игр («Коробки удачи», «Колесо фортуны»): скидка без промокода.
  // Лучший % на продавца → только на 1 самый дорогой товар этого продавца.
  /** @type {import("mongoose").Types.ObjectId[]} */
  const luckyBoxWinIdsToMark = [];
  /** @type {import("mongoose").Types.ObjectId[]} */
  const fortuneWheelWinIdsToMark = [];
  /**
   * Товары-призы из игр: 1 шт за 0 ₽ (бесплатная единица на строку товара).
   * @type {Array<{ win: any; source: "luckyBox" | "fortuneWheel" }>}
   */
  const productPrizeWins = [];
  if (!isPointsOrder && !groupBuyId) {
    const [luckyBoxWins, fortuneWheelWins] = await Promise.all([
      listActiveLuckyBoxWinsForUser({ userId: String(userId) }),
      listActiveFortuneWheelWinsForUser({ userId: String(userId) }),
    ]);
    /** @type {Record<string, { win: any; source: "luckyBox" | "fortuneWheel" }>} */
    const bestWinBySellerId = {};
    for (const [wins, source] of [
      [luckyBoxWins, "luckyBox"],
      [fortuneWheelWins, "fortuneWheel"],
    ]) {
      for (const win of wins) {
        // Выигрыш-товар — не скидка: уходит в свою механику бесплатной единицы.
        if (win.prizeProductId) {
          productPrizeWins.push({ win, source });
          continue;
        }
        const winSellerId = String(win.sellerId);
        const currentBest = bestWinBySellerId[winSellerId];
        if (!currentBest || win.discountPercent > currentBest.win.discountPercent) {
          bestWinBySellerId[winSellerId] = { win, source };
        }
      }
    }
    const targetProductIdBySeller = pickMostExpensiveProductIdBySeller(
      uniqueProductIds.map((productId) => ({
        productId,
        sellerId: String(productById[productId]?.sellerId ?? ""),
        productPrice: Number(productById[productId]?.price) || 0,
      })),
    );
    const winAppliedSellerIds = new Set();
    for (const [winSellerId, best] of Object.entries(bestWinBySellerId)) {
      const productId = targetProductIdBySeller.get(winSellerId);
      if (!productId) {
        continue;
      }
      const currentPromo = promoByProductId[productId];
      if (!currentPromo || best.win.discountPercent > currentPromo.discountPercent) {
        promoByProductId[productId] = {
          code:
            best.source === "fortuneWheel"
              ? FORTUNE_WHEEL_ORDER_PROMO_CODE
              : LUCKY_BOX_ORDER_PROMO_CODE,
          discountPercent: best.win.discountPercent,
        };
        winAppliedSellerIds.add(winSellerId);
      }
    }
    // Выигрыш расходуем, если скидка легла на целевой товар (даже если у
    // продавца в заказе ещё были другие позиции без этой скидки).
    for (const winSellerId of winAppliedSellerIds) {
      const best = bestWinBySellerId[winSellerId];
      if (best.source === "fortuneWheel") {
        fortuneWheelWinIdsToMark.push(best.win._id);
      } else {
        luckyBoxWinIdsToMark.push(best.win._id);
      }
    }
  }

  // Товары-призы: бесплатная единица на строку товара этого продавца.
  // Товар вне заказа — приз ждёт следующего заказа; товар недоступен
  // (удалён/нет в наличии) — приз сгорает (expired) в транзакции заказа.
  /** @type {Record<string, number>} */
  const productPrizeFreeUnitsById = {};
  /** @type {import("mongoose").Types.ObjectId[]} */
  const luckyBoxPrizeWinIdsToMark = [];
  /** @type {import("mongoose").Types.ObjectId[]} */
  const fortuneWheelPrizeWinIdsToMark = [];
  /** @type {import("mongoose").Types.ObjectId[]} */
  const luckyBoxPrizeWinIdsToExpire = [];
  /** @type {import("mongoose").Types.ObjectId[]} */
  const fortuneWheelPrizeWinIdsToExpire = [];
  if (productPrizeWins.length > 0) {
    const orderSellerIds = new Set(
      uniqueProductIds.map((productId) =>
        String(productById[productId]?.sellerId ?? ""),
      ),
    );
    const itemProductIds = new Set(uniqueProductIds.map(String));
    const prizeProductIds = [
      ...new Set(productPrizeWins.map(({ win }) => String(win.prizeProductId))),
    ];
    const prizeProductDocs = await ProductModel.find({
      _id: { $in: prizeProductIds.map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .select(
        "_id productModerationStatus productIsAvailable productOutOfStock productStockQuantity",
      )
      .lean();
    const prizeProductById = new Map(
      prizeProductDocs.map((doc) => [String(doc._id), doc]),
    );
    for (const { win, source } of productPrizeWins) {
      if (!orderSellerIds.has(String(win.sellerId))) {
        continue;
      }
      const productId = String(win.prizeProductId);
      const markList =
        source === "fortuneWheel"
          ? fortuneWheelPrizeWinIdsToMark
          : luckyBoxPrizeWinIdsToMark;
      const expireList =
        source === "fortuneWheel"
          ? fortuneWheelPrizeWinIdsToExpire
          : luckyBoxPrizeWinIdsToExpire;
      if (!isPrizeProductPurchasable(prizeProductById.get(productId))) {
        expireList.push(win._id);
        continue;
      }
      if (!itemProductIds.has(productId)) {
        continue; // покупатель не взял приз в этот заказ — остаётся активным
      }
      productPrizeFreeUnitsById[productId] = 1;
      markList.push(win._id);
    }
  }

  try {
    const created = await runInTransaction(async (session) => {
      await guardOrderItemsStockInTransaction(items, userId, session);
      if (isPointsOrder) {
        await assertPointsPerBuyerLimit({
          buyerId: String(userId),
          items,
          productById,
          session,
        });
      }

      const orderId = preliminaryId ?? new mongoose.Types.ObjectId();
      /** @type {Record<string, number>} */
      const freeUnitsByProductId = {};
      /** Claim на товар пробуем ровно один раз, даже если строк с ним несколько. */
      const claimAttemptedProductIds = new Set();
      for (const item of items) {
        const productId = String(item.productId);
        if (claimAttemptedProductIds.has(productId)) {
          continue;
        }
        claimAttemptedProductIds.add(productId);
        const snapshot = productById[productId];
        if (
          snapshot?.pointsSaleActive === true ||
          !isProductBuyNFreeActive({
            productBuyNFreeEnabled: snapshot?.buyNFreeEnabled === true,
            productBuyNFreeThreshold: snapshot?.buyNFreeThreshold,
          })
        ) {
          continue;
        }
        const qty = Math.floor(Number(item.quantity) || 0);
        if (qty < 1) {
          continue;
        }
        const claimed = await claimBuyNFreeRedemption({
          buyerId: userId,
          productId,
          threshold: snapshot.buyNFreeThreshold,
          orderId,
          session,
        });
        if (claimed) {
          freeUnitsByProductId[productId] = 1;
        }
      }
      // Бесплатные единицы товаров-призов из игр — поверх «N+1».
      for (const [productId, units] of Object.entries(productPrizeFreeUnitsById)) {
        freeUnitsByProductId[productId] =
          (freeUnitsByProductId[productId] ?? 0) + units;
      }

      const pricedItems = buildItemsWithPriceSnapshot(
        items,
        productById,
        {
          referrerUserId,
          buyerUserId: String(userId),
        },
        promoByProductId,
        freeUnitsByProductId,
        // Мапа уже содержит только самовывозные товары — доставочные позиции
        // точку получения не получат даже в смешанном заказе.
        pickupByProductId,
      );
      const totalAmount = calculateTotalAmount(pricedItems);
      // Сумму доставки по тарифу продавца считаем от позиций заказа: порог
      // «бесплатно от суммы» должен смотреть на то, что реально заказано, а
      // не на корзину, которая с тех пор могла измениться. Расстояние уже
      // посчитано по дорогам выше.
      const sellerDeliveryBySeller = resolveSellerDeliveryFeesBySeller({
        preparedBySellerId: sellerDeliveryPrepared,
        goodsTotalBySellerId: buildGoodsTotalBySeller(pricedItems),
      });
      const orderStatus = buildOrderStatusFromItems(pricedItems);
      const reserveLines = pricedItems.map((line, index) => ({
        ...line,
        productId: {
          productSeller: productById[String(items[index].productId)]?.sellerId,
        },
      }));
      await reserveLoyaltyPointsForNewOrder(reserveLines, session);
      const loyaltyPointsTotal = pricedItems.reduce(
        (sum, line) => sum + (Number(line.pointsPaidTotal) || 0),
        0,
      );
      await holdPointsForNewOrder({
        buyerId: String(userId),
        total: loyaltyPointsTotal,
        session,
      });

      const [createdOrder] = await OrderModel.create(
        [
          {
            _id: orderId,
            userBuyerId: userId,
            items: pricedItems,
            totalAmount,
            paidWithLoyaltyPoints: isPointsOrder,
            loyaltyPointsTotal,
            deliveryAddress: addressForOrder.displayAddress,
            deliveryAddressFlat: addressForOrder.flat ?? "",
            deliveryAddressFiasId: addressForOrder.fiasId ?? "",
            // Точка для службы доставки: клиентская точнее (подъезд, а не
            // улица). Расстояние для тарифа продавца ищется отдельно и
            // клиентской точке доверяет лишь в пределах погрешности — см.
            // resolveDeliveryPoints.
            deliveryAddressGeo: orderGeo.storedGeo,
            fulfillmentMethod: resolvedFulfillment,
            shipments: buildStoredShipments(pricedItems, {
              fulfillmentBySellerId: fulfillmentSplit.fulfillmentBySellerId,
              fallbackFulfillment: resolvedFulfillment,
              deliveryFeeBySellerId: resolveDeliveryFeesBySeller({
                fulfillmentBySellerId: fulfillmentSplit.fulfillmentBySellerId,
                feeBySellerId: deliveryFeeBySellerId,
                carrierBySellerId: deliveryCarrierBySeller,
              }),
              courierDeliveryBySellerId: courierDeliveryBySeller,
              payoutRequisitesBySellerId: payoutRequisitesBySeller,
              deliveryCarrierBySellerId: deliveryCarrierBySeller,
              sellerDeliveryBySellerId: sellerDeliveryBySeller,
              cdekShipmentBySellerId: cdekResolved
                ? { [orderSellerId]: cdekResolved.snapshot }
                : null,
              yandexDeliveryShipmentBySellerId: yandexResolved
                ? { [orderSellerId]: yandexResolved.snapshot }
                : null,
              yandexExpressShipmentBySellerId: expressSnapshot
                ? { [orderSellerId]: expressSnapshot }
                : null,
            }),
            ...(carrierResolved
              ? {
                  shippingProvider: carrierProvider,
                  shippingServiceType: SHIPPING_SERVICE_PICKUP_POINT,
                }
              : expressSnapshot
                ? {
                    // В заказе служба — Яндекс Доставка, вид — курьер до двери.
                    shippingProvider: SHIPPING_PROVIDER_YANDEX_DELIVERY,
                    shippingServiceType: SHIPPING_SERVICE_COURIER,
                  }
                : {}),
            paymentMethod,
            status: orderStatus,
            priceOfferId: linkedPriceOfferId,
            groupBuyId,
          },
        ],
        withMongoSession({}, session),
      );

      if (linkedPriceOfferId) {
        await ProductPriceOfferModel.findByIdAndUpdate(
          linkedPriceOfferId,
          { $set: { orderId: createdOrder._id } },
          withMongoSession({}, session),
        );
      }

      const isUserUpdated = await appendOrderToBuyList(
        userId,
        createdOrder._id,
        session,
      );
      if (!isUserUpdated) {
        throw new AppError(404, "Пользователь не найден");
      }

      const cartUnset = Object.fromEntries(
        pricedItems.map((item) => [
          `items.${String(item.productId?._id ?? item.productId)}`,
          "",
        ]),
      );

      if (Object.keys(cartUnset).length > 0) {
        await CartModel.findOneAndUpdate(
          { userId: new mongoose.Types.ObjectId(String(userId)) },
          { $unset: cartUnset },
          withMongoSession({ upsert: true }, session),
        );
      }

      const promoProductIds = collectOrderedProductIdsWithPromo(pricedItems);
      if (promoProductIds.length > 0) {
        await consumeProductPromoActivationsForUser({
          userId: String(userId),
          productIds: promoProductIds,
          session,
        });
      }

      // Применённые выигрыши игр помечаем использованными в той же
      // транзакции: откат заказа вернёт выигрыши покупателю.
      if (luckyBoxWinIdsToMark.length > 0) {
        await markLuckyBoxWinsUsed({
          winIds: luckyBoxWinIdsToMark,
          orderId,
          session,
        });
      }
      if (fortuneWheelWinIdsToMark.length > 0) {
        await markFortuneWheelWinsUsed({
          winIds: fortuneWheelWinIdsToMark,
          orderId,
          session,
        });
      }
      // Товары-призы: применённые — used, недоступные — сгорают (expired).
      if (luckyBoxPrizeWinIdsToMark.length > 0) {
        await markLuckyBoxWinsUsed({
          winIds: luckyBoxPrizeWinIdsToMark,
          orderId,
          session,
        });
      }
      if (fortuneWheelPrizeWinIdsToMark.length > 0) {
        await markFortuneWheelWinsUsed({
          winIds: fortuneWheelPrizeWinIdsToMark,
          orderId,
          session,
        });
      }
      await markLuckyBoxWinsExpired({
        winIds: luckyBoxPrizeWinIdsToExpire,
        session,
      });
      await markFortuneWheelWinsExpired({
        winIds: fortuneWheelPrizeWinIdsToExpire,
        session,
      });

      return createdOrder;
    });

    if (linkedPriceOfferId) {
      const productId = String(items[0].productId);
      try {
        await finalizeOffersAfterOrderConfirmed(productId, linkedPriceOfferId);
      } catch (finalizeError) {
        logServerEvent("error", {
          event: "money.order_finalize_offers_failed",
          orderId: String(created._id),
          error:
            finalizeError instanceof Error
              ? finalizeError.message
              : String(finalizeError),
        });
      }
    }

    logMoneyEvent("info", "order_created", {
      userId: String(userId),
      orderId: String(created._id),
      paymentMethod,
      itemCount: Array.isArray(items) ? items.length : 0,
    });

    try {
      const { emitOrderCreatedEvent } =
        await import("../analytics-events/emitAnalyticsEvents.js");
      const sellerUserIds = [
        ...new Set(
          Object.values(productById)
            .map((row) => (row?.sellerId != null ? String(row.sellerId) : null))
            .filter(Boolean),
        ),
      ];
      emitOrderCreatedEvent({
        orderId: String(created._id),
        buyerUserId: String(userId),
        totalAmount: Number(created.totalAmount) || 0,
        itemCount: Array.isArray(created.items) ? created.items.length : 0,
        sellerUserIds,
        attribution: marketingAttribution,
      });
    } catch (error) {
      // Аналитика не должна срывать заказ, но потерю события видно в журнале.
      logServerEvent("warn", {
        event: "analytics.order_created_emit_failed",
        orderId: String(created._id),
        ...formatLogError(error),
      });
    }

    void notifySellersAboutNewOrder({
      order: created,
      buyerUserId: String(userId),
      productById,
    }).catch((notifyError) => {
      logServerEvent("error", {
        event: "order_notify_sellers_failed",
        orderId: String(created._id),
        error: notifyError instanceof Error ? notifyError.message : String(notifyError),
      });
    });

    return created;
  } catch (txError) {
    if (!(txError instanceof AppError)) {
      logMoneyFailure(
        "order_create",
        { userId: String(userId), paymentMethod },
        txError,
      );
    } else if (txError.statusCode >= 500) {
      logMoneyFailure(
        "order_create",
        { userId: String(userId), paymentMethod },
        txError,
      );
    }
    if (txError instanceof AppError) {
      throw txError;
    }
    const message =
      txError instanceof Error ? txError.message : "Недостаточно баллов у продавца";
    throw new AppError(400, message);
  }
}
