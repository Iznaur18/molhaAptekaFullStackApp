import mongoose from "mongoose";

import { AppError } from "../../errors/AppError.js";
import { MEDIA_COORDINATION_TX_REQUIRED_MESSAGE } from "../../constants/mediaUploadCoordinationConstants.js";

/**
 * Транзакция координации медиа. Без fallback «просто записать»: иначе
 * writer и pendingDelete не конфликтуют на одном документе.
 *
 * @template T
 * @param {(session: import('mongoose').ClientSession) => Promise<T>} callback
 * @returns {Promise<T>}
 */
export async function runMediaCoordinationTransaction(callback) {
  const session = await mongoose.startSession();

  try {
    let result;
    await session.withTransaction(async () => {
      result = await callback(session);
    });
    return /** @type {T} */ (result);
  } catch (error) {
    const message = String(
      /** @type {{ message?: string }} */ (error)?.message ?? error,
    );
    if (message.includes("replica set") || message.includes("Transaction numbers")) {
      throw new AppError(503, MEDIA_COORDINATION_TX_REQUIRED_MESSAGE);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
