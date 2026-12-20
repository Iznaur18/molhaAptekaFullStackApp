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

/**
 * @param {string} filename
 */
const publicUrlRegex = (filename) =>
  new RegExp(`/uploads/${filename.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[?#])`);

/**
 * @param {string} filename
 */
const privateUrlRegex = (filename) =>
  new RegExp(
    `/upload/private/${filename.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[?#])`,
  );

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
 * @param {{
 *   filename: string;
 *   kind: "public" | "private";
 *   session?: import('mongoose').ClientSession | null;
 * }} input
 */
export async function countMediaUrlConsumers({ filename, kind, session = null }) {
  const re = kind === "private" ? privateUrlRegex(filename) : publicUrlRegex(filename);

  if (kind === "private") {
    const counts = await Promise.all([
      count(UserDataConfirmationRequestModel, { passportSelfiePhotoUrl: re }, session),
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
      count(OrderModel, { "buyerPassportShare.passportSelfiePhotoUrl": re }, session),
    ]);
    return counts.reduce((sum, value) => sum + value, 0);
  }

  const counts = await Promise.all([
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
    count(
      UserModel,
      { $or: [{ userAvatarUrl: re }, { userBackgroundUrl: re }] },
      session,
    ),
    count(
      PendingRegistrationModel,
      { $or: [{ userAvatarUrl: re }, { userBackgroundUrl: re }] },
      session,
    ),
    count(UserStoryModel, { mediaUrl: re }, session),
    count(
      IntroAdCampaignModel,
      { $or: [{ videoMp4Url: re }, { videoWebmUrl: re }, { posterUrl: re }] },
      session,
    ),
    count(SiteHeaderBannerCampaignModel, { imageUrl: re }, session),
    count(
      SiteHeaderBannerSettingsModel,
      {
        $or: [{ "items.imageUrl": re }, { guestProfileLoginMenuBannerImageUrl: re }],
      },
      session,
    ),
    count(SellerPersonalCategoryModel, { imageUrl: re }, session),
    count(SellerPersonalCategoryCampaignModel, { imageUrl: re }, session),
    count(
      RaffleModel,
      { $or: [{ prizeImageUrl: re }, { prizeVideoUrl: re }] },
      session,
    ),
    count(
      AppIntroSettingsModel,
      { $or: [{ videoMp4Url: re }, { videoWebmUrl: re }, { posterUrl: re }] },
      session,
    ),
    count(ProductCategoryDisplayModel, { imageUrl: re }, session),
    count(ProductCatalogFeedTileDisplayModel, { imageUrl: re }, session),
    count(ProductManageToggleDisplayModel, { imageUrl: re }, session),
    count(ProductBadgeExplainModel, { imageUrl: re }, session),
    count(OrderModel, { "buyerPassportShare.passportSelfiePhotoUrl": re }, session),
    count(UserDataConfirmationRequestModel, { passportSelfiePhotoUrl: re }, session),
    count(DealRequestModel, { productImageUrlAtRequest: re }, session),
    count(UsersLoyaltyRaffleSettingsModel, { donationImageUrl: re }, session),
    count(
      RaffleModel,
      {
        $or: [{ winnerUserAvatarUrl: re }, { "winners.userAvatarUrl": re }],
      },
      session,
    ),
  ]);

  return counts.reduce((sum, value) => sum + value, 0);
}
