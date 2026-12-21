import { z } from "zod";

import { mongoIdSchema } from "./mongoId.js";

export const ACCOUNT_MEDIA_FILE_PENDING_REVIEW = "pending_review";
export const ACCOUNT_MEDIA_FILE_DELETED_CONFIRMED = "deleted_confirmed";
export const ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED = "kept_documented";
export const ACCOUNT_MEDIA_FILE_NEEDS_MANUAL_REVIEW = "needs_manual_review";
export const ACCOUNT_MEDIA_FILE_ERROR = "error";

export const ACCOUNT_MEDIA_FILE_STATES = [
  ACCOUNT_MEDIA_FILE_PENDING_REVIEW,
  ACCOUNT_MEDIA_FILE_DELETED_CONFIRMED,
  ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED,
  ACCOUNT_MEDIA_FILE_NEEDS_MANUAL_REVIEW,
  ACCOUNT_MEDIA_FILE_ERROR,
];

export const ACCOUNT_MEDIA_REVIEW_KEEP = "keep_documented";
export const ACCOUNT_MEDIA_REVIEW_MANUAL = "needs_manual_review";
export const ACCOUNT_MEDIA_REVIEW_ERROR = "mark_error";
export const ACCOUNT_MEDIA_REVIEW_CONFIRM_DELETE = "confirm_delete";

export const ACCOUNT_MEDIA_REVIEW_ACTIONS = [
  ACCOUNT_MEDIA_REVIEW_KEEP,
  ACCOUNT_MEDIA_REVIEW_MANUAL,
  ACCOUNT_MEDIA_REVIEW_ERROR,
  ACCOUNT_MEDIA_REVIEW_CONFIRM_DELETE,
];

export const ACCOUNT_MEDIA_CLEANUP_REASON_MAX = 500;

export const accountMediaCleanupJobIdParamsSchema = z.object({
  jobId: mongoIdSchema,
});

export const accountMediaCleanupReviewBodySchema = z.object({
  filename: z.string().trim().min(1).max(220),
  action: z.enum(ACCOUNT_MEDIA_REVIEW_ACTIONS),
  reason: z
    .string()
    .trim()
    .min(1, "Укажите основание решения")
    .max(ACCOUNT_MEDIA_CLEANUP_REASON_MAX),
});
