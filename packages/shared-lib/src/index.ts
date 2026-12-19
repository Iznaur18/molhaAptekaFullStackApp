export {
  EMAIL_AUTH_DISABLED_MESSAGE,
  EMAIL_AUTH_ENABLED_DEFAULT,
  isEmailAuthEnabled,
  resolveAuthContactChannel,
} from "./emailAuthKillSwitch.js";
export type { AuthContactChannel } from "./emailAuthKillSwitch.js";
export { buildSpaContentSecurityPolicy } from "./spaContentSecurityPolicy.js";
export type { SpaContentSecurityPolicyOptions } from "./spaContentSecurityPolicy.js";
export {
  extractZodIssueUserMessage,
  formatApiErrorMessage,
} from "./formatApiErrorMessage.js";
export { formatIsoDateTime } from "./formatIsoDateTime.js";
export { formatPriceRub } from "./formatPriceRub.js";
export { filterSellerStoreTilesBySearch } from "./filterSellerStoreTilesBySearch.js";
export type { SellerStoreSearchTile } from "./filterSellerStoreTilesBySearch.js";
export { isLinkPreviewBotUserAgent } from "./isLinkPreviewBotUserAgent.js";
export { normalizeUploadUrlForStorage } from "./normalizeUploadUrlForStorage.js";
export { resolveUploadedImageUrlForBrowser } from "./resolveUploadedImageUrlForBrowser.js";
export {
  UPLOAD_IMAGE_THUMBNAIL_MAX_DIM,
  buildUploadImageThumbnailFilename,
  isUploadImageThumbnailFilename,
  toUploadImageThumbnailUrl,
} from "./uploadImageThumbnail.js";
export {
  REFERRAL_CODE_STORAGE_KEY,
  REFERRAL_QUERY_PARAM,
  normalizeReferralCode,
} from "./referralCode.js";
export {
  AFFILIATE_CODE_STORAGE_KEY,
  AFFILIATE_QUERY_PARAM,
  AFFILIATE_CLICK_TTL_DAYS,
  normalizeAffiliateCode,
} from "./affiliateCode.js";
export {
  AFFILIATE_MANAGE_DEFAULT_PERCENT,
  AFFILIATE_PERCENT_MIN,
  AFFILIATE_PERCENT_MAX,
  buildAffiliateManageToggleBody,
  isProductAffiliateConfigured,
  resolveAffiliateToggleSourceProduct,
} from "./buildAffiliateManageToggleBody.js";
export {
  computeAffiliatePayoutAmount,
  formatAffiliateEnableInsufficientLoyaltyMessage,
  getAffiliateEnableAvailableLoyaltyPoints,
  resolveAffiliateEnableLoyaltyGate,
} from "./affiliateEnableLoyalty.js";
export type {
  AffiliateEnableLoyaltyGateFail,
  AffiliateEnableLoyaltyGateOk,
} from "./affiliateEnableLoyalty.js";
export {
  resolveAffiliateReferrerDisplayName,
  resolveOrderLineAffiliateSellerLine,
} from "./resolveOrderLineAffiliateSellerLine.js";
export {
  ORDER_STATUSES,
  ORDER_STATUS_LABEL_RU,
  SALES_ORDER_STATUS_LABEL_RU,
  ORDER_STATUS_ACCEPTED,
  ORDER_STATUS_ASSEMBLING,
  ORDER_STATUS_CANCELLED,
  ORDER_STATUS_COURIER_ASSIGNED,
  ORDER_STATUS_COURIER_HOLDING,
  ORDER_STATUS_DISPUTED,
  ORDER_STATUS_IN_DELIVERY,
  ORDER_STATUS_READY_FOR_PICKUP,
  ORDER_STATUS_READY_TO_SHIP,
  ORDER_STATUS_RETURNED,
  ORDER_STATUS_CONFIRMED,
  ORDER_STATUS_DELIVERED,
  ORDER_STATUS_PENDING,
  ORDER_STATUS_SHIPPED,
  ORDER_PRE_SHIPMENT_STATUSES,
  SHIPMENT_ADVANCE_BUTTON_LABEL_RU,
  buildOrderStatusFromItems,
  calculateOrderItemsTotalAmount,
  resolveNextShipmentStatus,
  resolveShipmentAdvanceAction,
  summarizeOrderItems,
} from "./orderStatus.js";
export type { OrderItemsSummary, OrderStatus } from "./orderStatus.js";
export {
  ORDER_PAYMENT_METHODS,
  ORDER_PAYMENT_METHODS_SELECTABLE,
  ORDER_PAYMENT_METHOD_CARD_ON_DELIVERY,
  ORDER_PAYMENT_METHOD_CARD_PREPAID,
  ORDER_PAYMENT_METHOD_CASH_ON_DELIVERY,
  ORDER_PAYMENT_METHOD_DEFAULT,
  ORDER_PAYMENT_METHOD_LABEL_RU,
  isCardPrepaidAvailableForSellers,
  isOrderAwaitingPrepayment,
  resolveCartAllowedPaymentMethods,
  resolveCheckoutPaymentMethodOptions,
} from "./orderPaymentMethods.js";
export type {
  CheckoutPaymentMethodOptions,
  OrderPaymentMethod,
} from "./orderPaymentMethods.js";
export {
  MY_ORDER_UNKNOWN_SELLER_ID,
  projectMyOrderSellerBlocks,
  projectMyOrdersSellerBlocks,
  resolveOrderLineSellerId,
} from "./projectMyOrderSellerBlocks.js";
export type {
  MyOrderSellerBlock,
  MyOrderSellerBlockOrderLine,
  MyOrderSellerBlockSource,
} from "./projectMyOrderSellerBlocks.js";
export {
  PROFILE_ACCOUNT_SECTION_ORDER,
  PROFILE_SERVICES_SECTION_ORDER,
  PROFILE_SECTION_ADVERTISING,
  PROFILE_SECTION_ONEC_INTEGRATION,
  PROFILE_SECTION_DELIVERY_PAYMENT,
  PROFILE_SECTION_DEAL_REQUESTS,
  PROFILE_SECTION_SAFE_DEAL,
  PROFILE_SECTION_SAFE_DEAL_MODERATION,
  PROFILE_SECTION_ADMIN_ORDERS,
  PROFILE_SECTION_APP_INTRO_ADMIN,
  PROFILE_SECTION_AUCTION,
  PROFILE_SECTION_CATEGORY_TREE_ADMIN,
  PROFILE_SECTION_CREATE_RAFFLE,
  PROFILE_SECTION_DATA_CONFIRMATION,
  PROFILE_SECTION_COURIER,
  PROFILE_SECTION_COURIER_MODERATION,
  PROFILE_SECTION_COURIER_OVERVIEW,
  PROFILE_SECTION_DATA_CONFIRMATION_REQUESTS,
  PROFILE_SECTION_EDIT_PROFILE,
  PROFILE_SECTION_IDS,
  PROFILE_SECTION_INSTALLMENT,
  PROFILE_SECTION_INSTALLMENT_DISPUTES,
  PROFILE_SECTION_INSTALLMENT_PAYMENTS,
  PROFILE_SECTION_INSTALLMENT_SALES,
  PROFILE_SECTION_SHIPMENT_DISPUTES,
  PROFILE_SECTION_SHIPPING_CARRIERS,
  PROFILE_SECTION_INTRO_AD_MODERATION,
  PROFILE_SECTION_LOYALTY_POINTS,
  PROFILE_SECTION_PARTNER_PROGRAM,
  PROFILE_SECTION_AFFILIATE_LISTINGS,
  PROFILE_SECTION_MY_ORDERS,
  PROFILE_SECTION_MY_PRODUCTS,
  PROFILE_SECTION_MY_SALES,
  PROFILE_SECTION_OVERVIEW,
  PROFILE_SECTION_POPULAR_PRODUCTS_ADMIN,
  PROFILE_SECTION_PREMIUM,
  PROFILE_SECTION_PRODUCT_MODERATION,
  PROFILE_SECTION_PRODUCT_PROMOTIONS,
  PROFILE_SECTION_PRODUCT_REPORTS,
  PROFILE_SECTION_RAFFLES,
  PROFILE_SECTION_SEARCH_SYNONYMS_ADMIN,
  PROFILE_SECTION_SELLER_PERSONAL_CATEGORY_MODERATION,
  PROFILE_SECTION_SUBSCRIPTIONS,
  PROFILE_SECTION_WISHLIST,
  PROFILE_SECTION_BLOCKED_USERS,
  PROFILE_STAFF_SECTION_ORDER,
  PROFILE_MANAGEMENT_SECTION_ORDER,
  PROFILE_TRADE_SECTION_ORDER,
  isProfileSectionId,
} from "./profileSections.js";
export type { ProfileSectionId } from "./profileSections.js";
export {
  PROFILE_NAV_TONE_IDS,
  PROFILE_NAV_TONE_PALETTE,
  PROFILE_NAV_TONE_PALETTE_CUSTOM,
  PROFILE_NAV_TONE_PALETTE_DARK,
  resolveProfileNavSectionTone,
  resolveProfileNavTonePalette,
} from "./profileNavTones.js";
export type {
  ProfileNavColorScheme,
  ProfileNavToneId,
  ProfileNavTonePalette,
} from "./profileNavTones.js";
export {
  PRODUCT_MANAGE_TOGGLE_KEY_VALUES,
  PRODUCT_MANAGE_TOGGLE_PALETTE,
  PRODUCT_MANAGE_TOGGLE_VARIANT_BY_KEY,
  resolveProductManageToggleKeyFromVariant,
  resolveProductManageTogglePalette,
} from "./productManageToggleDisplay.js";
export type {
  ProductManageToggleKey,
  ProductManageTogglePaletteEntry,
  ProductManageToggleRowVariant,
} from "./productManageToggleDisplay.js";
export {
  PRODUCT_BADGE_EXPLAIN_DESCRIPTION_MAX_LENGTH,
  PRODUCT_BADGE_EXPLAIN_KEY_VALUES,
  isProductBadgeExplainKey,
  resolveListingOriginBadgeExplainKey,
  resolvePriceMarketBadgeExplainKey,
  resolveProductBadgeExplainContent,
} from "./productBadgeExplain.js";
export type {
  ProductBadgeExplainAdminRow,
  ProductBadgeExplainKey,
  ProductBadgeExplainResolved,
} from "./productBadgeExplain.js";
export { RAFFLE_FEATURED_DESCRIPTION_PREVIEW_MAX_LINES } from "./raffleFeaturedBanner.js";
export {
  RAFFLE_FEATURED_BANNER_CHROME,
  RAFFLE_FEATURED_CARD_BORDER_RADIUS,
  RAFFLE_FEATURED_CARD_PANEL_GAP,
  RAFFLE_FEATURED_SPLIT_LAYOUT_MIN_CARD_WIDTH,
  RAFFLE_FEATURED_VISUAL_ASPECT_RATIO,
  resolveRaffleFeaturedBannerInnerMinHeight,
  resolveRaffleFeaturedBannerLayoutMode,
  resolveRaffleFeaturedBannerMetrics,
  resolveRaffleFeaturedVisualHeight,
  resolveRaffleFeaturedVisualWidth,
} from "./raffleFeaturedBannerMetrics.js";
export type {
  RaffleFeaturedBannerLayoutMode,
  RaffleFeaturedBannerMetrics,
  RaffleFeaturedBannerMetricsOptions,
} from "./raffleFeaturedBannerMetrics.js";
export {
  isProfileStaffInAppSection,
  isProfileStaffWebOnlySection,
  PROFILE_SECTION_WEB_PATH,
  PROFILE_STAFF_IN_APP_SECTION_IDS,
  PROFILE_STAFF_WEB_ONLY_SECTION_IDS,
  resolveProfileStaffWebPath,
} from "./profileStaffWebPaths.js";
export type {
  ProfileStaffInAppSectionId,
  ProfileStaffWebOnlySectionId,
} from "./profileStaffWebPaths.js";
export {
  isAdminRole,
  isModeratorRole,
  resolveUserRole,
  USER_ROLE_ADMIN,
  USER_ROLE_MODERATOR,
  USER_ROLE_USER,
} from "./userRoles.js";
export type { UserRole } from "./userRoles.js";
export {
  isStaffSectionAllowed,
  isStaffSectionId,
  STAFF_SECTION_IDS,
} from "./staffMainViews.js";
export type { StaffSectionId } from "./staffMainViews.js";
export {
  CATALOG_TIER3_BANNER_ROW_INTERVAL,
  interleaveCatalogTier3Banners,
  isCatalogPromotionActive,
  isProductPromotionVisibleInViewerRegion,
  isProductTier3BannerPromotion,
  PRODUCT_PROMOTION_TIER_BANNER,
  shouldShowProductTier3BannerFullWidth,
} from "./catalogTier3Banner.js";
export type { CatalogTier3Product } from "./catalogTier3Banner.js";
export {
  CATALOG_HOME_SELLER_SHELF_ROW_INTERVAL,
  insertHomeSellerShelvesIntoCatalogRows,
  interleaveHomeSellerShelfMarkers,
  isHomeSellerShelfMarker,
} from "./catalogHomeSellerShelf.js";
export type { HomeSellerShelfMarker } from "./catalogHomeSellerShelf.js";
export {
  getProductNonEmptyCharacteristics,
  hasProductCharacteristicsContent,
  hasProductDescriptionContent,
} from "./productDetailsContent.js";
export type {
  ProductCharacteristicLike,
  ProductDetailsContentLike,
} from "./productDetailsContent.js";
export {
  formatProductDescriptionPlainText,
  parseProductDescriptionBlocks,
  toggleProductDescriptionH1,
} from "./productDescriptionMarkup.js";
export type {
  ProductDescriptionBlock,
  ToggleProductDescriptionH1Result,
} from "./productDescriptionMarkup.js";
export {
  PRODUCT_CATEGORY_BREADCRUMB_SEPARATOR,
  resolveProductCategoryLeafLabel,
} from "./resolveProductCategoryLeafLabel.js";
export {
  PRODUCT_WHOLESALE_MIN_QTY_MIN,
  formatProductWholesaleBadgeLabel,
  isProductWholesaleConfigured,
  resolveProductUnitPrice,
  resolveProductWholesaleOffer,
} from "./productWholesale.js";
export type {
  ProductWholesaleLike,
  ProductWholesaleOffer,
  ResolveProductUnitPriceInput,
} from "./productWholesale.js";
export {
  PRODUCT_BUY_N_FREE_THRESHOLD_MAX,
  PRODUCT_BUY_N_FREE_THRESHOLD_MIN,
  isBuyNFreeEligible,
  isProductBuyNFreeActive,
  isProductBuyNFreeConfigured,
  resolveBuyNFreeFreeUnitsForCart,
  resolveBuyNFreeLineTotal,
  resolveBuyNFreePaidQuantity,
} from "./productBuyNFree.js";
export type { ProductBuyNFreeLike } from "./productBuyNFree.js";
export {
  applyPromoPercentToRetailPrice,
  resolveProductUnitPriceWithPromo,
  resolveProductPromoLineSavings,
} from "./productPromoCode.js";
export type { ProductPromoLike } from "./productPromoCode.js";
export {
  mergeSellerGameDiscountWinsIntoAppliedPromos,
  pickMostExpensiveProductIdBySeller,
} from "./mergeSellerGameDiscountWinsIntoAppliedPromos.js";
export type {
  GameDiscountAppliedPromoRow,
  GameDiscountProductInput,
  GameDiscountWinInput,
} from "./mergeSellerGameDiscountWinsIntoAppliedPromos.js";
export {
  PRODUCT_RENTAL_PRICE_UNIT_DAY,
  PRODUCT_RENTAL_PRICE_UNIT_HOUR,
  PRODUCT_RENTAL_PRICE_UNIT_VALUES,
  isProductRentalConfigured,
  isProductRentalPriceUnit,
} from "./productRental.js";
export type { ProductRentalLike, ProductRentalPriceUnit } from "./productRental.js";
export {
  buildUsersPodiumPlaceById,
  excludeUsersPodiumFromList,
  getUserPodiumAverageRating,
  orderUsersPodiumForDisplay,
  rankUsersForPodium,
  sortUsersByPodiumCriteria,
} from "./rankUsersForPodium.js";
export type {
  UsersPodiumCandidate,
  UsersPodiumEntry,
  UsersPodiumPlace,
} from "./rankUsersForPodium.js";
export {
  formatLoyaltyPointsCount,
  resolveLoyaltyPointsProgressPercent,
  USERS_MONTHLY_LOYALTY_POINTS_GOAL,
} from "./usersMonthlyLoyaltyPoints.js";
export {
  buildYandexMapsAppUrl,
  buildYandexMapsWebUrl,
  buildYandexNavigatorAppUrl,
  resolveYandexMapsOpenCandidates,
} from "./yandexMapsLinks.js";
export type { YandexMapsPointInput } from "./yandexMapsLinks.js";
export {
  LEGAL_RANKING_RULES_SECTIONS,
  LEGAL_RANKING_RULES_UPDATED_AT,
  buildMarketplaceNotSellerNotice,
} from "./legalRankingRules.js";
export type { LegalRankingRulesSection } from "./legalRankingRules.js";
export {
  MARKETING_ATTRIBUTION_STORAGE_KEY,
  MARKETING_LAST_TOUCH_TTL_MS,
  MARKETING_MEDIUM_CPC,
  MARKETING_MEDIUM_ORGANIC,
  MARKETING_MEDIUM_REFERRAL,
  MARKETING_TOUCH_FIELD_MAX,
  MARKETING_TOUCH_PATH_MAX,
  MARKETING_UTM_PARAMS,
  mergeMarketingAttribution,
  readMarketingTouch,
  sanitizeMarketingAttribution,
  selectMarketingAttributionForSubmit,
  summarizeMarketingTouch,
} from "./marketingAttribution.js";
export type {
  MarketingAttribution,
  MarketingTouch,
  MarketingTouchSummary,
} from "./marketingAttribution.js";
export {
  buildCartGroupId,
  groupCartLinesBySeller,
  hasMixedDeliveryCarriers,
  quoteCartSellerDelivery,
  resolveCartFulfillmentBySeller,
  resolveCartSellerDelivery,
} from "./cartSellerGroups.js";
export type {
  CartSellerDelivery,
  CartSellerDeliveryQuote,
  CartSellerGroup,
  CartSellerGroupLine,
} from "./cartSellerGroups.js";
export {
  buildCdekOrderSelection,
  buildYandexDeliveryOrderSelection,
  formatCarrierPeriodDays,
  isCardOnDeliveryAccepted,
  resolveCardOnlyAllowedPaymentMethods,
  resolveCheckoutChosenCarrier,
} from "./checkoutCarriers.js";
export type {
  CdekOrderSelection,
  YandexDeliveryOrderSelection,
} from "./checkoutCarriers.js";
export {
  CATALOG_FILTERS_BENEFIT_FLAGS,
  CATALOG_FILTERS_DEFAULT_SORT,
  CATALOG_FILTERS_DRAFT_FLAG_KEYS,
  CATALOG_FILTERS_MORE_FLAGS,
  CATALOG_FILTERS_RATING_MIN,
  CATALOG_FILTERS_SELLER_FLAGS,
  CATALOG_FILTERS_SHEET_SORTS,
  EMPTY_CATALOG_EXTRA_FILTERS,
  applyCatalogFiltersDraft,
  areCatalogFiltersDraftsEqual,
  buildCatalogPricePresets,
  createCatalogFiltersDraft,
  createEmptyCatalogFiltersDraft,
  isCatalogFiltersDraftEmpty,
  isCatalogPricePresetSelected,
  normalizeCatalogDeliveryFilter,
  normalizeCatalogPriceRange,
  pickCatalogExtraFilters,
  toggleCatalogFiltersDelivery,
  toggleCatalogFiltersRating,
  toggleCatalogPricePreset,
} from "./catalogFilters.js";
export {
  isMyOrdersListGroupFilter,
  isOrderInProgress,
  MY_ORDERS_LIST_FILTER_CLOSED,
  MY_ORDERS_LIST_FILTER_DONE,
  MY_ORDERS_LIST_FILTER_IN_PROGRESS,
  MY_ORDERS_LIST_GROUP_FILTERS,
  orderMatchesStatusFilter,
} from "./orderListFilters.js";
export type { MyOrdersListGroupFilter } from "./orderListFilters.js";
export {
  canCancelOrderItem,
  canCancelOrderShipment,
  canMarkOrderItemReturned,
  isOrderShipmentTrackedByCarrier,
} from "./orderCancellation.js";
export type {
  CatalogExtraFilters,
  CatalogFacetsPrice,
  CatalogFiltersDraft,
  CatalogFiltersFlagKey,
} from "./catalogFilters.js";
export { parseCatalogSearchProductId } from "./parseCatalogSearchProductId.js";
export {
  SOFT_PANEL_ENTER_EASING,
  SOFT_PANEL_EXIT_EASING,
  SOFT_PANEL_MOTION,
  SOFT_PANEL_MOTION_ID,
} from "./softPanelMotion.js";
export type { SoftPanelMotion } from "./softPanelMotion.js";
export {
  RAFFLE_BRAND_INTRO_MOTION,
  armRaffleBrandIntro,
  clearRaffleBrandIntro,
  consumeRaffleBrandIntro,
  flushRaffleBrandIntroNavigate,
  getRaffleBrandIntroGeneration,
  isRaffleBrandIntroPending,
  peekRaffleBrandIntroArmed,
  resetRaffleBrandIntroArm,
  subscribeRaffleBrandIntro,
} from "./raffleBrandIntroMotion.js";
export type { RaffleBrandIntroMotion } from "./raffleBrandIntroMotion.js";
export { resolveRaffleOrganizerDisplayName } from "./resolveRaffleOrganizerDisplayName.js";
