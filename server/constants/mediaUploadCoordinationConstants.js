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

/** Физическое удаление пользовательских файлов в M2.4C выключено. */
export const ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED = false;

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
