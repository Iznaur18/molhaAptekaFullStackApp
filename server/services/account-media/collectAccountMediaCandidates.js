import {
  IntroAdCampaignModel,
  OrderModel,
  PrivateUploadModel,
  ProductModel,
  PublicUploadModel,
  RaffleModel,
  SellerPersonalCategoryCampaignModel,
  SiteHeaderBannerCampaignModel,
  UserDataConfirmationRequestModel,
  UserModel,
  UserStoryModel,
} from "../../models/index.js";
import { parseUploadFilenameFromMediaUrl } from "../upload/parseUploadFilenameFromMediaUrl.js";
import { parsePrivateUploadFilenameFromUrl } from "../upload/privateUploadPaths.js";

/**
 * @param {Map<string, object>} byKey
 * @param {{ filename: string; kind: "public" | "private"; ownershipBasis: string; source: string }} file
 */
const rememberCandidate = (byKey, file) => {
  const key = `${file.kind}:${file.filename}`;
  const previous = byKey.get(key);
  if (!previous) {
    byKey.set(key, file);
    return;
  }
  if (file.ownershipBasis === "deal_document") {
    byKey.set(key, file);
  }
};

/**
 * @param {unknown} mediaUrl
 * @param {"public" | "private"} kind
 */
const parseFilename = (mediaUrl, kind) =>
  kind === "private"
    ? parsePrivateUploadFilenameFromUrl(mediaUrl)
    : parseUploadFilenameFromMediaUrl(mediaUrl);

/**
 * Список кандидатов собирается ДО удаления User и каскада.
 *
 * @param {string} userId
 */
export async function collectAccountMediaCandidates(userId) {
  /** @type {Map<string, object>} */
  const byKey = new Map();

  const [
    publicRows,
    privateRows,
    user,
    products,
    stories,
    confirmations,
    orders,
    raffles,
    bannerCampaigns,
    introAds,
    personalCategoryCampaigns,
  ] = await Promise.all([
    PublicUploadModel.find({ uploaderId: userId }).select("filename").lean(),
    PrivateUploadModel.find({ uploaderId: userId }).select("filename").lean(),
    UserModel.findById(userId)
      .select(
        "userAvatarUrl userBackgroundUrl courierProfile.vehiclePhotoFrontUrl courierProfile.vehiclePhotoRearUrl courierProfile.driverLicensePhotoUrl courierProfile.vehicleRegistrationPhotoUrl",
      )
      .lean(),
    ProductModel.find({ productSeller: userId })
      .select("productImageUrls productPreviewVideoUrl")
      .lean(),
    UserStoryModel.find({ authorUserId: userId }).select("mediaUrl").lean(),
    UserDataConfirmationRequestModel.find({ userId })
      .select("passportSelfiePhotoUrl")
      .lean(),
    OrderModel.find({
      $or: [{ userBuyerId: userId }, { "items.sellerIdAtOrder": userId }],
    })
      .select("buyerPassportShare.passportSelfiePhotoUrl")
      .lean(),
    RaffleModel.find({ sellerId: userId }).select("prizeImageUrl prizeVideoUrl").lean(),
    SiteHeaderBannerCampaignModel.find({ advertiserId: userId })
      .select("imageUrl")
      .lean(),
    IntroAdCampaignModel.find({ advertiserId: userId })
      .select("videoMp4Url videoWebmUrl posterUrl")
      .lean(),
    SellerPersonalCategoryCampaignModel.find({ sellerId: userId })
      .select("imageUrl")
      .lean(),
  ]);

  for (const row of publicRows) {
    rememberCandidate(byKey, {
      filename: row.filename,
      kind: "public",
      ownershipBasis: "registry_uploader",
      source: "public_upload",
    });
  }
  for (const row of privateRows) {
    rememberCandidate(byKey, {
      filename: row.filename,
      kind: "private",
      ownershipBasis: "registry_uploader",
      source: "private_upload",
    });
  }

  const urlSources = [
    [user?.userAvatarUrl, "public", "avatar"],
    [user?.userBackgroundUrl, "public", "background"],
    [user?.courierProfile?.vehiclePhotoFrontUrl, "private", "courier_doc"],
    [user?.courierProfile?.vehiclePhotoRearUrl, "private", "courier_doc"],
    [user?.courierProfile?.driverLicensePhotoUrl, "private", "courier_doc"],
    [user?.courierProfile?.vehicleRegistrationPhotoUrl, "private", "courier_doc"],
  ];
  for (const [url, kind, source] of urlSources) {
    const filename = parseFilename(url, kind);
    if (filename) {
      rememberCandidate(byKey, {
        filename,
        kind,
        ownershipBasis: "url_on_user_entity",
        source,
      });
    }
  }

  for (const product of products) {
    for (const url of product.productImageUrls ?? []) {
      const filename = parseFilename(url, "public");
      if (filename) {
        rememberCandidate(byKey, {
          filename,
          kind: "public",
          ownershipBasis: "url_on_user_entity",
          source: "product_image",
        });
      }
    }
    const videoFilename = parseFilename(product.productPreviewVideoUrl, "public");
    if (videoFilename) {
      rememberCandidate(byKey, {
        filename: videoFilename,
        kind: "public",
        ownershipBasis: "url_on_user_entity",
        source: "product_preview_video",
      });
    }
  }

  const extraPublicUrls = [
    ...raffles.flatMap((row) => [
      [row.prizeImageUrl, "raffle_prize_image"],
      [row.prizeVideoUrl, "raffle_prize_video"],
    ]),
    ...bannerCampaigns.map((row) => [row.imageUrl, "site_header_banner"]),
    ...introAds.flatMap((row) => [
      [row.videoMp4Url, "intro_ad_mp4"],
      [row.videoWebmUrl, "intro_ad_webm"],
      [row.posterUrl, "intro_ad_poster"],
    ]),
    ...personalCategoryCampaigns.map((row) => [
      row.imageUrl,
      "seller_personal_category_campaign",
    ]),
  ];
  for (const [url, source] of extraPublicUrls) {
    const filename = parseFilename(url, "public");
    if (filename) {
      rememberCandidate(byKey, {
        filename,
        kind: "public",
        ownershipBasis: "url_on_user_entity",
        source,
      });
    }
  }

  for (const story of stories) {
    const filename = parseFilename(story.mediaUrl, "public");
    if (filename) {
      rememberCandidate(byKey, {
        filename,
        kind: "public",
        ownershipBasis: "url_on_user_entity",
        source: "story",
      });
    }
  }

  for (const row of confirmations) {
    const filename = parseFilename(row.passportSelfiePhotoUrl, "private");
    if (filename) {
      rememberCandidate(byKey, {
        filename,
        kind: "private",
        ownershipBasis: "deal_document",
        source: "passport_confirmation",
      });
    }
  }

  for (const order of orders) {
    const filename = parseFilename(
      order.buyerPassportShare?.passportSelfiePhotoUrl,
      "private",
    );
    if (filename) {
      rememberCandidate(byKey, {
        filename,
        kind: "private",
        ownershipBasis: "deal_document",
        source: "order_passport",
      });
    }
  }

  return [...byKey.values()];
}
