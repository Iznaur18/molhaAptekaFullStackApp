import { createAsyncRouter } from "../utils/createAsyncRouter.js";

import {
  makeOrderController,
  getIosPhysicalPaymentEligibilityController,
  postShippingEstimateController,
  postCdekQuoteController,
  getCdekDeliveryPointsController,
  getCdekAvailabilityController,
  getYandexDeliveryAvailabilityController,
  getYandexDeliveryPointsController,
  postYandexDeliveryQuoteController,
  postYandexDeliveryRequestController,
  getYandexDeliveryRequestController,
  getYandexDeliveryLabelController,
  postYandexExpressQuoteController,
  postYandexExpressClaimController,
  getYandexExpressClaimController,
  postCdekWaybillController,
  getCdekWaybillController,
  getCdekReceptionPointsController,
  getCdekLabelController,
  postCdekIntakeController,
  postSellerDeliveryQuoteController,
  getShippingCarriersController,
  getShippingCarrierInfoController,
  getMyOrdersController,
  getMySalesController,
  getMyOrdersActionCountController,
  getMySalesActionCountController,
  getAllOrdersController,
  updateOrderStatusController,
  advanceMyShipmentStatusController,
  raiseDeliveryFeeController,
  cancelOrderShipmentController,
  markOrderItemShippedBySellerController,
  markOrderItemDeliveredBySellerController,
  markOrderItemReturnedBySellerController,
  markOrderItemCancelledBySellerController,
  confirmOrderItemByBuyerController,
} from "../controllers/index.js";
import {
  checkAuthMW,
  checkAdminMW,
  addressSuggestRateLimiter,
  orderCreateRateLimiter,
  orderItemActionRateLimiter,
} from "../middlewares/index.js";
import {
  makeOrderValidation,
  sellerDeliveryQuoteValidation,
  shippingEstimateValidation,
  cdekQuoteValidation,
  cdekDeliveryPointsValidation,
  cdekAvailabilityValidation,
  yandexDeliveryPointsValidation,
  yandexDeliveryQuoteValidation,
  yandexExpressQuoteValidation,
  cdekWaybillValidation,
  cdekWaybillParamsValidation,
  cdekReceptionPointsValidation,
  cdekIntakeValidation,
  updateOrderStatusValidation,
  iosPhysicalPaymentValidation,
  getAllOrdersValidation,
  getMyOrdersValidation,
  getMySalesValidation,
  orderCancelValidation,
  orderItemActionValidation,
  orderItemCancelValidation,
  advanceShipmentStatusValidation,
  shipmentDeliveryFeeValidation,
} from "../validations/index.js";

const router = createAsyncRouter();

router.get(
  "/all",
  checkAuthMW,
  checkAdminMW,
  getAllOrdersValidation,
  getAllOrdersController,
);
router.get("/action-count", checkAuthMW, getMyOrdersActionCountController);
router.get("/", checkAuthMW, getMyOrdersValidation, getMyOrdersController);
router.get("/sales/action-count", checkAuthMW, getMySalesActionCountController);
router.get("/sales", checkAuthMW, getMySalesValidation, getMySalesController);
// Список служб задаёт админ, поэтому клиент спрашивает его у нас, а не
// держит копию в константах.
router.get("/shipping-carriers", checkAuthMW, getShippingCarriersController);
// Справки по службам для кнопки «!» рядом с выбором доставки.
router.get("/shipping-carriers/info", checkAuthMW, getShippingCarrierInfoController);

