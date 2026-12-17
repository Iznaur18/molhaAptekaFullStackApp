#!/usr/bin/env bash
# B2.7C.2 — server executor (runs ON Linux VPS or lab-remote fixture).
# Orchestrator delivers artifacts + invokes this script. Holds deploy lock for
# the entire server operation; releases only own token.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# When shipped via scp, libs sit next to this script under scripts/lib
REPO_ROOT="${REMOTE_SCRIPTS_ROOT:-$(cd "$SCRIPT_DIR/.." && pwd)}"
# shellcheck source=lib/safe-deploy-ops.sh
source "$REPO_ROOT/scripts/lib/safe-deploy-ops.sh"
safe_deploy_source_libs "$REPO_ROOT"

CMD="${1:?usage: safe-deploy-remote.sh <acquire|deploy|rollback|release-lock|bootstrap>}"
GITORG_ROOT="${GITORG_ROOT:-/var/www/gitorg}"
REMOTE_LOCK_DIR="${REMOTE_LOCK_DIR:-$GITORG_ROOT/locks/deploy.lock}"
SAFE_DEPLOY_ADAPTER="${SAFE_DEPLOY_ADAPTER:-prod}"
GITORG_DEPLOY_MODE="${GITORG_DEPLOY_MODE:-production}"
API2_REQUIRED="${API2_REQUIRED:-1}"
APPROVED_SHA="${APPROVED_SHA:-}"
STAGING_IN="${STAGING_IN:-$GITORG_ROOT/incoming}"
DISK_NEED_MB_REMOTE="${DISK_NEED_MB_REMOTE:-3072}"
APPLY_SYSTEMD="${APPLY_SYSTEMD:-0}"
MIGRATIONS_BACKWARD_COMPATIBLE="${MIGRATIONS_BACKWARD_COMPATIBLE:-0}"
NODE_BIN_TARGET="${NODE_BIN_TARGET:-}"

export GITORG_ROOT SAFE_DEPLOY_ADAPTER GITORG_DEPLOY_MODE API2_REQUIRED APPLY_SYSTEMD

TOKEN_FILE="${REMOTE_LOCK_DIR}.held-token"

cmd_acquire() {
  assert_outside_backup_window
  assert_no_backup_processes
  assert_uploads_oneshot_lock_free
  assert_disk_space_mb "$GITORG_ROOT" "$DISK_NEED_MB_REMOTE"
  local token
  token="$(acquire_deploy_lock "$REMOTE_LOCK_DIR")" || exit 1
  printf '%s' "$token" >"$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE" 2>/dev/null || true
  # single-line token on stdout for orchestrator capture
  printf '%s\n' "$token"
}

cmd_release_lock() {
  if [ ! -d "$REMOTE_LOCK_DIR" ]; then
    rm -f "$TOKEN_FILE"
    echo "REMOTE_LOCK_RELEASED"
    return 0
  fi
  local token="${DEPLOY_LOCK_TOKEN:-}"
  if [ -z "$token" ] && [ -f "$TOKEN_FILE" ]; then
    token="$(tr -d '\r\n' <"$TOKEN_FILE")"
  fi
  [ -n "$token" ] || {
    echo "ОШИБКА: нет token для release" >&2
    exit 1
  }
  release_deploy_lock "$REMOTE_LOCK_DIR" "$token"
  rm -f "$TOKEN_FILE"
  echo "REMOTE_LOCK_RELEASED"
}

