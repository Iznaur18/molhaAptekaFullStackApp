#!/usr/bin/env bash
# B2.7C.3 — harness: real orchestrator + remote executor (lab-remote).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

LAB_ROOT="${LAB_ROOT:-/tmp/gitorg-b27c3-lab}"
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
export EXECUTE_LIVE=0
export DEPLOY_PHASE=execute
export MIGRATIONS_BACKWARD_COMPATIBLE=0
export DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-100}"
export DISK_NEED_MB_LOCAL="${DISK_NEED_MB_LOCAL:-100}"

mkdir -p "$LAB_ROOT"
fail() { echo "[b27c3][FAIL] $*" >&2; echo "SCENARIO=$SCENARIO RESULT=FAIL REASON=$*" >"$REPORT"; exit 1; }
pass() { echo "[b27c3][PASS] $*"; echo "SCENARIO=$SCENARIO RESULT=PASS $*" >"$REPORT"; }

reset_root() {
  rm -rf "$GITORG_ROOT" "$LOCAL_LOCK_DIR" "$BUILD_ROOT"
  mkdir -p "$GITORG_ROOT"
  unset SIM_API2_DOWN SIM_API1_DOWN SIM_WORKER_DOWN SIM_NGINX_FAIL \
    SIM_FRONTEND_SWITCH_FAIL SIM_BAD_ARTIFACT SIM_NPM_CI_FAIL SIM_MIGRATE_FAIL \
    SIM_ROLLBACK_FAIL SIM_REF_WRITE_FAIL SIM_BACKUP_PROCESS SIM_UPLOADS_ONESHOT_HELD \
    SIM_BAD_MANIFEST SIM_FRONTEND_MV_FAIL SIM_SLEEP_DURING_DEPLOY \
    SIM_EMERGENCY_RESTORE_FAIL SIM_CRASH_AFTER_SWITCH
  export DEPLOY_PHASE=execute
  safe_release_init_root "$GITORG_ROOT"
  echo ok >"$GITORG_ROOT/nginx.ok"
  echo "secret=do-not-ship" >"$GITORG_ROOT/server/.env"
  echo "upload-keep" >"$GITORG_ROOT/server/uploads/keep.bin"
  echo "private-keep" >"$GITORG_ROOT/server/uploads/private/secret.bin"
}

run_deploy() { bash "$REPO_ROOT/scripts/safe-deploy-prod.sh"; }
run_rollback() { bash "$REPO_ROOT/scripts/safe-rollback.sh"; }

sha_now() { safe_release_current_sha "$GITORG_ROOT"; }

scenario_happy() {
  reset_root
  run_deploy || fail "deploy"
  [ "$(sha_now)" = "$APPROVED_SHA" ] || fail "sha"
  [ -f "$GITORG_ROOT/server/uploads/keep.bin" ] || fail "uploads lost"
  [ -f "$GITORG_ROOT/server/uploads/private/secret.bin" ] || fail "private lost"
  grep -q 'secret=do-not-ship' "$GITORG_ROOT/server/.env" || fail "env lost"
  [ ! -d "$REMOTE_LOCK_DIR" ] || fail "lock not released"
  adapter_verify_frontend_served "$GITORG_ROOT" "$APPROVED_SHA" || fail "frontend target"
  grep -q '"status":"ok"' "$GITORG_ROOT/releases/$APPROVED_SHA/app/server/health.json" \
    || fail "health status"
  pass "happy"
}

scenario_same_sha_redeploy() {
  reset_root
  run_deploy || fail "first"
  run_deploy || fail "second same sha"
  [ "$(sha_now)" = "$APPROVED_SHA" ] || fail "sha"
  pass "same_sha_redeploy"
}

scenario_plan_readonly() {
  reset_root
  local before afte
  before="$(find "$GITORG_ROOT" -type f | sort | sha256sum | awk '{print $1}')"
  DEPLOY_PHASE=plan run_deploy || fail "plan"
  after="$(find "$GITORG_ROOT" -type f | sort | sha256sum | awk '{print $1}')"
  [ "$before" = "$after" ] || fail "PLAN mutated files"
  [ "$(sha_now)" = "seed" ] || fail "plan changed sha"
  pass "plan_readonly"
}

