#!/usr/bin/env bash
# B2.7C.3.1 — server executor. PLAN read-only; PREPARE stages; EXECUTE cutover.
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

assert_cutover_preflight() {
  assert_outside_backup_window || return 1
  assert_no_backup_processes || return 1
  local need
  need="$(disk_need)"
  if [ -d "$GITORG_ROOT" ]; then
    assert_disk_space_mb "$GITORG_ROOT" "$need" || return 1
    if ! is_lab_adapter; then
      assert_disk_inodes "$GITORG_ROOT" 5000 || return 1
    fi
  fi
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
  echo "PLAN current=$(safe_release_get_ref "$GITORG_ROOT" current 2>/dev/null || echo none)"
  echo "PLAN previous=$(safe_release_get_ref "$GITORG_ROOT" previous 2>/dev/null || echo none)"
  echo "PLAN frontend_live=$(live_frontend_dir "$GITORG_ROOT")"
  echo "PLAN uploads=$(canonical_uploads_dir "$GITORG_ROOT")"
  echo "PLAN mongo_backup_flock=NONE (window+pgrep only)"
  if is_production_deploy && [ -f "$GITORG_ROOT/server/scripts/migrations/index.js" ]; then
    local pending_log
    pending_log="$(mktemp)"
    if ! safe_deploy_list_pending_migrations "$GITORG_ROOT" "/usr/bin/node" >"$pending_log"; then
      echo "PLAN pending_check=FAIL"
      grep -E '^PENDING_|^APPROVED_|^APPLIED_' "$pending_log" >&2 || true
      rm -f "$pending_log"
      return 1
    fi
    grep -E '^PENDING_COUNT=|^PENDING_ID=' "$pending_log" | sed 's/^/PLAN /'
    rm -f "$pending_log"
  fi
  echo "PLAN_OK mutations=0"
}

cmd_acquire() {
  assert_production_no_lab_defaults
  assert_no_unresolved_recovery || exit 1
  assert_cutover_preflight
  if [ ! -d "$GITORG_ROOT" ]; then
    mkdir -p "$GITORG_ROOT"
  fi
  local token=""
  token="$(acquire_deploy_lock "$REMOTE_LOCK_DIR")" || exit 1
  if ! hold_uploads_oneshot_lock "$token"; then
    release_deploy_lock "$REMOTE_LOCK_DIR" "$token" || true
    exit 1
  fi
  printf '%s\n' "$token"
}

cmd_release_lock() {
  local token="${DEPLOY_LOCK_TOKEN:-}"
  [ -n "$token" ] || {
    echo "ОШИБКА: нет DEPLOY_LOCK_TOKEN для release" >&2
    exit 1
  }
  if [ -d "$REMOTE_LOCK_DIR" ]; then
    if remote_executor_alive "$REMOTE_LOCK_DIR"; then
      echo "ОШИБКА: executor жив — release-lock отказ" >&2
      exit 1
    fi
    if [ -f "$REMOTE_LOCK_DIR/KEEP_RECOVERY" ]; then
      echo "ОШИБКА: KEEP_RECOVERY — release-lock отказ" >&2
      exit 1
    fi
    if unresolved_recovery_present; then
      echo "ОШИБКА: recovery.state — release-lock отказ" >&2
      exit 1
    fi
    release_uploads_oneshot_lock "$token" || exit 1
    release_deploy_lock "$REMOTE_LOCK_DIR" "$token" || exit 1
  fi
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
  verify_sha256_file "$incoming/dist.tgz" "$incoming/dist.tgz.sha256" || return 1
  verify_sha256_file "$incoming/code.tar" "$incoming/code.tar.sha256" || return 1
  verify_sha256_file "$incoming/bundle.git" "$incoming/bundle.git.sha256" || return 1
  verify_git_bundle "$incoming/bundle.git" || return 1
  verify_manifest "$incoming" "$incoming/MANIFEST.sha256" || return 1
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
  verify_code_matches_approved_bundle "$incoming" || return 1
}

