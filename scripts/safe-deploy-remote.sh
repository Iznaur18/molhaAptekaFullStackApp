#!/usr/bin/env bash
# B2.7C.3 — server executor. PLAN read-only; PREPARE stages; EXECUTE cutover.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="${REMOTE_SCRIPTS_ROOT:-$(cd "$SCRIPT_DIR/.." && pwd)}"
# shellcheck source=lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

CMD="${1:?usage: safe-deploy-remote.sh <plan|acquire|prepare|deploy|rollback|release-lock|bootstrap>}"
GITORG_ROOT="${GITORG_ROOT:-/var/www/gitorg}"
REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR:-$GITORG_ROOT/locks/deploy.lock}"
SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER:-prod}"
GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE:-production}"
API2_REQUIRED="${API2_REQUIRED:-1}"
APPROVED_SHA="${APPROVED_SHA:-}"
STAGING_IN="${STAGING_IN:-$GITORG_ROOT/incoming}"
DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-}"
APPLY_SYSTEMD="${APPLY_SYSTEMD:-0}"
MIGRATIONS_BACKWARD_COMPATIBLE="${MIGRATIONS_BACKWARD_COMPATIBLE:-0}"
NODE_BIN_TARGET="${NODE_BIN_TARGET:-}"
DEPLOY_PHASE="${DEPLOY_PHASE:-}"

export GITORG_ROOT SAFE_DEPLOY_ADAPTER GITORG_DEPLOY_MODE API2_REQUIRED APPLY_SYSTEMD
export DEPLOY_PHASE CONTOUR SKIP_SERVER_DEPS

require_lock_token() {
  local token="${DEPLOY_LOCK_TOKEN:-}"
  [ -n "$token" ] || {
    echo "ОШИБКА: нет DEPLOY_LOCK_TOKEN (TOKEN_FILE fallback запрещён)" >&2
    exit 1
  }
  [ -f "$REMOTE_LOCK_DIR/token" ] || {
    echo "ОШИБКА: lock dir отсутствует" >&2
    exit 1
  }
  local have
  have="$(tr -d '\r\n' <"$REMOTE_LOCK_DIR/token")"
  [ "$have" = "$token" ] || {
    echo "ОШИБКА: lock token mismatch — STOP" >&2
    exit 1
  }
  printf '%s' "$token"
}

disk_need() {
  if [ -n "${DISK_NEED_MB_REMOTE:-}" ]; then
    printf '%s' "$DISK_NEED_MB_REMOTE"
    return 0
  fi
  if is_lab_adapter; then
    echo 100
    return 0
  fi
  compute_remote_disk_need_mb
}

cmd_plan() {
  echo "PLAN_BEGIN root=$GITORG_ROOT"
  assert_production_no_lab_defaults
  assert_outside_backup_window
  assert_no_backup_processes
  assert_uploads_oneshot_lock_free
  local need
  need="$(disk_need)"
  if [ -d "$GITORG_ROOT" ]; then
    assert_disk_space_mb "$GITORG_ROOT" "$need"
  fi
  # PLAN must not create lock/oneshot files.
  echo "PLAN current=$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || echo none)"
  echo "PLAN previous=$(safe_release_get_ref "$GITORG_ROOT" previous 2>/dev/null || echo none)"
  echo "PLAN frontend_root=$(adapter_served_frontend_root "$GITORG_ROOT")"
  echo "PLAN uploads=$(canonical_uploads_dir "$GITORG_ROOT")"
  echo "PLAN mongo_backup_flock=NONE (window+pgrep only)"
  echo "PLAN_OK mutations=0"
}

cmd_acquire() {
  assert_production_no_lab_defaults
  assert_outside_backup_window
  assert_no_backup_processes
  hold_uploads_oneshot_lock
  local need
  need="$(disk_need)"
  if [ -d "$GITORG_ROOT" ]; then
    assert_disk_space_mb "$GITORG_ROOT" "$need"
  else
    mkdir -p "$GITORG_ROOT"
    assert_disk_space_mb "$GITORG_ROOT" "$need"
  fi
  local token
  token="$(acquire_deploy_lock "$REMOTE_LOCK_DIR")" || {
    release_uploads_oneshot_lock
    exit 1
  }
  printf '%s\n' "$token"
}

