import mongoose from "mongoose";

import {
  MEDIA_UPLOAD_STATUS_ACTIVE,
  MEDIA_UPLOAD_STATUSES,
} from "../constants/mediaUploadCoordinationConstants.js";

/**
 * Кто загрузил приватный файл.
 *
 * Имя приватного файла — это по сути пароль к нему: знаешь имя, знаешь URL.
 * Без учёта владельца любой пользователь мог подставить в свою заявку чужую
 * ссылку — и показать модератору чужой документ как свой, а заодно получить
 * к нему постоянный доступ.
 *
 * `status`/`linkSeq` — тот же протокол, что у PublicUpload.
 */
const privateUploadSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    uploaderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    /** `passport-selfie`, `courier-document` — зачем файл загружали. */
    purpose: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    status: {
      type: String,
      enum: MEDIA_UPLOAD_STATUSES,
      default: MEDIA_UPLOAD_STATUS_ACTIVE,
      index: true,
    },
    linkSeq: {
      type: Number,
      default: 0,
      min: 0,
    },
    pendingDeleteAt: {
      type: Date,
      default: null,
    },
    pendingDeleteJobId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    physicalDeleteStartedAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    lastDeleteError: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    lastReleaseOutcome: {
      type: String,
      default: "",
      trim: true,
      maxlength: 32,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const PrivateUploadModel = mongoose.model("PrivateUpload", privateUploadSchema);
