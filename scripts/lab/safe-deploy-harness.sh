#!/usr/bin/env bash
# B2.7C.2 — harness calls orchestrator + remote executor (lab-remote).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

LAB_ROOT="${LAB_ROOT:-/tmp/gitorg-b27c2-lab}"
APPROVED_SHA="${APPROVED_SHA:-$(git -C "$REPO_ROOT" rev-parse HEAD)}"
SCENARIO="${1:-happy}"
REPORT="$LAB_ROOT/last-run.txt"

export APPROVED_SHA DEPLOY_REF="$APPROVED_SHA"
export GITORG_DEPLOY_MODE=lab
export SAFE_DEPLOY_ADAPTER=lab-remote
export GITORG_ROOT="$LAB_ROOT/remote"
export LOCAL_LOCK_DIR="$LAB_ROOT/local.lock"
export REMOTE_LOCK_DIR="$GITORG_ROOT/locks/deploy.lock"
export BUILD_ROOT="$LAB_ROOT/build-$APPROVED_SHA"
export CONTOUR=fixture
export ALLOW_PUSH_MAIN=0
export API2_REQUIRED=1
export SKIP_SERVER_DEPS_IN_LAB=1
export STAGING_IN="$GITORG_ROOT/incoming"
export APPLY_SYSTEMD=0
export MIGRATIONS_BACKWARD_COMPATIBLE=0
# CI runners often have <3GB free on /tmp — prod default 3072 stays for real VPS
export DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-100}"
export DISK_NEED_MB_LOCAL="${DISK_NEED_MB_LOCAL:-100}"

mkdir -p "$LAB_ROOT"
fail() { echo "[b27c2][FAIL] $*" >&2; echo "SCENARIO=$SCENARIO RESULT=FAIL REASON=$*" >"$REPORT"; exit 1; }
pass() { echo "[b27c2][PASS] $*"; echo "SCENARIO=$SCENARIO RESULT=PASS $*" >"$REPORT"; }

reset_root() {
  rm -rf "$GITORG_ROOT" "$LOCAL_LOCK_DIR" "$BUILD_ROOT"
  mkdir -p "$GITORG_ROOT"
  # unset SIM flags
  unset SIM_API2_DOWN SIM_API1_DOWN SIM_WORKER_DOWN SIM_NGINX_FAIL \
    SIM_FRONTEND_SWITCH_FAIL SIM_BAD_ARTIFACT SIM_NPM_CI_FAIL SIM_MIGRATE_FAIL \
    SIM_ROLLBACK_FAIL SIM_REF_WRITE_FAIL SIM_BACKUP_PROCESS SIM_UPLOADS_ONESHOT_HELD
  safe_release_init_root "$GITORG_ROOT"
  echo ok >"$GITORG_ROOT/nginx.ok"
  # preserve uploads/secrets fixtures
  echo "secret=do-not-ship" >"$GITORG_ROOT/shared/env/server.env"
  echo "upload-keep" >"$GITORG_ROOT/shared/uploads/keep.bin"
}

run_deploy() { bash "$REPO_ROOT/scripts/safe-deploy-prod.sh"; }
run_rollback() { bash "$REPO_ROOT/scripts/safe-rollback.sh"; }

sha_now() { safe_release_current_sha "$GITORG_ROOT"; }

scenario_happy() {
  reset_root
  run_deploy || fail "deploy"
  [ "$(sha_now)" = "$APPROVED_SHA" ] || fail "sha"
  [ -f "$GITORG_ROOT/shared/uploads/keep.bin" ] || fail "uploads lost"
  [ -f "$GITORG_ROOT/shared/env/server.env" ] || fail "secrets lost"
  grep -q 'secret=do-not-ship' "$GITORG_ROOT/shared/env/server.env"
  [ ! -d "$REMOTE_LOCK_DIR" ] || fail "lock not released"
  pass "happy"
}

scenario_same_sha_redeploy() {
  reset_root
  run_deploy || fail "first"
  run_deploy || fail "second same sha"
  [ "$(sha_now)" = "$APPROVED_SHA" ] || fail "sha"
  pass "same_sha_redeploy"
}