require_held_lock() {
  local token="${DEPLOY_LOCK_TOKEN:-}"
  if [ -z "$token" ] && [ -f "$TOKEN_FILE" ]; then
    token="$(tr -d '\r\n' <"$TOKEN_FILE")"
  fi
  [ -n "$token" ] || {
    echo "ОШИБКА: remote deploy без held lock token" >&2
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
  echo "$token"
}

cmd_bootstrap() {
  require_held_lock >/dev/null
  safe_release_bootstrap_from_existing "$GITORG_ROOT"
  echo "BOOTSTRAP_OK current=$(safe_release_get_ref "$GITORG_ROOT" current)"
}

cmd_deploy() {
  local token
  token="$(require_held_lock)"
  APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required}"
  assert_api2_required_prod

  local incoming="$STAGING_IN/$APPROVED_SHA"
  [ -d "$incoming" ] || {
    echo "ОШИБКА: нет incoming $incoming" >&2
    exit 1
  }

  # Verify artifacts BEFORE use
  verify_sha256_file "$incoming/dist.tgz" "$incoming/dist.tgz.sha256"
  [ -f "$incoming/bundle.git" ] || {
    echo "ОШИБКА: нет git bundle" >&2
    exit 1
  }
  git bundle verify "$incoming/bundle.git"
  if [ -f "$incoming/MANIFEST.sha256" ]; then
    # manifest paths relative to unpacked app tree after extract
    :
  fi
  if [ -f "$incoming/code.tar.sha256" ] && [ -f "$incoming/code.tar" ]; then
    verify_sha256_file "$incoming/code.tar" "$incoming/code.tar.sha256"
  fi

  # Same-SHA short-circuit
  if [ -d "$GITORG_ROOT/releases/$APPROVED_SHA" ]; then
    local cur
    cur="$(safe_release_current_sha "$GITORG_ROOT" || true)"
    if [ "$cur" = "$APPROVED_SHA" ]; then
      echo "SAME_SHA_ALREADY_CURRENT sha=$APPROVED_SHA"
      return 0
    fi
    echo "    reuse existing releases/$APPROVED_SHA (not deleting)"
  fi

  # Unpack code into staging app (Linux) — NEVER use Windows node_modules
  local stage_app="$GITORG_ROOT/releases/.staging-app-$APPROVED_SHA"
  rm -rf "$stage_app"
  mkdir -p "$stage_app"
  if [ -f "$incoming/code.tar" ]; then
    tar -xf "$incoming/code.tar" -C "$stage_app"
  else
    # bundle → temporary git worktree extract
    local tmpgit
    tmpgit="$(mktemp -d)"
    git clone --quiet "$incoming/bundle.git" "$tmpgit/repo"
    git -C "$tmpgit/repo" checkout --quiet "$APPROVED_SHA"
    # copy tree without .git
    tar -C "$tmpgit/repo" --exclude=.git -cf - . | tar -C "$stage_app" -xf -
    rm -rf "$tmpgit"
  fi
  # strip secrets/uploads from staged tree
  find "$stage_app" -name '.env' -type f -delete 2>/dev/null || true
  rm -rf "$stage_app/server/uploads" 2>/dev/null || true

  if [ "${SIM_NPM_CI_FAIL:-0}" = "1" ]; then
    echo "ОШИБКА: simulated npm ci fail" >&2
    exit 1
  fi
  if [ "${SKIP_SERVER_DEPS:-0}" != "1" ]; then
    safe_deploy_prepare_server_deps "$stage_app"
  fi

  # Migrations gate (mandatory)
  safe_deploy_migrations_gate "$stage_app" "$MIGRATIONS_BACKWARD_COMPATIBLE"

  local node_bin="${NODE_BIN_TARGET:-$(command -v node)}"
  [ -x "$node_bin" ] || node_bin="$(command -v node)"

  # Stage release dir (app + dist) without switching frontend yet
  local rel
  rel="$(
    safe_release_stage \
      "$GITORG_ROOT" \
      "$APPROVED_SHA" \
      "$stage_app" \
      "$incoming/dist.tgz" \
      "$incoming/dist.tgz.sha256" \
      "$node_bin" \
      "${incoming/MANIFEST.sha256:-}"
  )"
  rm -rf "$stage_app"
  echo "    staged $rel"

  # Wire env + uploads into release (bind/symlink, secrets stay canonical)
  safe_release_link_shared "$GITORG_ROOT" "$APPROVED_SHA"

  # Prepare systemd unit texts under release (APPLY_SYSTEMD=1 to write live — default 0)
  adapter_apply_units_to_release "$GITORG_ROOT" "$node_bin" "$APPROVED_SHA"

  # Backend switch order BEFORE frontend
  local switch_started=0
  if ! safe_deploy_switch_backend_then_frontend "$GITORG_ROOT" "$APPROVED_SHA" "$node_bin"; then
    echo "ОШИБКА: switch failed" >&2
    if [ "${SWITCH_STARTED:-0}" = "1" ] || [ "$switch_started" = "1" ]; then
      safe_deploy_rollback_release "$GITORG_ROOT" || true
    else
      echo "    switch not started — previous.ref не трогаю"
    fi
    exit 1
  fi

  echo "REMOTE_DEPLOY_OK sha=$APPROVED_SHA current=$(safe_release_get_ref "$GITORG_ROOT" current)"
}

cmd_rollback() {
  require_held_lock >/dev/null
  safe_deploy_rollback_release "$GITORG_ROOT"
  echo "REMOTE_ROLLBACK_OK current=$(safe_release_get_ref "$GITORG_ROOT" current)"
}

case "$CMD" in
  acquire) cmd_acquire ;;
  release-lock) cmd_release_lock ;;
  bootstrap) cmd_bootstrap ;;
  deploy) cmd_deploy ;;
  rollback) cmd_rollback ;;
  *)
    echo "unknown cmd $CMD" >&2
    exit 1
    ;;
esac
