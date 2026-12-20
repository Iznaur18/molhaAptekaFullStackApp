import { AppError } from "../../errors/AppError.js";
import { MEDIA_RELEASE_MODE_ROLLBACK } from "../../constants/mediaUploadCoordinationConstants.js";
import {
  PUBLIC_UPLOAD_FOREIGN_MESSAGE,
  PUBLIC_UPLOAD_OWNER_SAVE_FAILED_MESSAGE,
  PUBLIC_UPLOAD_PURPOSE_IMAGE,
  PUBLIC_UPLOAD_REUPLOAD_MESSAGE,
} from "../../constants/publicUploadConstants.js";
import { PublicUploadModel } from "../../models/index.js";
import { logServerEvent } from "../../utils/logServerEvent.js";
import { buildPublicUploadUrl } from "./buildPublicUploadUrl.js";
import { parsePrivateUploadFilenameFromUrl } from "./privateUploadPaths.js";
import { parseUploadFilenameFromMediaUrl } from "./parseUploadFilenameFromMediaUrl.js";
import { safelyReleaseUploadFile } from "./safelyReleaseUploadFile.js";

/**
 * @param {string | null | undefined} mediaUrl
 */
export function isPrivateMediaUrl(mediaUrl) {
  const raw = String(mediaUrl ?? "");
  if (parsePrivateUploadFilenameFromUrl(raw)) {
    return true;
  }
  return /\/uploads\/private\//i.test(raw);
}

/**
 * @param {{ filename: string; uploaderId: string; purpose: string }} input
 */
export async function rememberPublicUploadOwner({ filename, uploaderId, purpose }) {
  if (!filename || !uploaderId) {
    throw new AppError(500, PUBLIC_UPLOAD_OWNER_SAVE_FAILED_MESSAGE);
  }
  try {
    await PublicUploadModel.create({
      filename,
      uploaderId,
      purpose,
      status: "active",
      linkSeq: 0,
    });
  } catch (error) {
    logServerEvent("error", {
      event: "public_upload_owner_not_saved",
      filename: String(filename),
      error: error instanceof Error ? error.message : String(error),
    });
    throw new AppError(500, PUBLIC_UPLOAD_OWNER_SAVE_FAILED_MESSAGE);
  }
}

/**
 * Реестр для файла, который только что создал импорт 1С или bulk.
 *
 * @param {{ filename: string; uploaderId: string }} input
 */
export async function rememberImportedPublicUploadOwner({ filename, uploaderId }) {
  try {
    await rememberPublicUploadOwner({
      filename,
      uploaderId,
      purpose: PUBLIC_UPLOAD_PURPOSE_IMAGE,
    });
  } catch (error) {
    await safelyReleaseUploadFile({
      mediaUrl: buildPublicUploadUrl({ filename }),
      ownerUserId: String(uploaderId),
      mode: MEDIA_RELEASE_MODE_ROLLBACK,
      createdInThisRequest: true,
    });
    throw error;
  }
}

/**
 * Новая сторис принимается только с файлом, который этот пользователь сам загрузил.
 *
 * @param {{ userId: string; mediaUrl: string }} input
 */
export async function assertPublicUploadOwnedBy({ userId, mediaUrl }) {
  if (isPrivateMediaUrl(mediaUrl)) {
    throw new AppError(400, "Укажите корректный URL загруженного файла");
  }

  const filename = parseUploadFilenameFromMediaUrl(mediaUrl);
  if (!filename) {
    throw new AppError(400, "Укажите корректный URL загруженного файла");
  }

  const row = await PublicUploadModel.findOne({ filename }).select("uploaderId").lean();
  if (!row) {
    throw new AppError(403, PUBLIC_UPLOAD_REUPLOAD_MESSAGE);
  }
  if (String(row.uploaderId) !== String(userId)) {
    throw new AppError(403, PUBLIC_UPLOAD_FOREIGN_MESSAGE);
  }
}
