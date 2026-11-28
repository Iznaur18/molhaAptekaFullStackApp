import { apiClient } from "@/shared/api";
import { API_CLIENT_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";

export type ShippingCarrierRow = {
  carrierId: string;
  available: boolean;
};

/** `GET /order/shipping-carriers` — что сейчас можно выбрать. */
export const fetchShippingCarriers = async (): Promise<ShippingCarrierRow[]> => {
  try {
    const { data } = await apiClient.get<{
      success?: boolean;
      data?: { carriers?: ShippingCarrierRow[] };
    }>("/order/shipping-carriers");
    return Array.isArray(data?.data?.carriers) ? data.data.carriers : [];
  } catch (error) {
    throw new Error(
      formatApiErrorMessage(error, API_CLIENT_UI.INVALID_SERVER_RESPONSE),
    );
  }
};
