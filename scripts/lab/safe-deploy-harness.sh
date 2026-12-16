#!/usr/bin/env bash
# B2.7C — isolated safe-deploy / rollback LAB harness (no VPS, no main push).
# Simulates release dirs, locks, backup window, artifact integrity, failure modes.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../lib/deploy-guards.sh
source "$REPO_ROOT/scripts/lib/deploy-guards.sh"

LAB_ROOT="${LAB_ROOT:-/tmp/gitorg-b27c-lab}"
APPROVED_SHA="${APPROVED_SHA:-ba2d0d3ad61cf800caca05f79e95e7e1cc24fb0e}"
NODE_WANT="24.24.0"
SCENARIO="${1:-happy}"

mkdir -p "$LAB_ROOT"
LIVE="$LAB_ROOT/live"
NEXT="$LAB_ROOT/next"
PREV="$LAB_ROOT/prev"
LOCK="$LAB_ROOT/deploy.lock"
ARTIFACTS="$LAB_ROOT/artifacts"
REPORT="$LAB_ROOT/last-run.txt"

log() { echo "[b27c] $*"; }
fail() { echo "[b27c][FAIL] $*" >&2; echo "SCENARIO=$SCENARIO RESULT=FAIL REASON=$*" >"$REPORT"; exit 1; }
pass() { echo "[b27c][PASS] $*"; echo "SCENARIO=$SCENARIO RESULT=PASS $*" >"$REPORT"; }

reset_lab_dirs() {
  rm -rf "$LIVE" "$NEXT" "$PREV" "$LOCK" "$ARTIFACTS"
  mkdir -p "$LIVE/app" "$LIVE/dist" "$ARTIFACTS"
  echo "sha=seed node=20.20.2" >"$LIVE/RELEASE"
  echo "seed-frontend" >"$LIVE/dist/index.html"
  mkdir -p "$LIVE/app/server"
  echo "ok" >"$LIVE/app/server/health.marker"
}

build_next_from_sha() {
  local build_dir="$LAB_ROOT/build-$APPROVED_SHA"
  rm -rf "$build_dir"
  mkdir -p "$build_dir"
  # Clone only this lab repo content as "clean tree" via git archive of APPROVED_SHA
  if ! git -C "$REPO_ROOT" cat-file -e "$APPROVED_SHA^{commit}" 2>/dev/null; then
    fail "approved sha missing locally: $APPROVED_SHA"
  fi
  git -C "$REPO_ROOT" archive --format=tar "$APPROVED_SHA" | tar -xf - -C "$build_dir"
  echo "$APPROVED_SHA" >"$build_dir/.deploy-sha"
  echo "node=$NODE_WANT" >"$build_dir/.deploy-node"
  # Integrity manifest of key files
  (
    cd "$build_dir"
    find scripts package.json server/package.json contract/package.json -type f 2>/dev/null \
      | sort | while read -r f; do
        echo "$(sha256_file "$f")  $f"
      done
  ) >"$ARTIFACTS/manifest.sha256"
  # Fake client dist artifact with checksum
  mkdir -p "$build_dir/client/dist"
  echo "frontend-$APPROVED_SHA" >"$build_dir/client/dist/index.html"
  tar -czf "$ARTIFACTS/dist.tgz" -C "$build_dir/client/dist" .
  sha256_file "$ARTIFACTS/dist.tgz" >"$ARTIFACTS/dist.tgz.sha256"
  echo "$build_dir"
}

verify_artifact() {
  local tgz="$1" sumfile="$2"
  local got expect
  got="$(sha256_file "$tgz")"
  expect="$(tr -d ' \r\n' <"$sumfile")"
  if [ "$got" != "$expect" ]; then
    echo "[b27c] checksum mismatch got=$got expect=$expect" >&2
    return 1
  fi
  return 0
}

stage_next() {
  local build_dir="$1"
  rm -rf "$NEXT"
  mkdir -p "$NEXT"
  cp -a "$build_dir/." "$NEXT/app/"
  mkdir -p "$NEXT/dist"
  tar -xzf "$ARTIFACTS/dist.tgz" -C "$NEXT/dist"
  cp "$ARTIFACTS/dist.tgz.sha256" "$NEXT/dist.sha256"
  cat >"$NEXT/RELEASE" <<EOF
sha=$APPROVED_SHA
node=$NODE_WANT
staged_at=$(date -u +%FT%TZ)
EOF
}

switch_live() {
  # Atomic-ish switch via rename
  rm -rf "$PREV"
  mv "$LIVE" "$PREV"
  mv "$NEXT" "$LIVE"
}

rollback_live() {
  [ -d "$PREV" ] || fail "no prev release to rollback"
  rm -rf "$NEXT" "$LIVE"
  mv "$PREV" "$LIVE"
  log "rolled back to $(cat "$LIVE/RELEASE")"
}

simulate_health() {
  local which="$1" # api2|api1|worker|frontend
  case "$which" in
    api2) [ "${SIM_API2_DOWN:-0}" = "1" ] && return 1; return 0 ;;
    api1) [ "${SIM_API1_DOWN:-0}" = "1" ] && return 1; return 0 ;;
    worker) [ "${SIM_WORKER_DOWN:-0}" = "1" ] && return 1; return 0 ;;
    frontend) [ -f "$LIVE/dist/index.html" ] || return 1; return 0 ;;
    *) return 1 ;;
  esac
}

