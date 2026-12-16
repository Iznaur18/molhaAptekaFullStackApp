#!/usr/bin/env bash
# B2.7C.1 — harness calls REAL entrypoints (safe-deploy-prod / safe-rollback / guards).
# Adapters mock systemd/nginx/health only. No scenario is a bare PASS flag.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

LAB_ROOT="${LAB_ROOT:-/tmp/gitorg-b27c1-lab}"
APPROVED_SHA="${APPROVED_SHA:-$(git -C "$REPO_ROOT" rev-parse HEAD)}"
SCENARIO="${1:-happy}"
REPORT="$LAB_ROOT/last-run.txt"
export APPROVED_SHA
export GITORG_DEPLOY_MODE=lab
export SAFE_DEPLOY_ADAPTER=lab
export GITORG_ROOT="$LAB_ROOT/root"
export LOCAL_LOCK_DIR="$LAB_ROOT/local.lock"
export REMOTE_LOCK_DIR="$GITORG_ROOT/locks/deploy.lock"
export BUILD_ROOT="$LAB_ROOT/build-$APPROVED_SHA"
export CONTOUR=fixture
export ALLOW_PUSH_MAIN=0
export API2_REQUIRED=1
export SKIP_SERVER_DEPS_IN_LAB=1
export DEPLOY_REF="$APPROVED_SHA"

mkdir -p "$LAB_ROOT"
log() { echo "[b27c1] $*"; }
fail() { echo "[b27c1][FAIL] $*" >&2; echo "SCENARIO=$SCENARIO RESULT=FAIL REASON=$*" >"$REPORT"; exit 1; }
pass() { echo "[b27c1][PASS] $*"; echo "SCENARIO=$SCENARIO RESULT=PASS $*" >"$REPORT"; }

reset_root() {
  rm -rf "$GITORG_ROOT" "$LOCAL_LOCK_DIR" "$BUILD_ROOT"
  mkdir -p "$GITORG_ROOT"
  safe_release_init_root "$GITORG_ROOT"
  echo ok >"$GITORG_ROOT/nginx.ok"
  mkdir -p "$GITORG_ROOT/run"
}

run_deploy() {
  bash "$REPO_ROOT/scripts/safe-deploy-prod.sh"
}

run_rollback() {
  bash "$REPO_ROOT/scripts/safe-rollback.sh"
}

assert_current_seed_or_sha() {
  local cur
  cur="$(readlink "$GITORG_ROOT/current")"
  echo "current=$cur"
}

scenario_happy() {
  reset_root
  run_deploy || fail "deploy exit $?"
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  [ "$sha" = "$APPROVED_SHA" ] || fail "sha=$sha"
  [ -f "$(safe_release_resolve "$GITORG_ROOT" current)/dist/index.html" ] || fail "no dist"
  [ -d "$REMOTE_LOCK_DIR" ] && fail "lock should be released"
  pass "happy sha=$sha"
}

scenario_backup_window() {
  reset_root
  # Force intersection by monkeypatching after source in subshell via env minutes + fake time fn
  in_backup_window_hm() { return 0; }
  deploy_intersects_backup_window() { return 0; }
  assert_outside_backup_window && fail "should block" || pass "blocked_backup_window"
}

scenario_lock_conflict() {
  reset_root
  mkdir -p "$REMOTE_LOCK_DIR"
  echo "token=foreign" >"$REMOTE_LOCK_DIR/token"
  echo "token=foreign" >"$REMOTE_LOCK_DIR/owner"
  # release must not delete foreign
  release_deploy_lock "$REMOTE_LOCK_DIR" "mine" && fail "released foreign" || true
  [ -d "$REMOTE_LOCK_DIR" ] || fail "foreign lock deleted"
  run_deploy && fail "deploy should fail on lock" || pass "lock_conflict"
}

scenario_bad_artifact() {
  reset_root
  export SIM_BAD_ARTIFACT=1
  if run_deploy; then fail "should fail checksum"; fi
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  [ "$sha" = "seed" ] || fail "current not seed after bad artifact (got $sha)"
  pass "bad_artifact previous_intact"
}

scenario_bad_node() {
  NODE_WANT_FULL=99.0.0 assert_node_npm_exact && fail "should reject" || pass "bad_node"
}

scenario_bad_sha() {
  reset_root
  APPROVED_SHA=deadbeefdeadbeefdeadbeefdeadbeefdeadbeef \
    BUILD_ROOT="$LAB_ROOT/build-bad" \
    bash "$REPO_ROOT/scripts/isolated-build.sh" \
    && fail "should fail missing sha" || pass "bad_sha"
}

scenario_disk_full() {
  assert_disk_space_mb "$LAB_ROOT" 999999999 && fail "should fail" || pass "disk_full"
}

