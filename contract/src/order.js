import { z } from "zod";

import { marketingAttributionSchema } from "./marketingAttribution.js";
import { cdekOrderSelectionSchema } from "./cdek.js";
import {
  yandexDeliveryOrderSelectionSchema,
  yandexExpressOrderSelectionSchema,
} from "./yandexDelivery.js";
import { mongoIdSchema } from "./mongoId.js";
import { ADDRESS_FLAT_MAX_LENGTH, ADDRESS_LINE_MAX_LENGTH } from "./userFields.js";
import {
  optionalLimitQuery,
  optionalPageQuery,
  optionalTrimmedString,
} from "./queryHelpers.js";
import {
  ORDER_FULFILLMENT_PICKUP,
  orderFulfillmentMethodSchema,
} from "./productPickup.js";
import { PRODUCT_PICKUP_LOCATION_ID_MAX_LENGTH } from "./productPickupLocations.js";

/** Способы оплаты — единый источник для server / shared-lib / клиентов. */
export const ORDER_PAYMENT_METHOD_CASH_ON_DELIVERY = "cashOnDelivery";
export const ORDER_PAYMENT_METHOD_CARD_PREPAID = "cardPrepaid";
export const ORDER_PAYMENT_METHOD_CARD_ON_DELIVERY = "cardOnDelivery";

export const ORDER_PAYMENT_METHODS = [
  ORDER_PAYMENT_METHOD_CASH_ON_DELIVERY,
  ORDER_PAYMENT_METHOD_CARD_PREPAID,
  ORDER_PAYMENT_METHOD_CARD_ON_DELIVERY,
];

/** Жизненный цикл статуса заказа — единый источник литералов. */
export const ORDER_STATUS_PENDING = "pending";
export const ORDER_STATUS_ACCEPTED = "accepted";
export const ORDER_STATUS_ASSEMBLING = "assembling";
export const ORDER_STATUS_READY_FOR_PICKUP = "ready_for_pickup";
export const ORDER_STATUS_READY_TO_SHIP = "ready_to_ship";
export const ORDER_STATUS_COURIER_ASSIGNED = "courier_assigned";
export const ORDER_STATUS_COURIER_HOLDING = "courier_holding";
export const ORDER_STATUS_IN_DELIVERY = "in_delivery";
export const ORDER_STATUS_CONFIRMED = "confirmed";
export const ORDER_STATUS_SHIPPED = "shipped";
export const ORDER_STATUS_DELIVERED = "delivered";
export const ORDER_STATUS_RETURNED = "returned";
export const ORDER_STATUS_CANCELLED = "cancelled";
export const ORDER_STATUS_DISPUTED = "disputed";

export const ORDER_STATUSES = [
  ORDER_STATUS_PENDING,
  ORDER_STATUS_ACCEPTED,
  ORDER_STATUS_ASSEMBLING,
  ORDER_STATUS_READY_FOR_PICKUP,
  ORDER_STATUS_READY_TO_SHIP,
  ORDER_STATUS_COURIER_ASSIGNED,
  ORDER_STATUS_COURIER_HOLDING,
  ORDER_STATUS_IN_DELIVERY,
  ORDER_STATUS_CONFIRMED,
  ORDER_STATUS_SHIPPED,
  ORDER_STATUS_DELIVERED,
  ORDER_STATUS_CANCELLED,
  ORDER_STATUS_RETURNED,
  ORDER_STATUS_DISPUTED,
];

/**
 * Ступени, на которые продавец двигает своё отправление вручную.
 *
 * Отдельно от `ORDER_STATUSES`: остальные значения ставит система или другие
 * участники, и принимать их в теле запроса нельзя.
 */
export const ORDER_SHIPMENT_ADVANCE_STATUSES = [
  ORDER_STATUS_ACCEPTED,
  ORDER_STATUS_ASSEMBLING,
  ORDER_STATUS_READY_FOR_PICKUP,
  ORDER_STATUS_READY_TO_SHIP,
];
export const ORDER_LINE_ITEM_QUANTITY_MIN = 1;
export const ORDER_ITEMS_MAX = 100;

