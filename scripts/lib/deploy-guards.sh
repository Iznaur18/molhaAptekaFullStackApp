#!/usr/bin/env bash
# B2.7C.1 — fail-closed deploy guards (sourced by safe-deploy / rollback / lab).
# Safe to source multiple times.

NODE_WANT_FULL="${NODE_WANT_FULL:-24.24.0}"
NPM_WANT_FULL="${NPM_WANT_FULL:-11.21.3}"
BACKUP_WINDOW_START_HM="${BACKUP_WINDOW_START_HM:-0245}"
BACKUP_WINDOW_END_HM="${BACKUP_WINDOW_END_HM:-0430}"
DEPLOY_ESTIMATED_MINUTES="${DEPLOY_ESTIMATED_MINUTES:-45}"

# production | lab — в production все bypass-флаги запрещены.
gitorg_deploy_mode() {
  echo "${GITORG_DEPLOY_MODE:-production}"
}

is_production_deploy() {
  [ "$(gitorg_deploy_mode)" = "production" ]
}

deny_prod_bypass() {
  local flag="${1:?}"
  if is_production_deploy; then
    echo "ОШИБКА: $flag запрещён в GITORG_DEPLOY_MODE=production (fail-closed)." >&2
    return 1
  fi
}

deploy_utc_hm() {
  date -u +%H%M
}

