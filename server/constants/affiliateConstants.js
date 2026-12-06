/** Партнёрская выплата с объявления (product affiliate). */

export const AFFILIATE_PERCENT_MIN = 1;
export const AFFILIATE_PERCENT_MAX = 50;
export const AFFILIATE_QUERY_PARAM = "aff";
export const AFFILIATE_CLICK_TTL_DAYS = 14;

/** Синхрон с `@molha/api-contract` AFFILIATE_PAYOUT_MODE_*. */
export const AFFILIATE_PAYOUT_MODE_POINTS = "points";
export const AFFILIATE_PAYOUT_MODE_RUB_DEBT = "rubDebt";
export const AFFILIATE_PAYOUT_MODES = [
  AFFILIATE_PAYOUT_MODE_POINTS,
  AFFILIATE_PAYOUT_MODE_RUB_DEBT,
];

export const AFFILIATE_LINE_STATUS_NONE = "none";
export const AFFILIATE_LINE_STATUS_PENDING = "pending";
export const AFFILIATE_LINE_STATUS_PAID = "paid";
export const AFFILIATE_LINE_STATUS_SKIPPED_NO_PROGRAM = "skipped_no_program";
export const AFFILIATE_LINE_STATUS_SKIPPED_ANTIFRAUD = "skipped_antifraud";

export const AFFILIATE_LINE_STATUSES = [
  AFFILIATE_LINE_STATUS_NONE,
  AFFILIATE_LINE_STATUS_PENDING,
  AFFILIATE_LINE_STATUS_PAID,
  AFFILIATE_LINE_STATUS_SKIPPED_NO_PROGRAM,
  AFFILIATE_LINE_STATUS_SKIPPED_ANTIFRAUD,
];

export const AFFILIATE_LEDGER_ENTRY_TOP_UP = "top_up";
export const AFFILIATE_LEDGER_ENTRY_PAYOUT = "payout";
export const AFFILIATE_LEDGER_ENTRY_REVERSAL = "reversal";

export const AFFILIATE_LEDGER_ENTRY_TYPES = [
  AFFILIATE_LEDGER_ENTRY_TOP_UP,
  AFFILIATE_LEDGER_ENTRY_PAYOUT,
  AFFILIATE_LEDGER_ENTRY_REVERSAL,
];

export const AFFILIATE_INSUFFICIENT_LOYALTY_MESSAGE =
  "Недостаточно баллов лояльности для партнёрской выплаты. Пополните баллы.";

/** @deprecated use AFFILIATE_INSUFFICIENT_LOYALTY_MESSAGE */
export const AFFILIATE_INSUFFICIENT_BUDGET_MESSAGE =
  AFFILIATE_INSUFFICIENT_LOYALTY_MESSAGE;

export const AFFILIATE_PERCENT_REQUIRED_MESSAGE =
  "При включённой партнёрке укажите процент от 1 до 50";

export const IN_APP_NOTIFICATION_KIND_AFFILIATE_PAYOUT = "affiliate_payout_credited";

/** @param {number} amount */
export const IN_APP_NOTIFICATION_MESSAGE_AFFILIATE_PAYOUT = (amount) =>
  `Выплата за приведённого клиента: +${amount} баллов лояльности`;

export {
  computeAffiliatePayoutAmount,
  formatAffiliateEnableInsufficientLoyaltyMessage,
} from "@izibuy/shared-lib";