cmd_release_lock() {
  local token="${DEPLOY_LOCK_TOKEN:-}"
  [ -n "$token" ] || {
    echo "ОШИБКА: нет DEPLOY_LOCK_TOKEN для release" >&2
    exit 1
  }
  if [ -d "$REMOTE_LOCK_DIR" ]; then
    release_deploy_lock "$REMOTE_LOCK_DIR" "$token"
  fi
  release_uploads_oneshot_lock
  echo "REMOTE_LOCK_RELEASED"
}

verify_incoming() {
  local incoming="${1:?}"
  [ -d "$incoming" ] || {
    echo "ОШИБКА: нет incoming $incoming" >&2
    return 1
  }
  [ -f "$incoming/dist.tgz" ] && [ -f "$incoming/dist.tgz.sha256" ] || {
    echo "ОШИБКА: нет dist.tgz / checksum" >&2
    return 1
  }
  [ -f "$incoming/code.tar" ] && [ -f "$incoming/code.tar.sha256" ] || {
    echo "ОШИБКА: нет code.tar / checksum" >&2
    return 1
  }
  [ -f "$incoming/bundle.git" ] && [ -f "$incoming/bundle.git.sha256" ] || {
    echo "ОШИБКА: нет bundle.git / checksum" >&2
    return 1
  }
  [ -f "$incoming/MANIFEST.sha256" ] || {
    echo "ОШИБКА: нет MANIFEST.sha256" >&2
    return 1
  }
  verify_sha256_file "$incoming/dist.tgz" "$incoming/dist.tgz.sha256"
  verify_sha256_file "$incoming/code.tar" "$incoming/code.tar.sha256"
  verify_sha256_file "$incoming/bundle.git" "$incoming/bundle.git.sha256"
  git bundle verify "$incoming/bundle.git"
  verify_manifest "$incoming" "$incoming/MANIFEST.sha256"
  if [ -f "$incoming/APPROVED_SHA" ]; then
    local got
    got="$(tr -d '\r\n' <"$incoming/APPROVED_SHA")"
    [ "$got" = "$APPROVED_SHA" ] || {
      echo "ОШИБКА: incoming APPROVED_SHA=$got != $APPROVED_SHA" >&2
      return 1
    }
  else
    echo "ОШИБКА: нет incoming/APPROVED_SHA" >&2
    return 1
  fi
  verify_code_matches_approved_bundle "$incoming"
}

unpack_code() {
  local incoming="${1:?}"
  local stage_app="${2:?}"
  mkdir -p "$stage_app"
  tar -xf "$incoming/code.tar" -C "$stage_app"
  printf '%s\n' "$APPROVED_SHA" >"$stage_app/.deploy-sha"
  find "$stage_app" -name '.env' -type f -delete
  if [ -d "$stage_app/server/uploads" ]; then
    safe_rm_rf_under "$stage_app" "$stage_app/server/uploads"
  fi
}

