#!/usr/bin/env bash
# B2.7C — build from approved SHA in a clean directory (no working monorepo node_modules).
# Does NOT touch global Node. Does NOT push. Does NOT deploy to VPS.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../lib/deploy-guards.sh
source "$REPO_ROOT/scripts/lib/deploy-guards.sh"

APPROVED_SHA="${APPROVED_SHA:-ba2d0d3ad61cf800caca05f79e95e7e1cc24fb0e}"
BUILD_ROOT="${BUILD_ROOT:-/tmp/gitorg-b27c-isolated-build}"
NODE_WANT_FULL="${NODE_WANT_FULL:-24.24.0}"
CONTOUR="${CONTOUR:-web}" # web | server | full

assert_node_runtime 24
node_v="$(node -v | sed 's/^v//')"
if [ "$node_v" != "$NODE_WANT_FULL" ]; then
  echo "ОШИБКА: нужен Node $NODE_WANT_FULL, сейчас v$node_v" >&2
  exit 1
fi

rm -rf "$BUILD_ROOT"
mkdir -p "$BUILD_ROOT"
git -C "$REPO_ROOT" cat-file -e "${APPROVED_SHA}^{commit}"
# Prefer tip of lab branch if it contains guards; base tree always from APPROVED_SHA,
# then overlay current scripts/package overrides only when OVERLAY_LAB=1.
git -C "$REPO_ROOT" archive --format=tar "$APPROVED_SHA" | tar -xf - -C "$BUILD_ROOT"
echo "$APPROVED_SHA" >"$BUILD_ROOT/.deploy-sha"
echo "node=$NODE_WANT_FULL" >"$BUILD_ROOT/.deploy-node"

if [ "${OVERLAY_LAB:-0}" = "1" ]; then
  mkdir -p "$BUILD_ROOT/scripts/lib" "$BUILD_ROOT/scripts/lab"
  cp -a "$REPO_ROOT/scripts/lib/deploy-guards.sh" "$BUILD_ROOT/scripts/lib/"
  cp -a "$REPO_ROOT/scripts/lab/"*.sh "$BUILD_ROOT/scripts/lab/" 2>/dev/null || true
  cp -a "$REPO_ROOT/scripts/deploy-prod.sh" "$BUILD_ROOT/scripts/"
  cp -a "$REPO_ROOT/package.json" "$BUILD_ROOT/package.json"
  cp -a "$REPO_ROOT/package-lock.json" "$BUILD_ROOT/package-lock.json"
fi

cd "$BUILD_ROOT"
case "$CONTOUR" in
  web)
    npm ci --prefer-offline --no-audit --fund=false
    test -f node_modules/.bin/vite -o -f node_modules/.bin/vite.cmd
    npm run build --workspace=client
    ;;
  server)
    (cd contract && npm ci)
    (cd packages/shared-lib && npm ci --no-workspaces)
    (cd server && npm ci --ignore-scripts && npm rebuild bcrypt)
    ;;
  full)
    npm ci --prefer-offline --no-audit --fund=false
    (cd contract && npm ci)
    (cd packages/shared-lib && npm ci --no-workspaces)
    (cd server && npm ci --ignore-scripts && npm rebuild bcrypt)
    npm run build --workspace=client
    ;;
  *)
    echo "unknown CONTOUR=$CONTOUR" >&2
    exit 1
    ;;
esac

(
  cd "$BUILD_ROOT"
  find scripts package.json server/package.json contract/package.json client/dist -type f 2>/dev/null \
    | sort | while read -r f; do
      echo "$(sha256_file "$f")  $f"
    done
) >"$BUILD_ROOT/ARTIFACT.sha256"

echo "ISOLATED_BUILD_OK root=$BUILD_ROOT sha=$(cat "$BUILD_ROOT/.deploy-sha") node=$(node -v)"
