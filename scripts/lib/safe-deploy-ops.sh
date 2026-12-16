#!/usr/bin/env bash
# B2.7C.1 — real deploy operations used by safe-deploy-prod.sh AND lab harness.
# External systems go through safe-deploy-adapters.sh (lab|prod).

# shellcheck source=deploy-guards.sh
# shellcheck source=safe-release.sh
# shellcheck source=safe-deploy-adapters.sh

safe_deploy_source_libs() {
  local root="${1:?}"
  # shellcheck disable=SC1091
  source "$root/scripts/lib/deploy-guards.sh"
  # shellcheck disable=SC1091
  source "$root/scripts/lib/safe-release.sh"
  # shellcheck disable=SC1091
  source "$root/scripts/lib/safe-deploy-adapters.sh"
}

# Prepare server deps inside a staging app tree (NOT live).
safe_deploy_prepare_server_deps() {
  local app_dir="${1:?}"
  if [ "${SIM_NPM_CI_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated npm ci fail" >&2
    return 1
  fi
  (
    cd "$app_dir/contract" && npm ci
  ) || return 1
  (
    cd "$app_dir/packages/shared-lib" && npm ci --no-workspaces
  ) || return 1
  (
    cd "$app_dir/server" && npm ci --ignore-scripts && npm rebuild bcrypt
  ) || return 1
}

safe_deploy_run_migrations() {
  local app_dir="${1:?}"
  if [ "${SIM_MIGRATE_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated migration fail" >&2
    return 1
  fi
  if [ "${SAFE_DEPLOY_ADAPTER}" = "lab" ]; then
    # Lab: record pending migration ids from fixtures if present
    local pend="$app_dir/server/scripts/migrations/.lab-pending"
    if [ -f "$pend" ]; then
      echo "LAB_PENDING_MIGRATIONS=$(tr '\n' ',' <"$pend")" >&2
    fi
    echo "lab-migrate-ok" >"$app_dir/server/.lab-migrate-stamp"
    return 0
  fi
  (
    cd "$app_dir/server" && npm run migrate:apply
  )
}

# Assess pending migrations for rollback risk (no auto restore).
safe_deploy_assess_migrations() {
  local app_dir="${1:?}"
  local report="${2:?}"
  {
    echo "# migration assessment $(date -u +%FT%TZ)"
    echo "auto_mongo_restore=FORBIDDEN"
    echo "down_migrations=NONE_IN_REPO"
    if [ -f "$app_dir/server/scripts/migrations/.lab-pending" ]; then
      echo "pending_lab=$(cat "$app_dir/server/scripts/migrations/.lab-pending")"
      echo "backward_compatible=UNKNOWN_REQUIRES_REVIEW"
    else
      echo "pending=check_app_migrations_vs_files"
      echo "note=absence_of_app_migrations_row_NOT_proof_of_no_partial_mongo_change"
      echo "backward_compatible=REVIEW_REQUIRED_BEFORE_PROD"
    fi
  } >"$report"
}

wait_api_health_ports() {
  local port="${1:?}"
  local tries="${2:-30}"
  local i
  for i in $(seq 1 "$tries"); do
    if adapter_health_api "$port"; then
      return 0
    fi
    sleep 1
  done
  echo "ОШИБКА: API :$port не дал JSON health за ${tries}s" >&2
  return 1
}

# Rolling backend switch against CURRENT release (units already pointed / lab state).
safe_deploy_rolling_backend() {
  local root="${1:?}"
  export GITORG_ROOT="$root"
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

# Full switch: stage already done → point current → rolling backend → verify frontend file.
safe_deploy_switch_release() {
  local root="${1:?}"
  local sha="${2:?}"
  local node_bin="${3:?}"

  if [ "${SIM_FRONTEND_SWITCH_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated frontend switch fail" >&2
    return 1
  fi

  safe_release_switch "$root" "$sha" || return 1
  adapter_apply_units_to_release "$root" "$node_bin" || return 1
  safe_deploy_rolling_backend "$root" || return 1

  local abs dist
  abs="$(safe_release_resolve "$root" current)" || return 1
  dist="$abs/dist/index.html"
  [ -f "$dist" ] || {
    echo "ОШИБКА: frontend index missing after switch" >&2
    return 1
  }
}

safe_deploy_rollback_release() {
  local root="${1:?}"
  local node_bin="${2:-}"
  safe_release_rollback "$root" || return 1
  local abs rt
  abs="$(safe_release_resolve "$root" current)" || return 1
  if [ -n "$node_bin" ]; then
    adapter_apply_units_to_release "$root" "$node_bin" || return 1
  elif [ -f "$abs/runtime" ]; then
    rt="$(tr -d '\r\n' <"$abs/runtime")"
    adapter_apply_units_to_release "$root" "$rt" || return 1
  fi
  safe_deploy_rolling_backend "$root" || return 1
}
