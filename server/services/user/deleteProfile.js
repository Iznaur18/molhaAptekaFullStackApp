import { AppError } from "../../errors/AppError.js";
import { AccountMediaCleanupJobModel, UserModel } from "../../models/index.js";
import { recoverAccountMediaCleanupAfterUserGone } from "../account-media/accountMediaCleanupJob.js";
import { persistAccountMediaCleanupBeforeDelete } from "../account-media/persistAccountMediaCleanupBeforeDelete.js";
import { logServerEvent } from "../../utils/logServerEvent.js";

import { assertProfileDeleteAllowed } from "./assertProfileDeleteAllowed.js";
import { runProfileDeleteCascade } from "./runProfileDeleteCascade.js";
import { PROFILE_DELETE_ALREADY_REMOVED_MESSAGE } from "./updateProfileConstants.js";

/**
 * @param {{
 *   currentUserId: string;
 *   targetUserId: string;
 * }} input
 */
export async function deleteProfile({ currentUserId, targetUserId }) {
  try {
    const { targetUser, isSelfDelete } = await assertProfileDeleteAllowed(
      currentUserId,
      targetUserId,
    );

    logServerEvent("info", {
      event: "delete_profile_start",
      actorUserId: currentUserId,
      targetUserId,
      targetUserName: targetUser.userName || null,
      isSelfDelete,
    });

    await persistAccountMediaCleanupBeforeDelete(targetUserId);

    await runProfileDeleteCascade(targetUserId);

    await persistAccountMediaCleanupBeforeDelete(targetUserId);

    const deletedUser = await UserModel.findByIdAndDelete(targetUserId);
    if (!deletedUser) {
      await recoverAccountMediaCleanupAfterUserGone(targetUserId);
      throw new AppError(404, PROFILE_DELETE_ALREADY_REMOVED_MESSAGE);
    }

    await AccountMediaCleanupJobModel.updateOne(
      { userId: targetUserId },
      { $set: { accountDeletedAt: new Date() } },
    );

    return { isSelfDelete };
  } catch (error) {
    const recovered = await recoverAccountMediaCleanupAfterUserGone(targetUserId);
    if (recovered && error instanceof AppError && error.statusCode === 404) {
      return { isSelfDelete: String(currentUserId) === String(targetUserId) };
    }
    throw error;
  }
}
