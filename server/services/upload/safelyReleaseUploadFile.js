import {
  MEDIA_RELEASE_MODE_OWNED,
  MEDIA_RELEASE_MODE_ROLLBACK,
  MEDIA_RELEASE_OUTCOME_ALREADY_DELETED,
  MEDIA_RELEASE_OUTCOME_DELETED,
  MEDIA_RELEASE_OUTCOME_FAILED,
  MEDIA_RELEASE_OUTCOME_KEPT_LEGACY,
  MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED,
  MEDIA_RELEASE_OUTCOME_KEPT_SHARED,
  MEDIA_RELEASE_OUTCOME_KEPT_UNMANAGED,
  MEDIA_RELEASE_OUTCOME_KEPT_UNOWNED,
  MEDIA_UPLOAD_STATUS_ACTIVE,
  MEDIA_UPLOAD_STATUS_DELETED,
  MEDIA_UPLOAD_STATUS_PENDING_DELETE,
  isMediaPhysicalDeleteEnabled,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { PrivateUploadModel, PublicUploadModel } from "../../models/index.js";
import { logServerEvent } from "../../utils/logServerEvent.js";
import { isCreatedUploadFilename } from "./buildUploadFilename.js";
import { resolveCoordinatedUploadRef } from "./claimMediaLinksForWrite.js";
import { countMediaUrlConsumers } from "./countMediaUrlConsumers.js";
import { deleteUploadFileByUrl } from "./deleteUploadFileByUrl.js";
import { runMediaCoordinationTransaction } from "./runMediaCoordinationTransaction.js";
import { unpublishedUploadExists } from "./unpublishedUploadExists.js";

const ACTIVE_OR_LEGACY_STATUS = {
  $or: [{ status: MEDIA_UPLOAD_STATUS_ACTIVE }, { status: { $exists: false } }],
};

/**
 * @param {"public" | "private"} kind
 */
const modelForKind = (kind) =>
  kind === "private" ? PrivateUploadModel : PublicUploadModel;

/**
 * @param {unknown} error
 */
const errorText = (error) =>
  (error instanceof Error ? error.message : String(error)).slice(0, 500);

/**
 * @param {{
 *   Model: typeof PublicUploadModel | typeof PrivateUploadModel;
 *   filename: string;
 *   outcome: string;
 *   error?: string;
 * }} input
 */
async function markReleaseOutcome({ Model, filename, outcome, error = "" }) {
  await Model.updateOne(
    { filename },
    { $set: { lastReleaseOutcome: outcome, lastDeleteError: error } },
  );
}

/**
 * @param {{
 *   Model: typeof PublicUploadModel | typeof PrivateUploadModel;
 *   filename: string;
 *   mediaUrl: string;
 *   kind: "public" | "private";
 * }} input
 */
async function finishPhysicalDelete({ Model, filename, mediaUrl, kind }) {
  const consumers = await countMediaUrlConsumers({ filename, kind });
  if (consumers > 0) {
    await markReleaseOutcome({
      Model,
      filename,
      outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED,
    });
    return { outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED };
  }

  try {
    await deleteUploadFileByUrl(mediaUrl);
  } catch (error) {
    await markReleaseOutcome({
      Model,
      filename,
      outcome: MEDIA_RELEASE_OUTCOME_FAILED,
      error: errorText(error),
    });
    logServerEvent("error", {
      event: "media_physical_delete_failed",
      filename,
      error: errorText(error),
    });
    throw error;
  }

  await Model.updateOne(
    { filename, status: MEDIA_UPLOAD_STATUS_PENDING_DELETE },
    {
      $set: {
        status: MEDIA_UPLOAD_STATUS_DELETED,
        deletedAt: new Date(),
        lastReleaseOutcome: MEDIA_RELEASE_OUTCOME_DELETED,
        lastDeleteError: "",
      },
    },
  );
  return { outcome: MEDIA_RELEASE_OUTCOME_DELETED };
}

/**
 * @param {{
 *   filename: string;
 *   kind: "public" | "private";
 *   ownerUserId?: string | null;
 *   mode: string;
 *   mediaUrl: string;
 *   createdInThisRequest?: boolean;
 * }} input
 */
async function decideRelease(input) {
  const Model = modelForKind(input.kind);
  return runMediaCoordinationTransaction(async (session) => {
    const row = await Model.findOne({ filename: input.filename })
      .session(session)
      .lean();

    if (!row) {
      if (input.mode === MEDIA_RELEASE_MODE_ROLLBACK) {
        return { action: "rollback_orphan" };
      }
      return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_KEPT_LEGACY };
    }

    if (row.status === MEDIA_UPLOAD_STATUS_DELETED) {
      return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_ALREADY_DELETED };
    }

    if (!input.ownerUserId || String(row.uploaderId) !== String(input.ownerUserId)) {
      await Model.updateOne(
        { filename: input.filename },
        { $set: { lastReleaseOutcome: MEDIA_RELEASE_OUTCOME_KEPT_UNOWNED } },
        { session },
      );
      return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_KEPT_UNOWNED };
    }

    if (input.mode === MEDIA_RELEASE_MODE_ROLLBACK) {
      const rollbackConsumers = await countMediaUrlConsumers({
        filename: input.filename,
        kind: input.kind,
        session,
      });
      if (rollbackConsumers > 0) {
        return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED };
      }
      return { action: "unlink" };
    }

    if (
      row.status === MEDIA_UPLOAD_STATUS_PENDING_DELETE &&
      row.physicalDeleteStartedAt
    ) {
      if (!isMediaPhysicalDeleteEnabled()) {
        await Model.updateOne(
          { filename: input.filename },
          {
            $set: {
              lastReleaseOutcome: MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED,
            },
          },
          { session },
        );
        return {
          action: "keep",
          outcome: MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED,
        };
      }
      const retryConsumers = await countMediaUrlConsumers({
        filename: input.filename,
        kind: input.kind,
        session,
      });
      if (retryConsumers > 0) {
        await Model.updateOne(
          { filename: input.filename },
          { $set: { lastReleaseOutcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED } },
          { session },
        );
        return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED };
      }
      return { action: "unlink" };
    }

    const consumers = await countMediaUrlConsumers({
      filename: input.filename,
      kind: input.kind,
      session,
    });
    if (consumers > 0) {
      await Model.updateOne(
        { filename: input.filename },
        { $set: { lastReleaseOutcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED } },
        { session },
      );
      return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED };
    }

    if (input.mode !== MEDIA_RELEASE_MODE_ROLLBACK && !isMediaPhysicalDeleteEnabled()) {
      await Model.updateOne(
        { filename: input.filename },
        { $set: { lastReleaseOutcome: MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED } },
        { session },
      );
      return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED };
    }

    const linkSeq = Number(row.linkSeq) || 0;
    const updated = await Model.updateOne(
      {
        filename: input.filename,
        linkSeq,
        ...ACTIVE_OR_LEGACY_STATUS,
      },
      {
        $set: {
          status: MEDIA_UPLOAD_STATUS_PENDING_DELETE,
          pendingDeleteAt: new Date(),
          physicalDeleteStartedAt: new Date(),
          lastReleaseOutcome: "",
          lastDeleteError: "",
        },
      },
      { session },
    );
    if (updated.matchedCount !== 1) {
      return { action: "keep", outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED };
    }
    return { action: "unlink" };
  });
}