/** Адрес заказа — тот же адрес, что и везде. */
export const ORDER_DELIVERY_ADDRESS_MAX_LENGTH = ADDRESS_LINE_MAX_LENGTH;
/** Та же строка «подъезд, этаж, кв», что и в профиле. */
export const ORDER_DELIVERY_FLAT_MAX_LENGTH = ADDRESS_FLAT_MAX_LENGTH;

const orderLineItemInputSchema = z.object({
  productId: mongoIdSchema,
  quantity: z.coerce.number().int().min(ORDER_LINE_ITEM_QUANTITY_MIN).max(999),
});

const orderPickupSelectionSchema = z.object({
  productId: mongoIdSchema,
  pickupLocationId: z.string().trim().min(1).max(PRODUCT_PICKUP_LOCATION_ID_MAX_LENGTH),
});

/**
 * Тело `POST /order/seller-delivery-quote` — тариф продавца и расстояние по
 * дорогам до оформления.
 *
 * Адрес — те же поля, что у заказа: сервер проверяет его тем же middleware,
 * иначе котировка и заказ увидели бы разные точки и разные суммы.
 */
export const sellerDeliveryQuoteBodySchema = z.object({
  productIds: z.array(mongoIdSchema).min(1).max(ORDER_ITEMS_MAX),
  deliveryAddress: z.string().trim().min(1).max(ORDER_DELIVERY_ADDRESS_MAX_LENGTH),
  deliveryAddressFlat: z
    .string()
    .trim()
    .max(ORDER_DELIVERY_FLAT_MAX_LENGTH)
    .optional()
    .default(""),
  deliveryAddressGeo: z
    .object({
      lat: z.coerce.number().min(-90).max(90),
      lon: z.coerce.number().min(-180).max(180),
    })
    .nullable()
    .optional(),
});

/**
 * `data` ответа `POST /order/seller-delivery-quote`: тариф каждого продавца и
 * расстояние по дорогам до адреса покупателя. Сумму клиент собирает сам
 * функцией `calculateSellerDeliveryFee` — той же, что сервер в заказе.
 */
export const sellerDeliveryQuoteDataSchema = z.object({
  sellers: z
    .array(
      z
        .object({
          sellerId: z.string(),
          distanceKm: z.number().nullable().optional(),
          distanceSource: z.string().nullable().optional(),
        })
        .passthrough(),
    )
    .optional()
    .default([]),
});

