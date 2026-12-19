#!/usr/bin/env bash
# B2.7C.3 — LOCAL ORCHESTRATOR. PLAN / PREPARE / EXECUTE.
# Windows never runs systemctl/nginx against /var/www/gitorg.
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
BUILD_ROOT="${BUILD_ROOT:-}"
LOCAL_LOCK="${LOCAL_LOCK_DIR:-${TMPDIR:-/tmp}/gitorg-local-deploy.lock}"
REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR:-$GITORG_ROOT/locks/deploy.lock}"
DISK_NEED_MB_LOCAL="${DISK_NEED_MB_LOCAL:-3072}"
CONTOUR="${CONTOUR:-full}"
MIGRATIONS_BACKWARD_COMPATIBLE="${MIGRATIONS_BACKWARD_COMPATIBLE:-0}"
NODE_BIN_TARGET="${NODE_BIN_TARGET:-}"
APPLY_SYSTEMD="${APPLY_SYSTEMD:-0}"
EXECUTE_LIVE="${EXECUTE_LIVE:-0}"
DEPLOY_PHASE="$(resolve_deploy_phase)"

if [ -z "$BUILD_ROOT" ]; then
  BUILD_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/gitorg-isolated-${APPROVED_SHA}.XXXXXX")"
fi
LOCAL_STAGE="$(mktemp -d "${TMPDIR:-/tmp}/gitorg-stage-${APPROVED_SHA}.XXXXXX")"

export GITORG_DEPLOY_MODE SAFE_DEPLOY_ADAPTER GITORG_ROOT APPROVED_SHA LOCAL_SHA \
  DEPLOY_REF API2_REQUIRED MIGRATIONS_BACKWARD_COMPATIBLE CONTOUR DEPLOY_PHASE \
  APPLY_SYSTEMD EXECUTE_LIVE

if [ "${LEGACY_DEPLOY:-0}" = "1" ]; then
  echo "ОШИБКА: LEGACY_DEPLOY=1 запрещён. Используйте safe-deploy-prod.sh." >&2
  exit 1
fi

assert_production_no_lab_defaults

LOCAL_TOKEN=""
REMOTE_TOKEN=""
cleanup() {
  local rc=$?
  if [ "${BASH_SUBSHELL:-0}" -ne 0 ]; then
    exit "$rc"
  fi
  if [ -n "${LOCAL_TOKEN:-}" ]; then
    release_deploy_lock "$LOCAL_LOCK" "$LOCAL_TOKEN" || true
  fi
  if [ -n "${REMOTE_TOKEN:-}" ]; then
    invoke_remote release-lock || true
  fi
  if [ -n "${LOCAL_STAGE:-}" ] && [ -d "$LOCAL_STAGE" ]; then
    rm -rf "$LOCAL_STAGE"
  fi
  exit "$rc"
}
trap cleanup EXIT INT TERM

