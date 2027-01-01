import { tickGroups } from "../services/product/groupBuy.js";
import { formatLogError, logServerEvent } from "../utils/logServerEvent.js";

import { isBullMqEnabled } from "../queues/bullMqEnabled.js";

import { ONEC_SYNC_INTERVAL_MS } from "../constants/onecConstants.js";
import { ANALYTICS_RECONCILIATION_CRON_INTERVAL_MS } from "../constants/analyticsConstants.js";
import { COURIER_STUCK_SHIPMENT_CRON_INTERVAL_MS } from "../constants/courierConstants.js";
import { LOBO_POLL_INTERVAL_MS } from "../constants/loboConstants.js";
import { CDEK_POLL_INTERVAL_MS } from "../constants/cdekConstants.js";
import { ORDER_PREPAYMENT_CRON_INTERVAL_MS } from "../constants/orderConstants.js";
import { INSTALLMENT_CRON_INTERVAL_MS } from "../constants/installmentConstants.js";
import { INTRO_AD_CRON_INTERVAL_MS } from "../constants/introAdCampaignConstants.js";
import { PREMIUM_CRON_INTERVAL_MS } from "../constants/premiumConstants.js";
import { PRODUCT_PROMOTION_CRON_INTERVAL_MS } from "../constants/productPromotionConstants.js";
import { PRODUCT_FLASH_SALE_CRON_INTERVAL_MS } from "../constants/productFlashSaleConstants.js";
import { SELLER_PERSONAL_CATEGORY_CRON_INTERVAL_MS } from "../constants/sellerPersonalCategoryConstants.js";
import { SITE_HEADER_BANNER_CAMPAIGN_CRON_INTERVAL_MS } from "../constants/siteHeaderBannerCampaignConstants.js";
import { PRODUCT_PRICE_MARKET_STATUS_CRON_INTERVAL_MS } from "../constants/productPriceMarketStatusConstants.js";
import { BUYER_PASSPORT_SHARE_PURGE_CRON_INTERVAL_MS } from "../constants/passportVaultConstants.js";
import { expireStaleUserStories } from "../utils/userStoryHelpers.js";
import { processInstallmentCronTasks } from "../utils/installmentHelpers.js";
import { processPremiumCronTasks } from "../utils/premiumAccess.js";
import { expireProductPromotionsAndSendNotifications } from "../utils/productPromotionHelpers.js";
import { expireProductFlashSales } from "../services/product/productFlashSaleExpiry.js";
import { processIntroAdCampaignCronTasks } from "../services/intro-ad/introAdCampaignHelpers.js";
import { processSellerPersonalCategoryCronTasks } from "../services/seller-personal-category/sellerPersonalCategoryHelpers.js";
import { processSiteHeaderBannerCampaignCronTasks } from "../services/site-header-banner-campaign/siteHeaderBannerCampaignHelpers.js";
import { purgeExpiredBuyerPassportShares } from "../services/passport-vault/index.js";
import { processProductPriceMarketStatusCronTasks } from "../services/product/refreshProductPriceMarketStatus.js";
import { processOneCCronTasks } from "../services/onec/index.js";
import { runAnalyticsReconciliation } from "../services/analytics/index.js";
import { processCourierStuckShipmentCronTasks } from "../services/courier/courierStuckShipmentsCron.js";
import { processLoboCronTasks } from "../services/shipping/lobo/loboStatusSync.js";
import { syncCarrierStatuses } from "../services/shipping/carrierStatusSync.js";
import { processOrderPrepaymentDeadlines } from "../services/payments/orderPrepaymentDeadline.js";
import { processAccountMediaCleanupJobs } from "../services/account-media/accountMediaCleanupJob.js";
import { retryPendingPhysicalDeletes } from "../services/upload/retryPendingPhysicalDeletes.js";
import {
  ACCOUNT_MEDIA_CLEANUP_CRON_INTERVAL_MS,
  MEDIA_PHYSICAL_DELETE_RETRY_CRON_INTERVAL_MS,
} from "../constants/mediaUploadCoordinationConstants.js";

import { shouldRunCronOnThisProcess } from "./shouldRunCronOnThisProcess.js";

const USER_STORY_CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

/**
 * @param {string} job
 * @param {() => Promise<unknown>} run
 */
function scheduleCronJob(job, intervalMs, run) {
  setInterval(() => {
    void run().catch((error) => {
      logServerEvent("error", {
        event: "cron.job_failed",
        job,
        ...formatLogError(error),
      });
    });
  }, intervalMs);
}

