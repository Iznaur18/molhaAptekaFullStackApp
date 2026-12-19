#!/usr/bin/env bash
# B2.7C.3 — fail-closed deploy guards (sourced by safe-deploy / rollback / lab).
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
recovery_state_file() {
  printf '%s' "${GITORG_ROOT:-/var/www/gitorg}/locks/recovery.state"
}

unresolved_recovery_present() {
  [ -f "$(recovery_state_file)" ]
}

assert_no_unresolved_recovery() {
  if unresolved_recovery_present; then
    echo "ОШИБКА: незавершённый recovery.state — acquire/release/snapshot запрещены." >&2
    return 1
  fi
}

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
  if remote_executor_alive "$lock_dir"; then
    echo "ОШИБКА: remote executor ещё работает — lock не снимаю." >&2
    return 1
  fi
  if [ -f "$lock_dir/KEEP_RECOVERY" ]; then
    echo "ОШИБКА: KEEP_RECOVERY — lock и evidence сохраняю." >&2
    return 1
  fi
  case "$lock_dir" in
    "${GITORG_ROOT:-/var/www/gitorg}/locks/"*)
      if unresolved_recovery_present; then
        echo "ОШИБКА: recovery.state не закрыт — lock не снимаю." >&2
        return 1
      fi
      ;;
  esac
  rm -rf "$lock_dir"
}

proc_starttime() {
  local pid="${1:?}"
  if [ -r "/proc/$pid/stat" ]; then
    awk '{print $22}' "/proc/$pid/stat"
    return 0
  fi
  echo "nostat"
}

remote_executor_alive() {
  local lock_dir="${1:?}"
  local pid saved_start live_start
  [ -f "$lock_dir/executor.pid" ] || return 1
  pid="$(tr -d '\r\n' <"$lock_dir/executor.pid")"
  [ -n "$pid" ] || return 1
  kill -0 "$pid" 2>/dev/null || return 1
  if [ -f "$lock_dir/executor.start" ]; then
    saved_start="$(tr -d '\r\n' <"$lock_dir/executor.start")"
    live_start="$(proc_starttime "$pid")"
    if [ -n "$saved_start" ] && [ "$saved_start" != "nostat" ] \
      && [ "$live_start" != "$saved_start" ]; then
      echo "ОШИБКА: PID reuse executor pid=$pid — считаю процесс чужим" >&2
      return 1
    fi
  fi
  return 0
}

mark_remote_executor() {
  local lock_dir="${1:?}"
  local token="${2:?}"
  printf '%s\n' "$$" >"$lock_dir/executor.pid"
  printf '%s\n' "$token" >"$lock_dir/executor.token"
  printf '%s\n' "$(proc_starttime $$)" >"$lock_dir/executor.start"
}

clear_remote_executor() {
  local lock_dir="${1:?}"
  rm -f "$lock_dir/executor.pid" "$lock_dir/executor.token" "$lock_dir/executor.start"
}

