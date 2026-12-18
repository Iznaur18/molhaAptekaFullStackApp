#!/usr/bin/env bash
# B2.7C.3 — adapters: lab | lab-remote | prod
# Public /health is {status} only. Running release is verified via cwd/exe/RELEASE.

SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER:-prod}"

lab_sim_hits_new_release() {
  local root="${GITORG_ROOT:-}"
  local be sha
  be="$(safe_release_get_ref "$root" backend 2>/dev/null || true)"
  sha="${be#releases/}"
  [ -n "${APPROVED_SHA:-}" ] && [ "$sha" = "$APPROVED_SHA" ]
}

adapter_health_api() {
  local port="${1:?}"
  local root="${GITORG_ROOT:-}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      if lab_sim_hits_new_release; then
        if [ "$port" = "4445" ] && [ "${SIM_API2_DOWN:-0}" = "1" ]; then return 1; fi
        if [ "$port" = "4444" ] && [ "${SIM_API1_DOWN:-0}" = "1" ]; then return 1; fi
      fi
      local abs f body
      if abs="$(safe_release_resolve "$root" backend 2>/dev/null)"; then
        :
      else
        abs="$(safe_release_resolve "$root" current)" || return 1
      fi
      f="$abs/app/server/health.json"
      [ -f "$f" ] || return 1
      body="$(cat "$f")"
      printf '%s' "$body" | grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"' || return 1
      return 0
      ;;
    *)
      local body
      body="$(curl -fsS -m 3 "http://127.0.0.1:${port}/health" 2>/dev/null)" || return 1
      printf '%s' "$body" | grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"' || {
        echo "ОШИБКА: health:$port нет status=ok" >&2
        return 1
      }
      return 0
      ;;
  esac
}

adapter_verify_unit_runtime() {
  local unit="${1:?}"
  local expect_workdir="${2:?}"
  local expect_node="${3:?}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      local meta="${GITORG_ROOT}/run/${unit}.runtime"
      [ -f "$meta" ] || {
        echo "ОШИБКА: нет runtime meta $unit" >&2
        return 1
      }
      grep -q "workdir=$expect_workdir" "$meta" || {
        echo "ОШИБКА: $unit cwd != $expect_workdir" >&2
        return 1
      }
      grep -q "node=$expect_node" "$meta" || {
        echo "ОШИБКА: $unit node != $expect_node" >&2
        return 1
      }
      case "$unit" in
        gitorg-api)
          grep -q "role=api" "$meta" || {
            echo "ОШИБКА: $unit роль не api" >&2
            return 1
          }
          ;;
        gitorg-api2)
          grep -q "role=api2" "$meta" || {
            echo "ОШИБКА: $unit роль не api2" >&2
            return 1
          }
          ;;
        gitorg-worker)
          grep -q "role=worker" "$meta" || {
            echo "ОШИБКА: $unit роль не worker" >&2
            return 1
          }
          ;;
      esac
      return 0
      ;;
    *)
      local pid cwd exe
      pid="$(systemctl show -p MainPID --value "$unit" 2>/dev/null || echo 0)"
      if [ -z "$pid" ] || [ "$pid" = "0" ]; then
        echo "ОШИБКА: $unit MainPID пуст" >&2
        return 1
      fi
      cwd="$(readlink -f "/proc/$pid/cwd" 2>/dev/null || true)"
      exe="$(readlink -f "/proc/$pid/exe" 2>/dev/null || true)"
      if [ "$cwd" != "$expect_workdir" ]; then
        echo "ОШИБКА: $unit cwd=$cwd expected=$expect_workdir" >&2
        return 1
      fi
      case "$exe" in
        "$expect_node"|*"$expect_node"*) ;;
        *)
          echo "ОШИБКА: $unit exe=$exe expected node=$expect_node" >&2
          return 1
          ;;
      esac
      local cmdline
      cmdline="$(tr '\0' ' ' <"/proc/$pid/cmdline" 2>/dev/null || true)"
      case "$unit" in
        gitorg-api)
          echo "$cmdline" | grep -q "index.js" || {
            echo "ОШИБКА: $unit cmdline не API: $cmdline" >&2
            return 1
          }
          ;;
        gitorg-api2)
          echo "$cmdline" | grep -q "index.js" || {
            echo "ОШИБКА: $unit cmdline не API2: $cmdline" >&2
            return 1
          }
          local envp
          envp="$(tr '\0' '\n' <"/proc/$pid/environ" 2>/dev/null || true)"
          echo "$envp" | grep -q '^PORT=4445$' || {
            echo "ОШИБКА: $unit PORT!=4445" >&2
            return 1
          }
          ;;
        gitorg-worker)
          echo "$cmdline" | grep -q "worker.js" || {
            echo "ОШИБКА: $unit cmdline не worker: $cmdline" >&2
            return 1
          }
          ;;
      esac
      return 0
      ;;
  esac
}

