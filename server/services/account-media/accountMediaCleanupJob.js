import {
  ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED,
  ACCOUNT_MEDIA_FILE_NEEDS_MANUAL_REVIEW,
  ACCOUNT_MEDIA_FILE_PENDING_REVIEW,
} from "@molha/api-contract";

import {
  ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
  ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { AccountMediaCleanupJobModel, UserModel } from "../../models/index.js";
import { logServerEvent } from "../../utils/logServerEvent.js";

/**
 * @param {{
 *   filename: string;
 *   kind: "public" | "private";
 *   ownershipBasis?: string;
 *   source?: string;
 * }} file
 */
const initialFileState = (file) => {
  if (file.ownershipBasis === "deal_document") {
    return {
      state: ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED,
      documentedReason:
        "Документ сделки или подтверждения данных не удаляется автоматически",
    };
  }
  if (file.ownershipBasis === "registry_uploader") {
    return { state: ACCOUNT_MEDIA_FILE_PENDING_REVIEW, documentedReason: "" };
  }
  return {
    state: ACCOUNT_MEDIA_FILE_NEEDS_MANUAL_REVIEW,
    documentedReason: "Нет доказанного реестра владельца — ручная проверка",
  };
};

const fileKey = (file) => `${file.kind}:${file.filename}`;

/**
 * @param {Array<Record<string, unknown>>} current
 * @param {Array<{
 *   filename: string;
 *   kind: "public" | "private";
 *   ownershipBasis?: string;
 *   source?: string;
 * }>} incoming
 */
const mergeCleanupFiles = (current, incoming) => {
  const byKey = new Map();
  for (const file of current) {
    byKey.set(fileKey(file), file);
  }
  for (const file of incoming) {
    const key = fileKey(file);
    const previous = byKey.get(key);
    if (!previous) {
      byKey.set(key, {
        filename: file.filename,
        kind: file.kind,
        ownershipBasis: file.ownershipBasis ?? "unproven",
        source: file.source ?? "",
        ...initialFileState(file),
      });
      continue;
    }
    if (file.ownershipBasis === "deal_document") {
      previous.ownershipBasis = "deal_document";
      previous.source = file.source ?? previous.source;
      previous.state = ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED;
      previous.documentedReason =
        "Документ сделки или подтверждения данных не удаляется автоматически";
    }
  }
  return [...byKey.values()];
};

/**
 * Повторная постановка сохраняет прежних кандидатов и добавляет новых.
 *
 * @param {{
 *   userId: string;
 *   files?: Array<{
 *     filename: string;
 *     kind: "public" | "private";
 *     ownershipBasis?: string;
 *     source?: string;
 *   }>;
 * }} input
 */
const CLEANUP_MERGE_RETRY_LIMIT = 8;

export async function enqueueAccountMediaCleanupJob({ userId, files = [] }) {
  for (let attempt = 0; attempt < CLEANUP_MERGE_RETRY_LIMIT; attempt += 1) {
    const existing = await AccountMediaCleanupJobModel.findOne({ userId });
    if (!existing) {
      break;
    }
    const merged = mergeCleanupFiles(existing.files, files);
    const updated = await AccountMediaCleanupJobModel.findOneAndUpdate(
      { _id: existing._id, updatedAt: existing.updatedAt },
      {
        $set: { files: merged },
        $push: {
          actions: {
            at: new Date(),
            actorUserId: null,
            action: "candidates_merged",
            filename: "",
            reason:
              "Повторная постановка сохранила прежних кандидатов и добавила новых",
          },
        },
      },
      { returnDocument: "after" },
    );
    if (updated) {
      return updated;
    }
  }

  const existingAfterRetries = await AccountMediaCleanupJobModel.findOne({ userId });
  if (existingAfterRetries) {
    throw new Error("Не удалось объединить кандидатов очистки без потери файлов");
  }

  try {
    return await AccountMediaCleanupJobModel.create({
      userId,
      status: ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
      files: mergeCleanupFiles([], files),
      physicalDeleteActivated: ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED,
      actions: [
        {
          at: new Date(),
          actorUserId: null,
          action: "enqueued",
          filename: "",
          reason: "Кандидаты сохранены до удаления аккаунта",
        },
      ],
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return enqueueAccountMediaCleanupJob({ userId, files });
    }
    throw error;
  }
}

/**
 * Если User уже удалён, а метка accountDeletedAt не записалась — восстановить.
 *
 * @param {string} userId
 */
export async function recoverAccountMediaCleanupAfterUserGone(userId) {
  const user = await UserModel.findById(userId).select("_id").lean();
  if (user) {
    return null;
  }
  const job = await AccountMediaCleanupJobModel.findOne({ userId });
  if (!job) {
    return null;
  }
  if (!job.accountDeletedAt) {
    job.accountDeletedAt = new Date();
    job.actions.push({
      at: new Date(),
      actorUserId: null,
      action: "account_deleted_recovered",
      filename: "",
      reason: "User уже удалён; метка accountDeletedAt восстановлена",
    });
    await job.save();
  }
  return job;
}

/**
 * Пока физическое удаление аккаунта выключено, обработчик не unlink'ает файлы
 * и не помечает задание completed. Операторское рассмотрение идёт отдельно.
 */
export async function processAccountMediaCleanupJobs() {
  if (!ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED) {
    logServerEvent("info", {
      event: "account_media_cleanup_skipped",
      reason: "physical_delete_disabled",
    });
    return { processed: 0, skipped: true };
  }

  logServerEvent("error", {
    event: "account_media_cleanup_blocked",
    reason: "activation_requires_separate_agreement",
  });
  return { processed: 0, skipped: true };
}
