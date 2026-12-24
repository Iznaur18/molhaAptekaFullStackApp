import { staffAuditListValidation } from "./audit/staffAuditListValidation.js";
import { analyticsPeriodQueryValidation } from "./analytics/analyticsPeriodQueryValidation.js";
import { trackAdAnalyticsValidation } from "./analytics/trackAdAnalyticsValidation.js";
import { trackSellerQrScanValidation } from "./analytics/trackSellerQrScanValidation.js";
import { trackClientAnalyticsValidation } from "./analytics/trackClientAnalyticsValidation.js";
import { loginUserValidation } from "./user/loginUserValidation.js";
import { registerUserValidation } from "./user/registerUserValidation.js";
import { updateProfileValidation } from "./user/updateProfileValidation.js";
import { userIdParamValidation } from "./user/userIdParamValidation.js";
import {
  voteValidation,
  voteTargetIdParamValidation,
  voteReceivedListValidation,
} from "./user/voteValidation.js";
import { ratingUserIdParamValidation } from "./user/ratingValidation.js";
import { userSearchValidation } from "./user/userSearchValidation.js";
import { userSellerProductsValidation } from "./user/userSellerProductsValidation.js";
import { submitDataConfirmationValidation } from "./user/submitDataConfirmationValidation.js";
import { resolveDataConfirmationValidation } from "./user/resolveDataConfirmationValidation.js";
import { userFollowListValidation } from "./user/userFollowListValidation.js";
import { userBlockListValidation } from "./user/userBlockValidation.js";
import {
  registerPushTokenValidation,
  removePushTokenValidation,
} from "./user/pushTokenValidation.js";
import { refreshAuthValidation } from "./user/refreshAuthValidation.js";
import { verifyEmailTokenValidation } from "./user/verifyEmailTokenValidation.js";
import { adminCreditLoyaltyPointsValidation } from "./user/adminCreditLoyaltyPointsValidation.js";
import { purchasePremiumValidation } from "./user/purchasePremiumValidation.js";
import { makeProductValidation } from "./product/makeProductValidation.js";
import { productBulkImportJobIdParamValidation } from "./product/productBulkImportValidation.js";
import { productIdParamValidation } from "./product/productIdParamValidation.js";
import { productsSearchValidation } from "./product/productsSearchValidation.js";
import { catalogProductsByIdsValidation } from "./product/catalogProductsByIdsValidation.js";
import { patchMyProductValidation } from "./product/patchMyProductValidation.js";
import { rejectProductModerationValidation } from "./product/rejectProductModerationValidation.js";
import { approveProductModerationValidation } from "./product/approveProductModerationValidation.js";
import { classifyProductFulfillmentValidation } from "./product/classifyProductFulfillmentValidation.js";
import { classifiedModerationProductsValidation } from "./product/classifiedModerationProductsValidation.js";
import { productModerationTrustValidation } from "./product/productModerationTrustValidation.js";
import { submitProductReportValidation } from "./product/submitProductReportValidation.js";
import { resolveProductReportsValidation } from "./product/resolveProductReportsValidation.js";
import {
  submitProductPriceOfferValidation,
  patchProductPriceOfferValidation,
  productPriceOfferIdParamValidation,
} from "./product/productPriceOfferValidation.js";
import {
  submitProductReviewValidation,
  patchProductReviewValidation,
  productReviewsListValidation,
} from "./product/productReviewValidation.js";
import {
  askProductQuestionValidation,
  answerProductQuestionValidation,
  productQuestionsListValidation,
  productQuestionIdParamValidation,
} from "./product/productQuestionValidation.js";
import {
  requestProductPromotionValidation,
  myProductPromotionsValidation,
  productPromotionBoostProductsValidation,
  promotionIdParamValidation,
  rejectProductPromotionValidation,
} from "./product/productPromotionValidation.js";
import {
  replaceProductPromoCodesValidation,
  activateProductPromoCodeValidation,
} from "./product/productPromoCodeValidation.js";
import {
  createRaffleValidation,
  patchRaffleValidation,
  raffleIdParamValidation,
  rejectRaffleValidation,
  raffleProductsValidation,
  setProductRaffleParticipationValidation,
} from "./raffle/raffleValidation.js";
import { makeOrderValidation } from "./order/makeOrderValidation.js";
import { updateOrderStatusValidation } from "./order/updateOrderStatusValidation.js";
import { iosPhysicalPaymentValidation } from "./order/iosPhysicalPaymentValidation.js";
import { getAllOrdersValidation } from "./order/getAllOrdersValidation.js";
import { getMySalesValidation } from "./order/getMySalesValidation.js";
import { getMyOrdersValidation } from "./order/getMyOrdersValidation.js";
import { orderCancelValidation } from "./order/orderCancelValidation.js";
import { orderItemActionValidation } from "./order/orderItemActionValidation.js";
import { orderItemCancelValidation } from "./order/orderItemCancelValidation.js";
import { advanceShipmentStatusValidation } from "./order/advanceShipmentStatusValidation.js";
import {
  courierApplicationValidation,
  staffCourierListValidation,
  staffCourierModerationValidation,
} from "./courier/courierApplicationValidation.js";
import {
  safeDealApplicationValidation,
  staffSafeDealListValidation,
  staffSafeDealModerationValidation,
} from "./seller/sellerSafeDealValidation.js";
import { sellerCommerceDefaultsValidation } from "./seller/sellerCommerceDefaultsValidation.js";
import { sellerStorePauseValidation } from "./seller/sellerStorePauseValidation.js";
import {
  loyaltyPointsPaymentValidation,
  usersMonthlyDonationPaymentValidation,
  orderPaymentValidation,
  platformServicePaymentValidation,
  paymentIdParamsValidation,
} from "./payment/paymentValidation.js";
import {
  accountMediaCleanupJobIdValidation,
  accountMediaCleanupReviewValidation,
} from "./staff/accountMediaCleanupValidation.js";
import {
  courierHandoverCodeValidation,
  courierShipmentValidation,
  courierOverviewValidation,
  shipmentDeliveryFeeValidation,
  shipmentPaymentConfirmedValidation,
  shipmentDisputeValidation,
  staffResolveDisputeValidation,
  staffDisputeListValidation,
} from "./courier/courierShipmentValidation.js";
import { shippingEstimateValidation } from "./order/shippingEstimateValidation.js";
import { sellerDeliveryQuoteValidation } from "./order/sellerDeliveryQuoteValidation.js";
import {
  shippingCarrierInfoValidation,
  shippingCarrierToggleValidation,
} from "./order/shippingCarrierValidation.js";
import {
  cdekCredentialsValidation,
  cdekToggleValidation,
} from "./shipping/cdekCredentialsValidation.js";
import {
  yandexDeliveryCredentialsValidation,
  yandexDeliveryToggleValidation,
  yandexDeliveryDropoffPointsValidation,
  yandexDeliveryDropoffValidation,
  yandexDeliveryPointsValidation,
  yandexDeliveryQuoteValidation,
  yandexExpressSettingsValidation,
  yandexExpressQuoteValidation,
} from "./shipping/yandexDeliveryCredentialsValidation.js";
import {
  cdekQuoteValidation,
  cdekDeliveryPointsValidation,
  cdekAvailabilityValidation,
  cdekWaybillValidation,
  cdekWaybillParamsValidation,
  cdekReceptionPointsValidation,
  cdekIntakeValidation,
} from "./shipping/cdekQuoteValidation.js";
import { replaceMyCartValidation } from "./cart/replaceMyCartValidation.js";
import { replaceMyFavoritesValidation } from "./favorites/replaceMyFavoritesValidation.js";
import {
  userStoryIdParamValidation,
  createUserStoryValidation,
  submitUserStoryReportValidation,
  resolveUserStoryReportsValidation,
} from "./user/userStoryValidation.js";
import {
  submitUgcReportValidation,
  resolveUgcReportsValidation,
  productReviewReportParamsValidation,
  productQuestionReportParamsValidation,
  ugcReportIdParamValidation,
} from "./ugc/ugcReportValidation.js";