scenario_npm_ci_fail() {
  reset_root
  export SIM_NPM_CI_FAIL=1
  # Call real prepare function (entrypoint path uses it when flag set)
  mkdir -p "$LAB_ROOT/fakeapp/contract" "$LAB_ROOT/fakeapp/packages/shared-lib" "$LAB_ROOT/fakeapp/server"
  if safe_deploy_prepare_server_deps "$LAB_ROOT/fakeapp"; then
    fail "npm ci should fail"
  fi
  pass "npm_ci_fail"
}

scenario_migrate_fail() {
  reset_root
  export SIM_MIGRATE_FAIL=1
  mkdir -p "$LAB_ROOT/fakeapp/server"
  if safe_deploy_run_migrations "$LAB_ROOT/fakeapp"; then
    fail "migrate should fail"
  fi
  if run_deploy; then fail "deploy should fail migrate"; fi
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  [ "$sha" = "seed" ] || fail "current changed (got $sha)"
  pass "migrate_fail"
}

scenario_api2_down() {
  reset_root
  export SIM_API2_DOWN=1
  if run_deploy; then fail "should fail api2"; fi
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  if [ "$sha" = "$APPROVED_SHA" ]; then
    fail "api2 fail left new sha live"
  fi
  [ "$sha" = "seed" ] || fail "expected seed after api2 fail+rollback, got $sha"
  pass "api2_down current=$sha"
}

scenario_api1_down() {
  reset_root
  export SIM_API1_DOWN=1
  if run_deploy; then fail "should fail api1"; fi
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  [ "$sha" = "seed" ] || fail "api1 fail expected seed got $sha"
  pass "api1_down current=$sha"
}

scenario_worker_down() {
  reset_root
  export SIM_WORKER_DOWN=1
  if run_deploy; then fail "should fail worker"; fi
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  [ "$sha" = "seed" ] || fail "worker fail expected seed got $sha"
  pass "worker_down current=$sha"
}

scenario_nginx_fail() {
  reset_root
  export SIM_NGINX_FAIL=1
  if run_deploy; then fail "should fail nginx"; fi
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  [ "$sha" = "seed" ] || fail "nginx fail expected seed got $sha"
  pass "nginx_fail current=$sha"
}

scenario_frontend_switch_fail() {
  reset_root
  export SIM_FRONTEND_SWITCH_FAIL=1
  if run_deploy; then fail "should fail frontend"; fi
  local sha
  sha="$(safe_release_current_sha "$GITORG_ROOT")"
  [ "$sha" = "seed" ] || fail "frontend fail changed current (got $sha)"
  pass "frontend_switch_fail"
}

scenario_rollback_success() {
  reset_root
  run_deploy || fail "deploy"
  [ "$(safe_release_current_sha "$GITORG_ROOT")" = "$APPROVED_SHA" ] || fail "not on new"
  run_rollback || fail "rollback"
  [ "$(safe_release_current_sha "$GITORG_ROOT")" = "seed" ] || fail "not seed after rollback"
  pass "rollback_success"
}

scenario_bypass_denied() {
  export GITORG_DEPLOY_MODE=production
  SKIP_BACKUP_WINDOW_CHECK=1 assert_outside_backup_window && fail "bypass window" || true
  ALLOW_DIRTY_DEPLOY=1 assert_clean_git_for_deploy && fail "bypass dirty" || true
  SKIP_BACKUP_PROCESS_CHECK=1 assert_no_backup_processes && fail "bypass proc" || true
  API2_REQUIRED=0 assert_api2_required_prod && fail "bypass api2" || true
  SKIP_LOCAL_NPM_CI=1 assert_no_skip_local_npm_ci_prod && fail "bypass npmci" || true
  export GITORG_DEPLOY_MODE=lab
  pass "bypass_denied"
}

scenario_df_fail_closed() {
  # unreachable path
  assert_disk_space_mb "/nonexistent/gitorg/df/path/$$" 1 && fail "df should fail" || pass "df_fail_closed"
}

assert_node_npm_exact || fail "host node/npm pin"
case "$SCENARIO" in
  happy) scenario_happy ;;
  backup_window) scenario_backup_window ;;
  lock_conflict) scenario_lock_conflict ;;
  bad_artifact) scenario_bad_artifact ;;
  bad_node) scenario_bad_node ;;
  bad_sha) scenario_bad_sha ;;
  disk_full) scenario_disk_full ;;
  npm_ci_fail) scenario_npm_ci_fail ;;
  migrate_fail) scenario_migrate_fail ;;
  api2_down) scenario_api2_down ;;
  api1_down) scenario_api1_down ;;
  worker_down) scenario_worker_down ;;
  nginx_fail) scenario_nginx_fail ;;
  frontend_switch_fail) scenario_frontend_switch_fail ;;
  rollback_success) scenario_rollback_success ;;
  bypass_denied) scenario_bypass_denied ;;
  df_fail_closed) scenario_df_fail_closed ;;
  *) fail "unknown scenario $SCENARIO" ;;
esac
