#!/usr/bin/env bash
# B2.7C.1 — versioned release layout (portable refs, not only symlinks).
#
# Layout:
#   $GITORG_ROOT/
#     current.ref          -> "releases/<sha>"
#     previous.ref         -> "releases/<prev>"
#     current -> optional symlink when supported
#     releases/<sha>/{app,dist,RELEASE,MANIFEST.sha256,runtime}
#     shared/uploads
#     locks/deploy.lock/

safe_release_init_root() {
  local root="${1:?}"
  mkdir -p "$root/releases" "$root/shared/uploads" "$root/locks"
  if [ ! -f "$root/current.ref" ]; then
    mkdir -p "$root/releases/seed/app/server" "$root/releases/seed/dist"
    printf 'sha=seed\nnode=20.20.2\n' >"$root/releases/seed/RELEASE"
    echo "seed-frontend" >"$root/releases/seed/dist/index.html"
    echo '{"ok":true,"instance":"seed"}' >"$root/releases/seed/app/server/health.json"
    printf 'node=seed\n' >"$root/releases/seed/runtime"
    printf '%s\n' "releases/seed" >"$root/current.ref"
    safe_release_sync_symlink "$root" current "releases/seed" || true
  fi
}

safe_release_sync_symlink() {
  local root="${1:?}" name="${2:?}" target="${3:?}"
  # Best-effort symlink for Linux/prod; ignore failure on Windows without privilege.
  ln -sfn "$target" "$root/$name" 2>/dev/null || true
}

safe_release_get_ref() {
  local root="${1:?}" name="${2:?}" # current|previous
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
  printf '%s\n' "$target" >"$root/${name}.ref"
  safe_release_sync_symlink "$root" "$name" "$target" || true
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
  local root="${1:?}"
  local sha="${2:?}"
  echo "$root/releases/$sha"
}

safe_release_write_meta() {
  local rel="${1:?}"
  local sha="${2:?}"
  local node_bin="${3:?}"
  cat >"$rel/RELEASE" <<EOF
sha=$sha
node_bin=$node_bin
node_version=$("$node_bin" -v 2>/dev/null || echo unknown)
staged_at=$(date -u +%FT%TZ)
EOF
}

safe_release_stage() {
  local root="${1:?}"
  local sha="${2:?}"
  local app_src="${3:?}"
  local dist_tgz="${4:?}"
  local dist_sum="${5:?}"
  local node_bin="${6:?}"
  local manifest_src="${7:-}"

  verify_sha256_file "$dist_tgz" "$dist_sum" || return 1

  local staging rel
  staging="$root/releases/.staging-$sha"
  rel="$root/releases/$sha"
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
  verify_sha256_file "$dist_tgz" "$dist_sum" || return 1
  safe_release_write_meta "$staging" "$sha" "$node_bin"
  printf '%s' "$node_bin" >"$staging/runtime"

  rm -rf "$rel"
  mv "$staging" "$rel"
  echo "$rel"
}

safe_release_switch() {
  local root="${1:?}"
  local new_sha="${2:?}"
  local rel
  rel="$(safe_release_path "$root" "$new_sha")"
  [ -d "$rel" ] || {
    echo "ОШИБКА: нет release $rel" >&2
    return 1
  }
  [ -f "$rel/RELEASE" ] || {
    echo "ОШИБКА: нет RELEASE в $rel" >&2
    return 1
  }

  local cur_target
  cur_target="$(safe_release_get_ref "$root" current || true)"
  if [ -n "$cur_target" ]; then
    safe_release_set_ref "$root" previous "$cur_target"
  fi
  safe_release_set_ref "$root" current "releases/$new_sha"
  safe_release_prune "$root" 2
}

safe_release_prune() {
  local root="${1:?}"
  local cur prev base d
  cur="$(safe_release_get_ref "$root" current || true)"
  prev="$(safe_release_get_ref "$root" previous || true)"
  for d in "$root/releases"/*; do
    [ -d "$d" ] || continue
    base="$(basename "$d")"
    case "$base" in .staging-*) continue ;; esac
    if [ "releases/$base" = "$cur" ] || [ "releases/$base" = "$prev" ]; then
      continue
    fi
    if [ "$base" = "seed" ] && { [ "$cur" = "releases/seed" ] || [ "$prev" = "releases/seed" ]; }; then
      continue
    fi
    if [ "$base" != "seed" ]; then
      # drop extras beyond current+previous
      if [ "releases/$base" != "$cur" ] && [ "releases/$base" != "$prev" ]; then
        rm -rf "$d"
      fi
    fi
  done
}

safe_release_rollback() {
  local root="${1:?}"
  local prev_target failed
  prev_target="$(safe_release_get_ref "$root" previous)" || {
    echo "ОШИБКА: нет previous.ref — rollback невозможен" >&2
    return 1
  }
  [ -d "$root/$prev_target" ] || {
    echo "ОШИБКА: previous target missing: $prev_target" >&2
    return 1
  }
  failed="$(safe_release_get_ref "$root" current || true)"
  safe_release_set_ref "$root" current "$prev_target"
  if [ -n "$failed" ]; then
    safe_release_set_ref "$root" previous "$failed"
  fi
  echo "ROLLBACK_OK current=$(safe_release_get_ref "$root" current) previous=$(safe_release_get_ref "$root" previous || true)"
}

safe_release_current_sha() {
  local root="${1:?}"
  local abs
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