scenario_prepare_no_live() {
  reset_root
  DEPLOY_PHASE=prepare run_deploy || fail "prepare"
  [ "$(sha_now)" = "seed" ] || fail "prepare switched live sha=$(sha_now)"
  [ -d "$GITORG_ROOT/releases/$APPROVED_SHA" ] || fail "prepare did not stage"
  grep -q seed-live-frontend "$GITORG_ROOT/client/dist/index.html" || fail "frontend changed"
  pass "prepare_no_live"
}

scenario_prod_rejects_fixture() {
  reset_root
  local log="$LAB_ROOT/prod_fixture.log"
  if GITORG_DEPLOY_MODE=production CONTOUR=fixture SAFE_DEPLOY_ADAPTER=lab-remote \
    DEPLOY_PHASE=execute bash "$REPO_ROOT/scripts/safe-deploy-prod.sh" >"$log" 2>&1; then
    fail "production accepted fixture"
  fi
  grep -qi fixture "$log" || fail "no fixture error"
  pass "prod_rejects_fixture"
}

scenario_uploads_env_preserved() {
  reset_root
  run_deploy || fail "deploy"
  grep -q upload-keep "$GITORG_ROOT/server/uploads/keep.bin" || fail "uploads"
  grep -q private-keep "$GITORG_ROOT/server/uploads/private/secret.bin" || fail "private"
  grep -q secret=do-not-ship "$GITORG_ROOT/server/.env" || fail "env"
  [ -f "$GITORG_ROOT/releases/$APPROVED_SHA/app/server/uploads/keep.bin" ] \
    || fail "release uploads not wired to canonical"
  local link
  link="$(readlink "$GITORG_ROOT/releases/$APPROVED_SHA/app/server/uploads" 2>/dev/null || true)"
  if [ -n "$link" ]; then
    echo "$link" | grep -q "server/uploads" || fail "uploads not canonical link=$link"
  fi
  pass "uploads_env_preserved"
}

scenario_bootstrap_legacy_node20() {
  reset_root
  rm -f "$GITORG_ROOT/current.ref" "$GITORG_ROOT/backend.ref" "$GITORG_ROOT/frontend.ref"
  mkdir -p "$GITORG_ROOT/server/node_modules/leftpad" "$GITORG_ROOT/serve"
  echo "legacy-mod" >"$GITORG_ROOT/server/node_modules/leftpad/index.js"
  echo "module.exports=1" >"$GITORG_ROOT/server/index.js"
  echo "legacy-fe" >"$GITORG_ROOT/client/dist/index.html"
  echo "legacy-asset" >"$GITORG_ROOT/client/dist/app.js"
  BOOTSTRAP_ON_PREPARE=1
  export BOOTSTRAP_ON_PREPARE
  DEPLOY_PHASE=prepare run_deploy || fail "prepare bootstrap"
  [ -d "$GITORG_ROOT/releases/existing" ] || fail "no bootstrap release"
  grep -q '/usr/bin/node' "$GITORG_ROOT/releases/existing/runtime" || fail "not node20 runtime"
  [ -f "$GITORG_ROOT/releases/existing/app/server/node_modules/leftpad/index.js" ] \
    || fail "bootstrap dropped node_modules"
  [ ! -f "$GITORG_ROOT/releases/existing/dist/index.html" ] && fail "no dist"
  grep -q legacy-fe "$GITORG_ROOT/releases/existing/dist/index.html" || fail "fake frontend?"
  [ "$(sha_now)" = "existing" ] || fail "bootstrap current=$(sha_now)"
  unset BOOTSTRAP_ON_PREPARE
  DEPLOY_PHASE=execute run_deploy || fail "cutover from legacy"
  [ "$(sha_now)" = "$APPROVED_SHA" ] || fail "cutover sha=$(sha_now)"
  local new_rt
  new_rt="$(tr -d '\r\n' <"$GITORG_ROOT/releases/$APPROVED_SHA/runtime")"
  echo "$new_rt" | grep -q node || fail "new runtime missing"
  run_rollback || fail "rollback to legacy"
  [ "$(sha_now)" = "existing" ] || fail "rollback sha=$(sha_now) expected existing"
  grep -q '/usr/bin/node' "$GITORG_ROOT/releases/existing/runtime" || fail "legacy runtime lost"
  pass "bootstrap_legacy_node20"
}

