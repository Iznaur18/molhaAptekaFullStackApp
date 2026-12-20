import { BUYER_PASSPORT_SHARE_PURGE_CRON_INTERVAL_MS } from "../constants/passportVaultConstants.js";
import { INSTALLMENT_CRON_INTERVAL_MS } from "../constants/installmentConstants.js";
import { INTRO_AD_CRON_INTERVAL_MS } from "../constants/introAdCampaignConstants.js";
import { PREMIUM_CRON_INTERVAL_MS } from "../constants/premiumConstants.js";
import { PRODUCT_PROMOTION_CRON_INTERVAL_MS } from "../constants/productPromotionConstants.js";
import { PRODUCT_FLASH_SALE_CRON_INTERVAL_MS } from "../constants/productFlashSaleConstants.js";
import { PRODUCT_PRICE_MARKET_STATUS_CRON_INTERVAL_MS } from "../constants/productPriceMarketStatusConstants.js";
import { ONEC_SYNC_INTERVAL_MS } from "../constants/onecConstants.js";
import { ANALYTICS_RECONCILIATION_CRON_INTERVAL_MS } from "../constants/analyticsConstants.js";
import { COURIER_STUCK_SHIPMENT_CRON_INTERVAL_MS } from "../constants/courierConstants.js";
import { ESCROW_CRON_INTERVAL_MS } from "../constants/escrowConstants.js";
import { DEAL_REQUEST_CRON_INTERVAL_MS } from "../constants/dealRequestConstants.js";
import { ORDER_PREPAYMENT_CRON_INTERVAL_MS } from "../constants/orderConstants.js";
import { LOBO_POLL_INTERVAL_MS } from "../constants/loboConstants.js";
import { CDEK_POLL_INTERVAL_MS } from "../constants/cdekConstants.js";
import { SELLER_PERSONAL_CATEGORY_CRON_INTERVAL_MS } from "../constants/sellerPersonalCategoryConstants.js";
import { SITE_HEADER_BANNER_CAMPAIGN_CRON_INTERVAL_MS } from "../constants/siteHeaderBannerCampaignConstants.js";
import { ACCOUNT_MEDIA_CLEANUP_CRON_INTERVAL_MS } from "../constants/mediaUploadCoordinationConstants.js";
import {
  JOB_EXPIRE_PRODUCT_PROMOTIONS,
  JOB_EXPIRE_PRODUCT_FLASH_SALES,
  JOB_EXPIRE_STALE_USER_STORIES,
  JOB_PROCESS_INSTALLMENT_CRON,
  JOB_PROCESS_INTRO_AD_CRON,
  JOB_PROCESS_ONEC_SYNC_CRON,
  JOB_PROCESS_ANALYTICS_RECONCILIATION,
  JOB_PROCESS_COURIER_STUCK_SHIPMENTS,
  JOB_PROCESS_ESCROW_RELEASE,
  JOB_PROCESS_DEAL_REQUESTS,
  JOB_PROCESS_ORDER_PREPAYMENT_DEADLINES,
  JOB_PROCESS_LOBO_CRON,
  JOB_PROCESS_CDEK_STATUS_SYNC,
  JOB_PROCESS_PREMIUM_CRON,
  JOB_PROCESS_PRODUCT_PRICE_MARKET_STATUS_CRON,
  JOB_PROCESS_SELLER_PERSONAL_CATEGORY_CRON,
  JOB_PROCESS_SITE_HEADER_BANNER_CAMPAIGN_CRON,
  JOB_PURGE_EXPIRED_BUYER_PASSPORT_SHARES,
  JOB_PROCESS_ACCOUNT_MEDIA_CLEANUP,
} from "../queues/queueConstants.js";

const USER_STORY_CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

/** @type {ReadonlyArray<{ name: string; intervalMs: number }>} */
export const CRON_JOB_DEFINITIONS = [
  { name: JOB_EXPIRE_STALE_USER_STORIES, intervalMs: USER_STORY_CLEANUP_INTERVAL_MS },
  { name: JOB_PROCESS_INSTALLMENT_CRON, intervalMs: INSTALLMENT_CRON_INTERVAL_MS },
  { name: JOB_PROCESS_PREMIUM_CRON, intervalMs: PREMIUM_CRON_INTERVAL_MS },
  {
    name: JOB_EXPIRE_PRODUCT_PROMOTIONS,
    intervalMs: PRODUCT_PROMOTION_CRON_INTERVAL_MS,
  },
  {
    name: JOB_EXPIRE_PRODUCT_FLASH_SALES,
    intervalMs: PRODUCT_FLASH_SALE_CRON_INTERVAL_MS,
  },
  { name: JOB_PROCESS_INTRO_AD_CRON, intervalMs: INTRO_AD_CRON_INTERVAL_MS },
  {
    name: JOB_PROCESS_SELLER_PERSONAL_CATEGORY_CRON,
    intervalMs: SELLER_PERSONAL_CATEGORY_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_SITE_HEADER_BANNER_CAMPAIGN_CRON,
    intervalMs: SITE_HEADER_BANNER_CAMPAIGN_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PURGE_EXPIRED_BUYER_PASSPORT_SHARES,
    intervalMs: BUYER_PASSPORT_SHARE_PURGE_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_PRODUCT_PRICE_MARKET_STATUS_CRON,
    intervalMs: PRODUCT_PRICE_MARKET_STATUS_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_ONEC_SYNC_CRON,
    intervalMs: ONEC_SYNC_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_ANALYTICS_RECONCILIATION,
    intervalMs: ANALYTICS_RECONCILIATION_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_COURIER_STUCK_SHIPMENTS,
    intervalMs: COURIER_STUCK_SHIPMENT_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_LOBO_CRON,
    intervalMs: LOBO_POLL_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_CDEK_STATUS_SYNC,
    intervalMs: CDEK_POLL_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_ESCROW_RELEASE,
    intervalMs: ESCROW_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_DEAL_REQUESTS,
    intervalMs: DEAL_REQUEST_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_ORDER_PREPAYMENT_DEADLINES,
    intervalMs: ORDER_PREPAYMENT_CRON_INTERVAL_MS,
  },
  {
    name: JOB_PROCESS_ACCOUNT_MEDIA_CLEANUP,
    intervalMs: ACCOUNT_MEDIA_CLEANUP_CRON_INTERVAL_MS,
  },
];
