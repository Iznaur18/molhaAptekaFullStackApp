import fs from "node:fs/promises";
import path from "node:path";

import { USER_STORY_MEDIA_TYPE_VIDEO } from "../../constants/userStoryConstants.js";
import { AppError } from "../../errors/AppError.js";
import { detectImageMimeFromMagic } from "../upload/assertUploadedImageMagic.js";
import {
  isObjectStorageUploadEnabled,
  objectStorageHasUpload,
} from "../upload/objectStorageUpload.js";
import { parseUploadFilenameFromMediaUrl } from "../upload/parseUploadFilenameFromMediaUrl.js";
import { isPrivateMediaUrl } from "../upload/publicUploadOwnership.js";
import { UPLOADS_DIR } from "../upload/uploadsDir.js";

const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".webm", ".m4v"]);

/**
 * @param {Buffer} buffer
 */
const looksLikeVideoContainer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }
  const brand = buffer.toString("ascii", 4, 8);
  if (brand === "ftyp") {
    return true;
  }
  return (
    buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3
  );
};

/**
 * Повторно проверяем уже загруженный файл сторис: URL должен указывать
 * на наш upload, а содержимое — на допустимое фото или видео.
 *
 * @param {{ mediaType: string; mediaUrl: string }} input
 */
export async function assertStoredStoryMedia({ mediaType, mediaUrl }) {
  if (isPrivateMediaUrl(mediaUrl)) {
    throw new AppError(400, "Укажите корректный URL загруженного файла");
  }

  const filename = parseUploadFilenameFromMediaUrl(mediaUrl);
  if (!filename) {
    throw new AppError(400, "Укажите корректный URL загруженного файла");
  }

  if (isObjectStorageUploadEnabled()) {
    const exists = await objectStorageHasUpload(filename);
    if (!exists) {
      throw new AppError(400, "Файл сторис не найден среди загрузок");
    }
    return;
  }

  const filePath = path.join(UPLOADS_DIR, filename);
  let head;
  try {
    const handle = await fs.open(filePath, "r");
    try {
      const buf = Buffer.alloc(32);
      const { bytesRead } = await handle.read(buf, 0, 32, 0);
      head = buf.subarray(0, bytesRead);
    } finally {
      await handle.close();
    }
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error ? error.code : "";
    if (code === "ENOENT") {
      throw new AppError(400, "Файл сторис не найден среди загрузок");
    }
    throw error;
  }

  if (mediaType === USER_STORY_MEDIA_TYPE_VIDEO) {
    const extension = path.extname(filename).toLowerCase();
    if (!VIDEO_EXTENSIONS.has(extension) || !looksLikeVideoContainer(head)) {
      throw new AppError(400, "Файл сторис не является допустимым видео");
    }
    return;
  }

  if (!detectImageMimeFromMagic(head)) {
    throw new AppError(400, "Файл сторис не является допустимым изображением");
  }
}
