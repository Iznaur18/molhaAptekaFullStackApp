import {
  MEDIA_PHYSICAL_DELETE_RETRY_BATCH,
  MEDIA_RELEASE_OUTCOME_FAILED,
  MEDIA_UPLOAD_STATUS_PENDING_DELETE,
  isMediaPhysicalDeleteEnabled,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { PrivateUploadModel, PublicUploadModel } from "../../models/index.js";
import { logServerEvent } from "../../utils/logServerEvent.js";
import { safelyReleaseUploadFile } from "./safelyReleaseUploadFile.js";
import { buildPrivateUploadApiUrl } from "./privateUploadPaths.js";
import { buildPublicUploadUrl } from "./buildPublicUploadUrl.js";

/**
 * @param {typeof PublicUploadModel | typeof PrivateUploadModel} Model
 * @param {"public" | "private"} kind
 */
async function retryKind(Model, kind) {
  const rows = await Model.find({
    status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
    physicalDeleteStartedAt: { $ne: null },
  })
    .limit(MEDIA_PHYSICAL_DELETE_RETRY_BATCH)
    .lean();

  let retried = 0;
  for (const row of rows) {
    const mediaUrl =
      kind === "private"
        ? buildPrivateUploadApiUrl(row.filename)
        : buildPublicUploadUrl({ filename: row.filename });
    try {
      await safelyReleaseUploadFile({
        mediaUrl,
        ownerUserId: String(row.uploaderId),
      });
      retried += 1;
    } catch (error) {
      logServerEvent("error", {
        event: "media_physical_delete_retry_failed",
        filename: row.filename,
        outcome: MEDIA_RELEASE_OUTCOME_FAILED,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return retried;
}

export async function retryPendingPhysicalDeletes() {
  if (!isMediaPhysicalDeleteEnabled()) {
    return { retried: 0, skipped: true };
  }
  const publicRetried = await retryKind(PublicUploadModel, "public");
  const privateRetried = await retryKind(PrivateUploadModel, "private");
  return { retried: publicRetried + privateRetried, skipped: false };
}