scenario_abc_failed_c_restores_b() {
  reset_root
  local sha_a sha_b sha_c
  sha_a="$(git -C "$REPO_ROOT" rev-parse HEAD~2)"
  sha_b="$(git -C "$REPO_ROOT" rev-parse HEAD~1)"
  sha_c="$(git -C "$REPO_ROOT" rev-parse HEAD)"
  APPROVED_SHA="$sha_a" BUILD_ROOT="$LAB_ROOT/build-$sha_a" run_deploy || fail "A"
  APPROVED_SHA="$sha_b" BUILD_ROOT="$LAB_ROOT/build-$sha_b" run_deploy || fail "B"
  [ "$(sha_now)" = "$sha_b" ] || fail "expected B got $(sha_now)"
  export SIM_API2_DOWN=1
  APPROVED_SHA="$sha_c" BUILD_ROOT="$LAB_ROOT/build-$sha_c" run_deploy && fail "C should fail"
  [ "$(sha_now)" = "$sha_b" ] || fail "failed C restored $(sha_now) not B"
  pass "abc_failed_c_restores_b"
}

scenario_rollback_fail_no_false_ok() {
  reset_root
  run_deploy || fail "deploy"
  export SIM_ROLLBACK_FAIL=1
  local log="$LAB_ROOT/rb_fail.log"
  if run_rollback >"$log" 2>&1; then fail "rollback should fail"; fi
  grep -q 'ROLLBACK_OK' "$log" && fail "false ROLLBACK_OK"
  grep -q 'SAFE_ROLLBACK_OK' "$log" && fail "false SAFE_ROLLBACK_OK"
  pass "rollback_fail_no_false_ok"
}

scenario_wrong_node_before_npm() {
  reset_root
  local log="$LAB_ROOT/wrong_node.log"
  if NODE_BIN_TARGET="/usr/bin/false" SKIP_SERVER_DEPS_IN_LAB=0 SKIP_SERVER_DEPS=0 \
    run_deploy >"$log" 2>&1; then
    fail "wrong node accepted"
  fi
  grep -qiE 'Node|node' "$log" || fail "no node error"
  pass "wrong_node_before_npm"
}

scenario_bad_manifest() {
  reset_root
  # Deliver happens inside deploy; corrupt after prepare by invoking verify path:
  # run prepare then mutate — use execute after writing bad manifest via env hook.
  DEPLOY_PHASE=prepare run_deploy || fail "prepare"
  local man="$GITORG_ROOT/incoming/$APPROVED_SHA/MANIFEST.sha256"
  [ -f "$man" ] || fail "no manifest"
  echo "deadbeef  dist.tgz" >"$man"
  local token
  acq_out="$(mktemp)"
  GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire >"$acq_out"
  token="$(parse_lock_token_from_file "$acq_out")"
  rm -f "$acq_out"
  if DEPLOY_LOCK_TOKEN="$token" APPROVED_SHA="$APPROVED_SHA" \
    GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab DEPLOY_PHASE=execute \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" deploy; then
    fail "bad manifest accepted"
  fi
  DEPLOY_LOCK_TOKEN="$token" GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" release-lock || true
  pass "bad_manifest"
}

scenario_first_incoming_mkdir() {
  reset_root
  rm -rf "$GITORG_ROOT/incoming"
  [ ! -d "$GITORG_ROOT/incoming" ] || fail "incoming still there"
  run_deploy || fail "deploy without incoming"
  [ -d "$GITORG_ROOT/incoming/$APPROVED_SHA" ] || fail "incoming not created"
  pass "first_incoming_mkdir"
}

