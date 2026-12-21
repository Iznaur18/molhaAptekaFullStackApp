import { RAFFLE_STATUS_PENDING_STAFF } from "../../constants/raffleConstants.js";
import { AppError } from "../../errors/AppError.js";
import { RaffleModel } from "../../models/index.js";
import { runInTransaction } from "../../utils/mongoTransaction.js";
import { normalizeStoredUploadUrl } from "../upload/buildPublicUploadUrl.js";
import { assertSellerCanCreateRaffle, toPublicRafflePayload } from "./raffleHelpers.js";
import { normalizeRafflePrizeImageFocus } from "../user/profileImageFocus.js";
import { normalizePrizeMediaType } from "./rafflePrizeMedia.js";
import { consumeRaffleCreateUnlock } from "./raffleCreateAccess.js";
import { claimMediaLinksForWrite } from "../upload/claimMediaLinksForWrite.js";

/**
 * @param {{
 *   sellerId: string;
 *   body: Record<string, unknown>;
 * }} input
 */
export async function createRaffle({ sellerId, body }) {
  const access = await assertSellerCanCreateRaffle(sellerId);
  if (!access.ok) {
    throw new AppError(403, access.message);
  }

  const prizeMediaType = normalizePrizeMediaType(body.prizeMediaType);

  const raffle = await runInTransaction(async (session) => {
    const unlock = await consumeRaffleCreateUnlock({ sellerId, session });
    const prizeImageUrl = normalizeStoredUploadUrl(
      String(body.prizeImageUrl ?? "").trim(),
    );
    const prizeVideoUrl = normalizeStoredUploadUrl(
      String(body.prizeVideoUrl ?? "").trim(),
    );
    await claimMediaLinksForWrite(session, [prizeImageUrl, prizeVideoUrl]);

    const [created] = await RaffleModel.create(
      [
        {
          sellerId,
          title: String(body.title).trim(),
          description: String(body.description ?? "").trim(),
          prizeMediaType,
          prizeImageUrl,
          prizeVideoUrl,
          prizeImageFocus: normalizeRafflePrizeImageFocus(body.prizeImageFocus),
          targetSales: Number(body.targetSales),
          winnersCount: Math.floor(Number(body.winnersCount) || 1),
          instagramUrl: String(body.instagramUrl).trim(),
          regionCode: String(body.regionCode).trim(),
          status: RAFFLE_STATUS_PENDING_STAFF,
          createPricePoints: unlock.createPricePoints,
        },
      ],
      { session },
    );

    return created;
  });

  return {
    message: "Розыгрыш отправлен на модерацию",
    raffle: toPublicRafflePayload(raffle.toObject()),
  };
}
