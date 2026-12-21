import { PublicUploadModel, UgcReportModel } from "../../models/index.js";

/**
 * Идемпотентно создаёт индексы PublicUpload и UgcReport.
 * `createIndexes`, не `syncIndexes`: существующие индексы не дропаем.
 */
export const up = async () => {
  await PublicUploadModel.createIndexes();
  await UgcReportModel.createIndexes();
};
