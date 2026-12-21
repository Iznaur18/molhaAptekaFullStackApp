import {
  createLoyaltyPointsPaymentController,
  createOrderPaymentController,
  createIosPhysicalOrderPaymentController,
  createPlatformServicePaymentController,
  createUsersMonthlyDonationPaymentController,
  getMyPaymentController,
  getPaymentConfigController,
  postYookassaWebhookController,
} from "../controllers/index.js";
import { checkAuthMW } from "../middlewares/index.js";
import {
  loyaltyPointsPaymentValidation,
  orderPaymentValidation,
  paymentIdParamsValidation,
  platformServicePaymentValidation,
  usersMonthlyDonationPaymentValidation,
} from "../validations/index.js";
import { createAsyncRouter } from "../utils/createAsyncRouter.js";

const router = createAsyncRouter();

// путь в createApp: /payments
router.get("/config", getPaymentConfigController);

// Уведомление от ЮKassa — без авторизации: у банка нет наших кук.
// Тело не является доказательством: статус перезапрашивается в API.
router.post("/yookassa/webhook", postYookassaWebhookController);

router.post(
  "/loyalty-points",
  checkAuthMW,
  loyaltyPointsPaymentValidation,
  createLoyaltyPointsPaymentController,
);

router.post(
  "/users-monthly-donation",
  checkAuthMW,
  usersMonthlyDonationPaymentValidation,
  createUsersMonthlyDonationPaymentController,
);

router.post(
  "/order/:orderId",
  checkAuthMW,
  orderPaymentValidation,
  createOrderPaymentController,
);

router.post(
  "/order/:orderId/ios-physical",
  checkAuthMW,
  orderPaymentValidation,
  createIosPhysicalOrderPaymentController,
);

router.post(
  "/service/:serviceKind/:targetId",
  checkAuthMW,
  platformServicePaymentValidation,
  createPlatformServicePaymentController,
);

// Ниже маршрутов с фиксированным префиксом: иначе `/config` уедет сюда.
router.get(
  "/:paymentId",
  checkAuthMW,
  paymentIdParamsValidation,
  getMyPaymentController,
);

export { router as paymentRouter };