export_remote_env() {
  export DEPLOY_LOCK_TOKEN="${REMOTE_TOKEN:-}"
  export REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR}"
  export APPROVED_SHA="${APPROVED_SHA}"
  export GITORG_ROOT="${GITORG_ROOT}"
  export STAGING_IN="${STAGING_IN:-$GITORG_ROOT/incoming}"
  export MIGRATIONS_BACKWARD_COMPATIBLE="${MIGRATIONS_BACKWARD_COMPATIBLE:-0}"
  export NODE_BIN_TARGET="${NODE_BIN_TARGET:-}"
  export APPLY_SYSTEMD="${APPLY_SYSTEMD:-0}"
  export EXECUTE_LIVE="${EXECUTE_LIVE:-0}"
  export DEPLOY_PHASE="${DEPLOY_PHASE}"
  export SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER}"
  export GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE}"
  export API2_REQUIRED="${API2_REQUIRED:-1}"
  export CONTOUR="${CONTOUR}"
  export SIM_API2_DOWN="${SIM_API2_DOWN:-}"
  export SIM_API1_DOWN="${SIM_API1_DOWN:-}"
  export SIM_WORKER_DOWN="${SIM_WORKER_DOWN:-}"
  export SIM_NGINX_FAIL="${SIM_NGINX_FAIL:-}"
  export SIM_FRONTEND_SWITCH_FAIL="${SIM_FRONTEND_SWITCH_FAIL:-}"
  export SIM_NPM_CI_FAIL="${SIM_NPM_CI_FAIL:-}"
  export SIM_MIGRATE_FAIL="${SIM_MIGRATE_FAIL:-}"
  export SIM_ROLLBACK_FAIL="${SIM_ROLLBACK_FAIL:-}"
  export SIM_REF_WRITE_FAIL="${SIM_REF_WRITE_FAIL:-}"
  export SIM_UPLOADS_ONESHOT_HELD="${SIM_UPLOADS_ONESHOT_HELD:-}"
  export SIM_BACKUP_PROCESS="${SIM_BACKUP_PROCESS:-}"
  export SIM_FRONTEND_MV_FAIL="${SIM_FRONTEND_MV_FAIL:-}"
  export SIM_SLEEP_DURING_DEPLOY="${SIM_SLEEP_DURING_DEPLOY:-0}"
  export SIM_EMERGENCY_RESTORE_FAIL="${SIM_EMERGENCY_RESTORE_FAIL:-}"
  export SIM_CRASH_AFTER_SWITCH="${SIM_CRASH_AFTER_SWITCH:-0}"
  export SKIP_SERVER_DEPS="${SKIP_SERVER_DEPS:-${SKIP_SERVER_DEPS_IN_LAB:-0}}"
  export DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-}"
  export REMOTE_SCRIPTS_ROOT="${REMOTE_SCRIPTS_ROOT:-$REPO_ROOT}"
  export DEPLOY_ESTIMATED_MINUTES="${DEPLOY_ESTIMATED_MINUTES:-45}"
  export BOOTSTRAP_ON_PREPARE="${BOOTSTRAP_ON_PREPARE:-0}"
  export CANONICAL_UPLOADS="${CANONICAL_UPLOADS:-}"
  export CANONICAL_ENV="${CANONICAL_ENV:-}"
}

invoke_remote() {
  local cmd="$1"
  shift || true
  export_remote_env
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      export REMOTE_SCRIPTS_ROOT="$REPO_ROOT"
      export STAGING_IN="${STAGING_IN:-$GITORG_ROOT/incoming}"
      bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" "$cmd" "$@"
      ;;
    *)
      ssh "$SERVER" \
        "export GITORG_ROOT='$GITORG_ROOT' REMOTE_LOCK_DIR='$REMOTE_LOCK_DIR' \
         APPROVED_SHA='$APPROVED_SHA' DEPLOY_LOCK_TOKEN='${REMOTE_TOKEN:-}' \
         STAGING_IN='${STAGING_IN:-$GITORG_ROOT/incoming}' \
         MIGRATIONS_BACKWARD_COMPATIBLE='$MIGRATIONS_BACKWARD_COMPATIBLE' \
         NODE_BIN_TARGET='${NODE_BIN_TARGET:-}' APPLY_SYSTEMD='${APPLY_SYSTEMD:-0}' \
         EXECUTE_LIVE='${EXECUTE_LIVE:-0}' DEPLOY_PHASE='$DEPLOY_PHASE' \
         SAFE_DEPLOY_ADAPTER=prod GITORG_DEPLOY_MODE=production API2_REQUIRED='$API2_REQUIRED' \
         REMOTE_SCRIPTS_ROOT='${REMOTE_SCRIPTS_ROOT}' DISK_NEED_MB_REMOTE='${DISK_NEED_MB_REMOTE:-}' \
         DEPLOY_ESTIMATED_MINUTES='${DEPLOY_ESTIMATED_MINUTES:-45}' CONTOUR='$CONTOUR' \
         SKIP_SERVER_DEPS=0 SIM_SLEEP_DURING_DEPLOY='${SIM_SLEEP_DURING_DEPLOY:-0}'; \
         bash '${REMOTE_SCRIPTS_ROOT}/scripts/safe-deploy-remote.sh' '$cmd'" "$@"
      ;;
  esac
}

