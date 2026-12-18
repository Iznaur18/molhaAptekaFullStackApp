#!/usr/bin/env bash
# B2.7C.3 — versioned releases, canonical uploads, live snapshot rollback.

canonical_uploads_dir() {
  local root="${1:?}"
  if [ -n "${CANONICAL_UPLOADS:-}" ]; then
    printf '%s' "$CANONICAL_UPLOADS"
    return 0
  fi
  printf '%s' "$root/server/uploads"
}

canonical_env_file() {
  local root="${1:?}"
  if [ -n "${CANONICAL_ENV:-}" ]; then
    printf '%s' "$CANONICAL_ENV"
    return 0
  fi
  printf '%s' "$root/server/.env"
}

live_frontend_dir() {
  local root="${1:?}"
  printf '%s' "$root/client/dist"
}

safe_release_init_root() {
  local root="${1:?}"
  mkdir -p "$root/releases" "$root/locks" "$root/incoming"
  if [ ! -f "$root/current.ref" ]; then
    if is_lab_adapter; then
      mkdir -p "$root/releases/seed/app/server" "$root/releases/seed/dist/assets" \
        "$root/server/uploads/private" "$root/client/dist/assets"
      printf 'sha=seed\nnode=20.20.2\nbootstrapped=1\n' >"$root/releases/seed/RELEASE"
      printf 'seed-live-frontend\n<script src="/assets/seed.js"></script>\n' \
        >"$root/releases/seed/dist/index.html"
      echo "seed-live-asset" >"$root/releases/seed/dist/assets/seed.js"
      printf '{"status":"ok"}\n' >"$root/releases/seed/app/server/health.json"
      printf '/usr/bin/node\n' >"$root/releases/seed/runtime"
      echo "upload-keep" >"$root/server/uploads/keep.bin"
      echo "private-keep" >"$root/server/uploads/private/secret.bin"
      printf 'seed-live-frontend\n<script src="/assets/seed.js"></script>\n' \
        >"$root/client/dist/index.html"
      echo "seed-live-asset" >"$root/client/dist/assets/seed.js"
      safe_release_link_shared "$root" seed
      safe_release_set_ref "$root" current "releases/seed"
      safe_release_set_ref "$root" backend "releases/seed"
      safe_release_set_ref "$root" frontend "releases/seed"
      printf '%s\n' "$root/client/dist" >"$root/nginx.frontend_root"
    fi
  fi
}

safe_release_bootstrap_from_existing() {
  local root="${1:?}"
  local sha="${BOOTSTRAP_SHA:-existing}"
  mkdir -p "$root/releases" "$root/locks"
  if [ -f "$root/current.ref" ]; then
    echo "    bootstrap skip — current.ref already set"
    return 0
  fi

  local live_server="$root/server"
  if [ -d "$root/serve" ] && [ -f "$root/serve/index.js" ]; then
    live_server="$root/serve"
  fi
  if [ ! -d "$live_server" ] && [ -d "${BOOTSTRAP_LIVE_SERVER:-}" ]; then
    live_server="$BOOTSTRAP_LIVE_SERVER"
  fi
  local live_dist
  live_dist="$(live_frontend_dir "$root")"
  if [ ! -d "$live_dist" ] && [ -d "${BOOTSTRAP_LIVE_DIST:-}" ]; then
    live_dist="$BOOTSTRAP_LIVE_DIST"
  fi
  if [ ! -d "$live_server" ]; then
    echo "ОШИБКА: bootstrap — нет existing server/serve tree" >&2
    return 1
  fi
  if [ ! -f "$live_dist/index.html" ]; then
    echo "ОШИБКА: bootstrap — нет live frontend $live_dist/index.html" >&2
    return 1
  fi

  local uploads envf
  uploads="$(canonical_uploads_dir "$root")"
  envf="$(canonical_env_file "$root")"
  if [ ! -d "$uploads" ]; then
    echo "ОШИБКА: bootstrap — нет канонического uploads $uploads" >&2
    return 1
  fi
  if [ ! -f "$envf" ]; then
    echo "ОШИБКА: bootstrap — нет действующего .env $envf" >&2
    return 1
  fi

  local rel="$root/releases/$sha"
  mkdir -p "$rel/app/server" "$rel/dist"
  # Full live tree including node_modules — rollback target = working production.
  tar -C "$live_server" --exclude=uploads --exclude=.env -cf - . \
    | tar -C "$rel/app/server" -xf -
  cp -a "$live_dist"/. "$rel/dist/"

  local node_bin="${BOOTSTRAP_NODE_BIN:-/usr/bin/node}"
  printf 'sha=%s\nnode_bin=%s\nbootstrapped=1\n' "$sha" "$node_bin" >"$rel/RELEASE"
  printf '%s' "$node_bin" >"$rel/runtime"
  printf '{"status":"ok"}\n' >"$rel/app/server/health.json"

  safe_release_link_shared "$root" "$sha" || return 1
  safe_release_set_ref "$root" current "releases/$sha" || return 1
  safe_release_set_ref "$root" backend "releases/$sha" || return 1
  safe_release_set_ref "$root" frontend "releases/$sha" || return 1
  printf '%s\n' "$live_dist" >"$root/nginx.frontend_root" || return 1
  printf 'legacy=1\nlive_server=%s\nlive_dist=%s\nnode=%s\n' \
    "$live_server" "$live_dist" "$node_bin" >"$root/legacy.live" || return 1
  adapter_snapshot_units "$root" "$root/legacy.units" || return 1
  echo "BOOTSTRAP_RELEASE=$rel node=$node_bin live_kept=$live_server"
}