/** Тело `POST /order` (структура; DaData — отдельно на сервере для delivery). */
export const createOrderBodySchema = z
  .object({
    items: z.array(orderLineItemInputSchema).min(1).max(ORDER_ITEMS_MAX),
    fulfillmentMethod: orderFulfillmentMethodSchema
      .optional()
      .default(ORDER_FULFILLMENT_PICKUP),
    deliveryAddress: z
      .string()
      .trim()
      .max(ORDER_DELIVERY_ADDRESS_MAX_LENGTH)
      .optional()
      .default(""),
    /**
     * Координаты адреса доставки.
     *
     * Нужны службам доставки: ЛОБО без них заказ не примет. Необязательны —
     * старые клиенты и заказы без карты продолжают работать, просто такой
     * заказ службе не отдать.
     */
    deliveryAddressGeo: z
      .object({
        lat: z.coerce.number().min(-90).max(90),
        lon: z.coerce.number().min(-180).max(180),
      })
      .nullable()
      .optional(),
    deliveryAddressFlat: z
      .string()
      .trim()
      .max(ORDER_DELIVERY_FLAT_MAX_LENGTH)
      .optional()
      .default(""),
    /**
     * Способ получения на продавца — заказ распадается на отправления, и у
     * каждого свой способ. Чего покупатель не прислал, берётся из общего
     * `fulfillmentMethod`, поэтому старые клиенты работают без изменений.
     */
    fulfillmentBySellerId: z
      .record(z.enum(["pickup", "delivery"]))
      .optional()
      .default({}),
    /** Сколько покупатель предлагает курьеру, по продавцам. */
    deliveryFeeBySellerId: z.record(z.coerce.number().int()).optional().default({}),
    /** Выбор точки самовывоза на товар (при ≥2 точках у товара). */
    pickupSelections: z
      .array(orderPickupSelectionSchema)
      .max(ORDER_ITEMS_MAX)
      .optional()
      .default([]),
    /**
     * Доставка СДЭК до пункта выдачи. Цену сервер пересчитывает сам по ключу
     * продавца: присланной сумме не доверяем, клиент шлёт только выбор.
     * Адрес заказа — адрес пункта, поэтому deliveryAddress тогда не нужен.
     */
    cdekShipment: cdekOrderSelectionSchema.nullable().optional(),
    /** Яндекс Доставка до пункта выдачи — так же, как СДЭК: только выбор. */
    yandexDeliveryShipment: yandexDeliveryOrderSelectionSchema.nullable().optional(),
    /** Яндекс «Экспресс» до двери: адрес покупателя идёт обычным путём, здесь — получатель. */
    yandexExpressShipment: yandexExpressOrderSelectionSchema.nullable().optional(),
    paymentMethod: z.enum(ORDER_PAYMENT_METHODS),
    priceOfferId: mongoIdSchema.optional(),
    groupBuyId: mongoIdSchema.optional(),
    /** Код шарера (`referralCode`) из `?aff=` — last-click attribution. */
    affiliateCode: z.string().trim().toUpperCase().max(32).optional(),
    /** Откуда пришёл покупатель — только в событие аналитики, в заказ не пишется. */
    marketingAttribution: marketingAttributionSchema,
    idempotencyKey: z
      .string({ required_error: "Укажите idempotencyKey" })
      .trim()
      .min(1, "Укажите idempotencyKey")
      .max(64),
  })
  .superRefine((body, ctx) => {
    // Одна строка на товар. Дубликаты productId ломали снапшот buy-N-free
    // (одна claim'ленная бесплатная единица применялась к каждой строке),
    // а также размывали оптовые пороги. Клиенты всегда шлют корзину,
    // сгруппированную по productId.
    const seenProductIds = new Set();
    for (const [index, item] of body.items.entries()) {
      const productId = String(item.productId);
      if (seenProductIds.has(productId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["items", index, "productId"],
          message:
            "Товар указан в заказе дважды — объедините количество в одну позицию",
        });
      }
      seenProductIds.add(productId);
    }

    const seenPickupProductIds = new Set();
    for (const [index, row] of (body.pickupSelections ?? []).entries()) {
      const productId = String(row.productId);
      if (seenPickupProductIds.has(productId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pickupSelections", index, "productId"],
          message: "Для товара указано несколько точек самовывоза",
        });
      }
      seenPickupProductIds.add(productId);
    }

    // Адрес нужен, как только хоть одно отправление едет к покупателю —
    // даже если общий способ заказа остался самовывозом.
    const anySellerDelivery = Object.values(body.fulfillmentBySellerId ?? {}).some(
      (method) => method === "delivery",
    );
    // У СДЭК адрес — это пункт выдачи, его подставит сервер.
    if (
      [
        body.cdekShipment,
        body.yandexDeliveryShipment,
        body.yandexExpressShipment,
      ].filter(Boolean).length > 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["yandexDeliveryShipment"],
        message: "Выберите одну службу доставки",
      });
    }
    if (
      (body.fulfillmentMethod === "delivery" || anySellerDelivery) &&
      !body.cdekShipment &&
      !body.yandexDeliveryShipment
    ) {
      const line = String(body.deliveryAddress ?? "").trim();
      if (!line) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryAddress"],
          message: "Адрес доставки обязателен",
        });
      }
    }
  });

export const orderLineItemSchema = z
  .object({
    _id: z.string().optional(),
    productId: z.unknown(),
    quantity: z.number(),
    unitPriceAtOrder: z.number().optional(),
    productNameAtOrder: z.string().optional(),
    status: z.enum(ORDER_STATUSES).optional(),
  })
  .passthrough();