import {
  productCategorySlugParamValidation,
  patchProductCategoryDisplayValidation,
  patchProductCategoryNodeDisplayValidation,
  patchProductCategoryDisplaySettingsValidation,
} from "./product/productCategoryDisplayValidation.js";
import { productCategoryIdParamValidation } from "./product/productCategoryTreeValidation.js";
import {
  createProductCategoryAdminValidation,
  deleteProductCategoryAdminValidation,
  patchProductCategoryAdminValidation,
} from "./product/productCategoryAdminValidation.js";
import {
  productSearchSynonymIdParamValidation,
  createProductSearchSynonymValidation,
  patchProductSearchSynonymValidation,
} from "./product/productSearchSynonymAdminValidation.js";
import {
  curatedProductListIdParamValidation,
  curatedProductListProductIdParamValidation,
  curatedProductPreviewParamValidation,
  createCuratedProductListValidation,
  patchCuratedProductListValidation,
  reorderCuratedProductListsValidation,
  addCuratedProductListItemValidation,
} from "./product/curatedProductListValidation.js";
import {
  curatedCategoryListIdParamValidation,
  curatedCategoryListItemParamValidation,
  curatedCategoryItemPreviewQueryValidation,
  createCuratedCategoryListValidation,
  patchCuratedCategoryListValidation,
  reorderCuratedCategoryListsValidation,
  addCuratedCategoryListItemValidation,
} from "./product/curatedCategoryListValidation.js";
import {
  catalogFeedTileKeyParamValidation,
  patchProductCatalogFeedTileDisplayValidation,
} from "./product/productCatalogFeedTileDisplayValidation.js";
import {
  productManageToggleKeyParamValidation,
  patchProductManageToggleDisplayValidation,
} from "./product/productManageToggleDisplayValidation.js";
import {
  productBadgeExplainKeyParamValidation,
  patchProductBadgeExplainValidation,
} from "./product/productBadgeExplainValidation.js";
import { patchAppIntroSettingsValidation } from "./appIntro/appIntroSettingsValidation.js";
import {
  upsertProductInstallmentProgramValidation,
  createInstallmentContractValidation,
  installmentContractIdParamValidation,
  installmentPaymentIndexParamValidation,
  installmentSellerMessageValidation,
  installmentDisputeValidation,
  installmentDisputeIdParamValidation,
  resolveInstallmentDisputeValidation,
  installmentCancelValidation,
  installmentIdempotencyBodyValidation,
} from "./product/installmentValidation.js";
import {
  getMyInstallmentContractsListValidation,
  getMyInstallmentSalesValidation,
} from "./product/getMyInstallmentSalesValidation.js";

