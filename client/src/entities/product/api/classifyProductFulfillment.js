import { apiClient } from "../../../shared/api/index.js";
import { API_CLIENT_UI } from "../../../shared/config/appUiCopy.js";

/**
 * @param {string} productId
 * @param {string} productFulfillmentClass
 * @param {string} productModerationContentHash
 * @returns {Promise<import('../model/types.js').ProductFromApi>}
 */
export async function classifyProductFulfillment(
  productId,
  productFulfillmentClass,
  productModerationContentHash,
) {
  try {
    const { data } = await apiClient.patch(
      `/product/${productId}/moderation/fulfillment-class`,
      {
        productFulfillmentClass,
        productModerationContentHash,
      },
    );

    if (!data?.success || !data.data?.product) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return data.data.product;
  } catch (e) {
    const message =
      e?.response?.data?.message ??
      e?.message ??
      API_CLIENT_UI.CLASSIFY_PRODUCT_FULFILLMENT_FALLBACK;
    const error = new Error(message);
    error.status = e?.response?.status;
    throw error;
  }
}