/** @returns {boolean} */
export function startCronIntervals() {
  if (isBullMqEnabled()) {
    logServerEvent("info", {
      event: "cron.skipped",
      reason: "bullmq_enabled",
    });
    return false;
  }

  if (!shouldRunCronOnThisProcess()) {
    logServerEvent("info", {
      event: "cron.skipped",
      reason: "not_cron_leader",
    });
    return false;
  }

  logServerEvent("info", { event: "cron.started" });
  scheduleCronJob("group_buy", 30000, tickGroups);

  scheduleCronJob(
    "expire_stale_user_stories",
    USER_STORY_CLEANUP_INTERVAL_MS,
    expireStaleUserStories,
  );
  scheduleCronJob(
    "process_installment_cron_tasks",
    INSTALLMENT_CRON_INTERVAL_MS,
    processInstallmentCronTasks,
  );
  scheduleCronJob(
    "process_premium_cron_tasks",
    PREMIUM_CRON_INTERVAL_MS,
    processPremiumCronTasks,
  );
  scheduleCronJob(
    "expire_product_promotions",
    PRODUCT_PROMOTION_CRON_INTERVAL_MS,
    expireProductPromotionsAndSendNotifications,
  );
  scheduleCronJob(
    "expire_product_flash_sales",
    PRODUCT_FLASH_SALE_CRON_INTERVAL_MS,
    expireProductFlashSales,
  );
  scheduleCronJob(
    "process_intro_ad_campaign_cron_tasks",
    INTRO_AD_CRON_INTERVAL_MS,
    processIntroAdCampaignCronTasks,
  );
  scheduleCronJob(
    "process_seller_personal_category_cron_tasks",
    SELLER_PERSONAL_CATEGORY_CRON_INTERVAL_MS,
    processSellerPersonalCategoryCronTasks,
  );
  scheduleCronJob(
    "process_site_header_banner_campaign_cron_tasks",
    SITE_HEADER_BANNER_CAMPAIGN_CRON_INTERVAL_MS,
    processSiteHeaderBannerCampaignCronTasks,
  );
  scheduleCronJob(
    "purge_expired_buyer_passport_shares",
    BUYER_PASSPORT_SHARE_PURGE_CRON_INTERVAL_MS,
    purgeExpiredBuyerPassportShares,
  );
  scheduleCronJob(
    "process_product_price_market_status_cron_tasks",
    PRODUCT_PRICE_MARKET_STATUS_CRON_INTERVAL_MS,
    processProductPriceMarketStatusCronTasks,
  );
  scheduleCronJob(
    "process_onec_cron_tasks",
    ONEC_SYNC_INTERVAL_MS,
    processOneCCronTasks,
  );
  scheduleCronJob(
    "process_analytics_reconciliation",
    ANALYTICS_RECONCILIATION_CRON_INTERVAL_MS,
    runAnalyticsReconciliation,
  );
  scheduleCronJob(
    "process_courier_stuck_shipments",
    COURIER_STUCK_SHIPMENT_CRON_INTERVAL_MS,
    processCourierStuckShipmentCronTasks,
  );
  // У ЛОБО нет вебхуков: статусы приходится спрашивать самим.
  scheduleCronJob(
    "process_lobo_cron_tasks",
    LOBO_POLL_INTERVAL_MS,
    processLoboCronTasks,
  );

  // Статусы СДЭК и Яндекса: «Отгружен» и «Доставлен» ставит их опрос.
  scheduleCronJob(
    "process_cdek_status_sync",
    CDEK_POLL_INTERVAL_MS,
    syncCarrierStatuses,
  );

  // Срок оплаты по СБП: напоминание за 3 часа и отмена неоплаченных.
  scheduleCronJob(
    "process_order_prepayment_deadlines",
    ORDER_PREPAYMENT_CRON_INTERVAL_MS,
    processOrderPrepaymentDeadlines,
  );
  scheduleCronJob(
    "process_account_media_cleanup_jobs",
    ACCOUNT_MEDIA_CLEANUP_CRON_INTERVAL_MS,
    processAccountMediaCleanupJobs,
  );
  scheduleCronJob(
    "retry_pending_physical_deletes",
    MEDIA_PHYSICAL_DELETE_RETRY_CRON_INTERVAL_MS,
    retryPendingPhysicalDeletes,
  );

  return true;
}