export {
  loginUserValidation,
  registerUserValidation,
  updateProfileValidation,
  userIdParamValidation,
  voteValidation,
  voteTargetIdParamValidation,
  voteReceivedListValidation,
  ratingUserIdParamValidation,
  userSearchValidation,
  userSellerProductsValidation,
  submitDataConfirmationValidation,
  resolveDataConfirmationValidation,
  userFollowListValidation,
  userBlockListValidation,
  refreshAuthValidation,
  verifyEmailTokenValidation,
  adminCreditLoyaltyPointsValidation,
  purchasePremiumValidation,
  registerPushTokenValidation,
  removePushTokenValidation,
  makeProductValidation,
  productBulkImportJobIdParamValidation,
  productIdParamValidation,
  productsSearchValidation,
  catalogProductsByIdsValidation,
  patchMyProductValidation,
  rejectProductModerationValidation,
  approveProductModerationValidation,
  classifyProductFulfillmentValidation,
  classifiedModerationProductsValidation,
  productModerationTrustValidation,
  submitProductReportValidation,
  resolveProductReportsValidation,
  submitProductPriceOfferValidation,
  patchProductPriceOfferValidation,
  productPriceOfferIdParamValidation,
  submitProductReviewValidation,
  patchProductReviewValidation,
  productReviewsListValidation,
  askProductQuestionValidation,
  answerProductQuestionValidation,
  productQuestionsListValidation,
  productQuestionIdParamValidation,
  requestProductPromotionValidation,
  myProductPromotionsValidation,
  productPromotionBoostProductsValidation,
  promotionIdParamValidation,
  rejectProductPromotionValidation,
  replaceProductPromoCodesValidation,
  activateProductPromoCodeValidation,
  createRaffleValidation,
  patchRaffleValidation,
  raffleIdParamValidation,
  rejectRaffleValidation,
  raffleProductsValidation,
  setProductRaffleParticipationValidation,
  makeOrderValidation,
  updateOrderStatusValidation,
  iosPhysicalPaymentValidation,
  getAllOrdersValidation,
  getMySalesValidation,
  getMyOrdersValidation,
  orderCancelValidation,
  orderItemActionValidation,
  orderItemCancelValidation,
  advanceShipmentStatusValidation,
  courierApplicationValidation,
  staffCourierListValidation,
  staffCourierModerationValidation,
  safeDealApplicationValidation,
  staffSafeDealListValidation,
  staffSafeDealModerationValidation,
  sellerCommerceDefaultsValidation,
  sellerStorePauseValidation,
  loyaltyPointsPaymentValidation,
  usersMonthlyDonationPaymentValidation,
  orderPaymentValidation,
  platformServicePaymentValidation,
  paymentIdParamsValidation,
  courierHandoverCodeValidation,
  courierShipmentValidation,
  courierOverviewValidation,
  shipmentDeliveryFeeValidation,
  shipmentPaymentConfirmedValidation,
  shipmentDisputeValidation,
  staffResolveDisputeValidation,
  staffDisputeListValidation,
  shippingEstimateValidation,
  sellerDeliveryQuoteValidation,
  shippingCarrierToggleValidation,
  shippingCarrierInfoValidation,
  replaceMyCartValidation,
  replaceMyFavoritesValidation,
  userStoryIdParamValidation,
  createUserStoryValidation,
  submitUserStoryReportValidation,
  resolveUserStoryReportsValidation,
  submitUgcReportValidation,
  resolveUgcReportsValidation,
  productReviewReportParamsValidation,
  productQuestionReportParamsValidation,
  ugcReportIdParamValidation,
  productCategorySlugParamValidation,
  patchProductCategoryDisplayValidation,
  patchProductCategoryNodeDisplayValidation,
  patchProductCategoryDisplaySettingsValidation,
  productCategoryIdParamValidation,
  createProductCategoryAdminValidation,
  deleteProductCategoryAdminValidation,
  patchProductCategoryAdminValidation,
  productSearchSynonymIdParamValidation,
  createProductSearchSynonymValidation,
  patchProductSearchSynonymValidation,
  curatedProductListIdParamValidation,
  curatedProductListProductIdParamValidation,
  curatedProductPreviewParamValidation,
  createCuratedProductListValidation,
  patchCuratedProductListValidation,
  reorderCuratedProductListsValidation,
  addCuratedProductListItemValidation,
  curatedCategoryListIdParamValidation,
  curatedCategoryListItemParamValidation,
  curatedCategoryItemPreviewQueryValidation,
  createCuratedCategoryListValidation,
  patchCuratedCategoryListValidation,
  reorderCuratedCategoryListsValidation,
  addCuratedCategoryListItemValidation,
  catalogFeedTileKeyParamValidation,
  patchProductCatalogFeedTileDisplayValidation,
  productManageToggleKeyParamValidation,
  patchProductManageToggleDisplayValidation,
  productBadgeExplainKeyParamValidation,
  patchProductBadgeExplainValidation,
  patchAppIntroSettingsValidation,
  upsertProductInstallmentProgramValidation,
  createInstallmentContractValidation,
  installmentContractIdParamValidation,
  installmentPaymentIndexParamValidation,
  installmentSellerMessageValidation,
  installmentDisputeValidation,
  installmentDisputeIdParamValidation,
  resolveInstallmentDisputeValidation,
  installmentCancelValidation,
  installmentIdempotencyBodyValidation,
  getMyInstallmentContractsListValidation,
  getMyInstallmentSalesValidation,
  staffAuditListValidation,
  accountMediaCleanupJobIdValidation,
  accountMediaCleanupReviewValidation,
  analyticsPeriodQueryValidation,
  trackAdAnalyticsValidation,
  trackSellerQrScanValidation,
  trackClientAnalyticsValidation,
  cdekCredentialsValidation,
  cdekToggleValidation,
  cdekQuoteValidation,
  cdekDeliveryPointsValidation,
  cdekAvailabilityValidation,
  cdekWaybillValidation,
  cdekWaybillParamsValidation,
  cdekReceptionPointsValidation,
  cdekIntakeValidation,
  yandexDeliveryCredentialsValidation,
  yandexDeliveryToggleValidation,
  yandexDeliveryDropoffPointsValidation,
  yandexDeliveryDropoffValidation,
  yandexDeliveryPointsValidation,
  yandexDeliveryQuoteValidation,
  yandexExpressSettingsValidation,
  yandexExpressQuoteValidation,
};
