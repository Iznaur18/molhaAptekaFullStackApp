#!/usr/bin/env bash
# Localhost SSH PREPARE/EXECUTE/rollback + real SSH interrupt. No VPS.
set -euo pipefail
ROOT="${1:?root}"
APPROVED_SHA="${2:?sha}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SSH=(ssh -o StrictHostKeyChecking=no -o BatchMode=yes localhost)

rm -rf "$ROOT"
mkdir -p "$ROOT"
git clone --local --no-hardlinks "$SRC" "$ROOT/repo"
"${SSH[@]}" "test -d '$ROOT/repo/.git'"

run_h() {
  local scenario="$1"
  "${SSH[@]}" "export PATH=\"\$PATH\"; \
    export LAB_ROOT='$ROOT/lab-$scenario' APPROVED_SHA='$APPROVED_SHA' \
    GITORG_DEPLOY_MODE=lab SAFE_DEPLOY_ADAPTER=lab-remote; \
    cd '$ROOT/repo' && bash scripts/lab/safe-deploy-harness.sh '$scenario'"
}

run_h plan_readonly
run_h prepare_no_live
run_h happy
run_h rollback_success

REMOTE="$ROOT/lab-happy/remote"
ACQ="$ROOT/acq.out"
"${SSH[@]}" "export GITORG_ROOT='$REMOTE' REMOTE_LOCK_DIR='$REMOTE/locks/deploy.lock' \
  SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab DISK_NEED_MB_REMOTE=100 \
  REMOTE_SCRIPTS_ROOT='$ROOT/repo' APPROVED_SHA='$APPROVED_SHA' \
  STAGING_IN='$REMOTE/incoming'; \
  bash '$ROOT/repo/scripts/safe-deploy-remote.sh' acquire" >"$ACQ"
TOKEN="$(grep -E '^[0-9]+-[0-9]+-[0-9]+$' "$ACQ" | tail -1 | tr -d '\r')"
[ -n "$TOKEN" ] || {
  echo "empty token" >&2
  cat "$ACQ" >&2
  exit 1
}

"${SSH[@]}" "export GITORG_ROOT='$REMOTE' REMOTE_LOCK_DIR='$REMOTE/locks/deploy.lock' \
  DEPLOY_LOCK_TOKEN='$TOKEN' APPROVED_SHA='$APPROVED_SHA' \
  SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab DEPLOY_PHASE=execute \
  SIM_SLEEP_DURING_DEPLOY=20 SKIP_SERVER_DEPS=1 REMOTE_SCRIPTS_ROOT='$ROOT/repo' \
  STAGING_IN='$REMOTE/incoming' DISK_NEED_MB_REMOTE=100 SKIP_SERVER_DEPS_IN_LAB=1; \
  bash '$ROOT/repo/scripts/safe-deploy-remote.sh' deploy" &
SSHPID=$!

i=0
while [ "$i" -lt 40 ]; do
  if "${SSH[@]}" "test -f '$REMOTE/locks/deploy.lock/executor.pid'"; then
    break
  fi
  i=$((i + 1))
  sleep 0.25
done
"${SSH[@]}" "test -f '$REMOTE/locks/deploy.lock/executor.pid'" || {
  echo "executor.pid missing before SSH interrupt" >&2
  kill "$SSHPID" 2>/dev/null || true
  exit 1
}

EPID="$("${SSH[@]}" "tr -d '\\r\\n' < '$REMOTE/locks/deploy.lock/executor.pid'")"
"${SSH[@]}" "kill -0 '$EPID'" || {
  echo "executor not alive before SSH interrupt pid=$EPID" >&2
  exit 1
}

kill "$SSHPID" || true
wait "$SSHPID" 2>/dev/null || true
sleep 1

"${SSH[@]}" "test -d '$REMOTE/locks/deploy.lock'" || {
  echo "lock released after SSH interrupt" >&2
  exit 1
}

if "${SSH[@]}" "kill -0 '$EPID'"; then
  if "${SSH[@]}" "export GITORG_ROOT='$REMOTE' REMOTE_LOCK_DIR='$REMOTE/locks/deploy.lock' \
    DEPLOY_LOCK_TOKEN='$TOKEN' SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab; \
    bash '$ROOT/repo/scripts/safe-deploy-remote.sh' release-lock"; then
    echo "release-lock succeeded while executor still alive after SSH interrupt" >&2
    exit 1
  fi
  "${SSH[@]}" "test -d '$REMOTE/locks/deploy.lock'"
  "${SSH[@]}" "kill '$EPID' 2>/dev/null || true"
  sleep 0.3
fi

if "${SSH[@]}" "export GITORG_ROOT='$REMOTE' REMOTE_LOCK_DIR='$REMOTE/locks/deploy.lock' \
  DEPLOY_LOCK_TOKEN='$TOKEN' SAFE_DEPLOY_ADAPTER=lab-remote GITORG_DEPLOY_MODE=lab; \
  bash '$ROOT/repo/scripts/safe-deploy-remote.sh' release-lock"; then
  :
else
  echo "release-lock still refused after executor death — check KEEP_RECOVERY/stale pid" >&2
  exit 1
fi

echo SSH_LOCALHOST_C31_OK