scenario_multi_release_rollback() {
  reset_root
  run_deploy || fail "r1"
  local s2="secondrelease000000000000000000000001"
  mkdir -p "$GITORG_ROOT/releases/$s2/app/server" "$GITORG_ROOT/releases/$s2/dist"
  printf 'sha=%s\n' "$s2" >"$GITORG_ROOT/releases/$s2/RELEASE"
  printf '{"status":"ok"}\n' >"$GITORG_ROOT/releases/$s2/app/server/health.json"
  echo "fe2" >"$GITORG_ROOT/releases/$s2/dist/index.html"
  echo "fe2a" >"$GITORG_ROOT/releases/$s2/dist/app.js"
  printf '/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node' >"$GITORG_ROOT/releases/$s2/runtime"
  mkdir -p "$GITORG_ROOT/releases/$s2/systemd"
  echo "node_bin=/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node" \
    >"$GITORG_ROOT/releases/$s2/systemd/EXPECTED"
  echo "[Service]" >"$GITORG_ROOT/releases/$s2/systemd/gitorg-api.service.d-override.conf"
  printf '/usr/bin/node' >"$GITORG_ROOT/releases/$APPROVED_SHA/runtime"
  safe_release_set_ref "$GITORG_ROOT" previous "releases/$APPROVED_SHA"
  safe_release_set_ref "$GITORG_ROOT" current "releases/$s2"
  safe_release_set_ref "$GITORG_ROOT" backend "releases/$s2"
  safe_release_set_ref "$GITORG_ROOT" frontend "releases/$s2"
  adapter_switch_frontend_live "$GITORG_ROOT" "$s2"
  local s3="thirdrelease0000000000000000000000001"
  mkdir -p "$GITORG_ROOT/releases/$s3/app/server" "$GITORG_ROOT/releases/$s3/dist"
  printf 'sha=%s\n' "$s3" >"$GITORG_ROOT/releases/$s3/RELEASE"
  printf '{"status":"ok"}\n' >"$GITORG_ROOT/releases/$s3/app/server/health.json"
  echo "fe3" >"$GITORG_ROOT/releases/$s3/dist/index.html"
  echo "fe3a" >"$GITORG_ROOT/releases/$s3/dist/app.js"
  printf '/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node' >"$GITORG_ROOT/releases/$s3/runtime"
  mkdir -p "$GITORG_ROOT/releases/$s3/systemd"
  echo "node_bin=/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node" \
    >"$GITORG_ROOT/releases/$s3/systemd/EXPECTED"
  echo "[Service]" >"$GITORG_ROOT/releases/$s3/systemd/gitorg-api.service.d-override.conf"
  safe_release_set_ref "$GITORG_ROOT" previous "releases/$s2"
  safe_release_set_ref "$GITORG_ROOT" current "releases/$s3"
  safe_release_set_ref "$GITORG_ROOT" backend "releases/$s3"
  safe_release_set_ref "$GITORG_ROOT" frontend "releases/$s3"
  adapter_switch_frontend_live "$GITORG_ROOT" "$s3"
  run_rollback || fail "rollback"
  [ "$(sha_now)" = "$s2" ] || fail "expected s2 got $(sha_now)"
  local rt
  rt="$(tr -d '\r\n' <"$(safe_release_resolve "$GITORG_ROOT" current)/runtime")"
  echo "$rt" | grep -q 'node-v24.24.0' || fail "runtime not 24 after rollback to s2"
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
  mkdir -p "$LAB_ROOT/app/server/scripts/migrations"
  echo "m1" >"$LAB_ROOT/app/server/scripts/migrations/.lab-pending"
  if safe_deploy_migrations_gate "$LAB_ROOT/app" 0 0; then fail "should stop"; fi
  if safe_deploy_migrations_gate "$LAB_ROOT/app" 1 0; then
    fail "compat must not allow pending>0"
  fi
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
  DEPLOY_PHASE=prepare run_deploy || fail "prepare"
  local acq_out
  acq_out="$(mktemp)"
  GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire >"$acq_out"
  local token
  token="$(parse_lock_token_from_file "$acq_out")"
  rm -f "$acq_out"
  [ -n "$token" ] || fail "empty token"
  SIM_SLEEP_DURING_DEPLOY=8 DEPLOY_LOCK_TOKEN="$token" APPROVED_SHA="$APPROVED_SHA" \
    GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab DEPLOY_PHASE=execute \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" deploy &
  local exec_pid=$!
  local i
  for i in 1 2 3 4 5 6 7 8 9 10; do
    [ -f "$REMOTE_LOCK_DIR/executor.pid" ] && break
    sleep 0.2
  done
  [ -f "$REMOTE_LOCK_DIR/executor.pid" ] || fail "executor.pid missing during deploy"
  if DEPLOY_LOCK_TOKEN="$token" GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" release-lock; then
    fail "release-lock succeeded while executor running"
  fi
  [ -d "$REMOTE_LOCK_DIR" ] || fail "lock released while executor running"
  kill "$exec_pid" 2>/dev/null || true
  wait "$exec_pid" 2>/dev/null || true
  sleep 0.2
  # After kill, executor pid may linger stale; operator release only if process dead.
  if kill -0 "$(tr -d '\r\n' <"$REMOTE_LOCK_DIR/executor.pid" 2>/dev/null || echo 0)" 2>/dev/null; then
    fail "executor still alive after kill"
  fi
  rm -f "$REMOTE_LOCK_DIR/executor.pid" "$REMOTE_LOCK_DIR/executor.token" \
    "$REMOTE_LOCK_DIR/executor.start"
  DEPLOY_LOCK_TOKEN="$token" GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" release-lock || fail "release after death"
  pass "ssh_disconnect_executor_holds_lock"
}

