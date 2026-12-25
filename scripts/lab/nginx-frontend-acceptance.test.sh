#!/usr/bin/env bash
# No network or production paths: exercise the prod HTTP verifier with a curl fixture.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export SAFE_DEPLOY_ADAPTER=prod
source "$here/../lib/safe-release.sh"
source "$here/../lib/safe-deploy-adapters.sh"

fixture="$(mktemp -d)"
trap 'rm -rf -- "$fixture"' EXIT
root="$fixture/root"
sha=fixture
live="$root/client/dist"
release="$root/releases/$sha/dist"
mkdir -p "$live/assets" "$release" "$fixture/count"
{
  printf '%s\n' '<html><script src="/err.js"></script><script src="/assets/app.js"></script><link href="/assets/app.css" rel="stylesheet">'
  printf '%s\n' '<!-- READY -->'
  for ((i=0;i<2000;i++)); do printf '%s\n' '<!-- multiple lines to exceed a pipe buffer; exact bytes matter -->'; done
  printf '%s\n' '</html>'
} >"$live/index.html"
printf '%s\n' 'error handler' >"$live/err.js"
printf '%s\n' 'correct app' >"$live/assets/app.js"
printf '%s\n' 'body {}' >"$live/assets/app.css"
cp -a "$live/." "$release/"
cp -a "$live" "$fixture/original"
sed 's/READY/STALE/' "$live/index.html" >"$fixture/stale.html"
printf '%s\n' 'changed app' >"$fixture/wrong.js"
test "$(wc -c <"$fixture/stale.html")" = "$(wc -c <"$live/index.html")"
test "$(wc -c <"$fixture/wrong.js")" = "$(wc -c <"$live/assets/app.js")"

# Deliberately allow only the exact curl options needed by the local TLS probe.
# Persist counts across command substitutions and subshells.
curl() {
  local out= url= resolve= proxy= fmt= timeout= path key count=0
  [ "$1" = -q ] || return 99
  shift
  while [ "$#" -gt 0 ]; do
    case "$1" in
      --silent|--show-error|--globoff) shift ;;
      --output) out="$2"; shift 2 ;;
      --resolve) resolve="$2"; shift 2 ;;
      --noproxy) proxy="$2"; shift 2 ;;
      --write-out) fmt="$2"; shift 2 ;;
      --max-time) timeout="$2"; shift 2 ;;
      https://gitorg.ru/*) url="$1"; shift ;;
      *) return 99 ;;
    esac
  done
  [ "$resolve" = gitorg.ru:443:127.0.0.1 ] && [ "$proxy" = '*' ] &&
    [ "$fmt" = '%{http_code}' ] && [ "$timeout" = 8 ] &&
    [ -n "$out" ] && [ -n "$url" ] || return 99
  path="${url#https://gitorg.ru/}"
  path="${path:-index.html}"
  key="${path//\//_}"
  if [ -f "$fixture/count/$key" ]; then read -r count <"$fixture/count/$key"; fi
  count=$((count+1))
  printf '%s\n' "$count" >"$fixture/count/$key"
  case "$scenario:$path" in
    stale:index.html) cp "$fixture/stale.html" "$out" ;;
    transient:index.html)
      if [ "$count" = 1 ]; then cp "$fixture/stale.html" "$out"; else cp "$live/$path" "$out"; fi ;;
    wrong_asset:assets/app.js) cp "$fixture/wrong.js" "$out" ;;
    redirect:index.html) cp "$live/$path" "$out"; printf 301; return 0 ;;
    not_found:err.js) cp "$live/$path" "$out"; printf 404; return 0 ;;
    transport:index.html) return 7 ;;
    *) cp "$live/$path" "$out" ;;
  esac
  printf 200
}
sleep() { :; }

passed=0
run_case() {
  local expected="$1" name="$2" key="${3:-index.html}" attempts="${4:-1}" rc=0
  scenario="$name"
  rm -f -- "$fixture/count/"*
  ( adapter_verify_frontend_served "$root" "$sha" ) >"$fixture/test.log" 2>&1 || rc=$?
  if [ "$expected" = pass ]; then
    test "$rc" = 0 || { cat "$fixture/test.log"; return 1; }
  else
    test "$rc" != 0 || { echo "unexpected success: $name"; return 1; }
  fi
  if [ "$attempts" = 0 ]; then
    test ! -e "$fixture/count/$key"
  else
    test "$(cat "$fixture/count/$key")" = "$attempts"
  fi
  passed=$((passed+1))
  echo "PASS $name"
}

run_case pass exact_large
for key in err.js assets_app.js assets_app.css; do test "$(cat "$fixture/count/$key")" = 1; done
run_case fail stale index.html 3
run_case pass transient index.html 2
run_case fail wrong_asset assets_app.js 3
run_case fail redirect index.html 3
run_case fail not_found err.js 3
run_case fail transport index.html 3
printf 'changed app\n' >"$live/assets/app.js"
run_case fail local_mismatch index.html 0
cp "$release/assets/app.js" "$live/assets/app.js"
rm "$release/assets/app.js"
run_case fail missing_release_asset index.html 0
cp "$live/assets/app.js" "$release/assets/app.js"
printf '<html>no assets</html>\n' >"$live/index.html"
cp "$live/index.html" "$release/index.html"
run_case fail no_assets index.html 0
SAFE_DEPLOY_ADAPTER=lab run_case pass legacy_lab_no_assets index.html 0
cp "$fixture/original/index.html" "$live/index.html"
cp "$live/index.html" "$release/index.html"
rm "$release/index.html"
run_case fail missing_release_index index.html 0
echo "NGINX_FRONTEND_ACCEPTANCE_TESTS_PASS=$passed"
