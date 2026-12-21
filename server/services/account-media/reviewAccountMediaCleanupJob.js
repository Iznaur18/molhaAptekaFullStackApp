import {
  ACCOUNT_MEDIA_FILE_ERROR,
  ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED,
  ACCOUNT_MEDIA_FILE_NEEDS_MANUAL_REVIEW,
  ACCOUNT_MEDIA_REVIEW_CONFIRM_DELETE,
  ACCOUNT_MEDIA_REVIEW_ERROR,
  ACCOUNT_MEDIA_REVIEW_KEEP,
  ACCOUNT_MEDIA_REVIEW_MANUAL,
} from "@molha/api-contract";

import { ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED } from "../../constants/mediaUploadCoordinationConstants.js";
import { AppError } from "../../errors/AppError.js";
import { AccountMediaCleanupJobModel } from "../../models/index.js";
import { countMediaUrlConsumers } from "../upload/countMediaUrlConsumers.js";
import { recoverAccountMediaCleanupAfterUserGone } from "./accountMediaCleanupJob.js";

const ACTION_TO_STATE = {
  [ACCOUNT_MEDIA_REVIEW_KEEP]: ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED,
  [ACCOUNT_MEDIA_REVIEW_MANUAL]: ACCOUNT_MEDIA_FILE_NEEDS_MANUAL_REVIEW,
  [ACCOUNT_MEDIA_REVIEW_ERROR]: ACCOUNT_MEDIA_FILE_ERROR,
};

/**
 * @param {{ page?: unknown; limit?: unknown }} query
 */
export async function listAccountMediaCleanupJobs({ page, limit } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;
  const [jobs, total] = await Promise.all([
    AccountMediaCleanupJobModel.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    AccountMediaCleanupJobModel.countDocuments({}),
  ]);
  return { jobs, total, page: safePage, limit: safeLimit };
}

/**
 * @param {string} jobId
 */
export async function getAccountMediaCleanupJob(jobId) {
  const job = await AccountMediaCleanupJobModel.findById(jobId).lean();
  if (!job) {
    throw new AppError(404, "Задание очистки не найдено");
  }
  await recoverAccountMediaCleanupAfterUserGone(String(job.userId));
  const fresh = await AccountMediaCleanupJobModel.findById(jobId).lean();
  return { job: fresh };
}

/**
 * @param {{
 *   jobId: string;
 *   filename: string;
 *   action: string;
 *   reason: string;
 *   actorUserId: string;
 * }} input
 */
export async function reviewAccountMediaCleanupFile({
  jobId,
  filename,
  action,
  reason,
  actorUserId,
}) {
  const job = await AccountMediaCleanupJobModel.findById(jobId);
  if (!job) {
    throw new AppError(404, "Задание очистки не найдено");
  }

  const file = job.files.find((row) => row.filename === filename);
  if (!file) {
    throw new AppError(404, "Файл в задании не найден");
  }

  if (
    file.ownershipBasis === "deal_document" &&
    action === ACCOUNT_MEDIA_REVIEW_CONFIRM_DELETE
  ) {
    throw new AppError(409, "Документ сделки нельзя удалить автоматически");
  }

  if (action === ACCOUNT_MEDIA_REVIEW_CONFIRM_DELETE) {
    const consumers = await countMediaUrlConsumers({
      filename: file.filename,
      kind: file.kind,
    });
    if (consumers > 0) {
      throw new AppError(409, "Файл ещё используется — удаление запрещено");
    }
    if (!ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED) {
      file.state = ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED;
      file.documentedReason =
        "Физическое удаление выключено; файл сохранён до отдельного согласования";
      job.actions.push({
        at: new Date(),
        actorUserId,
        action: "confirm_delete_refused_flag_off",
        filename,
        reason,
      });
      await job.save();
      return { job: job.toObject() };
    }
    throw new AppError(409, "Физическое удаление требует отдельного согласования");
  }

  const nextState = ACTION_TO_STATE[action];
  if (!nextState) {
    throw new AppError(400, "Неизвестное действие оператора");
  }

  file.state = nextState;
  file.documentedReason = reason;
  job.actions.push({
    at: new Date(),
    actorUserId,
    action,
    filename,
    reason,
  });
  await job.save();
  return { job: job.toObject() };
}
