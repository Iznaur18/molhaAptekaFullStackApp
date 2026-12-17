#!/usr/bin/env bash
# B2.7C.2 — deploy operations (orchestrator + remote executor).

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
  if [ "${SIM_NPM_CI_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated npm ci fail" >&2
    return 1
  fi
  (cd "$app_dir/contract" && npm ci) || return 1
  (cd "$app_dir/packages/shared-lib" && npm ci --no-workspaces) || return 1
  (cd "$app_dir/server" && npm ci --ignore-scripts && npm rebuild bcrypt) || return 1
}

# Mandatory pending-migrations gate. Text assessment alone is NOT enough.
safe_deploy_migrations_gate() {
  local app_dir="${1:?}"
  local compat_flag="${2:-0}"

  if [ "${SIM_MIGRATE_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated migration fail" >&2
    return 1
  fi

  local pending_file="$app_dir/server/scripts/migrations/.lab-pending"
  local pending_count=0

  if [ -f "$pending_file" ]; then
    pending_count="$(grep -c . "$pending_file" || true)"
  elif [ "${SAFE_DEPLOY_ADAPTER}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER}" = "lab-remote" ]; then
    pending_count=0
  else
    # Production: list migration ids from index vs dry hint file if provided
    if [ -f "$app_dir/server/scripts/migrations/.pending-computed" ]; then
      pending_count="$(grep -c . "$app_dir/server/scripts/migrations/.pending-computed" || true)"
    else
      # Require explicit empty marker from preflight or STOP
      if [ ! -f "$app_dir/server/scripts/migrations/.no-pending" ]; then
        echo "ОШИБКА: нет подтверждения pending migrations (.no-pending / .pending-computed)" >&2
        echo "  Текстовый migration-assessment НЕдостаточен. STOP до переключения." >&2
        return 1
      fi
      pending_count=0
    fi
  fi

  if [ "$pending_count" -gt 0 ]; then
    echo "PENDING_MIGRATIONS=$pending_count" >&2
    if [ "$compat_flag" != "1" ]; then
      echo "ОШИБКА: есть pending migrations без MIGRATIONS_BACKWARD_COMPATIBLE=1 — STOP" >&2
      echo "  auto_mongo_restore=FORBIDDEN" >&2
      return 1
    fi
    echo "    MIGRATIONS_BACKWARD_COMPATIBLE=1 — продолжаю"
  fi

  if [ "${SAFE_DEPLOY_ADAPTER}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER}" = "lab-remote" ]; then
    echo "lab-migrate-ok" >"$app_dir/server/.lab-migrate-stamp"
    return 0
  fi
  (cd "$app_dir/server" && npm run migrate:apply)
}

safe_deploy_run_migrations() {
  safe_deploy_migrations_gate "$1" "${MIGRATIONS_BACKWARD_COMPATIBLE:-0}"
}

safe_deploy_assess_migrations() {
  local app_dir="${1:?}" report="${2:?}"
  {
    echo "# NOT a gate — informational only"
    echo "auto_mongo_restore=FORBIDDEN"
    echo "use=safe_deploy_migrations_gate"
  } >"$report"
}

wait_api_health_ports() {
  local port="${1:?}" tries="${2:-30}" i
  for i in $(seq 1 "$tries"); do
    if adapter_health_api "$port"; then
      return 0
    fi
    sleep 1
  done
  echo "ОШИБКА: API :$port health fail (status=ok + version)" >&2
  return 1
}

safe_deploy_rolling_backend() {
  local root="${1:?}"
  local expect_sha="${2:-}"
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
}

# Backend first (units → health), then frontend, then accept current.
safe_deploy_switch_backend_then_frontend() {
  local root="${1:?}" sha="${2:?}" node_bin="${3:?}"
  export SWITCH_STARTED=0

  adapter_apply_units_to_release "$root" "$node_bin" "$sha" || return 1
  safe_release_switch_backend "$root" "$sha" || return 1
  export SWITCH_STARTED=1

  # Ensure health.json carries sha for lab
  local abs
  abs="$root/releases/$sha"
  if [ -f "$abs/app/server/health.json" ] || [ "${SAFE_DEPLOY_ADAPTER}" = "lab" ] \
    || [ "${SAFE_DEPLOY_ADAPTER}" = "lab-remote" ]; then
    printf '{"status":"ok","ok":true,"sha":"%s","version":"%s"}\n' "$sha" "$sha" \
      >"$abs/app/server/health.json"
  fi

  safe_deploy_rolling_backend "$root" "$sha" || return 1

  safe_release_switch_frontend "$root" "$sha" || return 1
  # Frontend published — accept as current only after backend+frontend OK
  if ! safe_release_accept "$root" "$sha"; then
    echo "ОШИБКА: accept current.ref failed" >&2
    return 1
  fi

  local fe
  fe="$(safe_release_resolve "$root" frontend)/dist/index.html"
  [ -f "$fe" ] || {
    echo "ОШИБКА: frontend index missing" >&2
    return 1
  }
}

# Back-compat name
safe_deploy_switch_release() {
  safe_deploy_switch_backend_then_frontend "$@"
}

safe_deploy_rollback_release() {
  local root="${1:?}"
  # Ignore passed node_bin — use previous release runtime
  safe_release_rollback "$root" || return 1
  local abs rt
  abs="$(safe_release_resolve "$root" current)" || return 1
  rt="$(tr -d '\r\n' <"$abs/runtime")"
  [ -n "$rt" ] || rt="/usr/bin/node"
  local sha
  sha="$(safe_release_current_sha "$root")"
  adapter_apply_units_to_release "$root" "$rt" "$sha" || return 1
  if [ "${SIM_ROLLBACK_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated rollback fail" >&2
    return 1
  fi
  # health for restored sha
  if [ -d "$abs/app/server" ]; then
    printf '{"status":"ok","ok":true,"sha":"%s","version":"%s"}\n' "$sha" "$sha" \
      >"$abs/app/server/health.json"
  fi
  safe_deploy_rolling_backend "$root" "$sha" || return 1
}
