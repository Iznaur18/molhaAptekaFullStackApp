import fs from "node:fs/promises";
import path from "node:path";

import { PRIVATE_UPLOAD_SUBDIR } from "../../constants/privateUploadConstants.js";
import {
  isObjectStorageUploadEnabled,
  objectStorageHasPrivateUpload,
  objectStorageHasUpload,
} from "./objectStorageUpload.js";
import { UPLOADS_DIR } from "./uploadsDir.js";

/**
 * Есть ли байты unpublished-файла на диске или в S3.
 *
 * @param {{ filename: string; kind: "public" | "private" }} input
 */
export async function unpublishedUploadExists({ filename, kind }) {
  if (isObjectStorageUploadEnabled()) {
    return kind === "private"
      ? objectStorageHasPrivateUpload(filename)
      : objectStorageHasUpload(filename);
  }

  const root =
    kind === "private"
      ? path.resolve(UPLOADS_DIR, PRIVATE_UPLOAD_SUBDIR)
      : path.resolve(UPLOADS_DIR);
  const filePath = path.resolve(root, filename);
  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
    return false;
  }
  try {
    await fs.access(filePath);
    return true;
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return false;
    }
    throw error;
  }
}
