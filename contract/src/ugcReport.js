import { z } from "zod";

import { mongoIdSchema } from "./mongoId.js";
import {
  PRODUCT_REPORT_STAFF_NOTE_MAX_CHARS,
  PRODUCT_REPORT_TEXT_MAX_CHARS,
} from "./productReport.js";

export const UGC_REPORT_TARGET_REVIEW = "review";
export const UGC_REPORT_TARGET_QUESTION = "question";
export const UGC_REPORT_TARGET_USER = "user";

export const UGC_REPORT_TARGET_TYPES = [
  UGC_REPORT_TARGET_REVIEW,
  UGC_REPORT_TARGET_QUESTION,
  UGC_REPORT_TARGET_USER,
];

export const UGC_REPORT_RESOLUTION_DISMISS = "dismiss";
export const UGC_REPORT_RESOLUTION_HIDE = "hide";
export const UGC_REPORT_RESOLUTIONS = [
  UGC_REPORT_RESOLUTION_DISMISS,
  UGC_REPORT_RESOLUTION_HIDE,
];

export const submitUgcReportBodySchema = z.object({
  reportText: z
    .string({ required_error: "reportText должен быть строкой" })
    .trim()
    .min(1, "Укажите текст жалобы")
    .max(
      PRODUCT_REPORT_TEXT_MAX_CHARS,
      `Текст жалобы: не больше ${PRODUCT_REPORT_TEXT_MAX_CHARS} символов`,
    ),
});

export const resolveUgcReportsBodySchema = z.object({
  resolution: z
    .string({ required_error: "resolution должен быть строкой" })
    .refine((value) => UGC_REPORT_RESOLUTIONS.includes(value), "Недопустимое действие"),
  staffNote: z
    .string({ required_error: "staffNote должен быть строкой" })
    .trim()
    .min(1, "Комментарий обязателен")
    .max(
      PRODUCT_REPORT_STAFF_NOTE_MAX_CHARS,
      `Комментарий не длиннее ${PRODUCT_REPORT_STAFF_NOTE_MAX_CHARS} символов`,
    ),
});

export const ugcReportIdParamsSchema = z.object({
  reportId: mongoIdSchema,
});

export const productReviewReportParamsSchema = z.object({
  productId: mongoIdSchema,
  reviewId: mongoIdSchema,
});

export const productQuestionReportParamsSchema = z.object({
  productId: mongoIdSchema,
  questionId: mongoIdSchema,
});
