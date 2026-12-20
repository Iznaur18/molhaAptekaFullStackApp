import { claimMediaLinksForWrite } from "./claimMediaLinksForWrite.js";
import { runMediaCoordinationTransaction } from "./runMediaCoordinationTransaction.js";

/**
 * @template T
 * @param {Array<string | null | undefined>} mediaUrls
 * @param {(session: import('mongoose').ClientSession) => Promise<T>} writeFn
 * @returns {Promise<T>}
 */
export async function withCoordinatedMediaLinks(mediaUrls, writeFn) {
  return runMediaCoordinationTransaction(async (session) => {
    await claimMediaLinksForWrite(session, mediaUrls);
    return writeFn(session);
  });
}
