import { up as groupBuyUp } from "./20270101-group-buy.js";
import { up as backfillOrderItemsStatusUp } from "./20260508-order-items-status.js";
import { up as productImageUrlsUp } from "./20260513-product-image-urls.js";
import { up as userRolePharmacistToModeratorUp } from "./20260516-user-role-pharmacist-to-moderator.js";
import { up as productModerationUp } from "./20260520-product-moderation.js";
import { up as userDataConfirmedUp } from "./20260523-user-data-confirmed.js";
import { up as orderLineProductNameUp } from "./20260525-order-line-product-name.js";
import { up as orderLineLoyaltyPointsUp } from "./20260526-order-line-loyalty-points.js";
import { up as productAuctionUp } from "./20260527-product-auction.js";
import { up as adminCatalogProductsUp } from "./20260528-admin-catalog-products.js";
import { up as productStockQuantityUp } from "./20260529-product-stock-quantity.js";
import { up as raffleSalesConfirmedOnlyUp } from "./20260530-raffle-sales-confirmed-only.js";
import { up as userPhoneNumberUnsetNullUp } from "./20260531-user-phone-number-unset-null.js";
import { up as userPremiumExpiresUp } from "./20260603-user-premium-expires.js";
import { up as productLoyaltyPointsPerUnitUp } from "./20260603-product-loyalty-points-per-unit.js";
import { removeTelegramUserFieldsUp } from "./20260604-remove-telegram-user-fields.js";
import { up as userEmailVerifiedUp } from "./20260605-user-email-verified.js";
import { up as productCharacteristicsUp } from "./20260606-product-characteristics.js";
import { up as productSearchBlobUp } from "./20260607-product-search-blob.js";
import { up as productCategoryTreeUp } from "./20260608-product-category-tree.js";
import { up as productCategoryIdUp } from "./20260609-product-category-id.js";
import { up as productSearchSynonymsUp } from "./20260610-product-search-synonyms.js";
import { up as catalogModerationOrderIndexesUp } from "./20260611-catalog-moderation-order-indexes.js";
import { up as productSoldQuantityDenormUp } from "./20260612-product-sold-quantity-denorm.js";
import { up as productPromotionTiersResetUp } from "./20260613-product-promotion-tiers-reset.js";
import { up as normalizeProductUploadUrlsUp } from "./20260614-normalize-product-upload-urls.js";
import { up as productCategoryRootsUp } from "./20260615-product-category-roots.js";
import { up as productCategoryDisplayNodeIndexesUp } from "./20260616-product-category-display-node-indexes.js";
import { up as removeFurnitureFiguresCategoriesUp } from "./20260617-remove-furniture-figures-categories.js";
import { up as approvePendingInstallmentProgramsUp } from "./20260714-approve-pending-installment-programs.js";
import { up as backfillRegionCodesUp } from "./20260725-backfill-region-codes.js";
import { up as curatedListRegionCodeUp } from "./20260728-curated-list-region-code.js";
import { up as partnerBalanceToLoyaltyUp } from "./20260801-partner-balance-to-loyalty.js";
import { up as productPickupLocationUp } from "./20260803-product-pickup-location.js";
import { up as productRegionFromPickupGeoUp } from "./20260804-product-region-from-pickup-geo.js";
import { up as productRentalManageUp } from "./20260806-product-rental-manage.js";
import { up as hideHardcodedProductCategoriesUp } from "./20260817-hide-hardcoded-product-categories.js";
import { up as priceOfferAcceptedAwaitingPaymentIndexUp } from "./20260808-price-offer-accepted-awaiting-payment-index.js";
import { up as onecCommerceMlExchangeUp } from "./20260830-onec-commerceml-exchange.js";
import { up as orderLineSellerIdUp } from "./20260831-order-line-seller-id.js";
import { up as orderShipmentsUp } from "./20260831-order-shipments.js";
import { up as onecProductsWithoutImagesAndStockUp } from "./20260903-onec-products-without-images-and-stock.js";
import { up as swapShipmentPayoutCarrierUp } from "./20260904-swap-shipment-payout-carrier.js";
import { up as sellerFulfillmentDefaultsUp } from "./20260905-seller-fulfillment-defaults.js";
import { up as productPromotionMinAmountUp } from "./20260906-product-promotion-min-amount.js";
import { up as productModerationFingerprintUp } from "./20260907-product-moderation-fingerprint.js";
import { up as approvePendingForTrustedSellersUp } from "./20260909-approve-pending-for-trusted-sellers.js";
import { up as catalogPriceIndexUp } from "./20260915-catalog-price-index.js";
import { up as restoreCdekOrder6ce3a1a8Up } from "./20260927-restore-cdek-order-6ce3a1a8.js";
import { up as catalogCategoryTreeUp } from "./20261006-catalog-category-tree.js";
import { up as reassignDetachedAutoProductsUp } from "./20261006-reassign-detached-auto-products.js";
import { up as productCategoryBreadcrumbDedupeUp } from "./20261007-product-category-breadcrumb-dedupe.js";
import { up as categoryDefaultCharacteristicsUp } from "./20261009-category-default-characteristics.js";
import { up as categoryDefaultCharacteristicsAdminRootsUp } from "./20261010-category-default-characteristics-admin-roots.js";
import { up as servicesRepairSubcategoriesUp } from "./20261020-services-repair-subcategories.js";
import { up as publicUploadUgcReportIndexesUp } from "./20261220-public-upload-ugc-report-indexes.js";
import { up as mediaUploadCoordinationUp } from "./20261220-media-upload-coordination.js";
import { up as mediaSafeReleaseUp } from "./20261220-media-safe-release.js";
import { up as productFulfillmentClassUp } from "./20261221-product-fulfillment-class.js";
import { up as orderLineFulfillmentSnapshotUp } from "./20261221-order-line-fulfillment-snapshot.js";
import { up as accountMediaCleanupOperatorUp } from "./20261221-account-media-cleanup-operator.js";
import { up as productFulfillmentConfirmedHashUp } from "./20261222-product-fulfillment-confirmed-hash.js";

