import { createAsyncRouter } from "../utils/createAsyncRouter.js";
import {
  getStaffBroadcastRecipientsCountController,
  postStaffBroadcastNotificationController,
  getStaffCourierApplicationsController,
  patchStaffCourierModerationController,
  getStaffSafeDealApplicationsController,
  patchStaffSafeDealModerationController,
  getStaffDisputesController,
  postStaffResolveDisputeController,
  getStaffShippingCarriersController,
  patchStaffShippingCarrierController,
  getStaffShippingCarrierInfoController,
  putStaffShippingCarrierInfoController,
  patchSellerProductModerationTrustController,
  getStaffAccountMediaCleanupJobsController,
  getStaffAccountMediaCleanupJobController,
  patchStaffAccountMediaCleanupFileController,
} from "../controllers/index.js";
import {
  staffCourierListValidation,
  staffCourierModerationValidation,
  staffSafeDealListValidation,
  staffSafeDealModerationValidation,
  staffDisputeListValidation,
  staffResolveDisputeValidation,
  shippingCarrierToggleValidation,
  shippingCarrierInfoValidation,
  productModerationTrustValidation,
  accountMediaCleanupJobIdValidation,
  accountMediaCleanupReviewValidation,
} from "../validations/index.js";
import { checkProductModeratorMW } from "../middlewares/checkProductModeratorMW.js";
import { staffBroadcastNotificationValidation } from "../validations/user/staffBroadcastNotificationValidation.js";
import { checkAuthMW, checkAdminMW } from "../middlewares/index.js";

const router = createAsyncRouter();

// путь в createApp: /staff
router.get(
  "/broadcast-notifications/recipients-count",
  checkAuthMW,
  checkAdminMW,
  getStaffBroadcastRecipientsCountController,
);
router.post(
  "/broadcast-notifications",
  checkAuthMW,
  checkAdminMW,
  staffBroadcastNotificationValidation,
  postStaffBroadcastNotificationController,
);

// Модерация курьеров доступна админам И модераторам — как модерация товаров.
router.get(
  "/couriers",
  checkAuthMW,
  checkProductModeratorMW,
  staffCourierListValidation,
  getStaffCourierApplicationsController,
);
router.patch(
  "/couriers/:userId/moderation",
  checkAuthMW,
  checkProductModeratorMW,
  staffCourierModerationValidation,
  patchStaffCourierModerationController,
);

// Заявки на безопасную сделку модерируют те же, кто и курьеров: проверка
// сводится к сверке ИНН с ЕГРЮЛ/ЕГРИП, отдельной роли под это не нужно.
router.get(
  "/safe-deal",
  checkAuthMW,
  checkProductModeratorMW,
  staffSafeDealListValidation,
  getStaffSafeDealApplicationsController,
);
router.patch(
  "/safe-deal/:userId/moderation",
  checkAuthMW,
  checkProductModeratorMW,
  staffSafeDealModerationValidation,
  patchStaffSafeDealModerationController,
);

// Споры по отправлениям разбирают те же, кто модерирует курьеров.
router.get(
  "/shipment-disputes",
  checkAuthMW,
  checkProductModeratorMW,
  staffDisputeListValidation,
  getStaffDisputesController,
);
router.post(
  "/shipment-disputes/:orderId/:sellerId/resolve",
  checkAuthMW,
  checkProductModeratorMW,
  staffResolveDisputeValidation,
  postStaffResolveDisputeController,
);

// Службы доставки включает и выключает только админ: это решение о том,
// что вообще предлагать продавцам и покупателям.
router.get(
  "/shipping-carriers",
  checkAuthMW,
  checkAdminMW,
  getStaffShippingCarriersController,
);
router.patch(
  "/shipping-carriers/:carrierId",
  checkAuthMW,
  checkAdminMW,
  shippingCarrierToggleValidation,
  patchStaffShippingCarrierController,
);
// Справку о службе (график, телефон) службы по API не отдают — её пишет админ.
router.get(
  "/shipping-carriers/info",
  checkAuthMW,
  checkAdminMW,
  getStaffShippingCarrierInfoController,
);
router.put(
  "/shipping-carriers/:carrierId/info",
  checkAuthMW,
  checkAdminMW,
  shippingCarrierInfoValidation,
  putStaffShippingCarrierInfoController,
);

// Публикацию без модерации выдаёт только админ: это отказ от проверки чужого
// контента, а не работа с очередью, поэтому модератору такого права не даём.
router.patch(
  "/sellers/:userId/product-moderation-trust",
  checkAuthMW,
  checkAdminMW,
  productModerationTrustValidation,
  patchSellerProductModerationTrustController,
);

router.get(
  "/account-media-cleanup",
  checkAuthMW,
  checkAdminMW,
  getStaffAccountMediaCleanupJobsController,
);
router.get(
  "/account-media-cleanup/:jobId",
  checkAuthMW,
  checkAdminMW,
  accountMediaCleanupJobIdValidation,
  getStaffAccountMediaCleanupJobController,
);
router.patch(
  "/account-media-cleanup/:jobId/files",
  checkAuthMW,
  checkAdminMW,
  accountMediaCleanupReviewValidation,
  patchStaffAccountMediaCleanupFileController,
);

export { router as staffRouter };
