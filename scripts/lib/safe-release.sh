#!/usr/bin/env bash
# B2.7C.2 — versioned releases with backend/frontend refs + atomic production refs.

safe_release_init_root() {
  local root="${1:?}"
  mkdir -p "$root/releases" "$root/shared/uploads" "$root/shared/env" "$root/locks" "$root/incoming"
  if [ ! -f "$root/current.ref" ]; then
    # Lab empty root only — production uses bootstrap_from_existing
    if [ "${SAFE_DEPLOY_ADAPTER:-prod}" = "lab" ] || [ "${SAFE_DEPLOY_ADAPTER:-}" = "lab-remote" ]; then
      mkdir -p "$root/releases/seed/app/server" "$root/releases/seed/dist"
      printf 'sha=seed\nnode=20.20.2\n' >"$root/releases/seed/RELEASE"
      echo "seed-frontend" >"$root/releases/seed/dist/index.html"
      printf '{"status":"ok","ok":true,"sha":"seed","version":"seed"}\n' \
        >"$root/releases/seed/app/server/health.json"
      printf '/usr/bin/node\n' >"$root/releases/seed/runtime"
      safe_release_set_ref "$root" current "releases/seed"
      safe_release_set_ref "$root" backend "releases/seed"
      safe_release_set_ref "$root" frontend "releases/seed"
    fi
  fi
}

safe_release_bootstrap_from_existing() {
  local root="${1:?}"
  local sha="${BOOTSTRAP_SHA:-existing}"
  mkdir -p "$root/releases" "$root/shared/uploads" "$root/shared/env" "$root/locks"
  if [ -f "$root/current.ref" ]; then
    echo "    bootstrap skip — current.ref already set"
    return 0
  fi
  # Prefer existing live tree layout (/var/www/gitorg/{server,client/dist})
  local live_server="$root/server"
  local live_dist="$root/client/dist"
  if [ ! -d "$live_server" ] && [ -d "${BOOTSTRAP_LIVE_SERVER:-}" ]; then
    live_server="$BOOTSTRAP_LIVE_SERVER"
  fi
  if [ ! -d "$live_dist" ] && [ -d "${BOOTSTRAP_LIVE_DIST:-}" ]; then
    live_dist="$BOOTSTRAP_LIVE_DIST"
  fi
  if [ ! -d "$live_server" ]; then
    echo "ОШИБКА: bootstrap — нет existing server tree" >&2
    return 1
  fi
  local rel="$root/releases/$sha"
  mkdir -p "$rel/app" "$rel/dist"
  # Do not copy uploads/.env into release — link shared
  if [ -d "$live_server" ]; then
    mkdir -p "$rel/app/server"
    # shallow copy of code dirs excluding uploads and .env
    tar -C "$live_server" --exclude=uploads --exclude=.env -cf - . \
      | tar -C "$rel/app/server" -xf -
  fi
  if [ -d "$live_dist" ]; then
    cp -a "$live_dist"/. "$rel/dist/"
  else
    echo "bootstrap-frontend" >"$rel/dist/index.html"
  fi
  local node_bin="${NODE_BIN_TARGET:-/usr/bin/node}"
  printf 'sha=%s\nnode_bin=%s\nbootstrapped=1\n' "$sha" "$node_bin" >"$rel/RELEASE"
  printf '%s' "$node_bin" >"$rel/runtime"
  # Canonical secrets/uploads
  if [ -f "$live_server/.env" ] && [ ! -e "$root/shared/env/server.env" ]; then
    ln -sfn "$live_server/.env" "$root/shared/env/server.env" 2>/dev/null \
      || cp -a "$live_server/.env" "$root/shared/env/server.env"
  fi
  if [ -d "$live_server/uploads" ] && [ ! -e "$root/shared/uploads/.keep" ]; then
    # keep canonical path: prefer binding live uploads dir
    echo "canonical" >"$root/shared/uploads/.keep"
  fi
  safe_release_link_shared "$root" "$sha"
  safe_release_set_ref "$root" current "releases/$sha"
  safe_release_set_ref "$root" backend "releases/$sha"
  safe_release_set_ref "$root" frontend "releases/$sha"
  echo "BOOTSTRAP_RELEASE=$rel"
}

safe_release_link_shared() {
  local root="${1:?}"
  local sha="${2:?}"
  local rel="$root/releases/$sha"
  mkdir -p "$rel/app/server"
  # uploads: point to canonical shared (never copy)
  rm -rf "$rel/app/server/uploads"
  ln -sfn "$root/shared/uploads" "$rel/app/server/uploads" 2>/dev/null \
    || mkdir -p "$rel/app/server/uploads"
  # env: symlink to shared if present
  if [ -f "$root/shared/env/server.env" ]; then
    ln -sfn "$root/shared/env/server.env" "$rel/app/server/.env" 2>/dev/null || true
  fi
}

