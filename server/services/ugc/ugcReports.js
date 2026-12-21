import {
  UGC_REPORT_RESOLUTION_DISMISS,
  UGC_REPORT_RESOLUTION_HIDE,
  UGC_REPORT_TARGET_QUESTION,
  UGC_REPORT_TARGET_REVIEW,
  UGC_REPORT_TARGET_USER,
} from "@molha/api-contract";

import { PRODUCT_REPORT_TEXT_MAX_CHARS } from "../../constants/productReportConstants.js";
import { PRODUCT_REVIEW_STATUS_HIDDEN } from "../../constants/productReviewConstants.js";
import {
  UGC_REPORT_ALREADY_MESSAGE,
  UGC_REPORT_STATUS_DISMISSED,
  UGC_REPORT_STATUS_PENDING,
  UGC_REPORT_STATUS_RESOLVED,
} from "../../constants/ugcReportConstants.js";
import { AppError } from "../../errors/AppError.js";
import {
  ProductQuestionModel,
  ProductReviewModel,
  UgcReportModel,
  UserModel,
} from "../../models/index.js";
import { hideProductQuestion } from "../product/productQuestion.js";
import { recalculateProductReviewAggregates } from "../product/productReviewHelpers.js";

/**
 * @param {Array<{ targetType: string; targetId: unknown }>} groups
 */
async function attachUgcTargetPreviews(groups) {
  const reviewIds = groups
    .filter((group) => group.targetType === UGC_REPORT_TARGET_REVIEW)
    .map((group) => group.targetId);
  const questionIds = groups
    .filter((group) => group.targetType === UGC_REPORT_TARGET_QUESTION)
    .map((group) => group.targetId);
  const userIds = groups
    .filter((group) => group.targetType === UGC_REPORT_TARGET_USER)
    .map((group) => group.targetId);

  const [reviews, questions, users] = await Promise.all([
    reviewIds.length
      ? ProductReviewModel.find({ _id: { $in: reviewIds } })
          .select("_id text rating authorUserId")
          .lean()
      : [],
    questionIds.length
      ? ProductQuestionModel.find({ _id: { $in: questionIds } })
          .select("_id text authorUserId")
          .lean()
      : [],
    userIds.length
      ? UserModel.find({ _id: { $in: userIds } })
          .select("_id userName")
          .lean()
      : [],
  ]);

  const reviewById = new Map(reviews.map((row) => [String(row._id), row]));
  const questionById = new Map(questions.map((row) => [String(row._id), row]));
  const userById = new Map(users.map((row) => [String(row._id), row]));

  return groups.map((group) => {
    if (group.targetType === UGC_REPORT_TARGET_REVIEW) {
      const review = reviewById.get(group.targetId);
      return {
        ...group,
        targetPreview: review?.text || `Оценка ${review?.rating ?? ""}`.trim(),
      };
    }
    if (group.targetType === UGC_REPORT_TARGET_QUESTION) {
      return {
        ...group,
        targetPreview: questionById.get(group.targetId)?.text ?? "",
      };
    }
    return {
      ...group,
      targetPreview: userById.get(group.targetId)?.userName ?? "",
    };
  });
}

const REPORTER_PUBLIC_SELECT = "_id userName";

/**
 * @param {unknown} reportText
 */
const normalizeReportText = (reportText) => {
  const text = String(reportText ?? "").trim();
  if (text.length === 0) {
    throw new AppError(400, "Укажите текст жалобы");
  }
  if (text.length > PRODUCT_REPORT_TEXT_MAX_CHARS) {
    throw new AppError(
      400,
      `Текст жалобы: не больше ${PRODUCT_REPORT_TEXT_MAX_CHARS} символов`,
    );
  }
  return text;
};

/**
 * @param {{
 *   reporterId: string;
 *   targetType: string;
 *   targetId: string;
 *   productId?: string | null;
 *   reportText: unknown;
 * }} input
 */
