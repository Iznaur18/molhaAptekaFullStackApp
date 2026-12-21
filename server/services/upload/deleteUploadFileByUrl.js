import fs from "fs/promises";
import path from "path";

import { PRIVATE_UPLOAD_SUBDIR } from "../../constants/privateUploadConstants.js";
import {
  deletePrivateUploadFromObjectStorage,
  deleteUploadFromObjectStorage,
  isObjectStorageUploadEnabled,
} from "./objectStorageUpload.js";
import { parseUploadFilenameFromMediaUrl } from "./parseUploadFilenameFromMediaUrl.js";
import { parsePrivateUploadFilenameFromUrl } from "./privateUploadPaths.js";
import { deletePublicUploadImageThumbnail } from "./uploadImageThumbnail.js";
import { UPLOADS_DIR } from "./uploadsDir.js";

/**
 * Физический unlink. ENOENT — идемпотентный успех. Остальные ошибки FS/S3 пробрасываются.
 *
 * @param {string | null | undefined} mediaUrl
 */
export async function deleteUploadFileByUrl(mediaUrl) {
  const privateFilename = parsePrivateUploadFilenameFromUrl(mediaUrl);
  if (privateFilename) {
    if (isObjectStorageUploadEnabled()) {
      await deletePrivateUploadFromObjectStorage(privateFilename);
      return;
    }

    const privateDir = path.resolve(UPLOADS_DIR, PRIVATE_UPLOAD_SUBDIR);
    const filePath = path.resolve(privateDir, privateFilename);
    if (!filePath.startsWith(`${privateDir}${path.sep}`)) {
      return;
    }
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if (error?.code !== "ENOENT") {
        throw error;
      }
    }
    return;
  }

  const filename = parseUploadFilenameFromMediaUrl(mediaUrl);
  if (!filename) {
    return;
  }

  if (isObjectStorageUploadEnabled()) {
    await deleteUploadFromObjectStorage(filename);
    await deletePublicUploadImageThumbnail(filename);
    return;
  }

  const uploadsRoot = path.resolve(UPLOADS_DIR);
  const filePath = path.resolve(uploadsRoot, filename);
  const isInsideUploads =
    filePath === uploadsRoot || filePath.startsWith(`${uploadsRoot}${path.sep}`);
  if (!isInsideUploads) {
    return;
  }

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }

  await deletePublicUploadImageThumbnail(filename);
}
