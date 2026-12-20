import { collectAccountMediaCandidates } from "./collectAccountMediaCandidates.js";
import { enqueueAccountMediaCleanupJob } from "./accountMediaCleanupJob.js";

/**
 * Сохраняет кандидатов и ставит задание до каскада и удаления User.
 *
 * @param {string} userId
 */
export async function persistAccountMediaCleanupBeforeDelete(userId) {
  const files = await collectAccountMediaCandidates(userId);
  return enqueueAccountMediaCleanupJob({ userId, files });
}