adapter_restart_unit() {
  local unit="${1:?}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      mkdir -p "${GITORG_ROOT}/run"
      if lab_sim_hits_new_release; then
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
      fi
      echo active >"${GITORG_ROOT}/run/${unit}.state"
      local abs node wd role
      abs="$(safe_release_resolve "${GITORG_ROOT}" backend 2>/dev/null \
        || safe_release_resolve "${GITORG_ROOT}" current)"
      wd="$abs/app/server"
      node="$(tr -d '\r\n' <"$abs/runtime")"
      case "$unit" in
        gitorg-api) role=api ;;
        gitorg-api2) role=api2 ;;
        gitorg-worker) role=worker ;;
        *) role=unknown ;;
      esac
      printf 'workdir=%s\nnode=%s\nMainPID=lab\nrole=%s\n' "$wd" "$node" "$role" \
        >"${GITORG_ROOT}/run/${unit}.runtime"
      return 0
      ;;
    *)
      if [ "$(uname -s 2>/dev/null || echo unknown)" = "Linux" ]; then
        systemctl restart "$unit"
      else
        echo "ОШИБКА: systemctl на не-Linux запрещён (orchestrator Windows?)" >&2
        return 1
      fi
      ;;
  esac
}

adapter_unit_active() {
  local unit="${1:?}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      [ "$(cat "${GITORG_ROOT}/run/${unit}.state" 2>/dev/null || echo down)" = "active" ]
      ;;
    *)
      systemctl is-active --quiet "$unit"
      ;;
  esac
}

adapter_nginx_check() {
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      if [ "${RESTORE_IN_PROGRESS:-0}" != "1" ] && [ "${SIM_NGINX_FAIL:-0}" = "1" ]; then
        return 1
      fi
      [ -f "${GITORG_ROOT}/nginx.ok" ] || echo ok >"${GITORG_ROOT}/nginx.ok"
      return 0
      ;;
    *)
      if [ "$(uname -s 2>/dev/null || echo unknown)" != "Linux" ]; then
        echo "ОШИБКА: nginx на не-Linux запрещён" >&2
        return 1
      fi
      nginx -t
      ;;
  esac
}

adapter_served_frontend_root() {
  local root="${1:?}"
  if [ -f "$root/nginx.frontend_root" ]; then
    tr -d '\r\n' <"$root/nginx.frontend_root"
    return 0
  fi
  printf '%s' "$(live_frontend_dir "$root")"
}

adapter_switch_frontend_live() {
  local root="${1:?}" sha="${2:?}"
  local src="$root/releases/$sha/dist"
  local live
  live="$(live_frontend_dir "$root")"
  [ -f "$src/index.html" ] || {
    echo "ОШИБКА: нет $src/index.html" >&2
    return 1
  }
  mkdir -p "$root/client"
  local incoming="$root/client/dist.incoming-$sha"
  safe_rm_rf_under "$root" "$incoming" || return 1
  mkdir -p "$incoming"
  cp -a "$src"/. "$incoming/"
  if [ -d "$live" ]; then
    local prev="$root/client/dist.prev-$sha"
    safe_rm_rf_under "$root" "$prev" || return 1
    mv "$live" "$prev"
  fi
  mv "$incoming" "$live"
  printf '%s\n' "$live" >"$root/nginx.frontend_root"
  [ -f "$live/index.html" ] || {
    echo "ОШИБКА: live frontend index missing после switch" >&2
    return 1
  }
}