safe_release_is_legacy_target() {
  local root="${1:?}" sha="${2:?}"
  [ "$sha" = "existing" ] || [ "$sha" = "seed" ] && return 0
  [ -f "$root/releases/$sha/RELEASE" ] && grep -q 'bootstrapped=1' "$root/releases/$sha/RELEASE"
}

safe_release_link_shared() {
  local root="${1:?}"
  local sha="${2:?}"
  local rel="$root/releases/$sha"
  mkdir -p "$rel/app/server"

  local uploads envf
  uploads="$(canonical_uploads_dir "$root")"
  envf="$(canonical_env_file "$root")"

  if [ ! -d "$uploads" ]; then
    if is_lab_adapter && [ -d "$root/shared/uploads" ]; then
      uploads="$root/shared/uploads"
    else
      echo "ОШИБКА: нет канонического uploads $uploads — пустой каталог не создаю" >&2
      return 1
    fi
  fi

  rm -rf "$rel/app/server/uploads"
  ln -sfn "$uploads" "$rel/app/server/uploads" 2>/dev/null || {
    echo "ОШИБКА: не удалось связать uploads → $uploads" >&2
    return 1
  }

  if [ -f "$envf" ]; then
    ln -sfn "$envf" "$rel/app/server/.env" 2>/dev/null || {
      echo "ОШИБКА: не удалось связать .env → $envf" >&2
      return 1
    }
  elif is_lab_adapter && [ -f "$root/shared/env/server.env" ]; then
    ln -sfn "$root/shared/env/server.env" "$rel/app/server/.env" 2>/dev/null || true
  elif is_production_deploy; then
    echo "ОШИБКА: нет канонического .env $envf" >&2
    return 1
  fi
}

safe_release_sync_symlink() {
  local root="${1:?}" name="${2:?}" target="${3:?}"
  if is_production_deploy 2>/dev/null || [ "${GITORG_DEPLOY_MODE:-}" = "production" ]; then
    if ! ln -sfn "$target" "$root/$name" 2>/dev/null; then
      if [ "$(uname -s 2>/dev/null || echo)" = "Linux" ]; then
        echo "ОШИБКА: atomic symlink $name → $target failed (production)" >&2
        return 1
      fi
    fi
    return 0
  fi
  ln -sfn "$target" "$root/$name" 2>/dev/null || true
}

safe_release_get_ref() {
  local root="${1:?}" name="${2:?}"
  if [ -f "$root/${name}.ref" ]; then
    tr -d '\r\n' <"$root/${name}.ref"
    return 0
  fi
  if [ -L "$root/$name" ]; then
    readlink "$root/$name"
    return 0
  fi
  return 1
}

safe_release_set_ref() {
  local root="${1:?}" name="${2:?}" target="${3:?}"
  if [ "${SIM_REF_WRITE_FAIL:-0}" = "1" ] && [ "$name" = "current" ]; then
    echo "ОШИБКА: simulated ref write fail" >&2
    return 1
  fi
  local tmp="$root/${name}.ref.tmp.$$"
  printf '%s\n' "$target" >"$tmp"
  mv -f "$tmp" "$root/${name}.ref"
  safe_release_sync_symlink "$root" "$name" "$target" || return 1
}

safe_release_resolve() {
  local root="${1:?}" name="${2:?}"
  local rel
  rel="$(safe_release_get_ref "$root" "$name")" || return 1
  if [ -d "$root/$rel" ]; then
    echo "$root/$rel"
    return 0
  fi
  return 1
}

