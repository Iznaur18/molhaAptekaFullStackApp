import { apiClient } from "../../../shared/api/index.js";
import { API_CLIENT_UI } from "../../../shared/config/appUiCopy.js";

/**
 * @param {unknown} error
 * @param {string} fallback
 */
const wrapError = (error, fallback) => {
  const message = error?.response?.data?.message ?? error?.message ?? fallback;
  throw new Error(message);
};

/**
 * @param {string} productId
 * @param {string} reviewId
 * @param {string} reportText
 */
export async function submitProductReviewReport(productId, reviewId, reportText) {
  try {
    const { data } = await apiClient.post(
      `/product/${productId}/reviews/${reviewId}/report`,
      { reportText },
    );
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrapError(error, API_CLIENT_UI.SUBMIT_PRODUCT_REPORT_FALLBACK);
  }
}

/**
 * @param {string} productId
 * @param {string} questionId
 * @param {string} reportText
 */
export async function submitProductQuestionReport(productId, questionId, reportText) {
  try {
    const { data } = await apiClient.post(
      `/product/${productId}/questions/${questionId}/report`,
      { reportText },
    );
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrapError(error, API_CLIENT_UI.SUBMIT_PRODUCT_REPORT_FALLBACK);
  }
}

/**
 * @param {string} userId
 * @param {string} reportText
 */
export async function submitUserReport(userId, reportText) {
  try {
    const { data } = await apiClient.post(`/user/${userId}/report`, { reportText });
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrapError(error, API_CLIENT_UI.SUBMIT_PRODUCT_REPORT_FALLBACK);
  }
}

export async function fetchPendingUgcReports() {
  try {
    const { data } = await apiClient.get("/product/ugc-reports/pending");
    if (!data?.success || !Array.isArray(data.data?.groups)) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return data.data;
  } catch (error) {
    wrapError(error, API_CLIENT_UI.FETCH_PRODUCT_REPORTS_FALLBACK);
  }
}

export async function fetchPendingUgcReportsCount() {
  try {
    const { data } = await apiClient.get("/product/ugc-reports/pending/count");
    if (!data?.success || typeof data.data?.totalReports !== "number") {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return Number(data.data.totalReports) || 0;
  } catch (error) {
    wrapError(error, API_CLIENT_UI.FETCH_PRODUCT_REPORTS_FALLBACK);
  }
}

/**
 * @param {string} reportId
 * @param {{ resolution: string; staffNote: string }} body
 */
export async function resolveUgcReports(reportId, body) {
  try {
    const { data } = await apiClient.patch(
      `/product/ugc-reports/${reportId}/resolve`,
      body,
    );
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrapError(error, API_CLIENT_UI.RESOLVE_PRODUCT_REPORTS_FALLBACK);
  }
}
