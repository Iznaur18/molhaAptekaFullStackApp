import { apiClient } from "@/shared/api";
import { API_CLIENT_UI } from "@/shared/config";
import {
  assertMobilePlatformFeature,
  getMobilePlatformFeatureAccess,
} from "@/shared/config/getMobilePlatformFeatureAccess";
import { PLATFORM_FEATURE_BLOCKED_MESSAGE } from "@/shared/config/platformFeatureAccess";
import { formatApiErrorMessage } from "@/shared/lib";

export type ProductPromotionPaymentMethod = "sbp" | "points";

type RequestProductPromotionBody = {
  tier: number;
  tariffCode: string;
  paymentMethod?: ProductPromotionPaymentMethod;
  idempotencyKey: string;
};

export const requestProductPromotion = async (
  productId: string,
  body: RequestProductPromotionBody,
) => {
  assertMobilePlatformFeature(
    getMobilePlatformFeatureAccess().productPromotionPurchaseEnabled,
    PLATFORM_FEATURE_BLOCKED_MESSAGE.productPromotion,
  );
  try {
    const { data } = await apiClient.post(
      `/product/${productId}/promotions/request`,
      body,
    );
    if (!data?.success || !data.data?.promotion) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    const pointsBalance = Number(data.data.loyaltyPointsBalance);
    return {
      promotion: data.data.promotion as Record<string, unknown>,
      requiresPayment: data.data.requiresPayment !== false,
      loyaltyPointsBalance: Number.isFinite(pointsBalance) ? pointsBalance : null,
      message: typeof data.data.message === "string" ? data.data.message : null,
    };
  } catch (error) {
    throw new Error(
      formatApiErrorMessage(error, API_CLIENT_UI.REQUEST_PRODUCT_PROMOTION_FALLBACK),
    );
  }
};