async function createPendingUgcReport({
  reporterId,
  targetType,
  targetId,
  productId = null,
  reportText,
}) {
  const text = normalizeReportText(reportText);
  const existingPending = await UgcReportModel.findOne({
    targetType,
    targetId,
    reporterUserId: reporterId,
    status: UGC_REPORT_STATUS_PENDING,
  }).lean();
  if (existingPending) {
    throw new AppError(409, UGC_REPORT_ALREADY_MESSAGE);
  }

  try {
    await UgcReportModel.create({
      targetType,
      targetId,
      productId,
      reporterUserId: reporterId,
      reportText: text,
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError(409, UGC_REPORT_ALREADY_MESSAGE);
    }
    throw error;
  }

  return { message: "Жалоба принята" };
}

/**
 * @param {{ reporterId: string; productId: string; reviewId: string; reportText: unknown }} input
 */
export async function submitProductReviewReport({
  reporterId,
  productId,
  reviewId,
  reportText,
}) {
  const review = await ProductReviewModel.findOne({ _id: reviewId, productId }).lean();
  if (!review) {
    throw new AppError(404, "Отзыв не найден");
  }
  if (String(review.authorUserId) === String(reporterId)) {
    throw new AppError(400, "Нельзя пожаловаться на свой отзыв");
  }
  return createPendingUgcReport({
    reporterId,
    targetType: UGC_REPORT_TARGET_REVIEW,
    targetId: reviewId,
    productId,
    reportText,
  });
}

/**
 * @param {{ reporterId: string; productId: string; questionId: string; reportText: unknown }} input
 */
export async function submitProductQuestionReport({
  reporterId,
  productId,
  questionId,
  reportText,
}) {
  const question = await ProductQuestionModel.findOne({
    _id: questionId,
    productId,
  }).lean();
  if (!question) {
    throw new AppError(404, "Вопрос не найден");
  }
  if (String(question.authorUserId) === String(reporterId)) {
    throw new AppError(400, "Нельзя пожаловаться на свой вопрос");
  }
  return createPendingUgcReport({
    reporterId,
    targetType: UGC_REPORT_TARGET_QUESTION,
    targetId: questionId,
    productId,
    reportText,
  });
}

/**
 * @param {{ reporterId: string; targetUserId: string; reportText: unknown }} input
 */
export async function submitUserReport({ reporterId, targetUserId, reportText }) {
  if (String(reporterId) === String(targetUserId)) {
    throw new AppError(400, "Нельзя пожаловаться на себя");
  }
  const target = await UserModel.findById(targetUserId).select("_id").lean();
  if (!target) {
    throw new AppError(404, "Пользователь не найден");
  }
  return createPendingUgcReport({
    reporterId,
    targetType: UGC_REPORT_TARGET_USER,
    targetId: targetUserId,
    reportText,
  });
}

/**
 * @param {{ reporterId: string; targetType: string; targetId: string }} input
 */
export async function getMyUgcReportStatus({ reporterId, targetType, targetId }) {
  const pending = await UgcReportModel.findOne({
    reporterUserId: reporterId,
    targetType,
    targetId,
    status: UGC_REPORT_STATUS_PENDING,
  })
    .select("_id")
    .lean();
  return { hasPendingReport: Boolean(pending) };
}

/**
 * @param {{ reporterId: string; productId: string; reviewId: string }} input
 */
export async function getMyProductReviewReportStatus({
  reporterId,
  productId,
  reviewId,
}) {
  const review = await ProductReviewModel.findOne({
    _id: reviewId,
    productId,
  })
    .select("_id")
    .lean();
  if (!review) {
    throw new AppError(404, "Отзыв не найден");
  }
  return getMyUgcReportStatus({
    reporterId,
    targetType: UGC_REPORT_TARGET_REVIEW,
    targetId: reviewId,
  });
}

/**
 * @param {{ reporterId: string; productId: string; questionId: string }} input
 */
export async function getMyProductQuestionReportStatus({
  reporterId,
  productId,
  questionId,
}) {
  const question = await ProductQuestionModel.findOne({
    _id: questionId,
    productId,
  })
    .select("_id")
    .lean();
  if (!question) {
    throw new AppError(404, "Вопрос не найден");
  }
  return getMyUgcReportStatus({
    reporterId,
    targetType: UGC_REPORT_TARGET_QUESTION,
    targetId: questionId,
  });
}

export async function listPendingUgcReports() {
  const reports = await UgcReportModel.find({ status: UGC_REPORT_STATUS_PENDING })
    .sort({ createdAt: 1 })
    .populate("reporterUserId", REPORTER_PUBLIC_SELECT)
    .lean();

  const groupsMap = new Map();
  for (const report of reports) {
    const key = `${report.targetType}:${String(report.targetId)}`;
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        targetType: report.targetType,
        targetId: String(report.targetId),
        productId: report.productId ? String(report.productId) : null,
        reports: [],
      });
    }
    groupsMap.get(key).reports.push({
      _id: String(report._id),
      reportText: report.reportText,
      createdAt: report.createdAt,
      reporter: report.reporterUserId
        ? {
            _id: String(report.reporterUserId._id),
            userName: report.reporterUserId.userName ?? "",
          }
        : null,
    });
  }

  const groups = await attachUgcTargetPreviews(
    [...groupsMap.values()].map((group) => ({
      ...group,
      seedReportId: group.reports[0]?._id ?? null,
      reportCount: group.reports.length,
    })),
  );
  return {
    groups,
    totalReports: reports.length,
    totalGroups: groups.length,
  };
}

