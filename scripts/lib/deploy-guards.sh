#!/usr/bin/env bash
# B2.7C shared deploy guards (sourced by deploy-prod.sh and lab harness).
# Safe to source multiple times.

deploy_utc_hm() {
  date -u +%H%M
}

# Backup window 02:45–04:30 UTC (mongo dump 03:30 + offsite).
in_backup_window_utc() {
  local hm
  hm="$(deploy_utc_hm)"
  # 0245..0430 inclusive
  if [ "$hm" -ge 0245 ] && [ "$hm" -le 0430 ]; then
    return 0
  fi
  return 1
}

assert_outside_backup_window() {
  if [ "${SKIP_BACKUP_WINDOW_CHECK:-}" = "1" ]; then
    echo "    SKIP_BACKUP_WINDOW_CHECK=1 — окно бэкапа не проверяю"
    return 0
  fi
  if in_backup_window_utc; then
    echo "ОШИБКА: сейчас $(date -u +%H:%M) UTC — окно Mongo backup 02:45–04:30 UTC." >&2
    echo "  Дождись окончания окна или (только lab) SKIP_BACKUP_WINDOW_CHECK=1." >&2
    return 1
  fi
}

# Exclusive deploy lock via mkdir (portable; no flock required on Windows Git Bash).
acquire_deploy_lock() {
  local lock_dir="${1:?lock dir}"
  local stale_sec="${2:-7200}"
  if mkdir "$lock_dir" 2>/dev/null; then
    echo "$$ $(date -u +%FT%TZ) ${DEPLOY_REF:-unknown} $(git rev-parse --short HEAD 2>/dev/null || echo nogit)" >"$lock_dir/owner"
    return 0
  fi
  if [ -d "$lock_dir" ]; then
    local mtime now age
    mtime="$(stat -c %Y "$lock_dir" 2>/dev/null || stat -f %m "$lock_dir" 2>/dev/null || echo 0)"
    now="$(date +%s)"
    age=$((now - mtime))
    if [ "$age" -gt "$stale_sec" ]; then
      echo "ВНИМАНИЕ: снимаю протухший deploy lock (age=${age}s > ${stale_sec}s)" >&2
      rm -rf "$lock_dir"
      mkdir "$lock_dir"
      echo "$$ $(date -u +%FT%TZ) recovered" >"$lock_dir/owner"
      return 0
    fi
  fi
  echo "ОШИБКА: деплой уже идёт (lock=$lock_dir)." >&2
  [ -f "$lock_dir/owner" ] && cat "$lock_dir/owner" >&2 || true
  return 1
}

release_deploy_lock() {
  local lock_dir="${1:?}"
  rm -rf "$lock_dir"
}

# Soft conflict signal with backup scripts (no shared flock on VPS today — process check only).
assert_no_backup_processes() {
  if [ "${SKIP_BACKUP_PROCESS_CHECK:-}" = "1" ]; then
    return 0
  fi
  if command -v pgrep >/dev/null 2>&1; then
    if pgrep -f 'gitorg-mongo-backup|gitorg-backup-offsite|mongodump|rclone.*gitorg-backups' >/dev/null 2>&1; then
      echo "ОШИБКА: обнаружен процесс бэкапа Mongo/offsite. Не деплоим параллельно." >&2
      return 1
    fi
  fi
}

assert_clean_git_for_deploy() {
  if [ "${ALLOW_DIRTY_DEPLOY:-}" = "1" ]; then
    echo "    ALLOW_DIRTY_DEPLOY=1 — dirty tree разрешён"
    return 0
  fi
  if [ -n "$(git status --porcelain 2>/dev/null)" ]; then
    echo "ОШИБКА: рабочее дерево грязное. Закоммить/stash или ALLOW_DIRTY_DEPLOY=1 (не для prod)." >&2
    return 1
  fi
}

assert_node_runtime() {
  local want_major="${1:-24}"
  local major
  major="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
  if [ "$major" != "$want_major" ]; then
    echo "ОШИБКА: нужен Node ${want_major}.x, сейчас $(node -v 2>/dev/null || echo missing)" >&2
    return 1
  fi
}

assert_disk_space_mb() {
  local path="${1:?}"
  local need_mb="${2:-2048}"
  local avail
  avail="$(df -Pm "$path" 2>/dev/null | awk 'NR==2{print $4}')"
  if [ -z "$avail" ]; then
    echo "ВНИМАНИЕ: не смог проверить свободное место на $path" >&2
    return 0
  fi
  if [ "$avail" -lt "$need_mb" ]; then
    echo "ОШИБКА: мало места на $path: ${avail}MB < ${need_mb}MB" >&2
    return 1
  fi
}

sha256_file() {
  local f="${1:?}"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$f" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$f" | awk '{print $1}'
  else
    echo "ОШИБКА: нет sha256sum/shasum" >&2
    return 1
  fi
}
