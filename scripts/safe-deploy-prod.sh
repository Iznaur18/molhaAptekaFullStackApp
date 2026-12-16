#!/usr/bin/env bash
# B2.7C.1 — real safe deploy entrypoint.
#
# Local (lab):
#   GITORG_DEPLOY_MODE=lab SAFE_DEPLOY_ADAPTER=lab \
#   GITORG_ROOT=/tmp/gitorg-root APPROVED_SHA=<sha> \
#   bash scripts/safe-deploy-prod.sh
#
# Production (NOT run in B2.7C.1 without permission):
#   GITORG_DEPLOY_MODE=production APPROVED_SHA=<sha> bash scripts/safe-deploy-prod.sh
#
# Never npm ci in the user's dirty working monorepo — always isolated-build.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required (exact deploy SHA)}"
DEPLOY_REF="${DEPLOY_REF:-$APPROVED_SHA}"
LOCAL_SHA="$APPROVED_SHA"
GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE:-production}"
SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER:-prod}"
ALLOW_PUSH_MAIN="${ALLOW_PUSH_MAIN:-0}"
API2_REQUIRED="${API2_REQUIRED:-1}"
NODE_BIN="${NODE_BIN:-$(command -v node)}"
GITORG_ROOT="${GITORG_ROOT:-/var/www/gitorg}"
SERVER="${SERVER:-root@135.106.146.218}"
BUILD_ROOT="${BUILD_ROOT:-${TMPDIR:-/tmp}/gitorg-isolated-$APPROVED_SHA}"
LOCAL_LOCK="${LOCAL_LOCK_DIR:-${TMPDIR:-/tmp}/gitorg-local-deploy.lock}"
REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR:-$GITORG_ROOT/locks/deploy.lock}"
# Capacity: need room for one staging release (~1500MB) without doubling live permanently.
DISK_NEED_MB_LOCAL="${DISK_NEED_MB_LOCAL:-3072}"
DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-3072}"

export GITORG_DEPLOY_MODE SAFE_DEPLOY_ADAPTER GITORG_ROOT APPROVED_SHA LOCAL_SHA DEPLOY_REF API2_REQUIRED

LOCAL_TOKEN=""
REMOTE_TOKEN=""
cleanup() {
  local rc=$?
  if [ -n "${LOCAL_TOKEN:-}" ]; then
    release_deploy_lock "$LOCAL_LOCK" "$LOCAL_TOKEN" || true
  fi
  if [ -n "${REMOTE_TOKEN:-}" ] && [ "$SAFE_DEPLOY_ADAPTER" = "lab" ]; then
    release_deploy_lock "$REMOTE_LOCK_DIR" "$REMOTE_TOKEN" || true
  fi
  # production remote lock released in remote script with token
  exit "$rc"
}
trap cleanup EXIT INT TERM

echo "==> [0] fail-closed preflight"
assert_no_skip_local_npm_ci_prod
assert_api2_required_prod
assert_outside_backup_window
assert_node_npm_exact
assert_disk_space_mb "${TMPDIR:-/tmp}" "$DISK_NEED_MB_LOCAL"
if is_production_deploy; then
  assert_clean_git_for_deploy
fi

# Local lock (coordinates builders on PC). Remote lock acquired separately.
LOCAL_TOKEN="$(acquire_deploy_lock "$LOCAL_LOCK")" || exit 1

if [ "$SAFE_DEPLOY_ADAPTER" = "lab" ]; then
  assert_no_backup_processes
  assert_disk_space_mb "$GITORG_ROOT" 100 || assert_disk_space_mb "${TMPDIR:-/tmp}" 100
  safe_release_init_root "$GITORG_ROOT"
  REMOTE_TOKEN="$(acquire_deploy_lock "$REMOTE_LOCK_DIR")" || exit 1
else
  # Remote preflight + lock via SSH (server-side checks).
  REMOTE_TOKEN="$(
    ssh "$SERVER" "GITORG_ROOT='$GITORG_ROOT' REMOTE_LOCK_DIR='$REMOTE_LOCK_DIR' DEPLOY_ESTIMATED_MINUTES='$DEPLOY_ESTIMATED_MINUTES' bash -s" <<'EOS'
set -euo pipefail
# minimal remote guards inline (full script preferred when shipped)
hm=$(date -u +%H%M)
# window+duration rough: block 0245-0430 and 0200-0245 if estimate 45m
if [ "$hm" -ge 0200 ] && [ "$hm" -le 0430 ]; then
  echo "ОШИБКА: remote backup window/intersection" >&2; exit 1
fi
if ! command -v pgrep >/dev/null; then echo "ОШИБКА: no pgrep" >&2; exit 1; fi
if pgrep -f 'gitorg-mongo-backup|gitorg-backup-offsite|mongodump|rclone.*gitorg-backups' >/dev/null; then
  echo "ОШИБКА: backup process" >&2; exit 1
fi
for f in /var/lock/gitorg-backup.lock /var/lock/gitorg-mongo-backup.oneshot.lock \
  "$GITORG_ROOT/locks/oneshot.lock"; do
  [ -e "$f" ] && { echo "ОШИБКА: lock $f" >&2; exit 1; }
done
df -Pm "$GITORG_ROOT" >/dev/null
mkdir -p "$(dirname "$REMOTE_LOCK_DIR")"
if ! mkdir "$REMOTE_LOCK_DIR" 2>/dev/null; then
  echo "ОШИБКА: remote deploy lock busy" >&2
  cat "$REMOTE_LOCK_DIR/owner" 2>/dev/null || true
  exit 1
