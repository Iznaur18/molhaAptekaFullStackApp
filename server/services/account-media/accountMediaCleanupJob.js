import {
  ACCOUNT_MEDIA_FILE_KEPT_DOCUMENTED,
  ACCOUNT_MEDIA_FILE_NEEDS_MANUAL_REVIEW,
  ACCOUNT_MEDIA_FILE_PENDING_REVIEW,
} from "@molha/api-contract";

import {
  ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
  ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { AccountMediaCleanupJobModel } from "../../models/index.js";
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

/**
 * Идемпотентная постановка: повторный вызов возвращает то же задание.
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
export async function enqueueAccountMediaCleanupJob({ userId, files = [] }) {
  const existing = await AccountMediaCleanupJobModel.findOne({ userId });
  if (existing) {
    return existing;
  }

  try {
    return await AccountMediaCleanupJobModel.create({
      userId,
      status: ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
      files: files.map((file) => ({
        filename: file.filename,
        kind: file.kind,
        ownershipBasis: file.ownershipBasis ?? "unproven",
        source: file.source ?? "",
        ...initialFileState(file),
      })),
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
      const raced = await AccountMediaCleanupJobModel.findOne({ userId });
      if (raced) {
        return raced;
      }
    }
    throw error;
  }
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