acquire_remote_token() {
  local out err rc
  out="$(mktemp)"
  err="$(mktemp)"
  set +e
  invoke_remote acquire >"$out" 2>"$err"
  rc=$?
  set -e
  if [ "$rc" -ne 0 ]; then
    echo "ОШИБКА: remote acquire exit=$rc" >&2
    cat "$err" >&2 || true
    cat "$out" >&2 || true
    rm -f "$out" "$err"
    return "$rc"
  fi
  REMOTE_TOKEN="$(parse_lock_token_from_file "$out")"
  rm -f "$out" "$err"
  if [ -z "$REMOTE_TOKEN" ]; then
    echo "ОШИБКА: пустой remote lock token после acquire" >&2
    return 1
  fi
  return 0
}

ship_remote_scripts() {
  if [ "$SAFE_DEPLOY_ADAPTER" != "prod" ]; then
    REMOTE_SCRIPTS_ROOT="$REPO_ROOT"
    export REMOTE_SCRIPTS_ROOT
    return 0
  fi
  REMOTE_SCRIPTS_ROOT="$(ssh "$SERVER" "mktemp -d /tmp/gitorg-safe-deploy-${APPROVED_SHA}.XXXXXX")"
  REMOTE_SCRIPTS_ROOT="$(printf '%s' "$REMOTE_SCRIPTS_ROOT" | tr -d '\r\n')"
  export REMOTE_SCRIPTS_ROOT
  ssh "$SERVER" "chmod 700 '$REMOTE_SCRIPTS_ROOT'"
  git -C "$REPO_ROOT" archive --format=tar "$APPROVED_SHA" scripts \
    | ssh "$SERVER" "tar -xf - -C '$REMOTE_SCRIPTS_ROOT'"
}

stream_remote_plan() {
  if [ "$SAFE_DEPLOY_ADAPTER" != "prod" ]; then
    invoke_remote plan
    return $?
  fi
  {
    echo "set -euo pipefail"
    echo "export GITORG_ROOT='$GITORG_ROOT' DEPLOY_PHASE=plan SAFE_DEPLOY_ADAPTER=prod"
    echo "export GITORG_DEPLOY_MODE=production APPROVED_SHA='$APPROVED_SHA'"
    echo "export DISK_NEED_MB_REMOTE='${DISK_NEED_MB_REMOTE:-}' API2_REQUIRED='$API2_REQUIRED'"
    cat "$REPO_ROOT/scripts/lib/deploy-guards.sh"
    cat "$REPO_ROOT/scripts/lib/safe-release.sh"
    cat "$REPO_ROOT/scripts/lib/safe-deploy-adapters.sh"
    cat "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
    echo "assert_production_no_lab_defaults"
    echo "assert_outside_backup_window"
    echo "assert_no_backup_processes"
    echo "assert_uploads_oneshot_lock_free"
    echo "need=\$(compute_remote_disk_need_mb)"
    echo "if [ -d \"\$GITORG_ROOT\" ]; then assert_disk_space_mb \"\$GITORG_ROOT\" \"\$need\"; fi"
    echo "echo PLAN current=\$(safe_release_get_ref \"\$GITORG_ROOT\" current 2>/dev/null || echo none)"
    echo "echo PLAN previous=\$(safe_release_get_ref \"\$GITORG_ROOT\" previous 2>/dev/null || echo none)"
    echo "if [ -f \"\$GITORG_ROOT/server/scripts/migrations/index.js\" ]; then"
    echo "  pending_out=\$(safe_deploy_list_pending_migrations \"\$GITORG_ROOT\" /usr/bin/node) || { echo PLAN pending_check=FAIL; exit 1; }"
    echo "  printf '%s\\n' \"\$pending_out\" | grep -E '^PENDING_COUNT=|^PENDING_ID=' | sed 's/^/PLAN /'"
    echo "fi"
    echo "echo PLAN_OK mutations=0"
  } | ssh "$SERVER" "bash -s"
}