export async function countPendingUgcReports() {
  const totalReports = await UgcReportModel.countDocuments({
    status: UGC_REPORT_STATUS_PENDING,
  });
  return { totalReports };
}

/**
 * Жалоба на пользователя не блокирует аккаунт. Hide для user = контент
 * не трогаем, только закрываем очередь: блокировка остаётся отдельным
 * админским действием.
 *
 * @param {{
 *   reportId: string;
 *   staffUserId: string;
 *   staffNote: unknown;
 *   resolution: unknown;
 * }} input
 */
export async function resolveUgcReports({
  reportId,
  staffUserId,
  staffNote,
  resolution,
}) {
  const note = String(staffNote ?? "").trim();
  if (!note) {
    throw new AppError(400, "Комментарий обязателен");
  }

  const seed = await UgcReportModel.findById(reportId).lean();
  if (!seed) {
    throw new AppError(404, "Жалоба не найдена");
  }

  const pending = await UgcReportModel.find({
    targetType: seed.targetType,
    targetId: seed.targetId,
    status: UGC_REPORT_STATUS_PENDING,
  }).lean();
  if (pending.length === 0) {
    throw new AppError(409, "Нет необработанных жалоб");
  }

  if (resolution === UGC_REPORT_RESOLUTION_HIDE) {
    if (seed.targetType === UGC_REPORT_TARGET_REVIEW) {
      const review = await ProductReviewModel.findById(seed.targetId);
      if (review && review.status !== PRODUCT_REVIEW_STATUS_HIDDEN) {
        review.status = PRODUCT_REVIEW_STATUS_HIDDEN;
        await review.save();
        await recalculateProductReviewAggregates(String(review.productId));
      }
    } else if (seed.targetType === UGC_REPORT_TARGET_QUESTION) {
      await hideProductQuestion({
        userId: staffUserId,
        productId: String(seed.productId),
        questionId: String(seed.targetId),
      });
    }
  } else if (resolution !== UGC_REPORT_RESOLUTION_DISMISS) {
    throw new AppError(400, "Недопустимое действие");
  }

  const nextStatus =
    resolution === UGC_REPORT_RESOLUTION_DISMISS
      ? UGC_REPORT_STATUS_DISMISSED
      : UGC_REPORT_STATUS_RESOLVED;

  await UgcReportModel.updateMany(
    {
      targetType: seed.targetType,
      targetId: seed.targetId,
      status: UGC_REPORT_STATUS_PENDING,
    },
    {
      $set: {
        status: nextStatus,
        staffNote: note,
        reviewedBy: staffUserId,
        reviewedAt: new Date(),
      },
    },
  );

  return { message: "Жалобы обработаны" };
}