adapter_verify_frontend_served() {
  local root="${1:?}" sha="${2:?}"
  local live served
  live="$(live_frontend_dir "$root")"
  served="$(adapter_served_frontend_root "$root")"
  if [ "$served" != "$live" ]; then
    echo "ОШИБКА: nginx frontend target=$served expected=$live" >&2
    return 1
  fi
  [ -f "$live/index.html" ] || {
    echo "ОШИБКА: публичный frontend index отсутствует" >&2
    return 1
  }
  local rel_index="$root/releases/$sha/dist/index.html"
  if [ -f "$rel_index" ]; then
    if ! cmp -s "$live/index.html" "$rel_index"; then
      echo "ОШИБКА: live frontend не совпадает с releases/$sha/dist" >&2
      return 1
    fi
  fi
  local rel_asset="$root/releases/$sha/dist/app.js"
  if [ -f "$rel_asset" ]; then
    [ -f "$live/app.js" ] || {
      echo "ОШИБКА: публичный frontend asset app.js отсутствует" >&2
      return 1
    }
    if ! cmp -s "$live/app.js" "$rel_asset"; then
      echo "ОШИБКА: live frontend asset не совпадает с releases/$sha/dist" >&2
      return 1
    fi
  fi
}

adapter_snapshot_units() {
  local root="${1:?}" snap="${2:?}"
  mkdir -p "$snap/systemd"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      if [ -f "$root/run/units.meta" ]; then
        cp "$root/run/units.meta" "$snap/systemd/units.meta"
      fi
      local u
      for u in gitorg-api gitorg-api2 gitorg-worker; do
        if [ -f "$root/run/${u}.runtime" ]; then
          cp "$root/run/${u}.runtime" "$snap/systemd/${u}.runtime"
        fi
      done
      return 0
      ;;
    *)
      local u
      for u in gitorg-api gitorg-api2 gitorg-worker; do
        {
          echo "WorkingDirectory=$(systemctl show -p WorkingDirectory --value "$u" 2>/dev/null || true)"
          echo "ExecStart=$(systemctl show -p ExecStart --value "$u" 2>/dev/null || true)"
          echo "FragmentPath=$(systemctl show -p FragmentPath --value "$u" 2>/dev/null || true)"
        } >"$snap/systemd/${u}.show"
        if [ -d "/etc/systemd/system/${u}.service.d" ]; then
          mkdir -p "$snap/systemd/${u}.service.d"
          cp -a "/etc/systemd/system/${u}.service.d/." "$snap/systemd/${u}.service.d/"
        fi
      done
      return 0
      ;;
  esac
}

adapter_restore_units() {
  local root="${1:?}" snap="${2:?}"
  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      mkdir -p "$root/run"
      if [ -f "$snap/systemd/units.meta" ]; then
        cp "$snap/systemd/units.meta" "$root/run/units.meta"
      fi
      local u
      for u in gitorg-api gitorg-api2 gitorg-worker; do
        if [ -f "$snap/systemd/${u}.runtime" ]; then
          cp "$snap/systemd/${u}.runtime" "$root/run/${u}.runtime"
        fi
      done
      return 0
      ;;
    *)
      if [ "${APPLY_SYSTEMD:-0}" != "1" ]; then
        return 0
      fi
      local u
      for u in gitorg-api gitorg-api2 gitorg-worker; do
        if [ -d "$snap/systemd/${u}.service.d" ]; then
          install -d "/etc/systemd/system/${u}.service.d"
          cp -a "$snap/systemd/${u}.service.d/." "/etc/systemd/system/${u}.service.d/"
        fi
      done
      systemctl daemon-reload
      return 0
      ;;
  esac
}