deliver_artifacts() {
  local incoming="$1"
  mkdir -p "$incoming"
  cp "$BUILD_ROOT/artifacts/dist.tgz" "$incoming/dist.tgz"
  cp "$BUILD_ROOT/artifacts/dist.tgz.sha256" "$incoming/dist.tgz.sha256"
  git -C "$REPO_ROOT" archive --format=tar "$APPROVED_SHA" >"$incoming/code.tar"
  sha256_file "$incoming/code.tar" >"$incoming/code.tar.sha256"
  local bundle="$incoming/bundle.git"
  local head
  head="$(git -C "$REPO_ROOT" rev-parse HEAD)"
  if [ "$head" = "$APPROVED_SHA" ]; then
    git -C "$REPO_ROOT" bundle create "$bundle" HEAD
  else
    local tag="gitorg-deploy-bundle-$$"
    git -C "$REPO_ROOT" tag -f "$tag" "$APPROVED_SHA"
    git -C "$REPO_ROOT" bundle create "$bundle" "$tag"
    git -C "$REPO_ROOT" tag -d "$tag" >/dev/null 2>&1 || true
  fi
  sha256_file "$bundle" >"$incoming/bundle.git.sha256"
  printf '%s\n' "$APPROVED_SHA" >"$incoming/APPROVED_SHA"
  {
    echo "$(sha256_file "$incoming/dist.tgz")  dist.tgz"
    echo "$(sha256_file "$incoming/code.tar")  code.tar"
    echo "$(sha256_file "$incoming/bundle.git")  bundle.git"
    echo "$(sha256_file "$incoming/APPROVED_SHA")  APPROVED_SHA"
  } >"$incoming/MANIFEST.sha256"
  verify_sha256_file "$incoming/dist.tgz" "$incoming/dist.tgz.sha256"
  verify_sha256_file "$incoming/code.tar" "$incoming/code.tar.sha256"
  verify_manifest "$incoming" "$incoming/MANIFEST.sha256"
  verify_git_bundle "$bundle" || return 1
  verify_code_matches_approved_bundle "$incoming" || return 1

  if [ "$SAFE_DEPLOY_ADAPTER" = "prod" ]; then
    local remote_in="${STAGING_IN:-$GITORG_ROOT/incoming}"
    local avail need_mb
    need_mb="$(
      ssh "$SERVER" \
        "export GITORG_ROOT='$GITORG_ROOT' STAGING_IN='$remote_in' SAFE_DEPLOY_ADAPTER=prod; \
         source '$REMOTE_SCRIPTS_ROOT/scripts/lib/deploy-guards.sh'; \
         compute_remote_disk_need_mb"
    )"
    need_mb="$(printf '%s' "$need_mb" | tr -d '\r\n')"
    if [ -n "${DISK_NEED_MB_REMOTE:-}" ]; then
      need_mb="$DISK_NEED_MB_REMOTE"
    fi
    if [ -z "$need_mb" ] || ! [[ "$need_mb" =~ ^[0-9]+$ ]]; then
      echo "ОШИБКА: не вычислил remote disk need до SCP" >&2
      return 1
    fi
    avail="$(ssh "$SERVER" "df -Pm '$GITORG_ROOT' | awk 'NR==2{print \$4}'" | tr -d '\r')"
    if [ -z "$avail" ] || [ "$avail" -lt "$need_mb" ]; then
      echo "ОШИБКА: remote disk до SCP: avail=${avail:-?} need=${need_mb}" >&2
      return 1
    fi
    ssh "$SERVER" "mkdir -p '$remote_in'"
    scp -r "$incoming" "$SERVER:$remote_in/"
  fi
}

echo "==> [0] orchestrator preflight phase=$DEPLOY_PHASE"
assert_no_skip_local_npm_ci_prod
assert_api2_required_prod
assert_outside_backup_window
assert_node_npm_exact
assert_disk_space_mb "${TMPDIR:-/tmp}" "$DISK_NEED_MB_LOCAL"
if is_production_deploy; then
  assert_clean_git_for_deploy
  if [ "$CONTOUR" = "fixture" ]; then
    echo "ОШИБКА: CONTOUR=fixture запрещён в production" >&2
    exit 1
  fi