/**
 * Rollback unlink только для доказанного unpublished файла этой операции.
 *
 * @param {{
 *   filename: string;
 *   kind: "public" | "private";
 *   mediaUrl: string;
 *   createdInThisRequest?: boolean;
 * }} input
 */
async function rollbackUnpublishedOrKeep(input) {
  if (!input.createdInThisRequest || !isCreatedUploadFilename(input.filename)) {
    logServerEvent("info", {
      event: "media_release_kept",
      filename: input.filename,
      outcome: MEDIA_RELEASE_OUTCOME_KEPT_LEGACY,
    });
    return { outcome: MEDIA_RELEASE_OUTCOME_KEPT_LEGACY };
  }

  const consumers = await countMediaUrlConsumers({
    filename: input.filename,
    kind: input.kind,
  });
  if (consumers > 0) {
    logServerEvent("info", {
      event: "media_release_kept",
      filename: input.filename,
      outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED,
    });
    return { outcome: MEDIA_RELEASE_OUTCOME_KEPT_SHARED };
  }

  const exists = await unpublishedUploadExists({
    filename: input.filename,
    kind: input.kind,
  });
  if (!exists) {
    return { outcome: MEDIA_RELEASE_OUTCOME_ALREADY_DELETED };
  }

  await deleteUploadFileByUrl(input.mediaUrl);
  const Model = modelForKind(input.kind);
  await Model.updateOne(
    { filename: input.filename },
    {
      $set: {
        status: MEDIA_UPLOAD_STATUS_DELETED,
        deletedAt: new Date(),
        lastReleaseOutcome: MEDIA_RELEASE_OUTCOME_DELETED,
        lastDeleteError: "",
      },
    },
  );
  return { outcome: MEDIA_RELEASE_OUTCOME_DELETED };
}

