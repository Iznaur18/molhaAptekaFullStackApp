import { apiClient } from "@/shared/api";
import { API_CLIENT_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";

export type UgcReportGroup = {
  targetType: "review" | "question" | "user";
  targetId: string;
  productId?: string | null;
  targetPreview?: string;
  seedReportId?: string | null;
  reportCount: number;
  reports: Array<{
    _id: string;
    reportText: string;
    createdAt?: string;
    reporter?: { _id?: string; userName?: string } | null;
  }>;
};

const wrap = (error: unknown, fallback: string): never => {
  throw new Error(formatApiErrorMessage(error, fallback));
};

export const submitProductReviewReport = async (
  productId: string,
  reviewId: string,
  reportText: string,
) => {
  try {
    const { data } = await apiClient.post(
      `/product/${productId}/reviews/${reviewId}/report`,
      { reportText },
    );
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrap(error, API_CLIENT_UI.SUBMIT_PRODUCT_REPORT_FALLBACK);
  }
};

export const submitProductQuestionReport = async (
  productId: string,
  questionId: string,
  reportText: string,
) => {
  try {
    const { data } = await apiClient.post(
      `/product/${productId}/questions/${questionId}/report`,
      { reportText },
    );
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrap(error, API_CLIENT_UI.SUBMIT_PRODUCT_REPORT_FALLBACK);
  }
};

export const submitUserReport = async (userId: string, reportText: string) => {
  try {
    const { data } = await apiClient.post(`/user/${userId}/report`, { reportText });
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrap(error, API_CLIENT_UI.SUBMIT_PRODUCT_REPORT_FALLBACK);
  }
};

export const fetchPendingUgcReports = async () => {
  try {
    const { data } = await apiClient.get("/product/ugc-reports/pending");
    if (!data?.success || !Array.isArray(data.data?.groups)) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return {
      groups: data.data.groups as UgcReportGroup[],
      totalReports: Number(data.data.totalReports) || 0,
      totalGroups: Number(data.data.totalGroups) || 0,
    };
  } catch (error) {
    wrap(error, API_CLIENT_UI.FETCH_PRODUCT_REPORTS_FALLBACK);
  }
};

export const fetchPendingUgcReportsCount = async () => {
  try {
    const { data } = await apiClient.get("/product/ugc-reports/pending/count");
    if (!data?.success || typeof data.data?.totalReports !== "number") {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
    return Number(data.data.totalReports) || 0;
  } catch (error) {
    wrap(error, API_CLIENT_UI.FETCH_PRODUCT_REPORTS_FALLBACK);
  }
};

export const resolveUgcReports = async (
  reportId: string,
  body: { resolution: string; staffNote: string },
) => {
  try {
    const { data } = await apiClient.patch(
      `/product/ugc-reports/${reportId}/resolve`,
      body,
    );
    if (!data?.success) {
      throw new Error(API_CLIENT_UI.INVALID_SERVER_RESPONSE);
    }
  } catch (error) {
    wrap(error, API_CLIENT_UI.RESOLVE_PRODUCT_REPORTS_FALLBACK);
  }
};
