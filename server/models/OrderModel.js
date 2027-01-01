import mongoose from "mongoose";
import {
  SHIPPING_CARRIER_STATUS_MAX_LENGTH,
  SHIPPING_EXTERNAL_ID_MAX_LENGTH,
  SHIPPING_PROVIDERS,
  SHIPPING_SERVICE_TYPES,
  SHIPPING_TRACKING_NUMBER_MAX_LENGTH,
  SHIPPING_TRACKING_URL_MAX_LENGTH,
} from "@molha/api-contract";

import { ADDRESS_LINE_MAX_LENGTH } from "../constants/dadataConstants.js";
import { POINTS_PAYMENT_STATES } from "../constants/loyaltyPointsConstants.js";

import {
  ORDER_LINE_ITEM_QUANTITY_MIN,
  ORDER_PAYMENT_METHODS,
  ORDER_SCHEMA_VERSION,
  ORDER_STATUSES,
  ORDER_STATUS_PENDING,
} from "../constants/orderConstants.js";

const BuyerPassportShareSchema = new mongoose.Schema(
  {
    /** Plain snapshot или AES-GCM vault blob (`__vault: 1`). */
    passport: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    passportSelfiePhotoUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  { _id: false },
);

const OrderLineItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: ORDER_LINE_ITEM_QUANTITY_MIN,
    },
    unitPriceAtOrder: {
      type: Number,
      required: true,
      min: 0,
    },
    promoCodeAtOrder: {
      type: String,
      default: null,
      trim: true,
      maxlength: 32,
    },
    promoDiscountPercentAtOrder: {
      type: Number,
      default: null,
      min: 1,
      max: 99,
    },
    productNameAtOrder: {
      type: String,
      required: true,
      trim: true,
    },
    /**
     * Продавец позиции на момент заказа.
     *
     * Раньше продавец каждый раз выяснялся через `populate` товара, и связь
     * рвалась вместе с удалением товара. Отправление (заказ + продавец) без
     * этого поля не собрать: группировать не по чему.
     */
    sellerIdAtOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    /** Подтверждённый тип исполнения на момент заказа. Старые заказы без поля. */
    productFulfillmentClassAtOrder: {
      type: String,
      default: null,
    },
    productCategoryAtOrder: {
      type: String,
      default: null,
      trim: true,
    },
    productDealTypeAtOrder: {
      type: String,
      default: null,
      trim: true,
    },
    productCategoryIdAtOrder: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: ORDER_STATUSES,
      default: ORDER_STATUS_PENDING,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    /** Когда позиция вернулась продавцу: отказ у двери, неудачное вручение. */
    returnedAt: {
      type: Date,
      default: null,
    },
    /** Кто оформил возврат — покупатель отказался или продавец принял назад. */
    returnedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    /**
     * Служба доставки сообщила «Не вручён» — позицию отменили сами.
     * Товар при этом ещё едет обратно продавцу.
     */
    carrierNotDeliveredAt: {
      type: Date,
      default: null,
    },
    /**
     * Отменённая позиция, посылка которой едет обратно: остаток держим
     * занятым, пока служба не вручит возврат продавцу, — иначе товар
     * продался бы второй раз, пока его нет на руках.
     */
    awaitingCarrierReturn: {
      type: Boolean,
      default: false,
    },
    deliveredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    loyaltyPointsAwarded: {
      type: Boolean,
      default: false,
    },
    loyaltyPointsEarned: {
      type: Number,
      default: 0,
      min: 0,
    },
    loyaltyPointsPerUnitAtOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
    loyaltyPointsReservedTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    loyaltyPointsReserveReleased: {
      type: Boolean,
      default: false,
    },
    /**
     * Оплата позиции баллами (товар за баллы). Баллы покупателя лежат в его
     * резерве (`held`), продавцу уходят при подтверждении или по таймеру после
     * вручения (`released`), при отмене возвращаются покупателю (`refunded`).
     * У рублёвой позиции state = null, остальные поля нулевые.
     */
    pointsPriceAtOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
    pointsPaidTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    pointsPaymentState: {
      type: String,
      enum: [...POINTS_PAYMENT_STATES, null],
      default: null,
    },
    pointsCommissionTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    pointsSettledAt: { type: Date, default: null },
    pickupLocationIdAtOrder: {
      type: String,
      default: null,
      trim: true,
      maxlength: 64,
    },
    pickupAddressAtOrder: {
      type: String,
      default: null,
      trim: true,
      maxlength: 100,
    },
    pickupLatAtOrder: {
      type: Number,
      default: null,
      min: -90,
      max: 90,
    },
    pickupLonAtOrder: {
      type: Number,
      default: null,
      min: -180,
      max: 180,
    },
    /** Кто привёл покупателя по партнёрской ссылке объявления. */
    affiliateReferrerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    affiliateStatus: {
      type: String,
      enum: ["none", "pending", "paid", "skipped_no_program", "skipped_antifraud"],
      default: "none",
    },
    affiliateAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    affiliatePercentUsed: {
      type: Number,
      default: null,
      min: 0,
    },
    affiliatePaidAt: {
      type: Date,
      default: null,
    },
    /** Снимок способа выплаты партнёру: points | rubDebt. */
    affiliatePayoutMode: {
      type: String,
      enum: ["points", "rubDebt"],
      default: "points",
    },
    /** Бесплатные шт. по акции «Бесплатно от N» (0|1). */
    buyNFreeUnitsAtOrder: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    buyNFreeProgressApplied: {
      type: Boolean,
      default: false,
    },
    buyNFreeProgressAction: {
      type: String,
      enum: ["increment", "reset"],
      default: null,
    },
    buyNFreeProgressCountBefore: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: true },
);

