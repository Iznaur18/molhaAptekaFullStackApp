import { randomBytes } from "node:crypto";

import { resolveUploadFileExtension } from "./resolveUploadFileExtension.js";

/**
 * Имя файла: метка времени + крипто-стойкий токен (128 бит).
 * Токен из `crypto.randomBytes`, а не `Math.random`, чтобы имя нельзя было
 * угадать/перебрать — секретность имени не должна быть слабым звеном для
 * приватных PII-файлов (селфи паспорта).
 *
 * @param {Pick<Express.Multer.File, "mimetype" | "originalname">} file
 */
export const buildUploadFilename = (file) => {
  const extension = resolveUploadFileExtension(file);
  const token = randomBytes(16).toString("hex");
  return `${Date.now()}-${token}.${extension}`;
};

const CREATED_UPLOAD_FILENAME_RE = /^\d{10,}-[a-f0-9]{32}\.[a-z0-9]{1,10}$/i;

/**
 * Имя, которое могла выдать только текущая схема `buildUploadFilename`.
 *
 * @param {string | null | undefined} filename
 */
export const isCreatedUploadFilename = (filename) =>
  typeof filename === "string" && CREATED_UPLOAD_FILENAME_RE.test(filename);