adapter_apply_units_to_release() {
  local root="${1:?}"
  local node_bin="${2:?}"
  local sha="${3:-}"
  local abs workdir
  if [ -n "$sha" ]; then
    abs="$root/releases/$sha"
  else
    abs="$(safe_release_resolve "$root" backend 2>/dev/null || safe_release_resolve "$root" current)" || return 1
  fi
  workdir="$abs/app/server"
  [ -d "$workdir" ] || {
    echo "ОШИБКА: нет workdir $workdir" >&2
    return 1
  }
  if [ "${SAFE_DEPLOY_ADAPTER}" != "lab" ] && [ "${SAFE_DEPLOY_ADAPTER}" != "lab-remote" ]; then
    [ -x "$node_bin" ] || [ -f "$node_bin" ] || {
      echo "ОШИБКА: node_bin не исполняемый: $node_bin" >&2
      return 1
    }
  fi

  local unit_dir="$abs/systemd"
  mkdir -p "$unit_dir"
  cat >"$unit_dir/gitorg-api.service.d-override.conf" <<EOF
# Generated by safe-deploy B2.7C.3 — Healthwatch drop-ins remain in
# /etc/systemd/system/gitorg-api.service.d/ (not overwritten here).
[Service]
WorkingDirectory=$workdir
EnvironmentFile=-$(canonical_env_file "$root")
ExecStart=
ExecStart=$node_bin index.js
EOF
  cat >"$unit_dir/gitorg-api2.service.d-override.conf" <<EOF
[Service]
WorkingDirectory=$workdir
EnvironmentFile=-$(canonical_env_file "$root")
Environment=CRON_LEADER=false
ExecStart=
ExecStart=/usr/bin/env PORT=4445 $node_bin index.js
EOF
  cat >"$unit_dir/gitorg-worker.service.d-override.conf" <<EOF
[Service]
WorkingDirectory=$workdir
EnvironmentFile=-$(canonical_env_file "$root")
ExecStart=
ExecStart=$node_bin worker.js
EOF
  cat >"$unit_dir/EXPECTED" <<EOF
node_bin=$node_bin
workdir=$workdir
sha=${sha:-unknown}
healthwatch_dropins=PRESERVE
apply_systemd=${APPLY_SYSTEMD:-0}
EOF

  case "$SAFE_DEPLOY_ADAPTER" in
    lab|lab-remote)
      mkdir -p "$root/run"
      cp "$unit_dir/EXPECTED" "$root/run/units.meta"
      return 0
      ;;
  esac

  local phase
  phase="$(resolve_deploy_phase)"
  if [ "$phase" != "execute" ] || [ "${APPLY_SYSTEMD:-0}" != "1" ]; then
    echo "    unit overrides в $unit_dir (live /etc не тронут; phase=$phase APPLY_SYSTEMD=${APPLY_SYSTEMD:-0})"
    grep -q "WorkingDirectory=$workdir" "$unit_dir/gitorg-api.service.d-override.conf"
    return 0
  fi
  if [ "$(uname -s)" != "Linux" ]; then
    echo "ОШИБКА: APPLY_SYSTEMD=1 только на Linux VPS" >&2
    return 1
  fi
  install -d /etc/systemd/system/gitorg-api.service.d
  install -d /etc/systemd/system/gitorg-api2.service.d
  install -d /etc/systemd/system/gitorg-worker.service.d
  cp "$unit_dir/gitorg-api.service.d-override.conf" \
    /etc/systemd/system/gitorg-api.service.d/90-gitorg-release.conf
  cp "$unit_dir/gitorg-api2.service.d-override.conf" \
    /etc/systemd/system/gitorg-api2.service.d/90-gitorg-release.conf
  cp "$unit_dir/gitorg-worker.service.d-override.conf" \
    /etc/systemd/system/gitorg-worker.service.d/90-gitorg-release.conf
  systemctl daemon-reload
  grep -q "WorkingDirectory=$workdir" "$unit_dir/gitorg-api.service.d-override.conf"
}
