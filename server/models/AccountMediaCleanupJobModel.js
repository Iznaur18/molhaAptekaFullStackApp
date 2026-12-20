import mongoose from "mongoose";

import {
  ACCOUNT_MEDIA_FILE_PENDING_REVIEW,
  ACCOUNT_MEDIA_FILE_STATES,
} from "@molha/api-contract";

import {
  ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
  ACCOUNT_MEDIA_CLEANUP_JOB_STATUSES,
} from "../constants/mediaUploadCoordinationConstants.js";

const cleanupFileSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, trim: true },
    kind: { type: String, enum: ["public", "private"], required: true },
    ownershipBasis: { type: String, default: "unproven", trim: true },
    source: { type: String, default: "", trim: true },
    state: {
      type: String,
      enum: [
        ...ACCOUNT_MEDIA_FILE_STATES,
        "pending",
        "kept_shared",
        "kept_legacy",
        "kept_unowned",
        "skipped_physical_disabled",
      ],
      default: ACCOUNT_MEDIA_FILE_PENDING_REVIEW,
    },
    documentedReason: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { _id: false },
);

const cleanupActionSchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    actorUserId: { type: mongoose.Schema.Types.ObjectId, default: null },
    action: { type: String, required: true, trim: true },
    filename: { type: String, default: "", trim: true },
    reason: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { _id: false },
);

/**
 * Устойчивое задание очистки медиа после удаления аккаунта.
 * Список кандидатов пишется до удаления User. Физический unlink выключен.
 */
const accountMediaCleanupJobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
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
    actions: {
      type: [cleanupActionSchema],
      default: [],
    },
    attempts: { type: Number, default: 0, min: 0 },
    lastError: { type: String, default: "", trim: true, maxlength: 500 },
    physicalDeleteActivated: { type: Boolean, default: false },
    accountDeletedAt: { type: Date, default: null },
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