export const orderFromApiSchema = z
  .object({
    _id: z.string(),
    items: z.array(orderLineItemSchema),
    totalAmount: z.number(),
    deliveryAddress: z.string(),
    paymentMethod: z.enum(ORDER_PAYMENT_METHODS),
    /** Когда прошла предоплата картой; null — заказ ещё ждёт денег. */
    prepaidPaidAt: z.union([z.string(), z.date(), z.null()]).optional(),
    status: z.enum(ORDER_STATUSES),
    fulfillmentMethod: z.enum(["pickup", "delivery"]).optional(),
    /** Отправления заказа — по одному на продавца. */
    shipments: z
      .array(
        z
          .object({
            sellerId: z.string(),
            fulfillmentMethod: z.enum(["pickup", "delivery"]),
          })
          // Снимок СДЭК и накладная живут в отправлении: без passthrough zod
          // молча срезал бы их, и продавец не увидел бы кнопку накладной.
          .passthrough(),
      )
      .optional(),
    shippingProvider: z.string().nullable().optional(),
    shippingServiceType: z.string().nullable().optional(),
    shippingTrackingNumber: z.string().nullable().optional(),
    shippingTrackingUrl: z.string().nullable().optional(),
    shippingExternalId: z.string().nullable().optional(),
    shippingCarrierStatus: z.string().nullable().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .passthrough();

/** `data` ответа `POST /order`. */
export const createOrderDataSchema = z.object({
  message: z.string(),
  order: orderFromApiSchema,
});

export const orderIdParamsSchema = z.object({
  orderId: mongoIdSchema,
});

/** Params действий над отправлением: отправление = заказ + продавец. */
export const orderShipmentParamsSchema = z.object({
  orderId: mongoIdSchema,
  sellerId: mongoIdSchema,
});

export const orderItemActionParamsSchema = z.object({
  orderId: mongoIdSchema,
  itemIndex: z.coerce.number().int().min(0, "itemIndex должен быть целым числом >= 0"),
});

/** Body `PATCH /order/:orderId/shipment/status` — продавец двигает своё отправление. */
export const advanceShipmentStatusBodySchema = z.object({
  nextStatus: z.enum(ORDER_SHIPMENT_ADVANCE_STATUSES),
});

/** Синхрон с `server/models/InstallmentContractModel.js` — `cancellationReason.maxlength`. */
export const ORDER_ITEM_CANCELLATION_REASON_MAX_LENGTH = 2000;

/**
 * Body отмены: `PATCH /order/:orderId/cancelled` и
 * `PATCH /order/:orderId/items/:itemIndex/cancelled` (рассрочка — причина).
 */
export const orderItemCancelBodySchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(1, "Причина отмены не может быть пустой")
      .max(
        ORDER_ITEM_CANCELLATION_REASON_MAX_LENGTH,
        `Причина отмены не более ${ORDER_ITEM_CANCELLATION_REASON_MAX_LENGTH} символов`,
      )
      .optional(),
  })
  .default({});

export const updateOrderStatusBodySchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

/** Query `GET /order/all`. */
export const getAllOrdersQuerySchema = z.object({
  page: optionalPageQuery,
  limit: optionalLimitQuery,
  status: z.enum(ORDER_STATUSES).optional(),
});

/** Query `GET /order` (мои заказы). */
export const getMyOrdersQuerySchema = z.object({
  page: optionalPageQuery,
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

/** Синхрон с `server/validations/order/getMySalesValidation.js`. */
export const MY_SALES_SEARCH_MAX_LENGTH = 100;
export const MY_SALES_PRODUCT_IDS_QUERY_MAX_LENGTH = 2800;
export const MY_SALES_MAX_PRODUCT_IDS_IN_FILTER = 50;

/** Query `GET /order/sales`. */
export const getMySalesQuerySchema = z.object({
  page: optionalPageQuery,
  limit: optionalLimitQuery,
  status: z.enum(ORDER_STATUSES).optional(),
  search: optionalTrimmedString.refine(
    (value) => value === undefined || value.length <= MY_SALES_SEARCH_MAX_LENGTH,
    `search не более ${MY_SALES_SEARCH_MAX_LENGTH} символов`,
  ),
  productIds: optionalTrimmedString
    .refine(
      (value) =>
        value === undefined || value.length <= MY_SALES_PRODUCT_IDS_QUERY_MAX_LENGTH,
      `productIds не длиннее ${MY_SALES_PRODUCT_IDS_QUERY_MAX_LENGTH} символов`,
    )
    .superRefine((value, ctx) => {
      if (value === undefined) return;
      const parts = value
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      if (parts.length > MY_SALES_MAX_PRODUCT_IDS_IN_FILTER) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `не более ${MY_SALES_MAX_PRODUCT_IDS_IN_FILTER} товаров в фильтре`,
        });
        return;
      }
      for (const id of parts) {
        if (!/^[a-f\d]{24}$/i.test(id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "неверный идентификатор товара в productIds",
          });
          return;
        }
      }
    }),
});
