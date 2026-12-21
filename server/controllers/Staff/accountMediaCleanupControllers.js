import { successRes } from "../../services/http/index.js";
import {
  getAccountMediaCleanupJob,
  listAccountMediaCleanupJobs,
  reviewAccountMediaCleanupFile,
} from "../../services/account-media/reviewAccountMediaCleanupJob.js";

/** `GET /staff/account-media-cleanup` */
export const getStaffAccountMediaCleanupJobsController = async (req, res) => {
  const data = await listAccountMediaCleanupJobs({
    page: req.query.page,
    limit: req.query.limit,
  });
  return successRes(res, data);
};

/** `GET /staff/account-media-cleanup/:jobId` */
export const getStaffAccountMediaCleanupJobController = async (req, res) => {
  const data = await getAccountMediaCleanupJob(String(req.params.jobId));
  return successRes(res, data);
};

/** `PATCH /staff/account-media-cleanup/:jobId/files` */
export const patchStaffAccountMediaCleanupFileController = async (req, res) => {
  const data = await reviewAccountMediaCleanupFile({
    jobId: String(req.params.jobId),
    filename: req.body.filename,
    action: req.body.action,
    reason: req.body.reason,
    actorUserId: String(req.userId),
  });
  return successRes(res, data);
};
