import mongoose from "mongoose";

import { PUBLIC_UPLOAD_PURPOSES } from "../constants/publicUploadConstants.js";

/**
 * Кто загрузил публичный файл.
 *
 * Имя файла случайное, но URL сторис и товара публичный: без учёта владельца
 * чужой файл можно подставить в свою сторис.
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
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const PublicUploadModel = mongoose.model("PublicUpload", publicUploadSchema);