scenario_multi_release_rollback() {
  reset_root
  run_deploy || fail "r1"
  # simulate second release with different sha dir by tagging fake
  local s2="secondrelease000000000000000000000001"
  mkdir -p "$GITORG_ROOT/releases/$s2/app/server" "$GITORG_ROOT/releases/$s2/dist"
  printf 'sha=%s\n' "$s2" >"$GITORG_ROOT/releases/$s2/RELEASE"
  printf '{"status":"ok","ok":true,"sha":"%s","version":"%s"}\n' "$s2" "$s2" \
    >"$GITORG_ROOT/releases/$s2/app/server/health.json"
  echo "fe2" >"$GITORG_ROOT/releases/$s2/dist/index.html"
  # Node 24 runtime on s2, seed/first keep /usr/bin/node (20)
  printf '/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node' >"$GITORG_ROOT/releases/$s2/runtime"
  cp "$GITORG_ROOT/releases/$APPROVED_SHA/runtime" "$GITORG_ROOT/releases/$APPROVED_SHA/runtime.bak" 2>/dev/null || true
  printf '/usr/bin/node' >"$GITORG_ROOT/releases/$APPROVED_SHA/runtime"
  safe_release_set_ref "$GITORG_ROOT" previous "releases/$APPROVED_SHA"
  safe_release_set_ref "$GITORG_ROOT" current "releases/$s2"
  safe_release_set_ref "$GITORG_ROOT" backend "releases/$s2"
  safe_release_set_ref "$GITORG_ROOT" frontend "releases/$s2"
  # third
  local s3="thirdrelease0000000000000000000000001"
  mkdir -p "$GITORG_ROOT/releases/$s3/app/server" "$GITORG_ROOT/releases/$s3/dist"
  printf 'sha=%s\n' "$s3" >"$GITORG_ROOT/releases/$s3/RELEASE"
  printf '{"status":"ok","ok":true,"sha":"%s","version":"%s"}\n' "$s3" "$s3" \
    >"$GITORG_ROOT/releases/$s3/app/server/health.json"
  echo "fe3" >"$GITORG_ROOT/releases/$s3/dist/index.html"
  printf '/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node' >"$GITORG_ROOT/releases/$s3/runtime"
  safe_release_set_ref "$GITORG_ROOT" previous "releases/$s2"
  safe_release_set_ref "$GITORG_ROOT" current "releases/$s3"
  safe_release_set_ref "$GITORG_ROOT" backend "releases/$s3"
  safe_release_set_ref "$GITORG_ROOT" frontend "releases/$s3"
  run_rollback || fail "rollback"
  [ "$(sha_now)" = "$s2" ] || fail "expected s2 got $(sha_now)"
  local rt
  rt="$(tr -d '\r\n' <"$(safe_release_resolve "$GITORG_ROOT" current)/runtime")"
  echo "$rt" | grep -q 'node-v24.24.0' || fail "runtime not 24 after rollback to s2"
  # Point previous at first release (node20), then rollback 24→20
  safe_release_set_ref "$GITORG_ROOT" previous "releases/$APPROVED_SHA"
  printf '/usr/bin/node' >"$GITORG_ROOT/releases/$APPROVED_SHA/runtime"
  run_rollback || fail "rollback2"
  [ "$(sha_now)" = "$APPROVED_SHA" ] || fail "expected first sha got $(sha_now)"
  rt="$(tr -d '\r\n' <"$(safe_release_resolve "$GITORG_ROOT" current)/runtime")"
  echo "$rt" | grep -q '/usr/bin/node' || fail "expected node20 runtime got $rt"
  pass "multi_release_rollback_24_to_20"
}

scenario_backup_window() {
  deploy_intersects_backup_window() { return 0; }
  assert_outside_backup_window && fail "should block" || pass "blocked_backup_window"
}

scenario_lock_conflict() {
  reset_root
  mkdir -p "$REMOTE_LOCK_DIR"
  echo "foreign" >"$REMOTE_LOCK_DIR/token"
  echo "token=foreign" >"$REMOTE_LOCK_DIR/owner"
  release_deploy_lock "$REMOTE_LOCK_DIR" "mine" && fail "released foreign" || true
  [ -d "$REMOTE_LOCK_DIR" ] || fail "foreign deleted"
  run_deploy && fail "should fail lock" || pass "lock_conflict"
}

scenario_bad_artifact() {
  reset_root
  export SIM_BAD_ARTIFACT=1
  if run_deploy; then fail "should fail"; fi
  [ "$(sha_now)" = "seed" ] || fail "not seed"
  pass "bad_artifact"
}

scenario_bad_node() {
  NODE_WANT_FULL=99.0.0 assert_node_npm_exact && fail "x" || pass "bad_node"
}

scenario_bad_sha() {
  APPROVED_SHA=deadbeefdeadbeefdeadbeefdeadbeefdeadbeef \
    BUILD_ROOT="$LAB_ROOT/bad" bash "$REPO_ROOT/scripts/isolated-build.sh" \
    && fail "x" || pass "bad_sha"
}

