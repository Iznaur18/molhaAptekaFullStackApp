import mongoose from "mongoose";

import { PRODUCT_REPORT_TEXT_MAX_CHARS } from "../constants/productReportConstants.js";
import {
  UGC_REPORT_STATUSES,
  UGC_REPORT_STATUS_PENDING,
  UGC_REPORT_TARGET_TYPES,
} from "../constants/ugcReportConstants.js";

const UgcReportSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: UGC_REPORT_TARGET_TYPES,
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    reporterUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reportText: {
      type: String,
      required: true,
      trim: true,
      maxlength: PRODUCT_REPORT_TEXT_MAX_CHARS,
    },
    status: {
      type: String,
      enum: UGC_REPORT_STATUSES,
      default: UGC_REPORT_STATUS_PENDING,
    },
    staffNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

UgcReportSchema.index({ status: 1, createdAt: 1 });
UgcReportSchema.index({ targetType: 1, targetId: 1, status: 1 });
UgcReportSchema.index(
  { targetType: 1, targetId: 1, reporterUserId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: UGC_REPORT_STATUS_PENDING },
  },
);

export default mongoose.model("UgcReport", UgcReportSchema);
