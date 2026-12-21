import { AppError } from "../../errors/AppError.js";
import {
  MEDIA_COORDINATION_TX_REQUIRED_MESSAGE,
  MEDIA_UPLOAD_NOT_LINKABLE_MESSAGE,
  MEDIA_UPLOAD_STATUS_ACTIVE,
} from "../../constants/mediaUploadCoordinationConstants.js";
import { PrivateUploadModel, PublicUploadModel } from "../../models/index.js";
import { parsePrivateUploadFilenameFromUrl } from "./privateUploadPaths.js";
import { parseUploadFilenameFromMediaUrl } from "./parseUploadFilenameFromMediaUrl.js";

const ACTIVE_OR_LEGACY_STATUS = {
  $or: [{ status: MEDIA_UPLOAD_STATUS_ACTIVE }, { status: { $exists: false } }],
};

/**
 * @param {unknown} mediaUrl
 * @returns {{ kind: "public" | "private"; filename: string } | null}
 */
export function resolveCoordinatedUploadRef(mediaUrl) {
  const privateFilename = parsePrivateUploadFilenameFromUrl(mediaUrl);
  if (privateFilename) {
    return { kind: "private", filename: privateFilename };
  }
  const filename = parseUploadFilenameFromMediaUrl(mediaUrl);
  if (!filename) {
    return null;
  }
  return { kind: "public", filename };
}

/**
 * @param {Array<string | null | undefined>} mediaUrls
 */
export function collectCoordinatedUploadRefs(mediaUrls) {
  /** @type {Map<string, { kind: "public" | "private"; filename: string }>} */
  const refs = new Map();
  for (const mediaUrl of mediaUrls ?? []) {
    const ref = resolveCoordinatedUploadRef(mediaUrl);
    if (!ref) {
      continue;
    }
    refs.set(`${ref.kind}:${ref.filename}`, ref);
  }
  return [...refs.values()];
}

/**
 * @param {typeof PublicUploadModel | typeof PrivateUploadModel} Model
 * @param {string} filename
 * @param {import('mongoose').ClientSession} session
 */
async function claimUploadRow(Model, filename, session) {
  const claimed = await Model.updateOne(
    { filename, ...ACTIVE_OR_LEGACY_STATUS },
    { $inc: { linkSeq: 1 }, $set: { status: MEDIA_UPLOAD_STATUS_ACTIVE } },
    { session },
  );
  if (claimed.matchedCount === 1) {
    return;
  }

  const existing = await Model.findOne({ filename }).session(session).lean();
  if (!existing) {
    return;
  }
  throw new AppError(409, MEDIA_UPLOAD_NOT_LINKABLE_MESSAGE);
}

/**
 * В той же транзакции, что и запись ссылки: трогает документ медиа.
 * Нет записи в реестре — legacy, ссылку не блокируем и владельца не угадываем.
 *
 * @param {import('mongoose').ClientSession | null | undefined} session
 * @param {Array<string | null | undefined>} mediaUrls
 */
export async function claimMediaLinksForWrite(session, mediaUrls) {
  if (!session) {
    throw new AppError(503, MEDIA_COORDINATION_TX_REQUIRED_MESSAGE);
  }

  const refs = collectCoordinatedUploadRefs(mediaUrls);
  for (const ref of refs) {
    const Model = ref.kind === "private" ? PrivateUploadModel : PublicUploadModel;
    await claimUploadRow(Model, ref.filename, session);
  }
}