scenario_disk_full() {
  assert_disk_space_mb "$LAB_ROOT" 999999999 && fail "x" || pass "disk_full"
}

scenario_disk_full_remote() {
  reset_root
  DISK_NEED_MB_REMOTE=999999999
  export DISK_NEED_MB_REMOTE
  # acquire path checks disk
  if run_deploy; then fail "should fail remote disk"; fi
  pass "disk_full_remote"
}

scenario_npm_ci_fail() {
  reset_root
  export SIM_NPM_CI_FAIL=1 SKIP_SERVER_DEPS_IN_LAB=0 SKIP_SERVER_DEPS=0
  local log="$LAB_ROOT/npm_ci_fail.log"
  if run_deploy >"$log" 2>&1; then fail "x"; fi
  grep -q 'simulated npm ci fail' "$log" || fail "did not reach npm ci gate"
  [ "$(sha_now)" = "seed" ] || fail "changed"
  pass "npm_ci_fail"
}

scenario_migrate_fail() {
  reset_root
  export SIM_MIGRATE_FAIL=1
  if run_deploy; then fail "x"; fi
  [ "$(sha_now)" = "seed" ] || fail "changed"
  pass "migrate_fail"
}

scenario_pending_migrations_stop() {
  reset_root
  # Inject pending into incoming path by pre-creating after first pack — use env on remote
  # Create fixture pending via wrapping: put pending file into seed and force gate via
  # custom APPROVED build that includes .lab-pending after extract — simpler: call gate
  mkdir -p "$LAB_ROOT/app/server/scripts/migrations"
  echo "m1" >"$LAB_ROOT/app/server/scripts/migrations/.lab-pending"
  if safe_deploy_migrations_gate "$LAB_ROOT/app" 0; then fail "should stop"; fi
  safe_deploy_migrations_gate "$LAB_ROOT/app" 1 || fail "compat should allow"
  pass "pending_migrations_gate"
}

scenario_api2_down() {
  reset_root
  export SIM_API2_DOWN=1
  local log="$LAB_ROOT/api2_down.log"
  if run_deploy >"$log" 2>&1; then fail "x"; fi
  grep -qiE 'gitorg-api2|API :4445|health fail' "$log" || fail "did not reach api2 health"
  [ "$(sha_now)" = "seed" ] || fail "got $(sha_now)"
  pass "api2_down"
}

scenario_api1_down() {
  reset_root
  export SIM_API1_DOWN=1
  if run_deploy; then fail "x"; fi
  [ "$(sha_now)" = "seed" ] || fail "got $(sha_now)"
  pass "api1_down"
}

scenario_worker_down() {
  reset_root
  export SIM_WORKER_DOWN=1
  if run_deploy; then fail "x"; fi
  [ "$(sha_now)" = "seed" ] || fail "got $(sha_now)"
  pass "worker_down"
}

scenario_nginx_fail() {
  reset_root
  export SIM_NGINX_FAIL=1
  if run_deploy; then fail "x"; fi
  [ "$(sha_now)" = "seed" ] || fail "got $(sha_now)"
  pass "nginx_fail"
}

scenario_frontend_switch_fail() {
  reset_root
  export SIM_FRONTEND_SWITCH_FAIL=1
  if run_deploy; then fail "x"; fi
  # switch_backend may have started — rollback should restore seed
  [ "$(sha_now)" = "seed" ] || fail "got $(sha_now)"
  pass "frontend_switch_fail"
}

scenario_ref_write_fail() {
  reset_root
  export SIM_REF_WRITE_FAIL=1
  if run_deploy; then fail "deploy should fail on ref write"; fi
  [ "$(sha_now)" = "seed" ] || fail "current should stay seed got $(sha_now)"
  pass "ref_write_fail"
}

scenario_rollback_fail() {
  reset_root
  run_deploy || fail "deploy"
  export SIM_ROLLBACK_FAIL=1
  if run_rollback; then fail "should fail rollback"; fi
  pass "rollback_fail"
}

scenario_rollback_success() {
  reset_root
  run_deploy || fail "deploy"
  run_rollback || fail "rollback"
  [ "$(sha_now)" = "seed" ] || fail "got $(sha_now)"
  pass "rollback_success"
}

scenario_bypass_denied() {
  export GITORG_DEPLOY_MODE=production
  SKIP_BACKUP_WINDOW_CHECK=1 assert_outside_backup_window && fail "x" || true
  ALLOW_DIRTY_DEPLOY=1 assert_clean_git_for_deploy && fail "x" || true
  API2_REQUIRED=0 assert_api2_required_prod && fail "x" || true
  LEGACY_DEPLOY=1 bash "$REPO_ROOT/scripts/deploy-prod.sh" && fail "legacy" || true
  export GITORG_DEPLOY_MODE=lab
  pass "bypass_denied"
}

