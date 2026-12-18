#!/usr/bin/env bash
# B2.7C.3 — deploy operations (orchestrator + remote executor).

safe_deploy_source_libs() {
  local root="${1:?}"
  # shellcheck disable=SC1091
  source "$root/scripts/lib/deploy-guards.sh"
  # shellcheck disable=SC1091
  source "$root/scripts/lib/safe-release.sh"
  # shellcheck disable=SC1091
  source "$root/scripts/lib/safe-deploy-adapters.sh"
}

safe_deploy_prepare_server_deps() {
  local app_dir="${1:?}"
  local node_bin="${2:?}"
  if [ "${SIM_NPM_CI_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated npm ci fail" >&2
    return 1
  fi
  local bindir
  bindir="$(dirname "$node_bin")" || return 1
  (
    export PATH="$bindir:$PATH"
    (cd "$app_dir/contract" && npm ci) || exit 1
    (cd "$app_dir/packages/shared-lib" && npm ci --no-workspaces) || exit 1
    (cd "$app_dir/server" && npm ci --ignore-scripts && npm rebuild bcrypt) || exit 1
  ) || return 1
}

link_canonical_env_for_migrate() {
  local app_dir="${1:?}"
  local envf
  envf="$(canonical_env_file "${GITORG_ROOT:-/var/www/gitorg}")"
  if [ ! -f "$envf" ]; then
    echo "ОШИБКА: нет .env для migrate dry-run" >&2
    return 1
  fi
  ln -sfn "$envf" "$app_dir/server/.env" || {
    echo "ОШИБКА: не удалось связать .env для migrate" >&2
    return 1
  }
}

# Pending migrations via real runner dry-run. Marker files are NOT proof.
# First production transition: pending>0 is STOP even if compat flag is set.
safe_deploy_migrations_gate() {
  local app_dir="${1:?}"
  local compat_flag="${2:-0}"
  local apply_now="${3:-0}"

  if [ "${SIM_MIGRATE_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated migration fail" >&2
    return 1
  fi

  local pending_count=0
  local pending_file="$app_dir/server/scripts/migrations/.lab-pending"

  if is_lab_adapter; then
    if [ -f "$pending_file" ]; then
      pending_count="$(grep -c . "$pending_file" || true)"
    else
      pending_count=0
    fi
  else
    local node_bin log
    node_bin="$(resolve_deploy_node_bin)" || return 1
    assert_node_bin_and_npm "$node_bin" || return 1
    link_canonical_env_for_migrate "$app_dir" || return 1
    log="$(mktemp)"
    if ! (
      cd "$app_dir/server" || exit 1
      "$node_bin" scripts/runMigrations.js
    ) >"$log" 2>&1; then
      echo "ОШИБКА: migrate dry-run failed" >&2
      grep -E '^\[migrate\]' "$log" >&2 || echo "  migrate log redacted" >&2
      rm -f "$log"
      return 1
    fi
    pending_count="$(grep -c '\[migrate\] START ' "$log" || true)"
    echo "    migrate dry-run pending=$pending_count"
    rm -f "$log"
  fi

  if [ "$pending_count" -gt 0 ]; then
    echo "PENDING_MIGRATIONS=$pending_count" >&2
    echo "ОШИБКА: pending>0 — cutover STOP (первый переход требует pending=0)" >&2
    echo "  compat_flag=$compat_flag apply=$apply_now auto_mongo_restore=FORBIDDEN" >&2
    return 1
  fi

  if [ "$apply_now" = "1" ] && is_lab_adapter; then
    echo "lab-migrate-ok" >"$app_dir/server/.lab-migrate-stamp"
  fi
  echo "    pending=0 — migrate:apply не нужен"
  return 0
}

wait_api_health_ports() {
  local port="${1:?}" tries="${2:-30}" i
  for i in $(seq 1 "$tries"); do
    if adapter_health_api "$port"; then
      return 0
    fi
    sleep 1
  done
  echo "ОШИБКА: API :$port health fail (status=ok)" >&2
  return 1
}

safe_deploy_verify_backend_runtime() {
  local root="${1:?}" sha="${2:?}" node_bin="${3:?}"
  local wd="$root/releases/$sha/app/server"
  adapter_verify_unit_runtime gitorg-api2 "$wd" "$node_bin" || return 1
  adapter_verify_unit_runtime gitorg-api "$wd" "$node_bin" || return 1
  adapter_verify_unit_runtime gitorg-worker "$wd" "$node_bin" || return 1
}

safe_deploy_rolling_backend() {
  local root="${1:?}"
  local expect_sha="${2:-}"
  local node_bin="${3:-}"
  export GITORG_ROOT="$root"
  export HEALTH_EXPECT_SHA="$expect_sha"
  assert_api2_required_prod || return 1

  adapter_restart_unit gitorg-api2 || {
    echo "ОШИБКА: gitorg-api2 restart failed — STOP до frontend" >&2
    return 1
  }
  wait_api_health_ports 4445 || return 1

  adapter_restart_unit gitorg-api || {
    echo "ОШИБКА: gitorg-api restart failed" >&2
    return 1
  }
  wait_api_health_ports 4444 || return 1

  adapter_restart_unit gitorg-worker || {
    echo "ОШИБКА: gitorg-worker restart failed" >&2
    return 1
  }
  adapter_unit_active gitorg-worker || {
    echo "ОШИБКА: gitorg-worker not active" >&2
    return 1
  }

  adapter_nginx_check || {
    echo "ОШИБКА: nginx check failed" >&2
    return 1
  }

  if [ -n "$expect_sha" ] && [ -n "$node_bin" ]; then
    safe_deploy_verify_backend_runtime "$root" "$expect_sha" "$node_bin" || return 1
  fi
}

safe_deploy_switch_backend_then_frontend() {
  local root="${1:?}" sha="${2:?}" node_bin="${3:?}"
  mkdir -p "$root/locks" || return 1
  export SWITCH_STARTED=1
  printf 'SWITCH_STARTED=1\nsha=%s\n' "$sha" >"$root/locks/recovery.state" || return 1

  adapter_apply_units_to_release "$root" "$node_bin" "$sha" || return 1
  safe_release_switch_backend "$root" "$sha" || return 1

  local abs
  abs="$root/releases/$sha"
  if [ -d "$abs/app/server" ]; then
    printf '{"status":"ok"}\n' >"$abs/app/server/health.json" || return 1
  fi

  safe_deploy_rolling_backend "$root" "$sha" "$node_bin" || return 1

  safe_release_switch_frontend "$root" "$sha" || return 1
  adapter_verify_frontend_served "$root" "$sha" || return 1

  if ! safe_release_accept "$root" "$sha"; then
    echo "ОШИБКА: accept current.ref failed" >&2
    return 1
  fi
}

safe_deploy_switch_release() {
  safe_deploy_switch_backend_then_frontend "$@"
}

# Emergency restore of snapshot taken BEFORE this cutover (A→B→failed C → B).
safe_deploy_emergency_restore() {
  local root="${1:?}"
  export RESTORE_IN_PROGRESS=1
  if [ "${SIM_EMERGENCY_RESTORE_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated emergency restore fail" >&2
    return 1
  fi
  safe_release_restore_snapshot "$root" || return 1
  local abs rt sha
  abs="$(safe_release_resolve "$root" current)" || return 1
  rt="$(tr -d '\r\n' <"$abs/runtime")"
  [ -n "$rt" ] || {
    echo "ОШИБКА: restored runtime empty" >&2
    return 1
  }
  sha="$(safe_release_current_sha "$root")"
  if [ -d "$abs/app/server" ]; then
    printf '{"status":"ok"}\n' >"$abs/app/server/health.json" || return 1
  fi
  safe_deploy_rolling_backend "$root" "$sha" "$rt" || return 1
  adapter_verify_frontend_served "$root" "$sha" || return 1
  echo "EMERGENCY_RESTORE_OK sha=$sha runtime=$rt"
  unset RESTORE_IN_PROGRESS
}

safe_deploy_rollback_release() {
  local root="${1:?}"
  mkdir -p "$root/locks" || return 1
  printf 'SWITCH_STARTED=1\nrollback=1\nat=%s\n' "$(date -u +%FT%TZ)" \
    >"$root/locks/recovery.state" || return 1
  safe_release_snapshot_live "$root" || return 1
  if ! safe_release_rollback "$root"; then
    echo "ОШИБКА: rollback ref switch failed" >&2
    if ! safe_deploy_emergency_restore "$root"; then
      echo "ОШИБКА: rollback failed и snapshot restore failed" >&2
    fi
    return 1
  fi
  local abs rt sha
  abs="$(safe_release_resolve "$root" current)" || {
    safe_deploy_emergency_restore "$root"
    return 1
  }
  rt="$(tr -d '\r\n' <"$abs/runtime")"
  [ -n "$rt" ] || {
    echo "ОШИБКА: rollback runtime empty" >&2
    safe_deploy_emergency_restore "$root"
    return 1
  }
  sha="$(safe_release_current_sha "$root")"
  if safe_release_is_legacy_target "$root" "$sha"; then
    if ! adapter_restore_legacy_units "$root"; then
      safe_deploy_emergency_restore "$root"
      return 1
    fi
  else
    if ! adapter_install_saved_release_units "$root" "$sha"; then
      safe_deploy_emergency_restore "$root"
      return 1
    fi
  fi
  if [ "${SIM_ROLLBACK_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated rollback fail" >&2
    if ! safe_deploy_emergency_restore "$root"; then
      echo "ОШИБКА: rollback fail + restore fail — lock сохраняю" >&2
    fi
    return 1
  fi
  if [ -d "$abs/app/server" ]; then
    printf '{"status":"ok"}\n' >"$abs/app/server/health.json" || {
      safe_deploy_emergency_restore "$root"
      return 1
    }
  fi
  if ! safe_deploy_rolling_backend "$root" "$sha" "$rt"; then
    safe_deploy_emergency_restore "$root"
    return 1
  fi
  if ! adapter_verify_frontend_served "$root" "$sha"; then
    safe_deploy_emergency_restore "$root"
    return 1
  fi
  rm -f "$root/locks/recovery.state"
  echo "ROLLBACK_OK current=$(safe_release_get_ref "$root" current) runtime=$rt"
}
