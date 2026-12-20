import mongoose from "mongoose";

import {
  MEDIA_UPLOAD_STATUS_ACTIVE,
  MEDIA_UPLOAD_STATUSES,
} from "../constants/mediaUploadCoordinationConstants.js";
import { PUBLIC_UPLOAD_PURPOSES } from "../constants/publicUploadConstants.js";

/**
 * Кто загрузил публичный файл.
 *
 * Имя файла случайное, но URL сторис и товара публичный: без учёта владельца
 * чужой файл можно подставить в свою сторис.
 *
 * `status`/`linkSeq` — протокол координации ссылок. Нет поля у старых записей
 * = `active`. Владельца задним числом не проставляем.
 */
const publicUploadSchema = new mongoose.Schema(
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
    purpose: {
      type: String,
      enum: PUBLIC_UPLOAD_PURPOSES,
      required: true,
      trim: true,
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

export const PublicUploadModel = mongoose.model("PublicUpload", publicUploadSchema);