verify_prepared_release() {
  local sha="${1:?}"
  local rel="$GITORG_ROOT/releases/$sha"
  local asset
  local got
  [ -d "$rel" ] || {
    echo "ОШИБКА: нет prepared release $rel" >&2
    return 1
  }
  [ -f "$rel/RELEASE" ] || return 1
  grep -q "^sha=$sha" "$rel/RELEASE" || {
    echo "ОШИБКА: RELEASE sha mismatch" >&2
    return 1
  }
  [ -f "$rel/runtime" ] || return 1
  [ -f "$rel/dist/index.html" ] || return 1
  [ -d "$rel/app/server" ] || return 1
  if [ -f "$rel/MANIFEST.sha256" ]; then
    [ -s "$rel/MANIFEST.sha256" ] || {
      echo "ОШИБКА: prepared MANIFEST пуст" >&2
      return 1
    }
  else
    echo "ОШИБКА: prepared release без MANIFEST.sha256" >&2
    return 1
  fi
  [ -f "$rel/app/.deploy-sha" ] || {
    echo "ОШИБКА: prepared release без app/.deploy-sha" >&2
    return 1
  }
  got="$(tr -d '\r\n' <"$rel/app/.deploy-sha")"
  [ "$got" = "$sha" ] || {
    echo "ОШИБКА: prepared app sha=$got != $sha" >&2
    return 1
  }
  [ -f "$rel/dist.sha256" ] || {
    echo "ОШИБКА: prepared release без dist.sha256" >&2
    return 1
  }
  [ -s "$rel/dist.sha256" ] || {
    echo "ОШИБКА: prepared dist.sha256 пуст" >&2
    return 1
  }
  local runtime
  runtime="$(tr -d '\r\n' <"$rel/runtime")"
  [ -n "$runtime" ] || {
    echo "ОШИБКА: prepared runtime пуст" >&2
    return 1
  }
  if ! is_lab_adapter; then
    [ -e "$runtime" ] || {
      echo "ОШИБКА: prepared runtime binary missing $runtime" >&2
      return 1
    }
    assert_node_bin_and_npm "$runtime" || return 1
  fi
  while IFS= read -r asset; do
    [ -z "$asset" ] && continue
    [ -f "$rel/dist/$asset" ] || {
      echo "ОШИБКА: prepared asset missing $asset" >&2
      return 1
    }
  done < <(adapter_frontend_asset_list "$rel/dist/index.html")
  local uploads envf up_target env_target
  uploads="$(canonical_uploads_dir "$GITORG_ROOT")"
  envf="$(canonical_env_file "$GITORG_ROOT")"
  if [ -L "$rel/app/server/uploads" ]; then
    up_target="$(readlink "$rel/app/server/uploads" | tr -d '\r')"
    [ "$up_target" = "$uploads" ] || {
      echo "ОШИБКА: prepared uploads -> $up_target expected $uploads" >&2
      return 1
    }
  elif is_production_deploy || [ ! -d "$rel/app/server/uploads" ]; then
    echo "ОШИБКА: prepared uploads не канонический symlink" >&2
    return 1
  fi
  if [ -f "$envf" ]; then
    if [ -L "$rel/app/server/.env" ]; then
      env_target="$(readlink "$rel/app/server/.env" | tr -d '\r')"
      [ "$env_target" = "$envf" ] || {
        echo "ОШИБКА: prepared .env -> $env_target expected $envf" >&2
        return 1
      }
    elif is_production_deploy || [ ! -f "$rel/app/server/.env" ]; then
      echo "ОШИБКА: prepared .env не канонический symlink" >&2
      return 1
    fi
  fi
  local incoming="$STAGING_IN/$sha"
  [ -f "$incoming/code.tar" ] && [ -f "$incoming/dist.tgz" ] || {
    echo "ОШИБКА: incoming для сверки prepared отсутствует" >&2
    return 1
  }
  local tmp
  tmp="$(mktemp -d)"
  mkdir -p "$tmp/code" "$tmp/dist"
  tar -xf "$incoming/code.tar" -C "$tmp/code" || {
    rm -rf "$tmp"
    return 1
  }
  tar -xzf "$incoming/dist.tgz" -C "$tmp/dist" || {
    rm -rf "$tmp"
    return 1
  }
  if ! diff -rq "$tmp/dist" "$rel/dist" >/dev/null; then
    echo "ОШИБКА: prepared dist не совпадает с incoming dist.tgz" >&2
    rm -rf "$tmp"
    return 1
  fi
  local relpath
  while IFS= read -r relpath; do
    [ -z "$relpath" ] && continue
    case "$relpath" in
      */node_modules|*/node_modules/*|server/uploads|server/uploads/*|server/.env|*.env)
        continue
        ;;
    esac
    if [ -d "$tmp/code/$relpath" ]; then
      [ -d "$rel/app/$relpath" ] || {
        echo "ОШИБКА: prepared source dir missing $relpath" >&2
        rm -rf "$tmp"
        return 1
      }
      continue
    fi
    if [ ! -f "$rel/app/$relpath" ]; then
      echo "ОШИБКА: prepared source missing $relpath" >&2
      rm -rf "$tmp"
      return 1
    fi
    if ! cmp -s "$tmp/code/$relpath" "$rel/app/$relpath"; then
      echo "ОШИБКА: prepared source mismatch $relpath" >&2
      rm -rf "$tmp"
      return 1
    fi
  done < <(cd "$tmp/code" && find . -print | sed 's#^\./##' | grep -v '^\.$')
  rm -rf "$tmp"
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
  local need
  need="$(disk_need)" || return 1
  if [ -d "$GITORG_ROOT" ]; then
    assert_disk_space_mb "$GITORG_ROOT" "$need" || return 1
  fi
  verify_incoming "$incoming" || return 1

  if [ ! -f "$GITORG_ROOT/current.ref" ]; then
    if is_production_deploy || [ "${BOOTSTRAP_ON_PREPARE:-0}" = "1" ] \
      || [ -f "$(live_frontend_dir "$GITORG_ROOT")/index.html" ]; then
      safe_release_bootstrap_from_existing "$GITORG_ROOT" || return 1
    else
      safe_release_init_root "$GITORG_ROOT" || return 1
    fi
  fi

  if [ -d "$GITORG_ROOT/releases/$APPROVED_SHA" ]; then
    local cur
    cur="$(safe_release_current_sha "$GITORG_ROOT" || true)"
    if [ "$cur" = "$APPROVED_SHA" ]; then
      echo "SAME_SHA_ALREADY_CURRENT sha=$APPROVED_SHA"
      return 0
    fi
  fi

  local node_bin
  node_bin="$(resolve_deploy_node_bin)" || return 1
  assert_node_bin_and_npm "$node_bin" || return 1

  local stage_app="$GITORG_ROOT/releases/.staging-app-$APPROVED_SHA"
  safe_rm_rf_under "$GITORG_ROOT" "$stage_app" || return 1
  unpack_code "$incoming" "$stage_app" || return 1

  if [ "${SIM_NPM_CI_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated npm ci fail" >&2
    return 1
  fi
  if [ "${SKIP_SERVER_DEPS:-0}" != "1" ]; then
    safe_deploy_prepare_server_deps "$stage_app" "$node_bin" || return 1
  elif is_production_deploy; then
    echo "ОШИБКА: пропуск server deps в production запрещён" >&2
    return 1
  fi

  safe_deploy_migrations_gate "$stage_app" 0 0 || return 1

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
  )" || return 1
  safe_rm_rf_under "$GITORG_ROOT" "$stage_app" || return 1
  echo "    staged $rel"
  safe_release_link_shared "$GITORG_ROOT" "$APPROVED_SHA" || return 1
  adapter_apply_units_to_release "$GITORG_ROOT" "$node_bin" "$APPROVED_SHA" || return 1
  echo "PREPARE_OK sha=$APPROVED_SHA"
}

with_executor() {
  local token
  token="$(require_lock_token)"
  mark_remote_executor "$REMOTE_LOCK_DIR" "$token"
  if ! hold_uploads_oneshot_lock "$token"; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    return 1
  fi
}

cmd_prepare() {
  with_executor || exit 1
  APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required}"
  assert_api2_required_prod
  local rc=0
  prepare_release || rc=$?
  clear_remote_executor "$REMOTE_LOCK_DIR"
  return "$rc"
}

cmd_deploy() {
  with_executor || exit 1
  APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required}"
  assert_api2_required_prod
  if ! assert_execute_cutover_allowed; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi
  if ! assert_cutover_preflight; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi

  if [ "${SIM_SLEEP_DURING_DEPLOY:-0}" != "0" ]; then
    sleep "${SIM_SLEEP_DURING_DEPLOY}"
  fi

  if ! verify_incoming "$STAGING_IN/$APPROVED_SHA"; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi
  if [ ! -d "$GITORG_ROOT/releases/$APPROVED_SHA" ]; then
    if ! prepare_release; then
      clear_remote_executor "$REMOTE_LOCK_DIR"
      exit 1
    fi
  fi
  if ! verify_prepared_release "$APPROVED_SHA"; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi

  local cur
  cur="$(safe_release_current_sha "$GITORG_ROOT" || true)"
  if [ "$cur" = "$APPROVED_SHA" ]; then
    echo "SAME_SHA_ALREADY_CURRENT sha=$APPROVED_SHA"
    clear_remote_executor "$REMOTE_LOCK_DIR"
    return 0
  fi

  local node_bin
  node_bin="$(tr -d '\r\n' <"$GITORG_ROOT/releases/$APPROVED_SHA/runtime")"
  if ! assert_node_bin_and_npm "$node_bin"; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi
  if ! safe_deploy_migrations_gate "$GITORG_ROOT/releases/$APPROVED_SHA/app" 0 0; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi

  if unresolved_recovery_present; then
    echo "ОШИБКА: recovery.state уже есть — EXECUTE STOP" >&2
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi
  if ! safe_release_snapshot_live "$GITORG_ROOT"; then
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi

  printf 'SWITCH_STARTED=1\nsha=%s\nat=%s\n' "$APPROVED_SHA" "$(date -u +%FT%TZ)" \
    >"$GITORG_ROOT/locks/recovery.state" || {
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  }
  export SWITCH_STARTED=1

  if [ "${SIM_CRASH_AFTER_SWITCH:-0}" = "1" ]; then
    echo "ОШИБКА: simulated crash after live mutation start" >&2
    safe_release_switch_backend "$GITORG_ROOT" "$APPROVED_SHA" || true
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi

  if ! safe_deploy_switch_backend_then_frontend "$GITORG_ROOT" "$APPROVED_SHA" "$node_bin"; then
    echo "ОШИБКА: switch failed" >&2
    if ! safe_deploy_emergency_restore "$GITORG_ROOT"; then
      echo "ОШИБКА: emergency restore failed — lock сохраняю" >&2
      mark_keep_recovery "$REMOTE_LOCK_DIR" "emergency_restore_failed"
      clear_remote_executor "$REMOTE_LOCK_DIR"
      exit 1
    fi
    rm -f "$GITORG_ROOT/locks/recovery.state"
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi

  rm -f "$GITORG_ROOT/locks/recovery.state"
  echo "REMOTE_DEPLOY_OK sha=$APPROVED_SHA current=$(safe_release_get_ref "$GITORG_ROOT" current)"
  clear_remote_executor "$REMOTE_LOCK_DIR"
}

cmd_rollback() {
  with_executor || exit 1
  if is_production_deploy; then
    if ! assert_execute_cutover_allowed; then
      clear_remote_executor "$REMOTE_LOCK_DIR"
      exit 1
    fi
  fi
  if ! safe_deploy_rollback_release "$GITORG_ROOT"; then
    mark_keep_recovery "$REMOTE_LOCK_DIR" "rollback_failed"
    clear_remote_executor "$REMOTE_LOCK_DIR"
    exit 1
  fi
  echo "REMOTE_ROLLBACK_OK current=$(safe_release_get_ref "$GITORG_ROOT" current)"
  clear_remote_executor "$REMOTE_LOCK_DIR"
}

cmd_bootstrap() {
  with_executor || exit 1
  local rc=0
  safe_release_bootstrap_from_existing "$GITORG_ROOT" || rc=$?
  clear_remote_executor "$REMOTE_LOCK_DIR"
  [ "$rc" -eq 0 ] || return "$rc"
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
