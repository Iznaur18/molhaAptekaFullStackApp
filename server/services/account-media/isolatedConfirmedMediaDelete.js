import fs from "node:fs/promises";
import path from "node:path";

import { PRIVATE_UPLOAD_SUBDIR } from "../../constants/privateUploadConstants.js";
import { countMediaUrlConsumers } from "../upload/countMediaUrlConsumers.js";
import { UPLOADS_DIR } from "../upload/uploadsDir.js";

/**
 * Только изолированные тесты: unlink подтверждённого файла после проверки,
 * что нет живых ссылок. Production этот путь не вызывает.
 *
 * @param {{
 *   filename: string;
 *   kind: "public" | "private";
 * }} input
 */
export async function deleteConfirmedMediaFileInIsolatedTest({ filename, kind }) {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Физическое удаление разрешено только в изолированных тестах");
  }
  const consumers = await countMediaUrlConsumers({ filename, kind });
  if (consumers > 0) {
    return { deleted: false, reason: "still_referenced" };
  }

  const dir =
    kind === "private" ? path.join(UPLOADS_DIR, PRIVATE_UPLOAD_SUBDIR) : UPLOADS_DIR;
  const filePath = path.join(dir, filename);
  await fs.unlink(filePath);
  return { deleted: true, reason: "isolated_test_unlink" };
}
