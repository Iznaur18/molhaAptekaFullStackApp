#!/usr/bin/env bash
# B2.7C.1 — pluggable adapters for health/systemd/nginx.
# Lab sets SAFE_DEPLOY_ADAPTER=lab; production uses SAFE_DEPLOY_ADAPTER=prod (default).

SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER:-prod}"

adapter_health_api() {
  local port="${1:?}"
  local root="${GITORG_ROOT:-}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab)
      # Lab fixture: health.json in current release; SIM_* flags inject failures.
      if [ "$port" = "4445" ] && [ "${SIM_API2_DOWN:-0}" = "1" ]; then return 1; fi
      if [ "$port" = "4444" ] && [ "${SIM_API1_DOWN:-0}" = "1" ]; then return 1; fi
      local abs f
      abs="$(safe_release_resolve "$root" current)" || return 1
      f="$abs/app/server/health.json"
      [ -f "$f" ] || return 1
      grep -q '"ok"[[:space:]]*:[[:space:]]*true' "$f" || return 1
      head -c 1 "$f" | grep -q '{' || return 1
      return 0
      ;;
    *)
      local body
      body="$(curl -fsS -m 3 "http://127.0.0.1:${port}/health" 2>/dev/null)" || return 1
      printf '%s' "$body" | grep -q '{' || {
        echo "ОШИБКА: health:$port не JSON" >&2
        return 1
      }
      return 0
      ;;
  esac
}

adapter_restart_unit() {
  local unit="${1:?}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab)
      mkdir -p "${GITORG_ROOT}/run"
      if [ "$unit" = "gitorg-api2" ] && [ "${SIM_API2_DOWN:-0}" = "1" ]; then
        echo down >"${GITORG_ROOT}/run/${unit}.state"
        return 1
      fi
      if [ "$unit" = "gitorg-api" ] && [ "${SIM_API1_DOWN:-0}" = "1" ]; then
        echo down >"${GITORG_ROOT}/run/${unit}.state"
        return 1
      fi
      if [ "$unit" = "gitorg-worker" ] && [ "${SIM_WORKER_DOWN:-0}" = "1" ]; then
        echo down >"${GITORG_ROOT}/run/${unit}.state"
        return 1
      fi
      echo active >"${GITORG_ROOT}/run/${unit}.state"
      return 0
      ;;
    *)
      systemctl restart "$unit"
      ;;
  esac
}

adapter_unit_active() {
  local unit="${1:?}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab)
      [ "$(cat "${GITORG_ROOT}/run/${unit}.state" 2>/dev/null || echo down)" = "active" ]
      ;;
    *)
      systemctl is-active --quiet "$unit"
      ;;
  esac
}

adapter_nginx_check() {
  case "$SAFE_DEPLOY_ADAPTER" in
    lab)
      if [ "${SIM_NGINX_FAIL:-0}" = "1" ]; then return 1; fi
      [ -f "${GITORG_ROOT}/nginx.ok" ] || echo ok >"${GITORG_ROOT}/nginx.ok"
      return 0
      ;;
    *)
      nginx -t
      ;;
  esac
}

adapter_apply_units_to_release() {
  # Point WorkingDirectory / ExecStart node at current release (prod writes units).
  local root="${1:?}"
  local node_bin="${2:?}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab)
      mkdir -p "$root/run"
      local abs
      abs="$(safe_release_resolve "$root" current)"
      echo "node_bin=$node_bin" >"$root/run/units.meta"
      echo "workdir=$abs/app/server" >>"$root/run/units.meta"
      return 0
      ;;
    *)
      # Production unit rewrite is done by safe-deploy remote script; stub here.
      return 0
      ;;
  esac
}