utc_hm_to_minutes() {
  local hm="${1:?}"
  # strip leading zeros safely
  local h=$((10#${hm:0:2}))
  local m=$((10#${hm:2:2}))
  echo $((h * 60 + m))
}

# Inclusive window check for a single HHMM.
in_backup_window_hm() {
  local hm="${1:?}"
  local cur start end
  cur="$(utc_hm_to_minutes "$hm")"
  start="$(utc_hm_to_minutes "$BACKUP_WINDOW_START_HM")"
  end="$(utc_hm_to_minutes "$BACKUP_WINDOW_END_HM")"
  if [ "$cur" -ge "$start" ] && [ "$cur" -le "$end" ]; then
    return 0
  fi
  return 1
}

in_backup_window_utc() {
  in_backup_window_hm "$(deploy_utc_hm)"
}

# True if [now, now+estimated] intersects backup window (same UTC day).
deploy_intersects_backup_window() {
  local now_hm end_hm now_m end_m start_m win_end_m
  now_hm="$(deploy_utc_hm)"
  now_m="$(utc_hm_to_minutes "$now_hm")"
  end_m=$((now_m + DEPLOY_ESTIMATED_MINUTES))
  if [ "$end_m" -ge 1440 ]; then
    end_m=$((end_m % 1440))
  fi
  # format end_hm
  end_hm="$(printf '%02d%02d' $((end_m / 60)) $((end_m % 60)))"
  start_m="$(utc_hm_to_minutes "$BACKUP_WINDOW_START_HM")"
  win_end_m="$(utc_hm_to_minutes "$BACKUP_WINDOW_END_HM")"
  # interval overlap (no wrap for deploy end within day; if deploy wraps midnight, block if window after midnight start)
  if [ "$end_m" -lt "$now_m" ]; then
    # wraps midnight: intersects if window is non-empty (conservative)
    return 0
  fi
  # overlap if now < win_end && deploy_end > win_start
  if [ "$now_m" -le "$win_end_m" ] && [ "$end_m" -ge "$start_m" ]; then
    return 0
  fi
  return 1
}

assert_outside_backup_window() {
  if [ "${SKIP_BACKUP_WINDOW_CHECK:-}" = "1" ]; then
    deny_prod_bypass "SKIP_BACKUP_WINDOW_CHECK" || return 1
    echo "    LAB: SKIP_BACKUP_WINDOW_CHECK=1" >&2
    return 0
  fi
  if deploy_intersects_backup_window; then
    echo "ОШИБКА: деплой пересекается с окном Mongo backup ${BACKUP_WINDOW_START_HM}-${BACKUP_WINDOW_END_HM} UTC" >&2
    echo "  сейчас=$(date -u +%H:%M) UTC, оценка длительности=${DEPLOY_ESTIMATED_MINUTES} мин." >&2
    echo "  Полной защиты от пересечения с Mongo backup НЕТ (нет общего flock) — только окно+процессы." >&2
    return 1
  fi
}

# Exclusive deploy lock via mkdir. NO age-based steal.
# Owner token required to release. Foreign lock is never deleted by automation.
acquire_deploy_lock() {
  local lock_dir="${1:?lock dir}"
  local token="${2:-}"
  mkdir -p "$(dirname "$lock_dir")"
  if mkdir "$lock_dir" 2>/dev/null; then
    token="${token:-$(date +%s)-$$-$RANDOM}"
    {
      echo "token=$token"
      echo "pid=$$"
      echo "host=$(hostname 2>/dev/null || echo unknown)"
      echo "started_at=$(date -u +%FT%TZ)"
      echo "ref=${DEPLOY_REF:-unknown}"
      echo "sha=${LOCAL_SHA:-unknown}"
    } >"$lock_dir/owner"
    echo "$token" >"$lock_dir/token"
    printf '%s' "$token"
    return 0
  fi
  echo "ОШИБКА: деплой уже идёт (lock=$lock_dir). Автоснятие по возрасту ЗАПРЕЩЕНО." >&2
  if [ -f "$lock_dir/owner" ]; then
    cat "$lock_dir/owner" >&2 || true
  fi
  echo "  Ручной сброс только оператором после проверки: FORCE_CLEAR_DEPLOY_LOCK=1 (lab) / runbook." >&2
  return 1
}

release_deploy_lock() {
  local lock_dir="${1:?}"
  local token="${2:-}"
  if [ ! -d "$lock_dir" ]; then
    return 0
  fi
  if [ -z "$token" ] || [ ! -f "$lock_dir/token" ]; then
    echo "ОШИБКА: release_deploy_lock без token — чужой lock не трогаю." >&2
    return 1
  fi
  local have
  have="$(tr -d '\r\n' <"$lock_dir/token")"
  if [ "$have" != "$token" ]; then
    echo "ОШИБКА: token lock не совпал — чужой lock не удаляю ($lock_dir)." >&2
    return 1
  fi
  rm -rf "$lock_dir"
}

force_clear_deploy_lock_lab_only() {
  local lock_dir="${1:?}"
  if is_production_deploy; then
    echo "ОШИБКА: FORCE_CLEAR_DEPLOY_LOCK запрещён в production." >&2
    return 1
  fi
  if [ "${FORCE_CLEAR_DEPLOY_LOCK:-}" != "1" ]; then
    return 1
  fi
  rm -rf "$lock_dir"
}

# pgrep exit: 0=found, 1=not found, other=STOP
pgrep_backup_busy() {
  local rc
  if ! command -v pgrep >/dev/null 2>&1; then
    echo "ОШИБКА: pgrep недоступен (fail-closed)." >&2
    return 2
  fi
  set +e
  pgrep -f 'gitorg-mongo-backup|gitorg-backup-offsite|mongodump|rclone.*gitorg-backups' >/dev/null 2>&1
  rc=$?
  set -e
  if [ "$rc" -eq 0 ]; then
    return 0 # busy
  fi
  if [ "$rc" -eq 1 ]; then
    return 1 # free
  fi
  echo "ОШИБКА: pgrep exit=$rc (не 0/1) — STOP" >&2
  return 2
}

# uploads oneshot: flock probe (file may exist while idle)
assert_uploads_oneshot_lock_free() {
  local lock="${UPLOADS_ONESHOT_LOCK:-/var/backups/gitorg-uploads-oneshot/oneshot.lock}"
  if [ "${SAFE_DEPLOY_ADAPTER:-prod}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER:-}" = "lab-remote" ]; then
    lock="${GITORG_ROOT:-/tmp}/locks/uploads-oneshot.lock"
    mkdir -p "$(dirname "$lock")"
    touch "$lock" 2>/dev/null || true
  fi
  if [ ! -e "$lock" ]; then
    return 0
  fi
  if ! command -v flock >/dev/null 2>&1; then
    if [ "${SAFE_DEPLOY_ADAPTER:-prod}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER:-}" = "lab-remote" ]; then
      # Windows lab without flock: honor SIM / held marker only
      if [ -f "${lock}.held" ] || [ "${SIM_UPLOADS_ONESHOT_HELD:-0}" = "1" ]; then
        echo "ОШИБКА: uploads oneshot held (lab marker)" >&2
        return 1
      fi
      return 0
    fi
    echo "ОШИБКА: flock недоступен для oneshot.lock (fail-closed)" >&2
    return 1
  fi
  if ! flock -n "$lock" true; then
    echo "ОШИБКА: uploads oneshot.lock занят (flock): $lock" >&2
    return 1
  fi
}

# Backup process check — fail-closed if pgrep unavailable in production.
# Mongo: НЕТ общего flock — только окно + process checks (честно).
assert_no_backup_processes() {
  if [ "${SKIP_BACKUP_PROCESS_CHECK:-}" = "1" ]; then
    deny_prod_bypass "SKIP_BACKUP_PROCESS_CHECK" || return 1
    echo "    LAB: SKIP_BACKUP_PROCESS_CHECK=1" >&2
    return 0
  fi
  local root="${GITORG_ROOT:-/var/www/gitorg}"
  if [ "${SAFE_DEPLOY_ADAPTER:-prod}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER:-}" = "lab-remote" ]; then
    if [ -f "$root/locks/backup-running.flag" ] || [ "${SIM_BACKUP_PROCESS:-0}" = "1" ]; then
      echo "ОШИБКА: lab fixture — backup process/flag active" >&2
      return 1
    fi
    if command -v pgrep >/dev/null 2>&1; then
      local rc
      set +e
      pgrep_backup_busy
      rc=$?
      set -e
      if [ "$rc" -eq 0 ]; then
        echo "ОШИБКА: обнаружен процесс бэкапа Mongo/offsite." >&2
        return 1
      fi
      if [ "$rc" -eq 2 ]; then
        return 1
      fi
    fi
    return 0
  fi
  local rc
  set +e
  pgrep_backup_busy
  rc=$?
  set -e
  if [ "$rc" -eq 0 ]; then
    echo "ОШИБКА: обнаружен процесс бэкапа Mongo/offsite." >&2
    return 1
  fi
  if [ "$rc" -ne 1 ]; then
    return 1
  fi
}

assert_clean_git_for_deploy() {
  if [ "${ALLOW_DIRTY_DEPLOY:-}" = "1" ]; then
    deny_prod_bypass "ALLOW_DIRTY_DEPLOY" || return 1
    echo "    LAB: ALLOW_DIRTY_DEPLOY=1" >&2
    return 0
  fi
  local st
  if ! st="$(git status --porcelain 2>&1)"; then
    echo "ОШИБКА: git status failed (fail-closed): $st" >&2
    return 1
  fi
  if [ -n "$st" ]; then
    echo "ОШИБКА: рабочее дерево грязное — деплой из dirty monorepo запрещён." >&2
    return 1
  fi
}

assert_node_npm_exact() {
  local node_v npm_v
  if ! command -v node >/dev/null 2>&1; then
    echo "ОШИБКА: node не найден" >&2
    return 1
  fi
  if ! command -v npm >/dev/null 2>&1; then
    echo "ОШИБКА: npm не найден" >&2
    return 1
  fi
  node_v="$(node -v | sed 's/^v//')"
  npm_v="$(npm -v | tr -d '\r')"
  if [ "$node_v" != "$NODE_WANT_FULL" ]; then
    echo "ОШИБКА: нужен Node $NODE_WANT_FULL, сейчас v$node_v" >&2
    return 1
  fi
  if [ "$npm_v" != "$NPM_WANT_FULL" ]; then
    echo "ОШИБКА: нужен npm $NPM_WANT_FULL, сейчас $npm_v" >&2
    return 1
  fi
}

# Back-compat name used by older callers — exact pin, not major-only.
assert_node_runtime() {
  assert_node_npm_exact
}

assert_disk_space_mb() {
  local path="${1:?}"
  local need_mb="${2:-2048}"
  local out avail
  if ! out="$(df -Pm "$path" 2>&1)"; then
    echo "ОШИБКА: df failed для $path (fail-closed): $out" >&2
    return 1
  fi
  avail="$(printf '%s\n' "$out" | awk 'NR==2{print $4}')"
  if [ -z "$avail" ] || ! [[ "$avail" =~ ^[0-9]+$ ]]; then
    echo "ОШИБКА: не разобрал df output (fail-closed): $out" >&2
    return 1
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

verify_sha256_file() {
  local f="${1:?}"
  local expect_file="${2:?}"
  local got expect
  got="$(sha256_file "$f")" || return 1
  expect="$(tr -d ' \r\n' <"$expect_file")"
  if [ -z "$expect" ]; then
    echo "ОШИБКА: пустой checksum file $expect_file" >&2
    return 1
  fi
  if [ "$got" != "$expect" ]; then
    echo "ОШИБКА: SHA256 mismatch $f got=$got expect=$expect" >&2
    return 1
  fi
}

verify_manifest() {
  local root="${1:?}"
  local manifest="${2:?}"
  local line sum path got
  [ -f "$manifest" ] || {
    echo "ОШИБКА: нет manifest $manifest" >&2
    return 1
  }
  while IFS= read -r line || [ -n "$line" ]; do
    [ -z "$line" ] && continue
    sum="${line%% *}"
    path="${line#*  }"
    path="${path# }"
    if [ ! -f "$root/$path" ]; then
      echo "ОШИБКА: manifest path missing: $root/$path" >&2
      return 1
    fi
    got="$(sha256_file "$root/$path")" || return 1
    if [ "$got" != "$sum" ]; then
      echo "ОШИБКА: manifest mismatch $path got=$got expect=$sum" >&2
      return 1
    fi
  done <"$manifest"
}

assert_api2_required_prod() {
  if [ "${API2_REQUIRED:-1}" = "0" ]; then
    deny_prod_bypass "API2_REQUIRED=0" || return 1
  fi
}

assert_no_skip_local_npm_ci_prod() {
  if [ "${SKIP_LOCAL_NPM_CI:-}" = "1" ]; then
    deny_prod_bypass "SKIP_LOCAL_NPM_CI" || return 1
  fi
}
