import { sellerStorePauseDataSchema } from "@molha/api-contract";

import { apiClient, parseApiContractData } from "@/shared/api";
import { SELLER_STORE_PAUSE_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";

export type SellerStorePause = {
  paused: boolean;
  pausedAt: string | null;
  visibleProductCount: number;
  pausedProductCount: number;
};

/** `GET /sellers/store-pause/me` */
export const fetchMySellerStorePause = async (): Promise<SellerStorePause> => {
  try {
    const { data } = await apiClient.get("/sellers/store-pause/me");
    return parseApiContractData(data, sellerStorePauseDataSchema).storePause;
  } catch (error) {
    throw new Error(formatApiErrorMessage(error, SELLER_STORE_PAUSE_UI.ERROR_FALLBACK));
  }
};

/** `PUT /sellers/store-pause` */
export const setMySellerStorePause = async (
  paused: boolean,
): Promise<SellerStorePause> => {
  try {
    const { data } = await apiClient.put("/sellers/store-pause", { paused });
    return parseApiContractData(data, sellerStorePauseDataSchema).storePause;
  } catch (error) {
    throw new Error(formatApiErrorMessage(error, SELLER_STORE_PAUSE_UI.ERROR_FALLBACK));
  }
};