fi

if [ "$DEPLOY_PHASE" = "plan" ]; then
  echo "==> [1] PLAN (read-only: no script copy, no lock, no mkdir)"
  stream_remote_plan
  echo "SAFE_DEPLOY_PLAN_OK sha=$APPROVED_SHA"
  exit 0
fi

LOCAL_TOKEN="$(acquire_deploy_lock "$LOCAL_LOCK")" || exit 1

echo "==> [1] push policy"
if [ "$ALLOW_PUSH_MAIN" = "1" ] && is_production_deploy; then
  git -C "$REPO_ROOT" push origin "$DEPLOY_REF:main"
else
  echo "    ALLOW_PUSH_MAIN=0 / non-prod — push пропущен"
fi

ship_remote_scripts

echo "==> [2] isolated-build (clean dir) contour=$CONTOUR"
APPROVED_SHA="$APPROVED_SHA" BUILD_ROOT="$BUILD_ROOT" CONTOUR="$CONTOUR" \
  SOURCE_GIT="$REPO_ROOT" bash "$REPO_ROOT/scripts/isolated-build.sh"
test -f "$BUILD_ROOT/artifacts/dist.tgz"
verify_sha256_file "$BUILD_ROOT/artifacts/dist.tgz" "$BUILD_ROOT/artifacts/dist.tgz.sha256"

if [ "${SIM_BAD_ARTIFACT:-0}" = "1" ]; then
  echo "deadbeef" >"$BUILD_ROOT/artifacts/dist.tgz.sha256"
  verify_sha256_file "$BUILD_ROOT/artifacts/dist.tgz" "$BUILD_ROOT/artifacts/dist.tgz.sha256"
fi

echo "==> [3] acquire remote lock + server preflight"
if is_lab_adapter; then
  DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-100}"
  DISK_NEED_MB_LOCAL="${DISK_NEED_MB_LOCAL:-100}"
  export DISK_NEED_MB_REMOTE DISK_NEED_MB_LOCAL
  if [ ! -f "$GITORG_ROOT/current.ref" ] && [ "${BOOTSTRAP_ON_PREPARE:-0}" != "1" ]; then
    safe_release_init_root "$GITORG_ROOT"
  fi
  assert_no_backup_processes
  assert_uploads_oneshot_lock_free
  assert_disk_space_mb "$GITORG_ROOT" 50 || assert_disk_space_mb "${TMPDIR:-/tmp}" 50
fi
acquire_remote_token || exit 1
echo "    remote lock held token=${REMOTE_TOKEN:0:12}…"

echo "==> [4] pack + deliver artifacts"
STAGING_IN="${STAGING_IN:-$GITORG_ROOT/incoming}"
if is_lab_adapter; then
  INCOMING="$STAGING_IN/$APPROVED_SHA"
else
  INCOMING="$LOCAL_STAGE/$APPROVED_SHA"
fi
if [ -e "$INCOMING" ]; then
  if is_lab_adapter; then
    safe_rm_rf_under "$GITORG_ROOT" "$INCOMING"
  else
    safe_rm_rf_under "$LOCAL_STAGE" "$INCOMING"
  fi
fi
deliver_artifacts "$INCOMING"

if [ "$DEPLOY_PHASE" = "prepare" ]; then
  echo "==> [5] remote PREPARE (no live switch)"
  invoke_remote prepare
  echo "SAFE_DEPLOY_PREPARE_OK sha=$APPROVED_SHA"
  exit 0
fi

echo "==> [5] remote EXECUTE"
assert_execute_cutover_allowed
if is_lab_adapter; then
  export SKIP_SERVER_DEPS="${SKIP_SERVER_DEPS_IN_LAB:-1}"
else
  export SKIP_SERVER_DEPS=0
fi
invoke_remote deploy

echo "==> [6] orchestrator done"
echo "SAFE_DEPLOY_OK sha=$APPROVED_SHA adapter=$SAFE_DEPLOY_ADAPTER phase=$DEPLOY_PHASE"