// Расчёт доставки внешней службой до оформления: покупатель должен знать
// сумму заранее, а не узнавать её у двери.
// СДЭК: расчёт по ключам самого продавца и его же справочник пунктов выдачи.
router.post(
  "/cdek-quote",
  checkAuthMW,
  orderCreateRateLimiter,
  cdekQuoteValidation,
  postCdekQuoteController,
);
router.get(
  "/cdek-availability",
  checkAuthMW,
  cdekAvailabilityValidation,
  getCdekAvailabilityController,
);
// Яндекс Доставка: предлагает ли её продавец (корзина спрашивает до расчёта).
router.get(
  "/yandex-delivery-availability",
  checkAuthMW,
  cdekAvailabilityValidation,
  getYandexDeliveryAvailabilityController,
);
router.get(
  "/yandex-delivery-points",
  checkAuthMW,
  yandexDeliveryPointsValidation,
  getYandexDeliveryPointsController,
);
router.post(
  "/yandex-express-quote",
  checkAuthMW,
  yandexExpressQuoteValidation,
  postYandexExpressQuoteController,
);
router.post(
  "/yandex-delivery-quote",
  checkAuthMW,
  yandexDeliveryQuoteValidation,
  postYandexDeliveryQuoteController,
);
router.get(
  "/cdek-reception-points",
  checkAuthMW,
  cdekReceptionPointsValidation,
  getCdekReceptionPointsController,
);
// Накладная СДЭК — только продавец своей отправки (проверяет сервис).
router.post(
  "/:orderId/cdek-waybill",
  checkAuthMW,
  orderItemActionRateLimiter,
  cdekWaybillValidation,
  postCdekWaybillController,
);
router.get(
  "/:orderId/cdek-waybill",
  checkAuthMW,
  cdekWaybillParamsValidation,
  getCdekWaybillController,
);
// Заявка в Яндекс Доставку — только продавец своей отправки (проверяет сервис).
// «Экспресс»: продавец вызывает курьера Яндекса и следит за ним.
router.post(
  "/:orderId/yandex-express-claim",
  checkAuthMW,
  orderItemActionRateLimiter,
  cdekWaybillParamsValidation,
  postYandexExpressClaimController,
);
router.get(
  "/:orderId/yandex-express-claim",
  checkAuthMW,
  cdekWaybillParamsValidation,
  getYandexExpressClaimController,
);
router.post(
  "/:orderId/yandex-delivery-request",
  checkAuthMW,
  orderItemActionRateLimiter,
  cdekWaybillParamsValidation,
  postYandexDeliveryRequestController,
);
router.get(
  "/:orderId/yandex-delivery-request",
  checkAuthMW,
  cdekWaybillParamsValidation,
  getYandexDeliveryRequestController,
);
router.get(
  "/:orderId/yandex-delivery-label",
  checkAuthMW,
  orderItemActionRateLimiter,
  cdekWaybillParamsValidation,
  getYandexDeliveryLabelController,
);
router.get(
  "/:orderId/cdek-label",
  checkAuthMW,
  orderItemActionRateLimiter,
  cdekWaybillParamsValidation,
  getCdekLabelController,
);
router.post(
  "/:orderId/cdek-intake",
  checkAuthMW,
  orderItemActionRateLimiter,
  cdekIntakeValidation,
  postCdekIntakeController,
);
router.get(
  "/cdek-delivery-points",
  checkAuthMW,
  cdekDeliveryPointsValidation,
  getCdekDeliveryPointsController,
);

router.post(
  "/shipping-estimate",
  checkAuthMW,
  orderCreateRateLimiter,
  shippingEstimateValidation,
  postShippingEstimateController,
);
// Доставка продавцом: тариф и расстояние по дорогам тем же расчётом, что и
// в заказе. Лимит как у подсказок адреса — корзина пересчитывает при каждой
// смене адреса, а заказ ещё не создаётся.
router.post(
  "/seller-delivery-quote",
  checkAuthMW,
  addressSuggestRateLimiter,
  sellerDeliveryQuoteValidation,
  postSellerDeliveryQuoteController,
);
router.post(
  "/",
  checkAuthMW,
  orderCreateRateLimiter,
  makeOrderValidation,
  makeOrderController,
);
router.get(
  "/:orderId/ios-physical-payment",
  checkAuthMW,
  iosPhysicalPaymentValidation,
  getIosPhysicalPaymentEligibilityController,
);
router.patch(
  "/:orderId/status",
  checkAuthMW,
  checkAdminMW,
  updateOrderStatusValidation,
  updateOrderStatusController,
);
router.patch(
  "/:orderId/shipment/:sellerId/delivery-fee",
  checkAuthMW,
  orderItemActionRateLimiter,
  shipmentDeliveryFeeValidation,
  raiseDeliveryFeeController,
);
router.patch(
  "/:orderId/shipment/status",
  checkAuthMW,
  orderItemActionRateLimiter,
  advanceShipmentStatusValidation,
  advanceMyShipmentStatusController,
);
// Отмена заказа целиком: одна кнопка вместо клика по каждой позиции.
router.patch(
  "/:orderId/shipment/:sellerId/cancelled",
  checkAuthMW,
  orderItemActionRateLimiter,
  orderCancelValidation,
  cancelOrderShipmentController,
);
router.patch(
  "/:orderId/items/:itemIndex/shipped",
  checkAuthMW,
  orderItemActionRateLimiter,
  orderItemActionValidation,
  markOrderItemShippedBySellerController,
);
router.patch(
  "/:orderId/items/:itemIndex/cancelled",
  checkAuthMW,
  orderItemActionRateLimiter,
  orderItemCancelValidation,
  markOrderItemCancelledBySellerController,
);
router.patch(
  "/:orderId/items/:itemIndex/delivered",
  checkAuthMW,
  orderItemActionRateLimiter,
  orderItemActionValidation,
  markOrderItemDeliveredBySellerController,
);
router.patch(
  "/:orderId/items/:itemIndex/returned",
  checkAuthMW,
  orderItemActionRateLimiter,
  orderItemActionValidation,
  markOrderItemReturnedBySellerController,
);
router.patch(
  "/:orderId/items/:itemIndex/confirm",
  checkAuthMW,
  orderItemActionRateLimiter,
  orderItemActionValidation,
  confirmOrderItemByBuyerController,
);

export { router as orderRouter };
