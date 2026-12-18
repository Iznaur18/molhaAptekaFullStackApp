#!/usr/bin/env bash
# B2.7C.3.1 — operator rollback via remote executor with production gates.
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
DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-}"
APPLY_SYSTEMD="${APPLY_SYSTEMD:-0}"
EXECUTE_LIVE="${EXECUTE_LIVE:-0}"
DEPLOY_PHASE="${DEPLOY_PHASE:-execute}"
APPROVED_SHA="${APPROVED_SHA:-rollback}"
REMOTE_SCRIPTS_ROOT="${REMOTE_SCRIPTS_ROOT:-}"

export GITORG_DEPLOY_MODE SAFE_DEPLOY_ADAPTER GITORG_ROOT API2_REQUIRED
export APPLY_SYSTEMD EXECUTE_LIVE DEPLOY_PHASE

LOCAL_TOKEN=""
REMOTE_TOKEN=""

ship_remote_scripts() {
  if [ "$SAFE_DEPLOY_ADAPTER" != "prod" ]; then
    REMOTE_SCRIPTS_ROOT="$REPO_ROOT"
    export REMOTE_SCRIPTS_ROOT
    return 0
  fi
  REMOTE_SCRIPTS_ROOT="$(ssh "$SERVER" "mktemp -d /tmp/gitorg-safe-rollback.XXXXXX")"
  REMOTE_SCRIPTS_ROOT="$(printf '%s' "$REMOTE_SCRIPTS_ROOT" | tr -d '\r\n')"
  export REMOTE_SCRIPTS_ROOT
  ssh "$SERVER" "chmod 700 '$REMOTE_SCRIPTS_ROOT'"
  local sha
  sha="$(git -C "$REPO_ROOT" rev-parse HEAD)"
  git -C "$REPO_ROOT" archive --format=tar "$sha" scripts \
    | ssh "$SERVER" "tar -xf - -C '$REMOTE_SCRIPTS_ROOT'"
}

invoke_remote() {
  local cmd="$1"
  export DEPLOY_LOCK_TOKEN="${REMOTE_TOKEN:-}"
  export REMOTE_SCRIPTS_ROOT="${REMOTE_SCRIPTS_ROOT}"
  export REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR}"
  export GITORG_ROOT="${GITORG_ROOT}"
  export SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER}"
  export GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE}"
  export API2_REQUIRED="${API2_REQUIRED:-1}"
  export SIM_ROLLBACK_FAIL="${SIM_ROLLBACK_FAIL:-}"
  export DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-}"
  export APPLY_SYSTEMD="${APPLY_SYSTEMD:-0}"
  export EXECUTE_LIVE="${EXECUTE_LIVE:-0}"
  export DEPLOY_PHASE="${DEPLOY_PHASE:-execute}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" "$cmd"
      ;;
    *)
      ssh "$SERVER" \
        "export GITORG_ROOT='$GITORG_ROOT' REMOTE_LOCK_DIR='$REMOTE_LOCK_DIR' \
         DEPLOY_LOCK_TOKEN='${REMOTE_TOKEN:-}' SAFE_DEPLOY_ADAPTER=prod \
         GITORG_DEPLOY_MODE=production API2_REQUIRED='$API2_REQUIRED' \
         REMOTE_SCRIPTS_ROOT='$REMOTE_SCRIPTS_ROOT' \
         APPLY_SYSTEMD='$APPLY_SYSTEMD' EXECUTE_LIVE='$EXECUTE_LIVE' \
         DEPLOY_PHASE='$DEPLOY_PHASE' \
         NODE_BIN_TARGET='${NODE_BIN_TARGET:-}' \
         CANONICAL_UPLOADS='${CANONICAL_UPLOADS:-}' \
         CANONICAL_ENV='${CANONICAL_ENV:-}'; \
         bash '$REMOTE_SCRIPTS_ROOT/scripts/safe-deploy-remote.sh' '$cmd'"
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

if is_lab_adapter; then
  DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-100}"
  export DISK_NEED_MB_REMOTE
fi

assert_api2_required_prod
assert_outside_backup_window
assert_node_npm_exact
if is_production_deploy; then
  assert_execute_cutover_allowed
fi

ship_remote_scripts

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
REMOTE_TOKEN="$(parse_lock_token_from_file "$_acq_out")"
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