export const MIGRATIONS = [
  {
    id: "20260508-order-items-status",
    description: "Backfill item-level status/audit fields in orders",
    up: backfillOrderItemsStatusUp,
  },
  {
    id: "20260513-product-image-urls",
    description: "Migrate productImageUrl to productImageUrls array",
    up: productImageUrlsUp,
  },
  {
    id: "20260516-user-role-pharmacist-to-moderator",
    description: "Rename userRole pharmacist → moderator",
    up: userRolePharmacistToModeratorUp,
  },
  {
    id: "20260520-product-moderation",
    description: "Backfill productModerationStatus for existing products",
    up: productModerationUp,
  },
  {
    id: "20260523-user-data-confirmed",
    description: "Backfill isUserDataConfirmed=false for existing users",
    up: userDataConfirmedUp,
  },
  {
    id: "20260525-order-line-product-name",
    description: "Backfill productNameAtOrder on order line items",
    up: orderLineProductNameUp,
  },
  {
    id: "20260526-order-line-loyalty-points",
    description: "Backfill loyaltyPointsAwarded/Earned on order line items",
    up: orderLineLoyaltyPointsUp,
  },
  {
    id: "20260527-product-auction",
    description: "Backfill productAuctionEnabled and productAuctionCompletedOnce",
    up: productAuctionUp,
  },
  {
    id: "20260528-admin-catalog-products",
    description: "List admin seller products in public catalog",
    up: adminCatalogProductsUp,
  },
  {
    id: "20260529-product-stock-quantity",
    description: "Backfill productStockQuantity for existing products",
    up: productStockQuantityUp,
  },
  {
    id: "20260530-raffle-sales-confirmed-only",
    description: "Recalculate active raffle salesProgress (confirmed sales only)",
    up: raffleSalesConfirmedOnlyUp,
  },
  {
    id: "20260531-user-phone-number-unset-null",
    description: "Remove null/empty userPhoneNumber (sparse unique index safe)",
    up: userPhoneNumberUnsetNullUp,
  },
  {
    id: "20260603-user-premium-expires",
    description: "Backfill premiumExpiresAt and legacy premium users",
    up: userPremiumExpiresUp,
  },
  {
    id: "20260603-product-loyalty-points-per-unit",
    description: "Product loyaltyPointsPerUnit and order line reserve fields",
    up: productLoyaltyPointsPerUnitUp,
  },
  {
    id: "20260604-remove-telegram-user-fields",
    description: "Remove telegramUserId, telegramUsername, telegramPhotoUrl from users",
    up: removeTelegramUserFieldsUp,
  },
  {
    id: "20260605-user-email-verified",
    description: "Backfill isEmailVerified=true for existing users with email",
    up: userEmailVerifiedUp,
  },
  {
    id: "20260606-product-characteristics",
    description: "Backfill productCharacteristics=[] for existing products",
    up: productCharacteristicsUp,
  },
  {
    id: "20260607-product-search-blob",
    description: "Backfill productSearchBlob for smart catalog search",
    up: productSearchBlobUp,
  },
  {
    id: "20260608-product-category-tree",
    description: "Seed pilot ProductCategory tree (electronics phones branch)",
    up: productCategoryTreeUp,
  },
  {
    id: "20260609-product-category-id",
    description: "Backfill productCategoryId and category denorm on products",
    up: productCategoryIdUp,
  },
  {
    id: "20260610-product-search-synonyms",
    description: "Seed ProductSearchSynonym rows from static dictionary",
    up: productSearchSynonymsUp,
  },
  {
    id: "20260611-catalog-moderation-order-indexes",
    description: "Indexes for catalog, moderation queue, seller products, order sales",
    up: catalogModerationOrderIndexesUp,
  },
  {
    id: "20260612-product-sold-quantity-denorm",
    description: "Denorm Product.soldQuantity from orders + catalog sort index",
    up: productSoldQuantityDenormUp,
  },
  {
    id: "20260613-product-promotion-tiers-reset",
    description: "Reset legacy product promotions before tier-based promotion v2",
    up: productPromotionTiersResetUp,
  },
  {
    id: "20260614-normalize-product-upload-urls",
    description: "Canonicalize productImageUrls /uploads paths (strip dev LAN hosts)",
    up: normalizeProductUploadUrlsUp,
  },
  {
    id: "20260615-product-category-roots",
    description: "Seed all catalog root ProductCategory nodes + display rows",
    up: productCategoryRootsUp,
  },
  {
    id: "20260616-product-category-display-node-indexes",
    description: "Recreate sparse ProductCategoryDisplay indexes for node overrides",
    up: productCategoryDisplayNodeIndexesUp,
  },
  {
    id: "20260617-remove-furniture-figures-categories",
    description: "Remove furniture and figures from ProductCategory tree and displays",
    up: removeFurnitureFiguresCategoriesUp,
  },
  {
    id: "20260714-approve-pending-installment-programs",
    description:
      "Auto-approve pending product installment programs (staff queue removed)",
    up: approvePendingInstallmentProgramsUp,
  },
  {
    id: "20260725-backfill-region-codes",
    description: "Backfill product/user/campaign region codes to Moscow (RU-MOW)",
    up: backfillRegionCodesUp,
  },
  {
    id: "20260728-curated-list-region-code",
    description: "Backfill CuratedProductList.regionCode to Moscow (RU-MOW)",
    up: curatedListRegionCodeUp,
  },
  {
    id: "20260801-partner-balance-to-loyalty",
    description: "Migrate partnerBalance → userLoyaltyPoints 1:1",
    up: partnerBalanceToLoyaltyUp,
  },
  {
    id: "20260803-product-pickup-location",
    description: "Backfill productPickupLocation GeoJSON Point + sparse 2dsphere index",
    up: productPickupLocationUp,
  },
  {
    id: "20260804-product-region-from-pickup-geo",
    description: "Derive productRegionCode from pickup lat/lon via DaData geolocate",
    up: productRegionFromPickupGeoUp,
  },
  {
    id: "20260806-product-rental-manage",
    description:
      "Backfill productRentalEnabled / productRentalPriceRub / productRentalPriceUnit",
    up: productRentalManageUp,
  },
  {
    id: "20260808-price-offer-accepted-awaiting-payment-index",
    description:
      "Partial unique accepted price-offer only while orderId is null (awaiting payment)",
    up: priceOfferAcceptedAwaitingPaymentIndexUp,
  },
  {
    id: "20260817-hide-hardcoded-product-categories",
    description:
      "Remove seeded catalog categories so users only see admin-created tree",
    up: hideHardcodedProductCategoriesUp,
  },
  {
    id: "20260830-onec-commerceml-exchange",
    description:
      "CommerceML channel: default oneCIntegration.channel=pull, widen product1cGuid index to 128 chars, add exchange collections",
    up: onecCommerceMlExchangeUp,
  },
  {
    id: "20260831-order-line-seller-id",
    description: "Backfill items.sellerIdAtOrder on orders (basis for shipments)",
    up: orderLineSellerIdUp,
  },
  {
    id: "20260831-order-shipments",
    description: "Backfill orders.shipments (order + seller) from fulfillmentMethod",
    up: orderShipmentsUp,
  },
  {
    id: "20260903-onec-products-without-images-and-stock",
    description:
      "Delete 1C products that have neither images nor stock (new import rule), add OneCPendingProduct indexes",
    up: onecProductsWithoutImagesAndStockUp,
  },
  {
    id: "20260904-swap-shipment-payout-carrier",
    description:
      "Swap miswired shipment.sellerPayoutRequisites ↔ deliveryCarrier from createOrder arg swap",
    up: swapShipmentPayoutCarrierUp,
  },
  {
    id: "20260905-seller-fulfillment-defaults",
    description:
      "Seed sellerFulfillmentDefaults from each seller most common product setup and mark matching products as profile-following",
    up: sellerFulfillmentDefaultsUp,
  },
  {
    id: "20260906-product-promotion-min-amount",
    description:
      "Round awaiting-payment promotion prices up to the 1 RUB minimum so their invoices stop being rejected as zero",
    up: productPromotionMinAmountUp,
  },
  {
    id: "20260907-product-moderation-fingerprint",
    description:
      "Backfill productModerationApprovedHash for already approved products so re-created 1C cards keep their approval",
    up: productModerationFingerprintUp,
  },
  {
    id: "20260909-approve-pending-for-trusted-sellers",
    description:
      "Approve pending products for sellers who already have productModerationTrusted",
    up: approvePendingForTrustedSellersUp,
  },
  {
    id: "20260915-catalog-price-index",
    description:
      "Create catalog_approved_price index for catalog price sorts and price range filter",
    up: catalogPriceIndexUp,
  },
  {
    id: "20260927-restore-cdek-order-6ce3a1a8",
    description:
      "Return CDEK order 6CE3A1A8 from buyer-marked returned back to shipped so CDEK status sync resumes",
    up: restoreCdekOrder6ce3a1a8Up,
  },
  {
    id: "20261006-catalog-category-tree",
    description:
      "Replace subcategories of 19 catalog roots with the in-code tree (electronics, food, cafes, donat untouched)",
    up: catalogCategoryTreeUp,
  },
  {
    id: "20261006-reassign-detached-auto-products",
    description:
      "Put 24 auto products left without a subcategory by the catalog tree migration into new leaves",
    up: reassignDetachedAutoProductsUp,
  },
  {
    id: "20261007-product-category-breadcrumb-dedupe",
    description:
      "Remove the repeated last subcategory from product category breadcrumbs",
    up: productCategoryBreadcrumbDedupeUp,
  },
  {
    id: "20261009-category-default-characteristics",
    description:
      "Fill empty default characteristics of leaf categories from the in-code lists (lists entered in admin untouched)",
    up: categoryDefaultCharacteristicsUp,
  },
  {
    id: "20261010-category-default-characteristics-admin-roots",
    description:
      "Fill empty default characteristics of leaf categories in electronics, food, cafes and donat roots",
    up: categoryDefaultCharacteristicsAdminRootsUp,
  },
  {
    id: "20261020-services-repair-subcategories",
    description:
      "Add 8 subcategories under services → repair and construction without touching existing categories",
    up: servicesRepairSubcategoriesUp,
  },
  {
    id: "20261220-public-upload-ugc-report-indexes",
    description:
      "Create PublicUpload and UgcReport indexes without dropping existing ones",
    up: publicUploadUgcReportIndexesUp,
  },
  {
    id: "20261220-media-upload-coordination",
    description:
      "Add PublicUpload/PrivateUpload coordination fields and AccountMediaCleanupJob indexes",
    up: mediaUploadCoordinationUp,
  },
  {
    id: "20261220-media-safe-release",
    description:
      "Index PublicUpload/PrivateUpload safe-release fields without deleting files",
    up: mediaSafeReleaseUp,
  },
  {
    id: "20261221-product-fulfillment-class",
    description:
      "Add product fulfillment class; missing values become unknown, digital roots digital; no physical backfill",
    up: productFulfillmentClassUp,
  },
  {
    id: "20261221-order-line-fulfillment-snapshot",
    description:
      "Ensure order indexes after additive fulfillment snapshot fields; do not backfill old orders",
    up: orderLineFulfillmentSnapshotUp,
  },
  {
    id: "20261221-account-media-cleanup-operator",
    description: "Expand AccountMediaCleanupJob operator states without deleting files",
    up: accountMediaCleanupOperatorUp,
  },
  {
    id: "20261222-product-fulfillment-confirmed-hash",
    description:
      "Add fulfillment confirmation fingerprint field without classifying products as physical",
    up: productFulfillmentConfirmedHashUp,
  },
  {
    id: "20270101-group-buy",
    description: "Index group rounds and participants",
    up: groupBuyUp,
  },
];
