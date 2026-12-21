import { successRes } from "../../services/http/index.js";
import { resolveIosPhysicalOrderPaymentEligibility } from "../../services/payments/resolveIosPhysicalOrderPaymentEligibility.js";

/** `GET /order/:orderId/ios-physical-payment` */
export const getIosPhysicalPaymentEligibilityController = async (req, res) => {
  const data = await resolveIosPhysicalOrderPaymentEligibility({
    userId: String(req.userId),
    orderId: String(req.params.orderId),
  });
  return successRes(res, data);
};