/**
 * Отправление — заказ плюс один продавец.
 *
 * Хранится только способ получения: он выбирается покупателем и из позиций не
 * выводится. Состав и статус отправления считаются из `items` по
 * `sellerIdAtOrder` — дублировать их здесь нельзя, разъедутся при первой же
 * смене статуса позиции.
 */
const OrderShipmentSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fulfillmentMethod: {
      type: String,
      required: true,
      enum: ["pickup", "delivery"],
      default: "pickup",
    },
    /**
     * Кто везёт: свободный курьер Gitorg или сам продавец.
     *
     * Без этого «Обзор» предлагал бы курьерам заказы продавцов, которые
     * возят сами, — они на такое не подписывались.
     */
    courierDelivery: { type: Boolean, default: false },
    /**
     * Кто везёт отправление: продавец, курьеры Gitorg или внешняя служба.
     *
     * Снимок на момент заказа: продавец может позже сменить перевозчика на
     * товаре, а это отправление уже едет по прежней договорённости.
     */
    deliveryCarrier: { type: String, trim: true, default: "" },
    /**
     * Заказ у внешней службы: её id у нас, наш номер у неё и её статус.
     *
     * Живут на отправлении, а не на заказе: в смешанном заказе у каждого
     * продавца своя служба и свой номер.
     */
    shippingProvider: { type: String, trim: true, default: "" },
    shippingExternalId: { type: String, trim: true, default: "" },
    /** id заказа у службы: по нему Wayset отдаёт статус и принимает отмену. */
    shippingCarrierOrderId: { type: String, trim: true, default: "" },
    /** Ссылка, по которой покупатель видит курьера. */
    shippingTrackingUrl: { type: String, trim: true, default: "" },
    /**
     * Курьер службы: имя, телефон и машина.
     *
     * Телефон здесь есть, в отличие от курьеров Gitorg: чужого курьера
     * внутри заказа не вызвать, и без номера стороны не могут его найти.
     */
    shippingCourier: {
      type: {
        name: { type: String, trim: true, default: "" },
        phone: { type: String, trim: true, default: "" },
        vehicleMake: { type: String, trim: true, default: "" },
        vehicleColor: { type: String, trim: true, default: "" },
        vehiclePlate: { type: String, trim: true, default: "" },
      },
      default: null,
    },
    shippingCarrierStatus: { type: String, trim: true, default: "" },
    shippingSyncedAt: { type: Date, default: null },
    /**
     * Сколько покупатель предлагает курьеру. У самовывоза всегда 0.
     * Платформа деньги не проводит — это заявленная сумма, но хранить её
     * надо: иначе спор разбирать не по чему.
     */
    deliveryFeeRub: { type: Number, default: 0, min: 0 },
    /**
     * Доставка по тарифу продавца, когда он везёт сам.
     *
     * Отдельно от `deliveryFeeRub`: та — предложение покупателя курьеру
     * Gitorg, которое покупатель же и поднимает, пока курьер не нашёлся.
     * Здесь наоборот — цена продавца, и торга по ней нет.
     */
    sellerDeliveryFeeRub: { type: Number, default: 0, min: 0 },
    /** Километраж по дорогам, по которому посчитали тариф. */
    sellerDeliveryDistanceKm: { type: Number, default: null },
    /**
     * Откуда километраж: `road` — маршрут по дорогам, `estimate` — прямая с
     * поправкой, когда ни один маршрутизатор не ответил. Нужен при споре о
     * сумме: видно, чем именно её посчитали.
     */
    sellerDeliveryDistanceSource: {
      type: String,
      enum: ["road", "estimate", null],
      default: null,
    },
    /**
     * Ставка комиссии площадки снимком на момент заказа.
     *
     * Снимок, а не чтение вживую: ставку можно поменять, но к уже
     * оформленным заказам это отношения иметь не должно — продавец видел
     * одно, а получил бы другое.
     */
    platformCommissionPercentAtOrder: { type: Number, default: null, min: 0 },
    /**
     * Тариф снимком на момент заказа — по той же причине, что и реквизиты:
     * продавец может поменять цены, пока заказ едет, и покупателю нельзя
     * пересчитать сумму задним числом.
     */
    sellerDeliveryTariffAtOrder: {
      paid: { type: Boolean, default: false },
      baseFeeRub: { type: Number, default: 0, min: 0 },
      perKmRub: { type: Number, default: 0, min: 0 },
      freeFromRub: { type: Number, default: 0, min: 0 },
      _id: false,
    },
    /**
     * Доставка СДЭК до пункта выдачи — снимок на момент заказа: тариф, цена,
     * срок и сам пункт. Цена информационная: покупатель платит её СДЭК при
     * получении, в totalAmount она не входит (решение 21.09.2026).
     */
    cdekShipmentAtOrder: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    /**
     * Накладная СДЭК, созданная продавцом: uuid заказа в СДЭК, трек-номер
     * (cdek_number приходит не сразу — СДЭК обрабатывает заказ асинхронно),
     * пункт приёма и последняя ошибка от службы.
     */
    cdekWaybill: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    /**
     * Яндекс Доставка до пункта выдачи — снимок: цена доставки для покупателя,
     * комиссия Яндекса за приём оплаты (платит продавец), срок, пункт выдачи и
     * пункт сдачи продавца. Покупатель платит Яндексу картой в пункте.
     */
    yandexDeliveryShipmentAtOrder: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    /**
     * Заявка в Яндекс Доставку, созданная продавцом: request_id, статус из
     * Яндекса, ссылка отслеживания, отмена.
     */
    yandexDeliveryRequest: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    /**
     * Яндекс «Экспресс» до двери — снимок: цена доставки (покупатель платит
     * курьеру картой вместе с товаром), откуда забирает курьер, куда везёт.
     */
    yandexExpressShipmentAtOrder: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    /** Вызов курьера «Экспресса»: claim_id, статус, цена, код передачи. */
    yandexExpressClaim: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    /**
     * Продавец подтвердил, что перевод дошёл.
     *
     * Курьер не касается денег продавца, поэтому перед вручением нужно третье
     * рукопожатие: покупатель перевёл → продавец подтвердил → курьер отдал.
     */
    paymentConfirmedAt: { type: Date, default: null },
    /**
     * Реквизиты продавца снимком на момент заказа.
     *
     * Снимок, а не чтение вживую: если аккаунт продавца уведут посреди
     * заказа, покупатель не должен перевести деньги новому владельцу.
     */
    sellerPayoutRequisites: { type: String, default: "", trim: true, maxlength: 120 },
    /** Курьер, принявший отправление в «Обзоре». */
    courierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    courierAssignedAt: { type: Date, default: null },
    /**
     * Коды передачи. Продавец показывает свой курьеру, покупатель — свой при
     * вручении: последовательных кнопок мало, продавец мог бы объявить
     * передачу, пока курьер ещё едет.
     *
     * Храним как есть, а не хешем: код надо показать тому, кто его называет,
     * и он живёт минуты. Защита — счётчик попыток, а не необратимость.
     */
    handoverCode: { type: String, default: "" },
    handoverCodeIssuedAt: { type: Date, default: null },
    handoverAttempts: { type: Number, default: 0, min: 0 },
    /** Код вручения покупателю: генерируется при `delivered`. */
    deliveryCode: { type: String, default: "" },
    deliveryCodeIssuedAt: { type: Date, default: null },
    deliveryAttempts: { type: Number, default: 0, min: 0 },
    /** Спор: товар вне контроля, разбирается модератором. */
    disputeOpenedAt: { type: Date, default: null },
    disputeOpenedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    disputeReason: { type: String, default: "", trim: true, maxlength: 500 },
    disputeResolvedAt: { type: Date, default: null },
    /** Кто и чем закрыл спор: лог ротируется, а разбор нужен в истории. */
    disputeResolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    disputeOutcome: { type: String, trim: true, default: "" },
    /** Курьеры, которым отказали по этому отправлению: назад их не пускаем. */
    declinedCourierIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
  },
  { _id: false },
);

