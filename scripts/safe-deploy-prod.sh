#!/usr/bin/env bash
# B2.7C.2 — LOCAL ORCHESTRATOR only.
# - isolated-build / pack / deliver
# - invoke server executor (SSH or lab-remote bash)
# Never runs systemctl/nginx against /var/www/gitorg on Windows.
# Never stages/switches releases in the orchestrator process for production.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required}"
DEPLOY_REF="${DEPLOY_REF:-$APPROVED_SHA}"
LOCAL_SHA="$APPROVED_SHA"
GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE:-production}"
SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER:-prod}"
ALLOW_PUSH_MAIN="${ALLOW_PUSH_MAIN:-0}"
API2_REQUIRED="${API2_REQUIRED:-1}"
GITORG_ROOT="${GITORG_ROOT:-/var/www/gitorg}"
SERVER="${SERVER:-root@135.106.146.218}"
BUILD_ROOT="${BUILD_ROOT:-${TMPDIR:-/tmp}/gitorg-isolated-$APPROVED_SHA}"
LOCAL_LOCK="${LOCAL_LOCK_DIR:-${TMPDIR:-/tmp}/gitorg-local-deploy.lock}"
REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR:-$GITORG_ROOT/locks/deploy.lock}"
DISK_NEED_MB_LOCAL="${DISK_NEED_MB_LOCAL:-3072}"
CONTOUR="${CONTOUR:-fixture}"
MIGRATIONS_BACKWARD_COMPATIBLE="${MIGRATIONS_BACKWARD_COMPATIBLE:-0}"
NODE_BIN_TARGET="${NODE_BIN_TARGET:-}"

export GITORG_DEPLOY_MODE SAFE_DEPLOY_ADAPTER GITORG_ROOT APPROVED_SHA LOCAL_SHA \
  DEPLOY_REF API2_REQUIRED MIGRATIONS_BACKWARD_COMPATIBLE

if [ "${LEGACY_DEPLOY:-0}" = "1" ]; then
  echo "ОШИБКА: LEGACY_DEPLOY=1 запрещён (B2.7C.2). Используйте safe-deploy-prod.sh." >&2
  exit 1
fi

# Block accidental prod ops on Windows
if is_production_deploy && [ "$(uname -s 2>/dev/null || echo)" != "Linux" ]; then
  if [ "$SAFE_DEPLOY_ADAPTER" = "prod" ]; then
    echo "ОШИБКА: production adapter на Windows — только orchestrator+SSH, adapter=prod требует remote executor." >&2
    # Still OK: we only SSH. But refuse local systemctl paths.
  fi
fi

LOCAL_TOKEN=""
REMOTE_TOKEN=""
cleanup() {
  local rc=$?
  if [ -n "${LOCAL_TOKEN:-}" ]; then
    release_deploy_lock "$LOCAL_LOCK" "$LOCAL_TOKEN" || true
  fi
  # Remote lock released explicitly after remote cmd (or on failure via release-lock)
  if [ -n "${REMOTE_TOKEN:-}" ] && [ "$rc" -ne 0 ]; then
    invoke_remote release-lock || true
  elif [ -n "${REMOTE_TOKEN:-}" ] && [ "$rc" -eq 0 ]; then
    invoke_remote release-lock || true
  fi
  exit "$rc"
}
trap cleanup EXIT INT TERM

invoke_remote() {
  local cmd="$1"
  shift || true
  export DEPLOY_LOCK_TOKEN="${REMOTE_TOKEN:-}"
  export REMOTE_LOCK_DIR APPROVED_SHA GITORG_ROOT STAGING_IN \
    MIGRATIONS_BACKWARD_COMPATIBLE NODE_BIN_TARGET APPLY_SYSTEMD \
    SAFE_DEPLOY_ADAPTER GITORG_DEPLOY_MODE API2_REQUIRED \
    SIM_API2_DOWN SIM_API1_DOWN SIM_WORKER_DOWN SIM_NGINX_FAIL \
    SIM_FRONTEND_SWITCH_FAIL SIM_NPM_CI_FAIL SIM_MIGRATE_FAIL \
    SIM_ROLLBACK_FAIL SIM_REF_WRITE_FAIL SKIP_SERVER_DEPS \
    DISK_NEED_MB_REMOTE REMOTE_SCRIPTS_ROOT
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      REMOTE_SCRIPTS_ROOT="$REPO_ROOT"
      STAGING_IN="${STAGING_IN:-$GITORG_ROOT/incoming}"
      DEPLOY_LOCK_TOKEN="${REMOTE_TOKEN:-}" \
        bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" "$cmd" "$@"
      ;;
    *)
      # Ship scripts once per session if needed; invoke over SSH
      ssh "$SERVER" \
        "export GITORG_ROOT='$GITORG_ROOT' REMOTE_LOCK_DIR='$REMOTE_LOCK_DIR' \
         APPROVED_SHA='$APPROVED_SHA' DEPLOY_LOCK_TOKEN='${REMOTE_TOKEN:-}' \
         STAGING_IN='${STAGING_IN:-$GITORG_ROOT/incoming}' \
         MIGRATIONS_BACKWARD_COMPATIBLE='$MIGRATIONS_BACKWARD_COMPATIBLE' \
         NODE_BIN_TARGET='${NODE_BIN_TARGET:-}' APPLY_SYSTEMD='${APPLY_SYSTEMD:-0}' \
         SAFE_DEPLOY_ADAPTER=prod GITORG_DEPLOY_MODE=production API2_REQUIRED='$API2_REQUIRED' \
         REMOTE_SCRIPTS_ROOT='$GITORG_ROOT' \
         DEPLOY_ESTIMATED_MINUTES='${DEPLOY_ESTIMATED_MINUTES:-45}'; \
         bash '$GITORG_ROOT/scripts/safe-deploy-remote.sh' '$cmd'" "$@"
      ;;
  esac
}

