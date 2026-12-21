import {
  AppIntroSettingsModel,
  DealRequestModel,
  IntroAdCampaignModel,
  OrderModel,
  PendingRegistrationModel,
  ProductModel,
  RaffleModel,
  SellerPersonalCategoryCampaignModel,
  SellerPersonalCategoryModel,
  SiteHeaderBannerCampaignModel,
  SiteHeaderBannerSettingsModel,
  UserDataConfirmationRequestModel,
  UserModel,
  UserStoryModel,
  UsersLoyaltyRaffleSettingsModel,
} from "../../models/index.js";
import ProductBadgeExplainModel from "../../models/ProductBadgeExplainModel.js";
import ProductCatalogFeedTileDisplayModel from "../../models/ProductCatalogFeedTileDisplayModel.js";
import ProductCategoryDisplayModel from "../../models/ProductCategoryDisplayModel.js";
import ProductManageToggleDisplayModel from "../../models/ProductManageToggleDisplayModel.js";
import { parseUploadFilenameFromMediaUrl } from "./parseUploadFilenameFromMediaUrl.js";
import { parsePrivateUploadFilenameFromUrl } from "./privateUploadPaths.js";

/**
 * @param {string} filename
 */
const escapeRegex = (filename) => filename.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Канонический filename, даже если в БД лежит полный URL с хостом.
 *
 * @param {string} filename
 * @param {"public" | "private"} kind
 */
const canonicalFilename = (filename, kind) => {
  const raw = String(filename ?? "").trim();
  if (kind === "private") {
    return parsePrivateUploadFilenameFromUrl(raw) ?? raw;
  }
  return parseUploadFilenameFromMediaUrl(raw) ?? raw;
};

/**
 * @param {string} filename
 */
const publicUrlRegex = (filename) =>
  new RegExp(`/uploads/${escapeRegex(filename)}(?:$|[?#])`);

/**
 * @param {string} filename
 */
const privateUrlRegex = (filename) =>
  new RegExp(`/upload/private/${escapeRegex(filename)}(?:$|[?#])`);

/**
 * @param {import('mongoose').Model<any>} Model
 * @param {Record<string, unknown>} filter
 * @param {import('mongoose').ClientSession | null} session
 */
const count = (Model, filter, session) => {
  const query = Model.countDocuments(filter);
  return session ? query.session(session) : query;
};

/**
 * Последовательный подсчёт: внутри Mongo-транзакции Promise.all по одной
 * session не поддерживается. Останавливаемся, как только ссылка найдена.
 *
 * @param {Array<() => Promise<number>>} counters
 */
async function sumUntilFound(counters) {
  let total = 0;
  for (const run of counters) {
    total += await run();
    if (total > 0) {
      return total;
    }
  }
  return total;
}

/**
 * @param {{
 *   filename: string;
 *   kind: "public" | "private";
 *   session?: import('mongoose').ClientSession | null;
 * }} input
 */
export async function countMediaUrlConsumers({ filename, kind, session = null }) {
  const canonical = canonicalFilename(filename, kind);
  const re =
    kind === "private" ? privateUrlRegex(canonical) : publicUrlRegex(canonical);

  if (kind === "private") {
    return sumUntilFound([
      () =>
        count(
          UserDataConfirmationRequestModel,
          { passportSelfiePhotoUrl: re },
          session,
        ),
      () =>
        count(
          UserModel,
          {
            $or: [
              { "courierProfile.vehiclePhotoFrontUrl": re },
              { "courierProfile.vehiclePhotoRearUrl": re },
              { "courierProfile.driverLicensePhotoUrl": re },
              { "courierProfile.vehicleRegistrationPhotoUrl": re },
            ],
          },
          session,
        ),
      () =>
        count(OrderModel, { "buyerPassportShare.passportSelfiePhotoUrl": re }, session),
    ]);
  }

  return sumUntilFound([
    () =>
      count(
        ProductModel,
        {
          $or: [
            { productImageUrls: re },
            { productImageUrl: re },
            { productPreviewVideoUrl: re },
          ],
        },
        session,
      ),
    () =>
      count(
        UserModel,
        { $or: [{ userAvatarUrl: re }, { userBackgroundUrl: re }] },
        session,
      ),
    () =>
      count(
        PendingRegistrationModel,
        { $or: [{ userAvatarUrl: re }, { userBackgroundUrl: re }] },
        session,
      ),
    () => count(UserStoryModel, { mediaUrl: re }, session),
    () =>
      count(
        IntroAdCampaignModel,
        { $or: [{ videoMp4Url: re }, { videoWebmUrl: re }, { posterUrl: re }] },
        session,
      ),
    () => count(SiteHeaderBannerCampaignModel, { imageUrl: re }, session),
    () =>
      count(
        SiteHeaderBannerSettingsModel,
        {
          $or: [{ "items.imageUrl": re }, { guestProfileLoginMenuBannerImageUrl: re }],
        },
        session,
      ),
    () => count(SellerPersonalCategoryModel, { imageUrl: re }, session),
    () => count(SellerPersonalCategoryCampaignModel, { imageUrl: re }, session),
    () =>
      count(
        RaffleModel,
        { $or: [{ prizeImageUrl: re }, { prizeVideoUrl: re }] },
        session,
      ),
    () =>
      count(
        AppIntroSettingsModel,
        { $or: [{ videoMp4Url: re }, { videoWebmUrl: re }, { posterUrl: re }] },
        session,
      ),
    () => count(ProductCategoryDisplayModel, { imageUrl: re }, session),
    () => count(ProductCatalogFeedTileDisplayModel, { imageUrl: re }, session),
    () => count(ProductManageToggleDisplayModel, { imageUrl: re }, session),
    () => count(ProductBadgeExplainModel, { imageUrl: re }, session),
    () =>
      count(OrderModel, { "buyerPassportShare.passportSelfiePhotoUrl": re }, session),
    () =>
      count(UserDataConfirmationRequestModel, { passportSelfiePhotoUrl: re }, session),
    () => count(DealRequestModel, { productImageUrlAtRequest: re }, session),
    () => count(UsersLoyaltyRaffleSettingsModel, { donationImageUrl: re }, session),
    () =>
      count(
        RaffleModel,
        {
          $or: [{ winnerUserAvatarUrl: re }, { "winners.userAvatarUrl": re }],
        },
        session,
      ),
  ]);
}
