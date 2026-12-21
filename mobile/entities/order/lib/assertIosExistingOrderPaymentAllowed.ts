import { iosPhysicalPaymentEligibilitySchema } from "@molha/api-contract";

import { apiClient, parseApiContractData } from "@/shared/api";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { PLATFORM_FEATURE_BLOCKED_MESSAGE } from "@/shared/config/platformFeatureAccess";
import { shouldRunIosCatalogPurchaseCheck } from "@/shared/lib/iosCatalogPurchaseGate";
import { formatApiErrorMessage } from "@/shared/lib";

export const assertIosExistingOrderPaymentAllowed = async (
  orderId: string,
): Promise<void> => {
  const access = getMobilePlatformFeatureAccess();
  if (!shouldRunIosCatalogPurchaseCheck(access)) {
    return;
  }

  try {
    const { data } = await apiClient.get(
      `/order/${String(orderId).trim()}/ios-physical-payment`,
    );
    const eligibility = parseApiContractData(data, iosPhysicalPaymentEligibilitySchema);
    if (!eligibility.allowed) {
      throw new Error(
        eligibility.reason ?? PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical,
      );
    }
  } catch (error) {
    throw new Error(
      formatApiErrorMessage(
        error,
        PLATFORM_FEATURE_BLOCKED_MESSAGE.unconfirmedPhysical,
      ),
    );
  }
};