scenario_units_generated() {
  reset_root
  run_deploy || fail "deploy"
  local u
  u="$GITORG_ROOT/releases/$APPROVED_SHA/systemd/gitorg-api.service.d-override.conf"
  [ -f "$u" ] || fail "no unit override"
  grep -q WorkingDirectory "$u" || fail "no workdir"
  grep -q ExecStart "$u" || fail "no exec"
  grep -q PRESERVE "$GITORG_ROOT/releases/$APPROVED_SHA/systemd/EXPECTED" \
    || fail "no healthwatch note"
  pass "units_generated"
}

scenario_apply_systemd_zero_blocks() {
  local log="$LAB_ROOT/apply0.log"
  if GITORG_DEPLOY_MODE=production DEPLOY_PHASE=execute EXECUTE_LIVE=1 APPLY_SYSTEMD=0 \
    bash -c 'source "$1/scripts/lib/deploy-guards.sh"; assert_execute_cutover_allowed' \
    _ "$REPO_ROOT" >"$log" 2>&1; then
    fail "APPLY_SYSTEMD=0 allowed production cutover"
  fi
  grep -q 'APPLY_SYSTEMD=0' "$log" || fail "no APPLY_SYSTEMD error"
  pass "apply_systemd_zero_blocks"
}

scenario_empty_manifest() {
  reset_root
  DEPLOY_PHASE=prepare run_deploy || fail "prepare"
  local man="$GITORG_ROOT/incoming/$APPROVED_SHA/MANIFEST.sha256"
  [ -f "$man" ] || fail "no manifest"
  : >"$man"
  local token acq_out
  acq_out="$(mktemp)"
  GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire >"$acq_out"
  token="$(parse_lock_token_from_file "$acq_out")"
  rm -f "$acq_out"
  if DEPLOY_LOCK_TOKEN="$token" APPROVED_SHA="$APPROVED_SHA" \
    GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab DEPLOY_PHASE=execute \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" deploy; then
    fail "empty manifest accepted"
  fi
  DEPLOY_LOCK_TOKEN="$token" GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" release-lock
  pass "empty_manifest"
}

