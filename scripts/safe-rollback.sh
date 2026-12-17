#!/usr/bin/env bash
# B2.7C.2 — rollback via remote executor (previous release runtime).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE:-production}"
SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER:-prod}"
GITORG_ROOT="${GITORG_ROOT:-/var/www/gitorg}"
REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR:-$GITORG_ROOT/locks/deploy.lock}"
LOCAL_LOCK="${LOCAL_LOCK_DIR:-${TMPDIR:-/tmp}/gitorg-local-deploy.lock}"
API2_REQUIRED="${API2_REQUIRED:-1}"
SERVER="${SERVER:-root@135.106.146.218}"
DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-3072}"

export GITORG_DEPLOY_MODE SAFE_DEPLOY_ADAPTER GITORG_ROOT API2_REQUIRED DISK_NEED_MB_REMOTE

LOCAL_TOKEN=""
REMOTE_TOKEN=""

invoke_remote() {
  local cmd="$1"
  export DEPLOY_LOCK_TOKEN="${REMOTE_TOKEN:-}"
  export REMOTE_SCRIPTS_ROOT="${REPO_ROOT}"
  export REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR}"
  export GITORG_ROOT="${GITORG_ROOT}"
  export SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER}"
  export GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE}"
  export API2_REQUIRED="${API2_REQUIRED:-1}"
  export SIM_ROLLBACK_FAIL="${SIM_ROLLBACK_FAIL:-}"
  export DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-3072}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" "$cmd"
      ;;
    *)
      ssh "$SERVER" \
        "export GITORG_ROOT='$GITORG_ROOT' REMOTE_LOCK_DIR='$REMOTE_LOCK_DIR' \
         DEPLOY_LOCK_TOKEN='${REMOTE_TOKEN:-}' SAFE_DEPLOY_ADAPTER=prod \
         GITORG_DEPLOY_MODE=production API2_REQUIRED='$API2_REQUIRED' \
         REMOTE_SCRIPTS_ROOT='$GITORG_ROOT' SIM_ROLLBACK_FAIL='${SIM_ROLLBACK_FAIL:-0}' \
         DISK_NEED_MB_REMOTE='${DISK_NEED_MB_REMOTE:-3072}'; \
         bash '$GITORG_ROOT/scripts/safe-deploy-remote.sh' '$cmd'"
      ;;
  esac
}

cleanup() {
  local rc=$?
  if [ "${BASH_SUBSHELL:-0}" -ne 0 ]; then
    exit "$rc"
  fi
  [ -n "${LOCAL_TOKEN:-}" ] && release_deploy_lock "$LOCAL_LOCK" "$LOCAL_TOKEN" || true
  if [ -n "${REMOTE_TOKEN:-}" ]; then
    invoke_remote release-lock || true
  fi
  exit "$rc"
}
trap cleanup EXIT INT TERM

if [ "$SAFE_DEPLOY_ADAPTER" = "lab" ] || [ "$SAFE_DEPLOY_ADAPTER" = "lab-remote" ]; then
  DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-100}"
  export DISK_NEED_MB_REMOTE
fi

assert_api2_required_prod
assert_outside_backup_window
assert_node_npm_exact

LOCAL_TOKEN="$(acquire_deploy_lock "$LOCAL_LOCK")" || exit 1

_acq_out="$(mktemp)"
_acq_err="$(mktemp)"
set +e
invoke_remote acquire >"$_acq_out" 2>"$_acq_err"
_acq_rc=$?
set -e
if [ "$_acq_rc" -ne 0 ]; then
  cat "$_acq_err" >&2 || true
  rm -f "$_acq_out" "$_acq_err"
  exit "$_acq_rc"
fi
REMOTE_TOKEN="$(tr -d '\r\n' <"$_acq_out" | tail -1)"
rm -f "$_acq_out" "$_acq_err"
[ -n "$REMOTE_TOKEN" ] || {
  echo "ОШИБКА: пустой remote lock token" >&2
  exit 1
}

echo "==> remote rollback"
BEFORE="$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || true)"
invoke_remote rollback
AFTER="$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || true)"
echo "SAFE_ROLLBACK_OK before=$BEFORE after=$AFTER"
