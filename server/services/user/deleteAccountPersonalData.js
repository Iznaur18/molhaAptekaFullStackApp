import mongoose from "mongoose";

import { PRODUCT_QUESTION_ACTIVE_STATUSES } from "../../constants/productQuestionConstants.js";
import {
  UGC_REPORT_TARGET_QUESTION,
  UGC_REPORT_TARGET_REVIEW,
  UGC_REPORT_TARGET_USER,
} from "../../constants/ugcReportConstants.js";
import {
  ProductModel,
  ProductQuestionModel,
  ProductReportModel,
  ProductReviewModel,
  UgcReportModel,
  UserBlockModel,
  UserDataConfirmationRequestModel,
  UserInAppNotificationModel,
  UserStoryModel,
  UserStoryReportModel,
  UserStoryViewModel,
  UserStoryViewerModel,
} from "../../models/index.js";
import { recalculateProductReviewAggregates } from "../product/productReviewHelpers.js";
import { deleteUploadFileByUrl } from "../upload/deleteUploadFileByUrl.js";
import { logServerEvent } from "../../utils/logServerEvent.js";

/**
 * @param {string} userId
 */
const toObjectId = (userId) => new mongoose.Types.ObjectId(String(userId));

/**
 * @param {string[]} productIds
 */
async function recalculateReviewAggregatesForProducts(productIds) {
  const uniqueIds = [...new Set(productIds.map(String).filter(Boolean))];
  for (const productId of uniqueIds) {
    const product = await ProductModel.findById(productId).select("_id").lean();
    if (product) {
      await recalculateProductReviewAggregates(productId);
    }
  }
}

/**
 * @param {string[]} productIds
 */
async function recountActiveQuestions(productIds) {
  const uniqueIds = [...new Set(productIds.map(String).filter(Boolean))];
  for (const productId of uniqueIds) {
    const count = await ProductQuestionModel.countDocuments({
      productId,
      status: { $in: PRODUCT_QUESTION_ACTIVE_STATUSES },
    });
    await ProductModel.updateOne(
      { _id: productId },
      { $set: { productQuestionCount: count } },
    );
  }
}

/**
 * Удаляет пользовательский контент и лишние персональные данные.
 * Заказы, платежи и договоры рассрочки не трогает.
 *
 * @param {string} targetUserId
 */
export async function deleteAccountPersonalData(targetUserId) {
  const userObjectId = toObjectId(targetUserId);

  const authorReviews = await ProductReviewModel.find({
    authorUserId: userObjectId,
  })
    .select("_id productId")
    .lean();
  const authorReviewIds = authorReviews.map((row) => row._id);
  await ProductReviewModel.deleteMany({ authorUserId: userObjectId });
  if (authorReviewIds.length > 0) {
    await UgcReportModel.deleteMany({
      targetType: UGC_REPORT_TARGET_REVIEW,
      targetId: { $in: authorReviewIds },
    });
  }
  await recalculateReviewAggregatesForProducts(
    authorReviews.map((row) => String(row.productId)),
  );

  const authorQuestions = await ProductQuestionModel.find({
    authorUserId: userObjectId,
  })
    .select("_id productId")
    .lean();
  const authorQuestionIds = authorQuestions.map((row) => row._id);
  await ProductQuestionModel.deleteMany({ authorUserId: userObjectId });
  if (authorQuestionIds.length > 0) {
    await UgcReportModel.deleteMany({
      targetType: UGC_REPORT_TARGET_QUESTION,
      targetId: { $in: authorQuestionIds },
    });
  }
  await recountActiveQuestions(authorQuestions.map((row) => String(row.productId)));

  const stories = await UserStoryModel.find({ authorUserId: userObjectId })
    .select("_id mediaUrl")
    .lean();
  const storyIds = stories.map((story) => story._id);
  if (storyIds.length > 0) {
    await UserStoryReportModel.deleteMany({ storyId: { $in: storyIds } });
    await UserStoryViewerModel.deleteMany({ storyId: { $in: storyIds } });
    await Promise.all(stories.map((story) => deleteUploadFileByUrl(story.mediaUrl)));
    await UserStoryModel.deleteMany({ _id: { $in: storyIds } });
  }
  await UserStoryViewModel.deleteMany({
    $or: [{ viewerUserId: userObjectId }, { authorUserId: userObjectId }],
  });
  await UserStoryReportModel.deleteMany({ reporterUserId: userObjectId });

  const confirmationRequests = await UserDataConfirmationRequestModel.find({
    userId: userObjectId,
  })
    .select("passportSelfiePhotoUrl")
    .lean();
  await Promise.all(
    confirmationRequests.map((row) =>
      deleteUploadFileByUrl(row.passportSelfiePhotoUrl),
    ),
  );
  await UserDataConfirmationRequestModel.deleteMany({ userId: userObjectId });

  await UserInAppNotificationModel.deleteMany({ userId: userObjectId });
  await UserBlockModel.deleteMany({
    $or: [{ blockerId: userObjectId }, { blockedId: userObjectId }],
  });
  await ProductReportModel.deleteMany({ reporterUserId: userObjectId });
  await UgcReportModel.deleteMany({ reporterUserId: userObjectId });
  await UgcReportModel.deleteMany({
    targetType: UGC_REPORT_TARGET_USER,
    targetId: userObjectId,
  });

  logServerEvent("info", {
    event: "delete_profile_cascade_personal_data",
    targetUserId,
    deletedReviews: authorReviews.length,
    deletedQuestions: authorQuestions.length,
    deletedStories: stories.length,
    deletedConfirmationRequests: confirmationRequests.length,
  });
}
