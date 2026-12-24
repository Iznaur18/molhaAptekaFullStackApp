import { apiClient } from "../../../shared/api/index.js";
import { API_CLIENT_UI } from "../../../shared/config/appUiCopy.js";

/**
 * @param {{
 *   page?: number;
 *   limit?: number;
 *   productFulfillmentClass?: string;
 *   q?: string;
 * }} [options]
 * @returns {Promise<{
 *   products: import('../model/types.js').ProductFromApi[];
 *   total: number;
 *   page: number;
 *   limit: number;
 *   totalPages: number;
 * }>}
 */
export async function fetchClassifiedModerationProducts({
  page = 1,
  limit = 20,
  productFulfillmentClass,
  q,
} = {}) {
  try {
    const { data } = await apiClient.get("/product/moderation/classified", {
      params: {
        page,
        limit,
        ...(productFulfillmentClass ? { productFulfillmentClass } : {}),
        ...(q ? { q } : {}),
      },
    });

    if (!data?.success || !Array.isArray(data.data?.products)) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }

    return {
      products: data.data.products,
      total: Number(data.data.total) || 0,
      page: Number(data.data.page) || page,
      limit: Number(data.data.limit) || limit,
      totalPages: Number(data.data.totalPages) || 0,
    };
  } catch (e) {
    const message =
      e?.response?.data?.message ??
      e?.message ??
      API_CLIENT_UI.FETCH_CLASSIFIED_MODERATION_FALLBACK;
    throw new Error(message);
  }
}
