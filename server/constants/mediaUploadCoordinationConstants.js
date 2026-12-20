export const MEDIA_UPLOAD_STATUS_ACTIVE = "active";
export const MEDIA_UPLOAD_STATUS_PENDING_DELETE = "pendingDelete";
export const MEDIA_UPLOAD_STATUS_DELETED = "deleted";

export const MEDIA_UPLOAD_STATUSES = [
  MEDIA_UPLOAD_STATUS_ACTIVE,
  MEDIA_UPLOAD_STATUS_PENDING_DELETE,
  MEDIA_UPLOAD_STATUS_DELETED,
];

export const MEDIA_UPLOAD_NOT_LINKABLE_MESSAGE =
  "Файл сейчас нельзя прикрепить — загрузите его заново";

export const MEDIA_COORDINATION_TX_REQUIRED_MESSAGE =
  "Не удалось согласовать ссылку на файл";

/** Физическое удаление файлов аккаунта выключено. Существующие replace/cascade — отдельно. */
export const ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED = false;

export const MEDIA_RELEASE_OUTCOME_KEPT_PHYSICAL_DISABLED = "kept_physical_disabled";

/**
 * Unlink опубликованных файлов. По умолчанию выключен: rolling API2→API1→worker
 * не одновременный, старые инстансы не соблюдают протокол.
 * Включать только после того, как все API и worker уже на новом SHA.
 */
export function isMediaPhysicalDeleteEnabled() {
  return process.env.MEDIA_PHYSICAL_DELETE_ENABLED === "true";
}

export const MEDIA_RELEASE_MODE_OWNED = "owned";
export const MEDIA_RELEASE_MODE_ROLLBACK = "rollback";

export const MEDIA_RELEASE_OUTCOME_DELETED = "deleted";
export const MEDIA_RELEASE_OUTCOME_ALREADY_DELETED = "already_deleted";
export const MEDIA_RELEASE_OUTCOME_KEPT_SHARED = "kept_shared";
export const MEDIA_RELEASE_OUTCOME_KEPT_LEGACY = "kept_legacy";
export const MEDIA_RELEASE_OUTCOME_KEPT_UNOWNED = "kept_unowned";
export const MEDIA_RELEASE_OUTCOME_KEPT_UNMANAGED = "kept_unmanaged";
export const MEDIA_RELEASE_OUTCOME_KEPT_ROLLBACK_UNPROVEN = "kept_rollback_unproven";
export const MEDIA_RELEASE_OUTCOME_FAILED = "failed";

export const MEDIA_PHYSICAL_DELETE_RETRY_CRON_INTERVAL_MS = 60_000;
export const MEDIA_PHYSICAL_DELETE_RETRY_BATCH = 20;

export const ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED = "queued";
export const ACCOUNT_MEDIA_CLEANUP_JOB_RUNNING = "running";
export const ACCOUNT_MEDIA_CLEANUP_JOB_COMPLETED = "completed";
export const ACCOUNT_MEDIA_CLEANUP_JOB_FAILED = "failed";

export const ACCOUNT_MEDIA_CLEANUP_JOB_STATUSES = [
  ACCOUNT_MEDIA_CLEANUP_JOB_QUEUED,
  ACCOUNT_MEDIA_CLEANUP_JOB_RUNNING,
  ACCOUNT_MEDIA_CLEANUP_JOB_COMPLETED,
  ACCOUNT_MEDIA_CLEANUP_JOB_FAILED,
];

export const ACCOUNT_MEDIA_CLEANUP_CRON_INTERVAL_MS = 60_000;
