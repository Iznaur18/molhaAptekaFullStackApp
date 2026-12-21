import {
  MEDIA_UPLOAD_STATUS_ACTIVE,
  MEDIA_UPLOAD_STATUS_PENDING_DELETE,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { PrivateUploadModel, PublicUploadModel } from "../../models/index.js";
import { countMediaUrlConsumers } from "./countMediaUrlConsumers.js";
import { runMediaCoordinationTransaction } from "./runMediaCoordinationTransaction.js";

const ACTIVE_OR_LEGACY_STATUS = {
  $or: [{ status: MEDIA_UPLOAD_STATUS_ACTIVE }, { status: { $exists: false } }],
};

/**
 * Пометить файл pendingDelete только при доказанном владельце и нуле ссылок.
 * CAS по `linkSeq`: writer, успевший claim, ломает переход.
 *
 * Физический unlink здесь не делается.
 *
 * @param {{
 *   filename: string;
 *   kind: "public" | "private";
 *   ownerUserId: string;
 *   jobId?: unknown;
 * }} input
 */
export async function markOwnedUploadPendingDelete({
  filename,
  kind,
  ownerUserId,
  jobId = null,
}) {
  const Model = kind === "private" ? PrivateUploadModel : PublicUploadModel;

  return runMediaCoordinationTransaction(async (session) => {
    const row = await Model.findOne({ filename }).session(session).lean();
    if (!row) {
      return { outcome: "kept_legacy" };
    }
    if (String(row.uploaderId) !== String(ownerUserId)) {
      return { outcome: "kept_unowned" };
    }

    const consumers = await countMediaUrlConsumers({ filename, kind, session });
    if (consumers > 0) {
      return { outcome: "kept_shared" };
    }

    const linkSeq = Number(row.linkSeq) || 0;
    const updated = await Model.updateOne(
      {
        filename,
        linkSeq,
        ...ACTIVE_OR_LEGACY_STATUS,
      },
      {
        $set: {
          status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
          pendingDeleteAt: new Date(),
          pendingDeleteJobId: jobId,
        },
      },
      { session },
    );

    if (updated.matchedCount !== 1) {
      return { outcome: "conflict" };
    }
    return { outcome: "pendingDelete" };
  });
}