/**
 * Единственная политика безопасного удаления опубликованного файла.
 *
 * @param {{
 *   mediaUrl: string | null | undefined;
 *   ownerUserId?: string | null;
 *   mode?: string;
 *   createdInThisRequest?: boolean;
 * }} input
 */
export async function safelyReleaseUploadFile({
  mediaUrl,
  ownerUserId = null,
  mode = MEDIA_RELEASE_MODE_OWNED,
  createdInThisRequest = false,
}) {
  const ref = resolveCoordinatedUploadRef(mediaUrl);
  if (!ref) {
    return { outcome: MEDIA_RELEASE_OUTCOME_KEPT_UNMANAGED };
  }

  const decided = await decideRelease({
    filename: ref.filename,
    kind: ref.kind,
    ownerUserId,
    mode,
    mediaUrl: String(mediaUrl),
    createdInThisRequest,
  });

  if (decided.action === "keep") {
    logServerEvent("info", {
      event: "media_release_kept",
      filename: ref.filename,
      outcome: decided.outcome,
    });
    return { outcome: decided.outcome };
  }

  if (decided.action === "rollback_orphan") {
    return rollbackUnpublishedOrKeep({
      filename: ref.filename,
      kind: ref.kind,
      mediaUrl: String(mediaUrl),
      createdInThisRequest,
    });
  }

  if (mode === MEDIA_RELEASE_MODE_ROLLBACK) {
    return rollbackUnpublishedOrKeep({
      filename: ref.filename,
      kind: ref.kind,
      mediaUrl: String(mediaUrl),
      createdInThisRequest,
    });
  }

  if (!isMediaPhysicalDeleteEnabled()) {
    await markReleaseOutcome({
      Model: modelForKind(ref.kind),
      filename: ref.filename,
      outcome: MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED,
    });
    return { outcome: MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED };
  }

  return finishPhysicalDelete({
    Model: modelForKind(ref.kind),
    filename: ref.filename,
    mediaUrl: String(mediaUrl),
    kind: ref.kind,
  });
}

/**
 * Ошибка очистки после commit основной сущности не должна ломать ответ
 * и последующие бизнес-действия.
 *
 * @param {{
 *   mediaUrl: string | null | undefined;
 *   ownerUserId?: string | null;
 *   mode?: string;
 * }} input
 */
export async function releaseUploadFileAfterCommit(input) {
  try {
    return await safelyReleaseUploadFile(input);
  } catch (error) {
    logServerEvent("error", {
      event: "media_release_after_commit_failed",
      mediaUrl: String(input.mediaUrl ?? ""),
      error: errorText(error),
    });
    return { outcome: MEDIA_RELEASE_OUTCOME_FAILED };
  }
}

/**
 * @param {{
 *   previousUrl: string | null | undefined;
 *   nextUrl: string | null | undefined;
 *   ownerUserId?: string | null;
 * }} input
 */
export async function releaseReplacedUploadFile({
  previousUrl,
  nextUrl,
  ownerUserId = null,
}) {
  const prev = String(previousUrl ?? "").trim();
  const next = String(nextUrl ?? "").trim();
  if (!prev || prev === next) {
    return { outcome: MEDIA_RELEASE_OUTCOME_KEPT_UNMANAGED };
  }
  return releaseUploadFileAfterCommit({
    mediaUrl: prev,
    ownerUserId,
    mode: MEDIA_RELEASE_MODE_OWNED,
  });
}