scenario_df_fail_closed() {
  assert_disk_space_mb "/nonexistent/gitorg/$$" 1 && fail "x" || pass "df_fail_closed"
}

scenario_uploads_oneshot() {
  reset_root
  export SIM_UPLOADS_ONESHOT_HELD=1
  local log="$LAB_ROOT/uploads_oneshot.log"
  if run_deploy >"$log" 2>&1; then fail "deploy should stop on oneshot"; fi
  grep -qi 'oneshot' "$log" || fail "no oneshot error in log"
  [ "$(sha_now)" = "seed" ] || fail "sha changed"
  pass "uploads_oneshot_held"
}

scenario_ssh_disconnect() {
  reset_root
  # Simulate: acquire lock, then kill before release — lock remains; next deploy fails
  local acq_out acq_er
  acq_out="$(mktemp)"
  acq_err="$(mktemp)"
  set +e
  GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-100}" \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire >"$acq_out" 2>"$acq_err"
  local acq_rc=$?
  set -e
  if [ "$acq_rc" -ne 0 ]; then
    cat "$acq_err" >&2 || true
    fail "acquire for ssh_disconnect rc=$acq_rc"
  fi
  REMOTE_TOKEN="$(tr -d '\r\n' <"$acq_out" | tail -1)"
  rm -f "$acq_out" "$acq_err"
  [ -n "$REMOTE_TOKEN" ] || fail "empty token"
  [ -d "$REMOTE_LOCK_DIR" ] || fail "no lock"
  local log="$LAB_ROOT/ssh_disconnect.log"
  if run_deploy >"$log" 2>&1; then fail "should hit lock"; fi
  grep -q 'деплой уже идёт\|lock' "$log" || fail "deploy did not hit lock"
  # controlled recovery with own token
  DEPLOY_LOCK_TOKEN="$REMOTE_TOKEN" \
    GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" release-lock
  [ ! -d "$REMOTE_LOCK_DIR" ] || fail "lock remained"
  pass "ssh_disconnect_lock"
}

scenario_units_generated() {
  reset_root
  run_deploy || fail "deploy"
  local u
  u="$GITORG_ROOT/releases/$APPROVED_SHA/systemd/gitorg-api.service.d-override.conf"
  [ -f "$u" ] || fail "no unit override"
  grep -q WorkingDirectory "$u" || fail "no workdir"
  grep -q ExecStart "$u" || fail "no exec"
  grep -q healthwatch "$GITORG_ROOT/releases/$APPROVED_SHA/systemd/gitorg-api.service.d-override.conf" \
    || grep -q Healthwatch "$GITORG_ROOT/releases/$APPROVED_SHA/systemd/"*.conf \
    || grep -q PRESERVE "$GITORG_ROOT/releases/$APPROVED_SHA/systemd/EXPECTED" \
    || fail "no healthwatch note"
  pass "units_generated"
}

assert_node_npm_exact || fail "node/npm pin"
case "$SCENARIO" in
  happy) scenario_happy ;;
  same_sha_redeploy) scenario_same_sha_redeploy ;;
  multi_release_rollback) scenario_multi_release_rollback ;;
  backup_window) scenario_backup_window ;;
  lock_conflict) scenario_lock_conflict ;;
  bad_artifact) scenario_bad_artifact ;;
  bad_node) scenario_bad_node ;;
  bad_sha) scenario_bad_sha ;;
  disk_full) scenario_disk_full ;;
  disk_full_remote) scenario_disk_full_remote ;;
  npm_ci_fail) scenario_npm_ci_fail ;;
  migrate_fail) scenario_migrate_fail ;;
  pending_migrations_stop) scenario_pending_migrations_stop ;;
  api2_down) scenario_api2_down ;;
  api1_down) scenario_api1_down ;;
  worker_down) scenario_worker_down ;;
  nginx_fail) scenario_nginx_fail ;;
  frontend_switch_fail) scenario_frontend_switch_fail ;;
  ref_write_fail) scenario_ref_write_fail ;;
  rollback_fail) scenario_rollback_fail ;;
  rollback_success) scenario_rollback_success ;;
  bypass_denied) scenario_bypass_denied ;;
  df_fail_closed) scenario_df_fail_closed ;;
  uploads_oneshot) scenario_uploads_oneshot ;;
  ssh_disconnect) scenario_ssh_disconnect ;;
  units_generated) scenario_units_generated ;;
  *) fail "unknown $SCENARIO" ;;
esac