fi
token="$(date +%s)-$$-$RANDOM"
echo "token=$token" >"$REMOTE_LOCK_DIR/owner"
echo "$token" >"$REMOTE_LOCK_DIR/token"
echo "$token"
EOS
  )" || exit 1
fi

echo "==> [1] push policy"
if [ "$ALLOW_PUSH_MAIN" = "1" ]; then
  if [ "$(gitorg_deploy_mode)" = "production" ]; then
    git -C "$REPO_ROOT" push origin "$DEPLOY_REF:main"
  else
    echo "LAB: skip push even if ALLOW_PUSH_MAIN=1 unless explicitly forced"
  fi
else
  echo "    ALLOW_PUSH_MAIN=0 — push пропущен"
fi

echo "==> [2] isolated-build (clean dir, exact SHA)"
# IMPORTANT: does not npm ci in REPO_ROOT
APPROVED_SHA="$APPROVED_SHA" BUILD_ROOT="$BUILD_ROOT" CONTOUR="${CONTOUR:-full}" \
  SOURCE_GIT="$REPO_ROOT" \
  bash "$REPO_ROOT/scripts/isolated-build.sh"
if [ ! -d "$BUILD_ROOT" ]; then
  echo "ОШИБКА: isolated-build не создал $BUILD_ROOT" >&2
  exit 1
fi
test -f "$BUILD_ROOT/artifacts/dist.tgz"
test -f "$BUILD_ROOT/artifacts/dist.tgz.sha256"
test -f "$BUILD_ROOT/ARTIFACT.sha256"
verify_sha256_file "$BUILD_ROOT/artifacts/dist.tgz" "$BUILD_ROOT/artifacts/dist.tgz.sha256"
verify_manifest "$BUILD_ROOT" "$BUILD_ROOT/ARTIFACT.sha256"

if [ "${SIM_BAD_ARTIFACT:-0}" = "1" ]; then
  echo "deadbeef" >"$BUILD_ROOT/artifacts/dist.tgz.sha256"
fi
verify_sha256_file "$BUILD_ROOT/artifacts/dist.tgz" "$BUILD_ROOT/artifacts/dist.tgz.sha256"

echo "==> [3] prepare release tree (NOT live)"
# For lab: prepare deps already done in isolated full contour; stage into GITORG_ROOT
APP_SRC="$BUILD_ROOT"
MIG_REPORT="$BUILD_ROOT/migration-assessment.txt"
safe_deploy_assess_migrations "$APP_SRC" "$MIG_REPORT"

if [ "${SIM_NPM_CI_FAIL:-0}" = "1" ]; then
  safe_deploy_prepare_server_deps "$APP_SRC" || exit 1
fi

if [ "${SKIP_SERVER_DEPS_IN_LAB:-0}" != "1" ] && [ "$SAFE_DEPLOY_ADAPTER" != "lab" ]; then
  : # remote will npm ci in staging
fi

# Lab path: optional re-run migrate simulate
if [ "$SAFE_DEPLOY_ADAPTER" = "lab" ]; then
  if [ "${SIM_MIGRATE_FAIL:-0}" = "1" ]; then
    safe_deploy_run_migrations "$APP_SRC" || exit 1
  else
    safe_deploy_run_migrations "$APP_SRC" || exit 1
  fi
fi

NODE_BIN_RESOLVED="$(command -v node)"
REL_PATH="$(
  safe_release_stage \
    "$GITORG_ROOT" \
    "$APPROVED_SHA" \
    "$APP_SRC" \
    "$BUILD_ROOT/artifacts/dist.tgz" \
    "$BUILD_ROOT/artifacts/dist.tgz.sha256" \
    "$NODE_BIN_RESOLVED" \
    "$BUILD_ROOT/ARTIFACT.sha256"
)"
echo "    staged $REL_PATH"

echo "==> [4] switch + rolling backend (frontend only after backend OK)"
# Snapshot previous identity for failure assertions
PREV_BEFORE="$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || echo none)"

if ! safe_deploy_switch_release "$GITORG_ROOT" "$APPROVED_SHA" "$NODE_BIN_RESOLVED"; then
  echo "ОШИБКА: switch/rolling failed — пытаюсь rollback на previous" >&2
  if safe_release_get_ref "$GITORG_ROOT" previous >/dev/null 2>&1; then
    SIM_API2_DOWN=0 SIM_API1_DOWN=0 SIM_WORKER_DOWN=0 SIM_NGINX_FAIL=0 \
      SIM_FRONTEND_SWITCH_FAIL=0 \
      safe_deploy_rollback_release "$GITORG_ROOT" "$NODE_BIN_RESOLVED" || true
  fi
  echo "DEPLOY_FAIL current=$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || true) prev_before=$PREV_BEFORE"
  exit 1
fi

echo "==> [5] post checks"
CUR="$(safe_release_current_sha "$GITORG_ROOT")"
if [ "$CUR" != "$APPROVED_SHA" ]; then
  echo "ОШИБКА: current sha=$CUR want=$APPROVED_SHA" >&2
  exit 1
fi

echo "SAFE_DEPLOY_OK sha=$APPROVED_SHA current=$(safe_release_get_ref "$GITORG_ROOT" current) previous=$(safe_release_get_ref "$GITORG_ROOT" previous 2>/dev/null || true)"