scenario_second_acquire_keeps_flock() {
  reset_root
  local acq_out token1
  acq_out="$(mktemp)"
  GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire >"$acq_out"
  token1="$(parse_lock_token_from_file "$acq_out")"
  rm -f "$acq_out"
  [ -d "$REMOTE_LOCK_DIR" ] || fail "first lock missing"
  local oneshot meta
  oneshot="$(uploads_oneshot_lock_path)"
  meta="${oneshot}.holder.meta"
  [ -f "$meta" ] || [ -f "${oneshot}.held-by-deploy" ] || fail "flock not held"
  if GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire; then
    fail "second acquire should fail"
  fi
  [ -d "$REMOTE_LOCK_DIR" ] || fail "first lock dir gone"
  grep -qx "$token1" "$REMOTE_LOCK_DIR/token" || fail "first token lost"
  [ -f "$meta" ] || [ -f "${oneshot}.held-by-deploy" ] || fail "first flock released"
  grep -q "token=$token1" "$meta" 2>/dev/null || [ -f "${oneshot}.held-by-deploy" ] \
    || fail "holder token mismatch"
  DEPLOY_LOCK_TOKEN="$token1" GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" release-lock || fail "owner release"
  pass "second_acquire_keeps_flock"
}

scenario_restore_fail_keeps_lock() {
  reset_root
  export SIM_API2_DOWN=1 SIM_EMERGENCY_RESTORE_FAIL=1
  if run_deploy; then fail "deploy should fail"; fi
  [ -d "$REMOTE_LOCK_DIR" ] || fail "lock released after restore fail"
  [ -f "$REMOTE_LOCK_DIR/KEEP_RECOVERY" ] || fail "no KEEP_RECOVERY"
  pass "restore_fail_keeps_lock"
}

scenario_bundle_verify_outside_repo() {
  reset_root
  DEPLOY_PHASE=prepare run_deploy || fail "prepare"
  local bundle="$GITORG_ROOT/incoming/$APPROVED_SHA/bundle.git"
  [ -f "$bundle" ] || fail "no bundle"
  (
    cd /tmp
    verify_git_bundle "$bundle"
  ) || fail "bundle verify outside repo"
  pass "bundle_verify_outside_repo"
}

scenario_unresolved_recovery_blocks_release() {
  reset_root
  export SIM_CRASH_AFTER_SWITCH=1
  if run_deploy; then fail "crash deploy should fail"; fi
  [ -f "$GITORG_ROOT/locks/recovery.state" ] || fail "recovery.state missing after crash"
  [ -d "$REMOTE_LOCK_DIR" ] || fail "lock released after crash"
  local token
  token="$(tr -d '\r\n' <"$REMOTE_LOCK_DIR/token")"
  if DEPLOY_LOCK_TOKEN="$token" GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" release-lock; then
    fail "release-lock allowed with recovery.state"
  fi
  [ -d "$REMOTE_LOCK_DIR" ] || fail "lock removed despite recovery"
  [ -f "$GITORG_ROOT/locks/recovery.state" ] || fail "recovery.state lost"
  if GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire; then
    fail "acquire allowed with recovery.state"
  fi
  if safe_release_snapshot_live "$GITORG_ROOT"; then
    fail "snapshot overwrite allowed with recovery.state"
  fi
  pass "unresolved_recovery_blocks_release"
}

scenario_prepared_source_tamper() {
  reset_root
  DEPLOY_PHASE=prepare run_deploy || fail "prepare"
  echo "tamper" >>"$GITORG_ROOT/releases/$APPROVED_SHA/app/server/package.json"
  local token acq_out
  acq_out="$(mktemp)"
  GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" acquire >"$acq_out"
  token="$(parse_lock_token_from_file "$acq_out")"
  rm -f "$acq_out"
  if DEPLOY_LOCK_TOKEN="$token" APPROVED_SHA="$APPROVED_SHA" \
    GITORG_ROOT="$GITORG_ROOT" REMOTE_LOCK_DIR="$REMOTE_LOCK_DIR" \
    SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab DEPLOY_PHASE=execute \
    bash "$REPO_ROOT/scripts/safe-deploy-remote.sh" deploy; then
    fail "tampered prepared release accepted"
  fi
  pass "prepared_source_tamper"
}

