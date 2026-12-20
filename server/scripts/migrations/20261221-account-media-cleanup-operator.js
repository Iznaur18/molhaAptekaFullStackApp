import { ACCOUNT_MEDIA_FILE_PENDING_REVIEW } from "@molha/api-contract";

import { AccountMediaCleanupJobModel } from "../../models/index.js";

/**
 * Расширяет состояния файлов задания. Физически ничего не удаляет.
 */
export const up = async () => {
  await AccountMediaCleanupJobModel.updateMany(
    { "files.state": "pending" },
    { $set: { "files.$[pending].state": ACCOUNT_MEDIA_FILE_PENDING_REVIEW } },
    { arrayFilters: [{ "pending.state": "pending" }] },
  );
  await AccountMediaCleanupJobModel.createIndexes();
};