safe_release_path() {
  echo "${1:?}/releases/${2:?}"
}

safe_release_write_meta() {
  local rel="${1:?}" sha="${2:?}" node_bin="${3:?}"
  cat >"$rel/RELEASE" <<EOF
sha=$sha
node_bin=$node_bin
node_version=$("$node_bin" -v 2>/dev/null || echo unknown)
staged_at=$(date -u +%FT%TZ)
EOF
}

safe_release_stage() {
  local root="${1:?}" sha="${2:?}" app_src="${3:?}" dist_tgz="${4:?}" dist_sum="${5:?}"
  local node_bin="${6:?}" manifest_src="${7:-}"

  verify_sha256_file "$dist_tgz" "$dist_sum" || return 1

  local staging rel cur prev
  staging="$root/releases/.staging-$sha"
  rel="$root/releases/$sha"
  cur="$(safe_release_get_ref "$root" current 2>/dev/null || true)"
  prev="$(safe_release_get_ref "$root" previous 2>/dev/null || true)"

  if [ -d "$rel" ]; then
    if [ "releases/$sha" = "$cur" ] || [ "releases/$sha" = "$prev" ]; then
      echo "    reuse protected releases/$sha"
      echo "$rel"
      return 0
    fi
    echo "    replacing non-active releases/$sha"
  fi

  safe_rm_rf_under "$root" "$staging" || return 1
  mkdir -p "$staging/app" "$staging/dist"
  cp -a "$app_src"/. "$staging/app/"
  find "$staging/app" -name '.env' -type f -delete
  if [ -e "$staging/app/server/uploads" ]; then
    safe_rm_rf_under "$root" "$staging/app/server/uploads" || return 1
  fi
  tar -xzf "$dist_tgz" -C "$staging/dist"
  cp "$dist_sum" "$staging/dist.sha256"
  if [ -n "$manifest_src" ] && [ -f "$manifest_src" ]; then
    cp "$manifest_src" "$staging/MANIFEST.sha256"
  fi
  safe_release_write_meta "$staging" "$sha" "$node_bin"
  printf '%s' "$node_bin" >"$staging/runtime"

  if [ -d "$rel" ]; then
    if [ "releases/$sha" = "$cur" ] || [ "releases/$sha" = "$prev" ]; then
      safe_rm_rf_under "$root" "$staging" || true
      echo "ОШИБКА: race — release became current/previous" >&2
      return 1
    fi
    safe_rm_rf_under "$root" "$rel" || return 1
  fi
  mv "$staging" "$rel"
  echo "$rel"
}

safe_release_snapshot_live() {
  local root="${1:?}"
  local snap="$root/locks/cutover.snapshot"
  if [ -f "$root/locks/recovery.state" ]; then
    echo "ОШИБКА: recovery.state — snapshot не перезаписываю" >&2
    return 1
  fi
  safe_rm_rf_under "$root" "$snap" || return 1
  mkdir -p "$snap"
  local name
  for name in current previous backend frontend; do
    if [ -f "$root/${name}.ref" ]; then
      cp "$root/${name}.ref" "$snap/${name}.ref"
    fi
  done
  if [ -f "$root/nginx.frontend_root" ]; then
    cp "$root/nginx.frontend_root" "$snap/nginx.frontend_root"
  fi
  local live_fe
  live_fe="$(live_frontend_dir "$root")"
  if [ -d "$live_fe" ]; then
    tar -czf "$snap/client-dist.tgz" -C "$live_fe" .
  fi
  adapter_snapshot_units "$root" "$snap" || return 1
  echo "SNAPSHOT_OK $snap"
}

