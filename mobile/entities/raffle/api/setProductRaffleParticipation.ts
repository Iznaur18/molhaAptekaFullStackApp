import { apiClient } from "@/shared/api";
import { API_CLIENT_UI } from "@/shared/config";
import {
  assertMobilePlatformFeature,
  getMobilePlatformFeatureAccess,
} from "@/shared/config/getMobilePlatformFeatureAccess";
import { PLATFORM_FEATURE_BLOCKED_MESSAGE } from "@/shared/config/platformFeatureAccess";
import { formatApiErrorMessage } from "@/shared/lib";

export const setProductRaffleParticipation = async (
  productId: string,
  enabled: boolean,
): Promise<Record<string, unknown>> => {
  assertMobilePlatformFeature(
    getMobilePlatformFeatureAccess().rafflesEnabled,
    PLATFORM_FEATURE_BLOCKED_MESSAGE.raffle,
  );
  try {
    const { data } = await apiClient.patch(
      `/product/${productId}/raffle-participation`,
      {
        enabled,
      },
    );
    if (!data?.success || !data.data?.product) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return data.data.product as Record<string, unknown>;
  } catch (error) {
    throw new Error(
      formatApiErrorMessage(error, API_CLIENT_UI.SET_RAFFLE_PARTICIPATION_FALLBACK),
    );
  }
};