prepare_release() {
  local incoming="$STAGING_IN/$APPROVED_SHA"
  verify_incoming "$incoming"

  if [ ! -f "$GITORG_ROOT/current.ref" ]; then
    if is_production_deploy || [ "${BOOTSTRAP_ON_PREPARE:-0}" = "1" ] \
      || [ -f "$(live_frontend_dir "$GITORG_ROOT")/index.html" ]; then
      safe_release_bootstrap_from_existing "$GITORG_ROOT"
    else
      safe_release_init_root "$GITORG_ROOT"
    fi
  fi

  if [ -d "$GITORG_ROOT/releases/$APPROVED_SHA" ]; then
    local cu
    cur="$(safe_release_current_sha "$GITORG_ROOT" || true)"
    if [ "$cur" = "$APPROVED_SHA" ]; then
      echo "SAME_SHA_ALREADY_CURRENT sha=$APPROVED_SHA"
      return 0
    fi
  fi

  local node_bin
  node_bin="$(resolve_deploy_node_bin)"
  assert_node_bin_and_npm "$node_bin"

  local stage_app="$GITORG_ROOT/releases/.staging-app-$APPROVED_SHA"
  safe_rm_rf_under "$GITORG_ROOT" "$stage_app"
  unpack_code "$incoming" "$stage_app"

  if [ "${SIM_NPM_CI_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated npm ci fail" >&2
    return 1
  fi
  if [ "${SKIP_SERVER_DEPS:-0}" != "1" ]; then
    safe_deploy_prepare_server_deps "$stage_app" "$node_bin"
  elif is_production_deploy; then
    echo "ОШИБКА: пропуск server deps в production запрещён" >&2
    return 1
  fi

  local phase apply_m=0
  phase="$(resolve_deploy_phase)"
  if [ "$phase" = "execute" ]; then
    apply_m=0
    # B2.7C.3: never apply migrations on production in this stage.
    # Lab execute still runs the gate; apply stamp is lab-only.
    if is_lab_adapter; then
      apply_m=1
    fi
  fi
  safe_deploy_migrations_gate "$stage_app" "$MIGRATIONS_BACKWARD_COMPATIBLE" "$apply_m"

  local rel
  rel="$(
    safe_release_stage \
      "$GITORG_ROOT" \
      "$APPROVED_SHA" \
      "$stage_app" \
      "$incoming/dist.tgz" \
      "$incoming/dist.tgz.sha256" \
      "$node_bin" \
      "$incoming/MANIFEST.sha256"
  )"
  safe_rm_rf_under "$GITORG_ROOT" "$stage_app"
  echo "    staged $rel"
  safe_release_link_shared "$GITORG_ROOT" "$APPROVED_SHA"
  adapter_apply_units_to_release "$GITORG_ROOT" "$node_bin" "$APPROVED_SHA"
  echo "PREPARE_OK sha=$APPROVED_SHA phase=$phase"
}

cmd_prepare() {
  require_lock_token >/dev/null
  APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required}"
  assert_api2_required_prod
  prepare_release
}

cmd_deploy() {
  require_lock_token >/dev/null
  APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required}"
  assert_api2_required_prod
  assert_execute_cutover_allowed

  verify_incoming "$STAGING_IN/$APPROVED_SHA"
  if [ ! -d "$GITORG_ROOT/releases/$APPROVED_SHA" ]; then
    prepare_release
  fi

  local cu
  cur="$(safe_release_current_sha "$GITORG_ROOT" || true)"
  if [ "$cur" = "$APPROVED_SHA" ]; then
    echo "SAME_SHA_ALREADY_CURRENT sha=$APPROVED_SHA"
    return 0
  fi

  local node_bin
  node_bin="$(tr -d '\r\n' <"$GITORG_ROOT/releases/$APPROVED_SHA/runtime")"
  assert_node_bin_and_npm "$node_bin" || return 1

  safe_release_snapshot_live "$GITORG_ROOT"

  local switch_started=0
  if ! safe_deploy_switch_backend_then_frontend "$GITORG_ROOT" "$APPROVED_SHA" "$node_bin"; then
    echo "ОШИБКА: switch failed" >&2
    if [ "${SWITCH_STARTED:-0}" = "1" ] || [ "$switch_started" = "1" ]; then
      if ! safe_deploy_emergency_restore "$GITORG_ROOT"; then
        echo "ОШИБКА: emergency restore failed — lock сохраняю" >&2
        exit 1
      fi
    else
      echo "    switch not started — snapshot restore не нужен"
    fi
    exit 1
  fi

  echo "REMOTE_DEPLOY_OK sha=$APPROVED_SHA current=$(safe_release_get_ref "$GITORG_ROOT" current)"
}

cmd_rollback() {
  require_lock_token >/dev/null
  safe_deploy_rollback_release "$GITORG_ROOT"
  echo "REMOTE_ROLLBACK_OK current=$(safe_release_get_ref "$GITORG_ROOT" current)"
}

cmd_bootstrap() {
  require_lock_token >/dev/null
  safe_release_bootstrap_from_existing "$GITORG_ROOT"
  echo "BOOTSTRAP_OK current=$(safe_release_get_ref "$GITORG_ROOT" current)"
}

case "$CMD" in
  plan) cmd_plan ;;
  acquire) cmd_acquire ;;
  release-lock) cmd_release_lock ;;
  bootstrap) cmd_bootstrap ;;
  prepare) cmd_prepare ;;
  deploy) cmd_deploy ;;
  rollback) cmd_rollback ;;
  *)
    echo "unknown cmd $CMD" >&2
    exit 1
    ;;
esac