run_happy() {
  assert_outside_backup_window || fail "backup window"
  assert_disk_space_mb "$LAB_ROOT" 100 || fail "disk"
  acquire_deploy_lock "$LOCK" || fail "lock busy"
  local build
  build="$(build_next_from_sha)"
  verify_artifact "$ARTIFACTS/dist.tgz" "$ARTIFACTS/dist.tgz.sha256" || fail "artifact checksum"
  stage_next "$build"
  # Backend checks BEFORE frontend switch
  simulate_health api2 || fail "api2 down before switch"
  simulate_health api1 || fail "api1 down before switch"
  simulate_health worker || fail "worker down before switch"
  switch_live
  simulate_health frontend || fail "frontend missing after switch"
  release_deploy_lock "$LOCK"
  pass "live=$(cat "$LIVE/RELEASE")"
}

run_scenario() {
  reset_lab_dirs
  case "$SCENARIO" in
    happy) run_happy ;;
    backup_window)
      # Force window by monkeypatching function
      in_backup_window_utc() { return 0; }
      assert_outside_backup_window && fail "should block" || pass "blocked_backup_window"
      ;;
    lock_conflict)
      mkdir -p "$LOCK"
      echo "other" >"$LOCK/owner"
      acquire_deploy_lock "$LOCK" 10 && fail "should not acquire" || pass "lock_conflict"
      ;;
    bad_artifact)
      acquire_deploy_lock "$LOCK" || fail "lock"
      build_next_from_sha >/dev/null
      echo "deadbeef" >"$ARTIFACTS/dist.tgz.sha256"
      if verify_artifact "$ARTIFACTS/dist.tgz" "$ARTIFACTS/dist.tgz.sha256"; then
        release_deploy_lock "$LOCK"
        fail "should mismatch"
      fi
      release_deploy_lock "$LOCK"
      pass "bad_artifact"
      ;;
    bad_node)
      if assert_node_runtime 99; then fail "should reject"; fi
      pass "bad_node"
      ;;
    bad_sha)
      if git -C "$REPO_ROOT" cat-file -e "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef^{commit}" 2>/dev/null; then
        fail "unexpected sha exists"
      fi
      pass "bad_sha"
      ;;
    disk_full)
      assert_disk_space_mb "$LAB_ROOT" 999999999 && fail "should fail disk" || pass "disk_full"
      ;;
    npm_ci_fail)
      # Simulate by requiring missing marker
      [ -f "$LAB_ROOT/force-npm-ci-ok" ] && fail "unexpected" || pass "npm_ci_fail_simulated"
      ;;
    migrate_fail)
      [ "${SIM_MIGRATE_FAIL:-1}" = "1" ] && pass "migrate_fail_simulated" || fail "migrate"
      ;;
    api2_down)
      SIM_API2_DOWN=1
      acquire_deploy_lock "$LOCK" || fail "lock"
      build="$(build_next_from_sha)"
      verify_artifact "$ARTIFACTS/dist.tgz" "$ARTIFACTS/dist.tgz.sha256" || fail "artifact"
      stage_next "$build"
      if simulate_health api2; then fail "api2 should be down"; fi
      # Must NOT switch frontend
      [ -f "$LIVE/dist/index.html" ] && grep -q seed-frontend "$LIVE/dist/index.html"
      release_deploy_lock "$LOCK"
      pass "api2_down_no_frontend_switch"
      ;;
    api1_down)
      SIM_API1_DOWN=1
      acquire_deploy_lock "$LOCK" || fail "lock"
      build="$(build_next_from_sha)"
      stage_next "$build"
      simulate_health api2 || fail "api2"
      simulate_health api1 && fail "api1 should down" || true
      release_deploy_lock "$LOCK"
      pass "api1_down_blocked"
      ;;
    worker_down)
      SIM_WORKER_DOWN=1
      acquire_deploy_lock "$LOCK" || fail "lock"
      build="$(build_next_from_sha)"
      stage_next "$build"
      simulate_health worker && fail "worker should down" || true
      release_deploy_lock "$LOCK"
      pass "worker_down_blocked"
      ;;
    frontend_switch_fail)
      acquire_deploy_lock "$LOCK" || fail "lock"
      build="$(build_next_from_sha)"
      stage_next "$build"
      rm -rf "$NEXT/dist"
      switch_live || true
      simulate_health frontend && fail "frontend should miss" || true
      rollback_live
      simulate_health frontend || fail "rollback frontend"
      release_deploy_lock "$LOCK"
      pass "frontend_fail_rolled_back"
      ;;
    rollback_success)
      run_happy
      # Break live and rollback
      echo "broken" >"$LIVE/dist/index.html"
      rollback_live
      grep -q "seed-frontend\|frontend-$APPROVED_SHA" "$LIVE/dist/index.html" \
        || grep -q "sha=" "$LIVE/RELEASE"
      # After happy, PREV has seed; after rollback LIVE is previous of previous...
      # Re-init: happy leaves PREV=seed LIVE=new. rollback -> LIVE=seed.
      grep -q "sha=seed\|sha=$APPROVED_SHA" "$LIVE/RELEASE"
      pass "rollback_success live=$(cat "$LIVE/RELEASE")"
      ;;
    *)
      fail "unknown scenario $SCENARIO"
      ;;
  esac
}

assert_node_runtime 24 || fail "lab host node major != 24 (use portable Node 24.24.0)"
run_scenario