safe_release_restore_snapshot() {
  local root="${1:?}"
  local snap="$root/locks/cutover.snapshot"
  [ -d "$snap" ] || {
    echo "ОШИБКА: нет cutover.snapshot для аварийного отката" >&2
    return 1
  }
  local name
  for name in current previous backend frontend; do
    if [ -f "$snap/${name}.ref" ]; then
      safe_release_set_ref "$root" "$name" "$(tr -d '\r\n' <"$snap/${name}.ref")" || return 1
    else
      rm -f "$root/${name}.ref"
      if [ -L "$root/$name" ]; then
        rm -f "$root/$name"
      fi
    fi
  done
  if [ -f "$snap/client-dist.tgz" ]; then
    local live_fe incoming
    live_fe="$(live_frontend_dir "$root")"
    incoming="$root/client/dist.restore-$$"
    safe_rm_rf_under "$root" "$incoming" || return 1
    mkdir -p "$incoming"
    tar -xzf "$snap/client-dist.tgz" -C "$incoming" || return 1
    if [ -d "$live_fe" ]; then
      local prev="$root/client/dist.prev-restore"
      safe_rm_rf_under "$root" "$prev" || return 1
      mv "$live_fe" "$prev" || return 1
      if ! mv "$incoming" "$live_fe"; then
        mv "$prev" "$live_fe" || true
        echo "ОШИБКА: restore frontend mv failed, старый dist возвращён" >&2
        return 1
      fi
    else
      mv "$incoming" "$live_fe" || return 1
    fi
  fi
  if [ -f "$snap/nginx.frontend_root" ]; then
    cp "$snap/nginx.frontend_root" "$root/nginx.frontend_root" || return 1
  else
    rm -f "$root/nginx.frontend_root"
  fi
  adapter_restore_units "$root" "$snap" || return 1
}

safe_release_switch_backend() {
  local root="${1:?}" new_sha="${2:?}"
  local rel
  rel="$(safe_release_path "$root" "$new_sha")"
  [ -d "$rel" ] && [ -f "$rel/RELEASE" ] || return 1
  SWITCH_STARTED=1
  export SWITCH_STARTED
  safe_release_set_ref "$root" backend "releases/$new_sha" || return 1
}

safe_release_switch_frontend() {
  local root="${1:?}" new_sha="${2:?}"
  if [ "${RESTORE_IN_PROGRESS:-0}" != "1" ] && [ "${SIM_FRONTEND_SWITCH_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated frontend switch fail" >&2
    return 1
  fi
  adapter_switch_frontend_live "$root" "$new_sha" || return 1
  safe_release_set_ref "$root" frontend "releases/$new_sha"
}

safe_release_accept() {
  local root="${1:?}" new_sha="${2:?}"
  local cur_target
  cur_target="$(safe_release_get_ref "$root" current || true)"
  if [ -n "$cur_target" ] && [ "$cur_target" != "releases/$new_sha" ]; then
    safe_release_set_ref "$root" previous "$cur_target" || return 1
  fi
  safe_release_set_ref "$root" current "releases/$new_sha" || return 1
  safe_release_set_ref "$root" backend "releases/$new_sha" || return 1
  safe_release_set_ref "$root" frontend "releases/$new_sha" || return 1
  # Automatic prune disabled until retention audit.
  if [ "${PRUNE_AFTER_ACCEPT:-0}" = "1" ]; then
    if is_production_deploy; then
      echo "ОШИБКА: PRUNE_AFTER_ACCEPT запрещён до аудита retention" >&2
      return 1
    fi
    safe_release_prune "$root" 2
  fi
}

safe_release_switch() {
  local root="${1:?}" new_sha="${2:?}"
  safe_release_switch_backend "$root" "$new_sha" || return 1
  safe_release_switch_frontend "$root" "$new_sha" || return 1
  safe_release_accept "$root" "$new_sha"
}

safe_release_prune() {
  echo "ОШИБКА: prune отключён (B2.7C.3) до аудита retention" >&2
  return 1
}

# Operator rollback: previous.ref after a successful accept.
safe_release_rollback() {
  local root="${1:?}"
  local prev_target failed
  prev_target="$(safe_release_get_ref "$root" previous)" || {
    echo "ОШИБКА: нет previous.ref" >&2
    return 1
  }
  [ -d "$root/$prev_target" ] || {
    echo "ОШИБКА: previous missing $prev_target" >&2
    return 1
  }
  failed="$(safe_release_get_ref "$root" current || true)"
  safe_release_set_ref "$root" current "$prev_target" || return 1
  safe_release_set_ref "$root" backend "$prev_target" || return 1
  local sha
  sha="$(basename "$prev_target")"
  adapter_switch_frontend_live "$root" "$sha" || return 1
  safe_release_set_ref "$root" frontend "$prev_target" || return 1
  if [ -n "$failed" ]; then
    safe_release_set_ref "$root" previous "$failed" || return 1
  fi
  return 0
}

safe_release_current_sha() {
  local root="${1:?}" abs
  abs="$(safe_release_resolve "$root" current)" || {
    echo "unknown"
    return 0
  }
  if [ -f "$abs/RELEASE" ]; then
    grep -E '^sha=' "$abs/RELEASE" | head -1 | cut -d= -f2- | awk '{print $1}'
  else
    echo "unknown"
  fi
}