safe_release_sync_symlink() {
  local root="${1:?}" name="${2:?}" target="${3:?}"
  if is_production_deploy 2>/dev/null || [ "${GITORG_DEPLOY_MODE:-}" = "production" ]; then
    if ! ln -sfn "$target" "$root/$name" 2>/dev/null; then
      # refs file is source of truth; symlink required on Linux prod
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

  # Never delete existing release if it is current or previous
  if [ -d "$rel" ]; then
    if [ "releases/$sha" = "$cur" ] || [ "releases/$sha" = "$prev" ]; then
      echo "ОШИБКА: отказ удалить releases/$sha (current/previous)" >&2
      return 1
    fi
    # Reuse path: stage beside then replace only if not protected
    echo "    replacing non-active releases/$sha"
  fi

  rm -rf "$staging"
  mkdir -p "$staging/app" "$staging/dist"
  cp -a "$app_src"/. "$staging/app/"
  find "$staging/app" -name '.env' -type f -delete 2>/dev/null || true
  rm -rf "$staging/app/server/uploads" 2>/dev/null || true
  tar -xzf "$dist_tgz" -C "$staging/dist"
  cp "$dist_sum" "$staging/dist.sha256"
  if [ -n "$manifest_src" ] && [ -f "$manifest_src" ]; then
    cp "$manifest_src" "$staging/MANIFEST.sha256"
  fi
  safe_release_write_meta "$staging" "$sha" "$node_bin"
  printf '%s' "$node_bin" >"$staging/runtime"

  if [ -d "$rel" ]; then
    if [ "releases/$sha" = "$cur" ] || [ "releases/$sha" = "$prev" ]; then
      rm -rf "$staging"
      echo "ОШИБКА: race — release became current/previous" >&2
      return 1
    fi
    rm -rf "$rel"
  fi
  mv "$staging" "$rel"
  echo "$rel"
}

# Switch backend ref only (frontend stays on old until health OK).
safe_release_switch_backend() {
  local root="${1:?}" new_sha="${2:?}"
  local rel
  rel="$(safe_release_path "$root" "$new_sha")"
  [ -d "$rel" ] && [ -f "$rel/RELEASE" ] || return 1
  SWITCH_STARTED=1
  export SWITCH_STARTED
  safe_release_set_ref "$root" backend "releases/$new_sha"
}

safe_release_switch_frontend() {
  local root="${1:?}" new_sha="${2:?}"
  if [ "${SIM_FRONTEND_SWITCH_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated frontend switch fail" >&2
    return 1
  fi
  safe_release_set_ref "$root" frontend "releases/$new_sha"
}

# After full acceptance: current=new, previous=old current; prune only then.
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
  if [ "${PRUNE_AFTER_ACCEPT:-1}" = "1" ]; then
    safe_release_prune "$root" 2
  fi
}

safe_release_switch() {
  # legacy name → full accept (lab harness compat)
  local root="${1:?}" new_sha="${2:?}"
  safe_release_switch_backend "$root" "$new_sha" || return 1
  safe_release_switch_frontend "$root" "$new_sha" || return 1
  safe_release_accept "$root" "$new_sha"
}

safe_release_prune() {
  local root="${1:?}"
  local cur prev fe be base d
  cur="$(safe_release_get_ref "$root" current || true)"
  prev="$(safe_release_get_ref "$root" previous || true)"
  fe="$(safe_release_get_ref "$root" frontend || true)"
  be="$(safe_release_get_ref "$root" backend || true)"
  for d in "$root/releases"/*; do
    [ -d "$d" ] || continue
    base="$(basename "$d")"
    case "$base" in .staging*| .staging-app-*) continue ;; esac
    local ref="releases/$base"
    if [ "$ref" = "$cur" ] || [ "$ref" = "$prev" ] || [ "$ref" = "$fe" ] || [ "$ref" = "$be" ]; then
      continue
    fi
    if [ "$base" = "seed" ]; then
      continue
    fi
    rm -rf "$d"
  done
}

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
  safe_release_set_ref "$root" current "$prev_target"
  safe_release_set_ref "$root" backend "$prev_target"
  safe_release_set_ref "$root" frontend "$prev_target"
  if [ -n "$failed" ]; then
    safe_release_set_ref "$root" previous "$failed"
  fi
  echo "ROLLBACK_OK current=$(safe_release_get_ref "$root" current)"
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
