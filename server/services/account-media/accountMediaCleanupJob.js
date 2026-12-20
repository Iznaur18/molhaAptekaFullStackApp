import {
  ACCOUNT_MEDIA_CLEANUP_JOB_COMPLETED,
  ACCOUNT_MEDIA_CLEANUP_JOB_FAILED,
  ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
  ACCOUNT_MEDIA_CLEANUP_JOB_RUNNING,
  ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { AccountMediaCleanupJobModel } from "../../models/index.js";
import { logServerEvent } from "../../utils/logServerEvent.js";
import { markOwnedUploadPendingDelete } from "../upload/markOwnedUploadPendingDelete.js";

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
 * Повторный запуск безопасен: unlink не вызывается, пока флаг выключен.
 *
 * @param {import('mongoose').Document} job
 */
async function processOneAccountMediaCleanupJob(job) {
  job.status = ACCOUNT_MEDIA_CLEANUP_JOB_RUNNING;
  job.attempts += 1;
  await job.save();

  for (const file of job.files) {
    if (file.state !== "pending") {
      continue;
    }
    const marked = await markOwnedUploadPendingDelete({
      filename: file.filename,
      kind: file.kind,
      ownerUserId: String(job.userId),
      jobId: job._id,
    });
    if (marked.outcome === "conflict") {
      throw new Error("MEDIA_PENDING_DELETE_CONFLICT");
    }
    file.state =
      marked.outcome === "pendingDelete" ? "skipped_physical_disabled" : marked.outcome;
  }

  job.status = ACCOUNT_MEDIA_CLEANUP_JOB_COMPLETED;
  job.completedAt = new Date();
  job.lastError = "";
  job.physicalDeleteActivated = ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED;
  await job.save();
}

export async function processAccountMediaCleanupJobs() {
  const jobs = await AccountMediaCleanupJobModel.find({
    status: {
      $in: [
        ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
        ACCOUNT_MEDIA_CLEANUP_JOB_RUNNING,
        ACCOUNT_MEDIA_CLEANUP_JOB_FAILED,
      ],
    },
  }).limit(20);

  for (const job of jobs) {
    try {
      await processOneAccountMediaCleanupJob(job);
    } catch (error) {
      job.status = ACCOUNT_MEDIA_CLEANUP_JOB_FAILED;
      job.lastError = (error instanceof Error ? error.message : String(error)).slice(
        0,
        500,
      );
      await job.save();
      logServerEvent("error", {
        event: "account_media_cleanup_job_failed",
        jobId: String(job._id),
        error: job.lastError,
      });
    }
  }

  return { processed: jobs.length };
}