const OrderSchema = new mongoose.Schema(
  {
    userBuyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [OrderLineItemSchema],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: "Заказ должен содержать хотя бы одну позицию",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    /**
     * Заказ товаров за баллы: totalAmount у него 0 (рублей за товар нет),
     * сумма в баллах — здесь. Доставка, если платная, идёт рублями как обычно.
     */
    paidWithLoyaltyPoints: {
      type: Boolean,
      default: false,
    },
    loyaltyPointsTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
      maxlength: ADDRESS_LINE_MAX_LENGTH,
    },
    deliveryAddressFlat: {
      type: String,
      trim: true,
      required: false,
      default: "",
    },
    /** Координаты адреса доставки: без них внешняя служба заказ не примет. */
    deliveryAddressGeo: {
      type: {
        lat: { type: Number },
        lon: { type: Number },
      },
      _id: false,
      default: null,
    },
    deliveryAddressFiasId: {
      type: String,
      trim: true,
      default: "",
    },
    /**
     * Способ получения на весь заказ.
     *
     * Остаётся для совместимости и как фолбэк для заказов до отправлений;
     * актуальный способ у каждого отправления свой — см. `shipments`.
     */
    fulfillmentMethod: {
      type: String,
      required: true,
      enum: ["pickup", "delivery"],
      default: "pickup",
    },
    shipments: {
      type: [OrderShipmentSchema],
      default: [],
    },
    /** Каркас под СДЭК / Яндекс / Почту; заполняется вручную / API позже. */
    shippingProvider: {
      type: String,
      default: null,
      validate: {
        validator: (value) => value == null || SHIPPING_PROVIDERS.includes(value),
        message: "Неизвестный провайдер доставки",
      },
    },
    shippingServiceType: {
      type: String,
      default: null,
      validate: {
        validator: (value) => value == null || SHIPPING_SERVICE_TYPES.includes(value),
        message: "Неизвестный тип доставки",
      },
    },
    shippingTrackingNumber: {
      type: String,
      trim: true,
      maxlength: SHIPPING_TRACKING_NUMBER_MAX_LENGTH,
      default: null,
    },
    shippingTrackingUrl: {
      type: String,
      trim: true,
      maxlength: SHIPPING_TRACKING_URL_MAX_LENGTH,
      default: null,
    },
    shippingExternalId: {
      type: String,
      trim: true,
      maxlength: SHIPPING_EXTERNAL_ID_MAX_LENGTH,
      default: null,
    },
    shippingCarrierStatus: {
      type: String,
      trim: true,
      maxlength: SHIPPING_CARRIER_STATUS_MAX_LENGTH,
      default: null,
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ORDER_PAYMENT_METHODS,
    },
    /**
     * Предоплата картой. Заполняется только подтверждённым платежом, а не
     * фактом перехода покупателя на форму оплаты.
     */
    prepaidPaidAt: { type: Date, default: null },
    prepaidPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    /**
     * Срок оплаты по СБП: ставится, когда продавец подтвердил заказ. Не
     * оплачен к сроку — крон отменяет заказ, за 3 часа напоминает покупателю.
     */
    prepaymentDueAt: { type: Date, default: null },
    prepaymentReminderSentAt: { type: Date, default: null },
    /** Заказ отменён кроном за неоплату. */
    prepaymentExpiredAt: { type: Date, default: null },
    status: {
      type: String,
      required: true,
      enum: ORDER_STATUSES,
      default: ORDER_STATUS_PENDING,
    },
    schemaVersion: {
      type: Number,
      required: true,
      default: ORDER_SCHEMA_VERSION,
    },
    groupBuyId: { type: mongoose.Schema.Types.ObjectId, ref: "GroupBuy" },
    priceOfferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProductPriceOffer",
      default: null,
    },
    installmentContractId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InstallmentContract",
      default: null,
    },
    /** Audit: buyer consented to share passport with seller (no PII values). */
    passportShareConsentAt: {
      type: Date,
      default: null,
    },
    /** Snapshot at installment checkout; cleared on cancel. */
    buyerPassportShare: {
      type: BuyerPassportShareSchema,
      default: null,
    },
  },
  { timestamps: true },
);

OrderSchema.index({ userBuyerId: 1, createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });

/** GET /order/sales, open-sales lookup, soldQuantity $lookup по productId. */
OrderSchema.index(
  { "items.productId": 1, createdAt: -1 },
  { name: "items_productId_created" },
);

/** Крон срока оплаты: неоплаченные заказы по СБП. */
OrderSchema.index(
  { paymentMethod: 1, prepaidPaidAt: 1, status: 1, prepaymentDueAt: 1 },
  { name: "prepayment_deadline" },
);

/**
 * Крон разморозки баллов: позиции за баллы, у которых вышел срок после
 * вручения. Срок считается от deliveredAt, а не от своего поля: «Доставлен»
 * ставят пять разных путей (продавец, курьер, СДЭК, Яндекс, ЛОБО), и
 * забытый в одном из них таймер оставил бы баллы продавца висеть навсегда.
 */
OrderSchema.index(
  { "items.pointsPaymentState": 1, "items.deliveredAt": 1 },
  {
    name: "points_payment_due_for_release",
    partialFilterExpression: { paidWithLoyaltyPoints: true },
  },
);

export default mongoose.model("Order", OrderSchema);