scenario_legacy_rollback_live_cwd() {
  reset_root
  rm -f "$GITORG_ROOT/current.ref" "$GITORG_ROOT/backend.ref" "$GITORG_ROOT/frontend.ref"
  mkdir -p "$GITORG_ROOT/server/node_modules/leftpad"
  echo "legacy-mod" >"$GITORG_ROOT/server/node_modules/leftpad/index.js"
  echo "module.exports=1" >"$GITORG_ROOT/server/index.js"
  echo "legacy-fe" >"$GITORG_ROOT/client/dist/index.html"
  echo "legacy-asset" >"$GITORG_ROOT/client/dist/app.js"
  BOOTSTRAP_ON_PREPARE=1
  export BOOTSTRAP_ON_PREPARE
  DEPLOY_PHASE=prepare run_deploy || fail "prepare bootstrap"
  unset BOOTSTRAP_ON_PREPARE
  DEPLOY_PHASE=execute run_deploy || fail "cutover"
  run_rollback || fail "rollback"
  grep -q "workdir=$GITORG_ROOT/server" "$GITORG_ROOT/run/gitorg-api.runtime" \
    || fail "legacy rollback cwd is not live server"
  grep -q "releases/existing/app/server" "$GITORG_ROOT/run/gitorg-api.runtime" \
    && fail "legacy rollback cwd still releases/existing"
  pass "legacy_rollback_live_cwd"
}

scenario_frontend_mv_fail_keeps_dist() {
  reset_root
  export SIM_FRONTEND_MV_FAIL=1
  if run_deploy; then fail "should fail"; fi
  grep -q seed-live-frontend "$GITORG_ROOT/client/dist/index.html" || fail "live dist lost"
  [ -f "$GITORG_ROOT/client/dist/assets/seed.js" ] || fail "live asset lost"
  [ "$(sha_now)" = "seed" ] || fail "sha changed after mv fail"
  [ ! -d "$REMOTE_LOCK_DIR" ] || fail "lock kept after successful restore"
  [ ! -f "$REMOTE_LOCK_DIR/KEEP_RECOVERY" ] || fail "KEEP_RECOVERY after restored mv fail"
  pass "frontend_mv_fail_keeps_dist"
}

scenario_health_status_only() {
  reset_root
  run_deploy || fail "deploy"
  local body
  body="$(cat "$GITORG_ROOT/releases/$APPROVED_SHA/app/server/health.json")"
  echo "$body" | grep -q '"status"' || fail "no status"
  echo "$body" | grep -q '"sha"' && fail "health must not require sha"
  pass "health_status_only"
}

assert_node_npm_exact || fail "node/npm pin"
case "$SCENARIO" in
  happy) scenario_happy ;;
  same_sha_redeploy) scenario_same_sha_redeploy ;;
  plan_readonly) scenario_plan_readonly ;;
  prepare_no_live) scenario_prepare_no_live ;;
  prod_rejects_fixture) scenario_prod_rejects_fixture ;;
  uploads_env_preserved) scenario_uploads_env_preserved ;;
  bootstrap_legacy_node20) scenario_bootstrap_legacy_node20 ;;
  abc_failed_c_restores_b) scenario_abc_failed_c_restores_b ;;
  rollback_fail_no_false_ok) scenario_rollback_fail_no_false_ok ;;
  wrong_node_before_npm) scenario_wrong_node_before_npm ;;
  bad_manifest) scenario_bad_manifest ;;
  first_incoming_mkdir) scenario_first_incoming_mkdir ;;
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
  health_status_only) scenario_health_status_only ;;
  apply_systemd_zero_blocks) scenario_apply_systemd_zero_blocks ;;
  empty_manifest) scenario_empty_manifest ;;
  second_acquire_keeps_flock) scenario_second_acquire_keeps_flock ;;
  restore_fail_keeps_lock) scenario_restore_fail_keeps_lock ;;
  bundle_verify_outside_repo) scenario_bundle_verify_outside_repo ;;
  frontend_mv_fail_keeps_dist) scenario_frontend_mv_fail_keeps_dist ;;
  unresolved_recovery_blocks_release) scenario_unresolved_recovery_blocks_release ;;
  prepared_source_tamper) scenario_prepared_source_tamper ;;
  legacy_rollback_live_cwd) scenario_legacy_rollback_live_cwd ;;
  *) fail "unknown $SCENARIO" ;;
esac