deliver_artifacts() {
  local incoming="$1"
  mkdir -p "$incoming"
  # Client dist from isolated-build
  cp "$BUILD_ROOT/artifacts/dist.tgz" "$incoming/dist.tgz"
  cp "$BUILD_ROOT/artifacts/dist.tgz.sha256" "$incoming/dist.tgz.sha256"
  # Code tarball (no node_modules) from exact SHA
  local code_tar="$incoming/code.tar"
  git -C "$REPO_ROOT" archive --format=tar "$APPROVED_SHA" >"$code_tar"
  sha256_file "$code_tar" >"$incoming/code.tar.sha256"
  # Git bundle for VPS without GitHub.
  local bundle="$incoming/bundle.git"
  local head
  head="$(git -C "$REPO_ROOT" rev-parse HEAD)"
  if [ "$head" = "$APPROVED_SHA" ]; then
    git -C "$REPO_ROOT" bundle create "$bundle" HEAD
  else
    # Exact SHA via lightweight tag (no identity required)
    local tag="gitorg-deploy-bundle-$$"
    git -C "$REPO_ROOT" tag -f "$tag" "$APPROVED_SHA"
    git -C "$REPO_ROOT" bundle create "$bundle" "$tag"
    git -C "$REPO_ROOT" tag -d "$tag" >/dev/null 2>&1 || true
  fi
  cp "$BUILD_ROOT/ARTIFACT.sha256" "$incoming/MANIFEST.sha256" 2>/dev/null || true
  # Receiver verify markers
  verify_sha256_file "$incoming/dist.tgz" "$incoming/dist.tgz.sha256"
  verify_sha256_file "$incoming/code.tar" "$incoming/code.tar.sha256"
  git bundle verify "$bundle" >/dev/null

  if [ "$SAFE_DEPLOY_ADAPTER" = "prod" ]; then
    scp -r "$incoming" "$SERVER:${STAGING_IN:-$GITORG_ROOT/incoming}/"
  fi
  # lab|lab-remote: incoming already under GITORG_ROOT
}

echo "==> [0] orchestrator preflight"
assert_no_skip_local_npm_ci_prod
assert_api2_required_prod
assert_outside_backup_window
assert_node_npm_exact
assert_disk_space_mb "${TMPDIR:-/tmp}" "$DISK_NEED_MB_LOCAL"
if is_production_deploy; then
  assert_clean_git_for_deploy
fi

LOCAL_TOKEN="$(acquire_deploy_lock "$LOCAL_LOCK")" || exit 1

echo "==> [1] push policy"
if [ "$ALLOW_PUSH_MAIN" = "1" ] && is_production_deploy; then
  git -C "$REPO_ROOT" push origin "$DEPLOY_REF:main"
else
  echo "    ALLOW_PUSH_MAIN=0 / non-prod — push пропущен"
fi

echo "==> [2] isolated-build (clean dir)"
APPROVED_SHA="$APPROVED_SHA" BUILD_ROOT="$BUILD_ROOT" CONTOUR="$CONTOUR" \
  SOURCE_GIT="$REPO_ROOT" bash "$REPO_ROOT/scripts/isolated-build.sh"
test -f "$BUILD_ROOT/artifacts/dist.tgz"
verify_sha256_file "$BUILD_ROOT/artifacts/dist.tgz" "$BUILD_ROOT/artifacts/dist.tgz.sha256"

if [ "${SIM_BAD_ARTIFACT:-0}" = "1" ]; then
  echo "deadbeef" >"$BUILD_ROOT/artifacts/dist.tgz.sha256"
  verify_sha256_file "$BUILD_ROOT/artifacts/dist.tgz" "$BUILD_ROOT/artifacts/dist.tgz.sha256"
fi

echo "==> [3] acquire remote lock + server preflight"
case "$SAFE_DEPLOY_ADAPTER" in
  lab|lab-remote)
    safe_release_init_root "$GITORG_ROOT"
    assert_no_backup_processes
    assert_uploads_oneshot_lock_free
    assert_disk_space_mb "$GITORG_ROOT" 50 || assert_disk_space_mb "${TMPDIR:-/tmp}" 50
    REMOTE_TOKEN="$(invoke_remote acquire)" || exit 1
    ;;
  *)
    REMOTE_TOKEN="$(invoke_remote acquire)" || exit 1
    ;;
esac
REMOTE_TOKEN="$(printf '%s' "$REMOTE_TOKEN" | tr -d '\r\n' | tail -1)"

echo "==> [4] pack + deliver artifacts"
STAGING_IN="${STAGING_IN:-$GITORG_ROOT/incoming}"
INCOMING="$STAGING_IN/$APPROVED_SHA"
rm -rf "$INCOMING"
deliver_artifacts "$INCOMING"

echo "==> [5] remote executor deploy"
export SKIP_SERVER_DEPS="${SKIP_SERVER_DEPS_IN_LAB:-1}"
export DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-3072}"
mkdir -p "$INCOMING"

invoke_remote deploy

echo "==> [6] orchestrator done (remote lock released in cleanup)"
echo "SAFE_DEPLOY_OK sha=$APPROVED_SHA adapter=$SAFE_DEPLOY_ADAPTER"
