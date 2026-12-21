import { successRes } from "../../services/http/index.js";
import {
  countPendingUgcReports,
  getMyProductQuestionReportStatus,
  getMyProductReviewReportStatus,
  getMyUgcReportStatus,
  listPendingUgcReports,
  resolveUgcReports,
  submitProductQuestionReport,
  submitProductReviewReport,
  submitUserReport,
} from "../../services/ugc/ugcReports.js";
import { UGC_REPORT_TARGET_USER } from "@molha/api-contract";

export const submitProductReviewReportController = async (req, res) => {
  const data = await submitProductReviewReport({
    reporterId: String(req.userId),
    productId: String(req.params.productId),
    reviewId: String(req.params.reviewId),
    reportText: req.body?.reportText,
  });
  return successRes(res, data);
};

export const getMyProductReviewReportStatusController = async (req, res) => {
  const data = await getMyProductReviewReportStatus({
    reporterId: String(req.userId),
    productId: String(req.params.productId),
    reviewId: String(req.params.reviewId),
  });
  return successRes(res, data);
};

export const submitProductQuestionReportController = async (req, res) => {
  const data = await submitProductQuestionReport({
    reporterId: String(req.userId),
    productId: String(req.params.productId),
    questionId: String(req.params.questionId),
    reportText: req.body?.reportText,
  });
  return successRes(res, data);
};

export const getMyProductQuestionReportStatusController = async (req, res) => {
  const data = await getMyProductQuestionReportStatus({
    reporterId: String(req.userId),
    productId: String(req.params.productId),
    questionId: String(req.params.questionId),
  });
  return successRes(res, data);
};

export const submitUserReportController = async (req, res) => {
  const data = await submitUserReport({
    reporterId: String(req.userId),
    targetUserId: String(req.params.userIdClient),
    reportText: req.body?.reportText,
  });
  return successRes(res, data);
};

export const getMyUserReportStatusController = async (req, res) => {
  const data = await getMyUgcReportStatus({
    reporterId: String(req.userId),
    targetType: UGC_REPORT_TARGET_USER,
    targetId: String(req.params.userIdClient),
  });
  return successRes(res, data);
};

export const getPendingUgcReportsController = async (_req, res) => {
  const data = await listPendingUgcReports();
  return successRes(res, data);
};

export const getPendingUgcReportsCountController = async (_req, res) => {
  const data = await countPendingUgcReports();
  return successRes(res, data);
};

export const resolveUgcReportsController = async (req, res) => {
  const data = await resolveUgcReports({
    reportId: String(req.params.reportId),
    staffUserId: String(req.userId),
    staffNote: req.body?.staffNote,
    resolution: req.body?.resolution,
  });
  return successRes(res, data);
};
