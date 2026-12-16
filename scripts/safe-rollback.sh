#!/usr/bin/env bash
# B2.7C.1 — rollback to previous versioned release.
# No npm ci, no git checkout --force, no deletion of foreign locks.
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

export GITORG_DEPLOY_MODE SAFE_DEPLOY_ADAPTER GITORG_ROOT API2_REQUIRED

LOCAL_TOKEN=""
REMOTE_TOKEN=""
cleanup() {
  local rc=$?
  [ -n "${LOCAL_TOKEN:-}" ] && release_deploy_lock "$LOCAL_LOCK" "$LOCAL_TOKEN" || true
  [ -n "${REMOTE_TOKEN:-}" ] && release_deploy_lock "$REMOTE_LOCK_DIR" "$REMOTE_TOKEN" || true
  exit "$rc"
}
trap cleanup EXIT INT TERM

assert_api2_required_prod
assert_outside_backup_window
assert_node_npm_exact

LOCAL_TOKEN="$(acquire_deploy_lock "$LOCAL_LOCK")" || exit 1
REMOTE_TOKEN="$(acquire_deploy_lock "$REMOTE_LOCK_DIR")" || exit 1

echo "==> rollback previous <- current"
BEFORE="$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || true)"
safe_deploy_rollback_release "$GITORG_ROOT" "$(command -v node)" || exit 1
AFTER="$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || true)"
echo "SAFE_ROLLBACK_OK before=$BEFORE after=$AFTER"
