import { PrivateUploadModel, PublicUploadModel } from "../../models/index.js";

/**
 * Аддитивные поля безопасного unlink. Владельцев не угадывает, файлы не трогает.
 */
export const up = async () => {
  await PublicUploadModel.createIndexes();
  await PrivateUploadModel.createIndexes();
};
