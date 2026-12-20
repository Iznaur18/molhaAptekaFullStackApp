import mongoose from "mongoose";

import {
  ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
  ACCOUNT_MEDIA_CLEANUP_JOB_STATUSES,
} from "../constants/mediaUploadCoordinationConstants.js";

const cleanupFileSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, trim: true },
    kind: { type: String, enum: ["public", "private"], required: true },
    state: {
      type: String,
      enum: [
        "pending",
        "kept_shared",
        "kept_legacy",
        "kept_unowned",
        "skipped_physical_disabled",
      ],
      default: "pending",
    },
  },
  { _id: false },
);

/**
 * Устойчивое задание очистки медиа после удаления аккаунта.
 * Живёт в Mongo, переживает рестарт. Физический unlink в M2.4C не выполняется.
 */
const accountMediaCleanupJobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ACCOUNT_MEDIA_CLEANUP_JOB_STATUSES,
      default: ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
      index: true,
    },
    files: {
      type: [cleanupFileSchema],
      default: [],
    },
    attempts: { type: Number, default: 0, min: 0 },
    lastError: { type: String, default: "", trim: true, maxlength: 500 },
    physicalDeleteActivated: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

accountMediaCleanupJobSchema.index(
  { userId: 1, status: 1 },
  { name: "account_media_cleanup_user_status" },
);

export const AccountMediaCleanupJobModel = mongoose.model(
  "AccountMediaCleanupJob",
  accountMediaCleanupJobSchema,
);
