#!/usr/bin/env bash
# B2.7C.1 — isolated build from exact SHA in a clean directory.
# No OVERLAY_LAB. No npm ci in the caller's working monorepo.
# Does NOT change global Node. Does NOT push. Does NOT deploy.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=lib/deploy-guards.sh
source "$REPO_ROOT/scripts/lib/deploy-guards.sh"

APPROVED_SHA="${APPROVED_SHA:?APPROVED_SHA required}"
BUILD_ROOT="${BUILD_ROOT:-${TMPDIR:-/tmp}/gitorg-isolated-build-$APPROVED_SHA}"
CONTOUR="${CONTOUR:-full}" # web | server | full
SOURCE_GIT="${SOURCE_GIT:-$REPO_ROOT}"

assert_node_npm_exact

# Refuse building inside a dirty tree only when SOURCE_GIT is the cwd monorepo
# and user asked for deploy-mode cleanliness. Isolated build always archives SHA.
if ! git -C "$SOURCE_GIT" cat-file -e "${APPROVED_SHA}^{commit}" 2>/dev/null; then
  echo "ОШИБКА: SHA $APPROVED_SHA отсутствует в $SOURCE_GIT" >&2
  exit 1
fi

rm -rf "$BUILD_ROOT"
mkdir -p "$BUILD_ROOT"
# Exact tree of APPROVED_SHA only — no overlay of other commits.
git -C "$SOURCE_GIT" archive --format=tar "$APPROVED_SHA" | tar -xf - -C "$BUILD_ROOT"
printf '%s\n' "$APPROVED_SHA" >"$BUILD_ROOT/.deploy-sha"
printf 'node=%s\nnpm=%s\n' "$NODE_WANT_FULL" "$NPM_WANT_FULL" >"$BUILD_ROOT/.deploy-node"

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
    test -f node_modules/.bin/vite -o -f node_modules/.bin/vite.cmd
    (cd contract && npm ci)
    (cd packages/shared-lib && npm ci --no-workspaces)
    (cd server && npm ci --ignore-scripts && npm rebuild bcrypt)
    npm run build --workspace=client
    ;;
  fixture)
    if [ "${GITORG_DEPLOY_MODE:-}" = "production" ]; then
      echo "ОШИБКА: CONTOUR=fixture запрещён в production" >&2
      exit 1
    fi
    # Lab/CI matrix only: exact SHA archive + synthetic dist (no npm ci).
    mkdir -p client/dist/assets serve
    printf 'frontend-%s\n<script type="module" src="/assets/index-%s.js"></script>\n<link rel="stylesheet" href="/assets/index-%s.css">\n' \
      "$APPROVED_SHA" "$APPROVED_SHA" "$APPROVED_SHA" >client/dist/index.html
    printf 'asset-js-%s\n' "$APPROVED_SHA" >"client/dist/assets/index-${APPROVED_SHA}.js"
    printf 'asset-css-%s\n' "$APPROVED_SHA" >"client/dist/assets/index-${APPROVED_SHA}.css"
    printf '{"status":"ok"}\n' >server/health.json
    ;;
  *)
    echo "unknown CONTOUR=$CONTOUR" >&2
    exit 1
    ;;
esac

mkdir -p "$BUILD_ROOT/artifacts"
if [ -d "$BUILD_ROOT/client/dist" ]; then
  tar -czf "$BUILD_ROOT/artifacts/dist.tgz" -C "$BUILD_ROOT/client/dist" .
  sha256_file "$BUILD_ROOT/artifacts/dist.tgz" >"$BUILD_ROOT/artifacts/dist.tgz.sha256"
fi

(
  cd "$BUILD_ROOT"
  {
    echo "$(sha256_file package.json)  package.json"
    echo "$(sha256_file server/package.json)  server/package.json"
    echo "$(sha256_file contract/package.json)  contract/package.json"
    if [ -f artifacts/dist.tgz ]; then
      echo "$(sha256_file artifacts/dist.tgz)  artifacts/dist.tgz"
    fi
    if [ -f .deploy-sha ]; then
      echo "$(sha256_file .deploy-sha)  .deploy-sha"
    fi
  }
) >"$BUILD_ROOT/ARTIFACT.sha256"

echo "ISOLATED_BUILD_OK root=$BUILD_ROOT sha=$(cat "$BUILD_ROOT/.deploy-sha") node=$(node -v) npm=$(npm -v)"
echo "$BUILD_ROOT"
