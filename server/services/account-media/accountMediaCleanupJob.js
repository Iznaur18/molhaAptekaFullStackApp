import {
  ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
  ACCOUNT_MEDIA_CLEANUP_JOB_RUNNING,
  ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { AccountMediaCleanupJobModel } from "../../models/index.js";
import { logServerEvent } from "../../utils/logServerEvent.js";

/**
 * @param {{
 *   userId: string;
 *   files?: Array<{ filename: string; kind: "public" | "private" }>;
 * }} input
 */
export async function enqueueAccountMediaCleanupJob({ userId, files = [] }) {
  const existing = await AccountMediaCleanupJobModel.findOne({
    userId,
    status: {
      $in: [ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED, ACCOUNT_MEDIA_CLEANUP_JOB_RUNNING],
    },
  });
  if (existing) {
    return existing;
  }

  return AccountMediaCleanupJobModel.create({
    userId,
    status: ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
    files: files.map((file) => ({
      filename: file.filename,
      kind: file.kind,
      state: "pending",
    })),
    physicalDeleteActivated: ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED,
  });
}

/**
 * Пока физическое удаление аккаунта выключено, обработчик неактивен:
 * не ставит pendingDelete и не помечает задание completed.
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
