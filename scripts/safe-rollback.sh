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

export GITORG_DEPLOY_MODE SAFE_DEPLOY_ADAPTER GITORG_ROOT API2_REQUIRED

LOCAL_TOKEN=""
REMOTE_TOKEN=""

invoke_remote() {
  local cmd="$1"
  export DEPLOY_LOCK_TOKEN="${REMOTE_TOKEN:-}" REMOTE_SCRIPTS_ROOT="$REPO_ROOT"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" "$cmd"
      ;;
    *)
      ssh "$SERVER" \
        "export GITORG_ROOT='$GITORG_ROOT' REMOTE_LOCK_DIR='$REMOTE_LOCK_DIR' \
         DEPLOY_LOCK_TOKEN='${REMOTE_TOKEN:-}' SAFE_DEPLOY_ADAPTER=prod \
         GITORG_DEPLOY_MODE=production API2_REQUIRED='$API2_REQUIRED' \
         REMOTE_SCRIPTS_ROOT='$GITORG_ROOT' SIM_ROLLBACK_FAIL='${SIM_ROLLBACK_FAIL:-0}'; \
         bash '$GITORG_ROOT/scripts/safe-deploy-remote.sh' '$cmd'"
      ;;
  esac
}

cleanup() {
  local rc=$?
  [ -n "${LOCAL_TOKEN:-}" ] && release_deploy_lock "$LOCAL_LOCK" "$LOCAL_TOKEN" || true
  if [ -n "${REMOTE_TOKEN:-}" ]; then
    invoke_remote release-lock || true
  fi
  exit "$rc"
}
trap cleanup EXIT INT TERM

assert_api2_required_prod
assert_outside_backup_window
assert_node_npm_exact

LOCAL_TOKEN="$(acquire_deploy_lock "$LOCAL_LOCK")" || exit 1
REMOTE_TOKEN="$(invoke_remote acquire | tr -d '\r\n' | tail -1)" || exit 1

echo "==> remote rollback"
BEFORE="$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || true)"
invoke_remote rollback
AFTER="$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || true)"
echo "SAFE_ROLLBACK_OK before=$BEFORE after=$AFTER"