mark_keep_recovery() {
  local lock_dir="${1:?}"
  mkdir -p "$lock_dir"
  printf 'keep=1\nreason=%s\nat=%s\n' "${2:-restore_failed}" "$(date -u +%FT%TZ)" \
    >"$lock_dir/KEEP_RECOVERY"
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
# [m]ongodump trick: pattern must not match pgrep's own argv on older procps.
pgrep_backup_busy() {
  local rc
  if ! command -v pgrep >/dev/null 2>&1; then
    echo "ОШИБКА: pgrep недоступен (fail-closed)." >&2
    return 2
  fi
  set +e
  pgrep -f '[g]itorg-mongo-backup|[g]itorg-backup-offsite|[m]ongodump|[r]clone.*gitorg-backups' \
    >/dev/null 2>&1
  rc=$?
  # Не возвращать set -e до return: return 1 (свободно) при errexit обрывает caller.
  if [ "$rc" -eq 0 ]; then
    return 0 # busy
  fi
  if [ "$rc" -eq 1 ]; then
    return 1 # free
  fi
  echo "ОШИБКА: pgrep exit=$rc (не 0/1) — STOP" >&2
  return 2
}

uploads_oneshot_lock_path() {
  local lock="${UPLOADS_ONESHOT_LOCK:-/var/backups/gitorg-uploads-oneshot/oneshot.lock}"
  if [ "${SAFE_DEPLOY_ADAPTER:-prod}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER:-}" = "lab-remote" ]; then
    lock="${GITORG_ROOT:-/tmp}/locks/uploads-oneshot.lock"
    if [ "$(resolve_deploy_phase 2>/dev/null || echo execute)" != "plan" ]; then
      mkdir -p "$(dirname "$lock")"
      touch "$lock" 2>/dev/null || true
    fi
  fi
  printf '%s' "$lock"
}

# Probe only — PLAN. EXECUTE/PREPARE must hold via hold_uploads_oneshot_lock.
assert_uploads_oneshot_lock_free() {
  local lock
  lock="$(uploads_oneshot_lock_path)"
  if [ -f "${lock}.held" ] || [ "${SIM_UPLOADS_ONESHOT_HELD:-0}" = "1" ]; then
    echo "ОШИБКА: uploads oneshot held (lab marker/SIM)" >&2
    return 1
  fi
  if [ ! -e "$lock" ]; then
    return 0
  fi
  if ! command -v flock >/dev/null 2>&1; then
    if [ "${SAFE_DEPLOY_ADAPTER:-prod}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER:-}" = "lab-remote" ]; then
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

oneshot_holder_pidfile() {
  printf '%s' "$(uploads_oneshot_lock_path).holder.pid"
}

oneshot_holder_meta() {
  printf '%s' "$(uploads_oneshot_lock_path).holder.meta"
}

holder_is_ours() {
  local token="${1:?}"
  local meta pid saved_start live_start cmd
  meta="$(oneshot_holder_meta)"
  [ -f "$meta" ] || return 1
  grep -qx "token=$token" "$meta" || return 1
  pid="$(awk -F= '/^pid=/{print $2}' "$meta" | tr -d '\r')"
  [ -n "$pid" ] || return 1
  if [ "$pid" = "lab" ]; then
    return 0
  fi
  kill -0 "$pid" 2>/dev/null || return 1
  saved_start="$(awk -F= '/^start=/{print $2}' "$meta" | tr -d '\r')"
  live_start="$(proc_starttime "$pid")"
  if [ -n "$saved_start" ] && [ "$saved_start" != "nostat" ] && [ "$live_start" != "$saved_start" ]; then
    echo "ОШИБКА: PID reuse holder pid=$pid — не трогаю" >&2
    return 1
  fi
  if [ -r "/proc/$pid/cmdline" ]; then
    cmd="$(tr '\0' ' ' <"/proc/$pid/cmdline")"
    echo "$cmd" | grep -q 'sleep 86400' || {
      echo "ОШИБКА: holder pid=$pid не наш flock/sleep — не трогаю" >&2
      return 1
    }
  fi
  return 0
}

# Background holder survives SSH command boundaries. Compatible with oneshot flock.
hold_uploads_oneshot_lock() {
  local token="${1:-${DEPLOY_LOCK_TOKEN:-}}"
  local lock pidfile meta
  lock="$(uploads_oneshot_lock_path)"
  pidfile="$(oneshot_holder_pidfile)"
  meta="$(oneshot_holder_meta)"
  [ -n "$token" ] || {
    echo "ОШИБКА: hold oneshot без lock token" >&2
    return 1
  }
  if [ -f "${lock}.held" ] || [ "${SIM_UPLOADS_ONESHOT_HELD:-0}" = "1" ]; then
    echo "ОШИБКА: uploads oneshot held (lab marker/SIM)" >&2
    return 1
  fi
  if holder_is_ours "$token"; then
    echo "    oneshot holder already ours" >&2
    return 0
  fi
  if [ -f "$meta" ]; then
    local ftoken
    ftoken="$(awk -F= '/^token=/{print $2}' "$meta" | tr -d '\r')"
    if [ -n "$ftoken" ] && [ "$ftoken" != "$token" ]; then
      echo "ОШИБКА: oneshot holder принадлежит другому deploy — не снимаю" >&2
      return 1
    fi
  fi
  mkdir -p "$(dirname "$lock")"
  touch "$lock" 2>/dev/null || {
    echo "ОШИБКА: не удалось создать oneshot.lock $lock" >&2
    return 1
  }
  if ! command -v flock >/dev/null 2>&1; then
    if is_lab_adapter; then
      echo "held" >"${lock}.held-by-deploy"
      echo "lab" >"$pidfile"
      printf 'token=%s\npid=lab\nstart=lab\n' "$token" >"$meta"
      return 0
    fi
    echo "ОШИБКА: flock недоступен для oneshot.lock (fail-closed)" >&2
    return 1
  fi
  nohup flock -n "$lock" -c "echo \$\$ >'$pidfile'; exec sleep 86400" \
    >/dev/null 2>&1 &
  disown || true
  local i hp
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    if [ -f "$pidfile" ]; then
      hp="$(tr -d '\r\n' <"$pidfile")"
      if [ -n "$hp" ] && kill -0 "$hp" 2>/dev/null; then
        printf 'token=%s\npid=%s\nstart=%s\n' "$token" "$hp" "$(proc_starttime "$hp")" >"$meta"
        echo "    oneshot flock holder pid=$hp" >&2
        return 0
      fi
    fi
    sleep 0.1
  done
  echo "ОШИБКА: не удалось удержать oneshot flock $lock" >&2
  return 1
}

release_uploads_oneshot_lock() {
  local token="${1:-${DEPLOY_LOCK_TOKEN:-}}"
  local lock pidfile meta pid
  lock="$(uploads_oneshot_lock_path)"
  pidfile="$(oneshot_holder_pidfile)"
  meta="$(oneshot_holder_meta)"
  [ -n "$token" ] || {
    echo "ОШИБКА: release oneshot без token — чужой holder не трогаю" >&2
    return 1
  }
  if [ ! -f "$meta" ] && [ ! -f "${lock}.held-by-deploy" ]; then
    return 0
  fi
  if ! holder_is_ours "$token"; then
    echo "ОШИБКА: oneshot holder не наш (token mismatch/PID reuse) — не снимаю" >&2
    return 1
  fi
  pid="$(awk -F= '/^pid=/{print $2}' "$meta" | tr -d '\r')"
  if [ -n "$pid" ] && [ "$pid" != "lab" ]; then
    kill "$pid" 2>/dev/null || true
  fi
  rm -f "$pidfile" "$meta" "${lock}.held-by-deploy"
}

assert_path_under_root() {
  local root="${1:?}"
  local path="${2:?}"
  local root_abs path_abs
  root_abs="$(cd "$root" 2>/dev/null && pwd)" || {
    echo "ОШИБКА: root не существует: $root" >&2
    return 1
  }
  if [ -e "$path" ]; then
    path_abs="$(cd "$path" 2>/dev/null && pwd || true)"
    if [ -z "$path_abs" ]; then
      path_abs="$(cd "$(dirname "$path")" && pwd)/$(basename "$path")"
    fi
  else
    path_abs="$(cd "$(dirname "$path")" 2>/dev/null && pwd)/$(basename "$path")" || {
      echo "ОШИБКА: путь вне проверки: $path" >&2
      return 1
    }
  fi
  case "$path_abs" in
    "$root_abs"|"$root_abs"/*) return 0 ;;
    *)
      echo "ОШИБКА: отказ удалять/писать вне root ($path_abs не под $root_abs)" >&2
      return 1
      ;;
  esac
}

safe_rm_rf_under() {
  local root="${1:?}"
  local path="${2:?}"
  [ -e "$path" ] || return 0
  assert_path_under_root "$root" "$path" || return 1
  rm -rf "$path"
}

is_lab_adapter() {
  [ "${SAFE_DEPLOY_ADAPTER:-prod}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER:-}" = "lab-remote" ]
}

resolve_deploy_phase() {
  local phase="${DEPLOY_PHASE:-}"
  if [ -z "$phase" ]; then
    if is_production_deploy; then
      phase="plan"
    else
      phase="execute"
    fi
  fi
  case "$phase" in
    plan|prepare|execute) printf '%s' "$phase" ;;
    *)
      echo "ОШИБКА: DEPLOY_PHASE=$phase (нужно plan|prepare|execute)" >&2
      return 1
      ;;
  esac
}

assert_production_no_lab_defaults() {
  if ! is_production_deploy; then
    return 0
  fi
  if [ "${CONTOUR:-}" = "fixture" ]; then
    echo "ОШИБКА: CONTOUR=fixture запрещён в production" >&2
    return 1
  fi
  if [ "${SKIP_SERVER_DEPS:-0}" = "1" ] || [ "${SKIP_SERVER_DEPS_IN_LAB:-0}" = "1" ]; then
    echo "ОШИБКА: SKIP_SERVER_DEPS запрещён в production" >&2
    return 1
  fi
  local sim
  for sim in SIM_API2_DOWN SIM_API1_DOWN SIM_WORKER_DOWN SIM_NGINX_FAIL \
    SIM_FRONTEND_SWITCH_FAIL SIM_BAD_ARTIFACT SIM_NPM_CI_FAIL SIM_MIGRATE_FAIL \
    SIM_ROLLBACK_FAIL SIM_REF_WRITE_FAIL SIM_BACKUP_PROCESS SIM_UPLOADS_ONESHOT_HELD; do
    if [ "${!sim:-0}" = "1" ]; then
      echo "ОШИБКА: $sim запрещён в production" >&2
      return 1
    fi
  done
}

assert_execute_cutover_allowed() {
  local phase
  phase="$(resolve_deploy_phase)" || return 1
  if [ "$phase" != "execute" ]; then
    echo "ОШИБКА: cutover только при DEPLOY_PHASE=execute (сейчас $phase)" >&2
    return 1
  fi
  if is_production_deploy; then
    if [ "${EXECUTE_LIVE:-0}" != "1" ]; then
      echo "ОШИБКА: production cutover требует EXECUTE_LIVE=1" >&2
      return 1
    fi
    if [ "${APPLY_SYSTEMD:-0}" != "1" ]; then
      echo "ОШИБКА: APPLY_SYSTEMD=0 не разрешает production cutover" >&2
      return 1
    fi
  fi
}

# Exact Node 24.24.0 binary. No PATH fallback in production.
resolve_deploy_node_bin() {
  local candidate="${NODE_BIN_TARGET:-}"
  if [ -z "$candidate" ]; then
    if is_lab_adapter; then
      candidate="$(command -v node || true)"
    else
      candidate="/usr/local/lib/nodejs/node-v${NODE_WANT_FULL}-linux-x64/bin/node"
    fi
  fi
  if [ -z "$candidate" ] || [ ! -e "$candidate" ]; then
    echo "ОШИБКА: Node ${NODE_WANT_FULL} не найден ($candidate). PATH fallback запрещён." >&2
    return 1
  fi
  local ve
  ver="$("$candidate" -v 2>/dev/null | tr -d '\r' | sed 's/^v//')"
  if [ "$ver" != "$NODE_WANT_FULL" ]; then
    echo "ОШИБКА: нужен Node $NODE_WANT_FULL, $candidate даёт v${ver:-unknown}" >&2
    return 1
  fi
  printf '%s' "$candidate"
}

assert_node_bin_and_npm() {
  local node_bin="${1:?}"
  local npm_bin="" npm_v dir
  dir="$(dirname "$node_bin")"
  if [ -f "$dir/npm" ]; then
    npm_bin="$dir/npm"
  elif [ -f "$dir/npm.cmd" ]; then
    npm_bin="$dir/npm.cmd"
  fi
  if [ -z "$npm_bin" ]; then
    echo "ОШИБКА: npm ${NPM_WANT_FULL} не найден рядом с $node_bin (PATH fallback запрещён)" >&2
    return 1
  fi
  npm_v="$("$npm_bin" -v | tr -d '\r')"
  if [ "$npm_v" != "$NPM_WANT_FULL" ]; then
    echo "ОШИБКА: нужен npm $NPM_WANT_FULL, сейчас $npm_v" >&2
    return 1
  fi
}

dir_mb() {
  local p="${1:?}"
  if [ ! -e "$p" ]; then
    echo 0
    return 0
  fi
  du -sm "$p" 2>/dev/null | awk '{print $1}'
}

compute_remote_disk_need_mb() {
  local root="${GITORG_ROOT:-/var/www/gitorg}"
  local incoming="${STAGING_IN:-$root/incoming}"
  local reserve="${DISK_RESERVE_MB:-1024}"
  local in_mb nm_mb dist_mb server_mb extra_in=0 extra_nm extra_stage extra_rel extra_fe extra_boot=0
  in_mb="$(dir_mb "$incoming")"
  nm_mb="$(dir_mb "$root/server/node_modules")"
  dist_mb="$(dir_mb "$root/client/dist")"
  server_mb="$(dir_mb "$root/server")"
  [ -n "$in_mb" ] || in_mb=0
  [ -n "$nm_mb" ] || nm_mb=0
  [ -n "$dist_mb" ] || dist_mb=0
  [ -n "$server_mb" ] || server_mb=0
  # Additional peak only: do not re-count already occupied trees.
  if [ "$in_mb" -eq 0 ]; then
    extra_in="${DISK_INCOMING_EST_MB:-400}"
  fi
  extra_nm="$nm_mb"
  extra_stage=$((nm_mb + 200))
  extra_rel=$((nm_mb + dist_mb + 200))
  extra_fe="$dist_mb"
  if [ ! -f "$root/current.ref" ]; then
    extra_boot=$((server_mb + dist_mb))
  fi
  echo $((extra_in + extra_nm + extra_stage + extra_rel + extra_fe + extra_boot + reserve))
}

assert_disk_inodes() {
  local path="${1:?}"
  local need="${2:-10000}"
  local out avail
  if ! out="$(df -Pi "$path" 2>&1)"; then
    echo "ОШИБКА: df inodes failed для $path (fail-closed): $out" >&2
    return 1
  fi
  avail="$(printf '%s\n' "$out" | awk 'NR==2{print $4}')"
  if [ -z "$avail" ] || ! [[ "$avail" =~ ^[0-9]+$ ]]; then
    echo "ОШИБКА: не разобрал df inode output: $out" >&2
    return 1
  fi
  if [ "$avail" -lt "$need" ]; then
    echo "ОШИБКА: мало inode на $path: ${avail} < ${need}" >&2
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
    # Lab: fixture flag / SIM only. Real pgrep is production-side (no shared flock for Mongo).
    if [ -f "$root/locks/backup-running.flag" ] || [ "${SIM_BACKUP_PROCESS:-0}" = "1" ]; then
      echo "ОШИБКА: lab fixture — backup process/flag active" >&2
      return 1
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
  return 0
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
  local line sum path got n=0
  local seen_dist=0 seen_code=0 seen_bundle=0 seen_sha=0
  [ -f "$manifest" ] || {
    echo "ОШИБКА: нет manifest $manifest" >&2
    return 1
  }
  if [ ! -s "$manifest" ]; then
    echo "ОШИБКА: пустой MANIFEST.sha256" >&2
    return 1
  fi
  while IFS= read -r line || [ -n "$line" ]; do
    [ -z "$line" ] && continue
    sum="${line%% *}"
    path="${line#*  }"
    path="${path# }"
    if [ -z "$sum" ] || [ -z "$path" ] || [ "$sum" = "$line" ]; then
      echo "ОШИБКА: битая строка manifest: $line" >&2
      return 1
    fi
    if [ ! -f "$root/$path" ]; then
      echo "ОШИБКА: manifest path missing: $root/$path" >&2
      return 1
    fi
    got="$(sha256_file "$root/$path")" || return 1
    if [ "$got" != "$sum" ]; then
      echo "ОШИБКА: manifest mismatch $path got=$got expect=$sum" >&2
      return 1
    fi
    n=$((n + 1))
    case "$path" in
      dist.tgz) seen_dist=1 ;;
      code.tar) seen_code=1 ;;
      bundle.git) seen_bundle=1 ;;
      APPROVED_SHA) seen_sha=1 ;;
    esac
  done <"$manifest"
  if [ "$n" -lt 4 ] || [ "$seen_dist$seen_code$seen_bundle$seen_sha" != "1111" ]; then
    echo "ОШИБКА: MANIFEST.sha256 неполный (нужны dist.tgz code.tar bundle.git APPROVED_SHA)" >&2
    return 1
  fi
}

verify_git_bundle() {
  local bundle="${1:?}"
  local tmp
  tmp="$(mktemp -d)"
  if ! git init -q "$tmp"; then
    echo "ОШИБКА: не удалось создать temp git для bundle verify" >&2
    rm -rf "$tmp"
    return 1
  fi
  if ! git -C "$tmp" bundle verify "$bundle"; then
    echo "ОШИБКА: git bundle verify failed" >&2
    rm -rf "$tmp"
    return 1
  fi
  rm -rf "$tmp"
}

# Incoming code.tar must match git archive of APPROVED_SHA from delivered bundle.
verify_code_matches_approved_bundle() {
  local incoming="${1:?}"
  local bundle="$incoming/bundle.git"
  local tmp heads
  verify_git_bundle "$bundle" || return 1
  heads="$(git bundle list-heads "$bundle")" || {
    echo "ОШИБКА: git bundle list-heads failed" >&2
    return 1
  }
  echo "$heads" | awk '{print $1}' | grep -qx "$APPROVED_SHA" || {
    echo "ОШИБКА: bundle heads не содержат APPROVED_SHA=$APPROVED_SHA" >&2
    echo "$heads" >&2
    return 1
  }
  tmp="$(mktemp -d)"
  if ! git clone --bare --quiet "$bundle" "$tmp/repo.git"; then
    echo "ОШИБКА: не удалось clone bundle для проверки SHA" >&2
    rm -rf "$tmp"
    return 1
  fi
  mkdir -p "$tmp/from-tar" "$tmp/from-bundle"
  tar -xf "$incoming/code.tar" -C "$tmp/from-tar"
  if ! git -C "$tmp/repo.git" archive --format=tar "$APPROVED_SHA" | tar -xf - -C "$tmp/from-bundle"; then
    echo "ОШИБКА: git archive $APPROVED_SHA из bundle failed" >&2
    rm -rf "$tmp"
    return 1
  fi
  if ! diff -rq "$tmp/from-tar" "$tmp/from-bundle" >/dev/null; then
    echo "ОШИБКА: code.tar не совпадает с approved commit $APPROVED_SHA" >&2
    diff -rq "$tmp/from-tar" "$tmp/from-bundle" >&2 || true
    rm -rf "$tmp"
    return 1
  fi
  rm -rf "$tmp"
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

# Last non-empty line is the lock token. Never strip newlines before tail
# (stdout may contain diagnostics).
parse_lock_token_from_file() {
  local f="${1:?}"
  local line
  line="$(grep -E '^[0-9]+-[0-9]+-[0-9]+$' "$f" | tail -1 | tr -d '\r')"
  if [ -z "$line" ]; then
    line="$(awk 'NF{last=$0} END{print last}' "$f" | tr -d '\r')"
  fi
  printf '%s' "$line"
}
