#!/usr/bin/env bash
# Disposable fixture: production path is replaced in a temporary copy only.
set -euo pipefail
export LC_ALL=C
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
sha=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
old=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
prev=cccccccccccccccccccccccccccccccccccccccc
root=$tmp/root
mkdir -p "$root/locks" "$root/releases/$old/app/server/scripts/migrations" "$root/releases/$prev/app/server/scripts/migrations" "$root/releases/$sha/app/server/scripts/migrations" "$tmp/bin"
mkdir -p "$tmp/backup" "$tmp/stages" "$root/incoming/$sha" "$root/releases/$sha/dist"
touch "$tmp/oneshot.lock"
for ref in current backend frontend; do echo "releases/$old" >"$root/$ref.ref"; done
echo "releases/$prev" >"$root/previous.ref"
printf 'fixture\n' >"$root/releases/$old/app/server/scripts/migrations/index.js"
cp "$root/releases/$old/app/server/scripts/migrations/index.js" "$root/releases/$sha/app/server/scripts/migrations/index.js"
cp "$root/releases/$old/app/server/scripts/migrations/index.js" "$root/releases/$prev/app/server/scripts/migrations/index.js"
registry=$(git hash-object "$root/releases/$old/app/server/scripts/migrations/index.js")
printf 'fixture backup\n' | gzip >"$tmp/backup/gitorg-2026-12-28_124810.archive.gz"
echo "$sha" >"$root/releases/$sha/app/.deploy-sha"
echo "$tmp/bin/node" >"$root/releases/$sha/runtime"
mkdir -p "$root/server/uploads"; touch "$root/server/.env"
ln -s "$root/server/uploads" "$root/releases/$sha/app/server/uploads"
ln -s "$root/server/.env" "$root/releases/$sha/app/server/.env"
echo '<html>fixture</html>' >"$root/releases/$sha/dist/index.html"
tar -czf "$root/incoming/$sha/dist.tgz" -C "$root/releases/$sha/dist" .
git -C "$root" init -q
git -C "$root" -c user.email=fixture@example.invalid -c user.name=fixture commit --allow-empty -qm fixture
git -C "$root" bundle create "$root/incoming/$sha/bundle.git" HEAD
(cd "$root/incoming/$sha"; sha256sum dist.tgz bundle.git > MANIFEST.sha256)
stage="$tmp/stages/gitorg-safe-deploy-$sha.fixture"
mkdir -p "$stage/scripts/lib" "$root/releases/$sha/app/scripts/lib"
cat >"$stage/scripts/safe-deploy-remote.sh" <<'EXEC'
#!/usr/bin/env bash
set -eu
root=$GITORG_ROOT
case "$1" in
 acquire) mkdir "$root/locks/deploy.lock"; echo token >"$root/locks/deploy.lock/token"; echo token;;
 deploy)
   echo deploy >>"$root/actions"
   if [ -e "$root/fail-deploy" ]; then touch "$root/locks/recovery.state"; exit 7; fi
   for ref in current backend frontend; do echo "releases/$APPROVED_SHA" >"$root/$ref.ref"; done
   echo "releases/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" >"$root/previous.ref";;
 rollback)
   echo rollback >>"$root/actions"
   previous=$(cat "$root/previous.ref")
   current=$(cat "$root/current.ref")
   for ref in current backend frontend; do echo "$previous" >"$root/$ref.ref"; done
   echo "$current" >"$root/previous.ref";;
 release-lock) [ ! -e "$root/locks/recovery.state" ] || exit 1; rm -rf "$root/locks/deploy.lock";;
 *) exit 99;;
esac
EXEC
paths=(scripts/safe-deploy-remote.sh scripts/lib/safe-deploy-ops.sh scripts/lib/deploy-guards.sh scripts/lib/safe-release.sh scripts/lib/safe-deploy-adapters.sh)
hashes=()
for path in "${paths[@]}"; do
  if [ ! -e "$stage/$path" ]; then echo fixture >"$stage/$path"; fi
  cp "$stage/$path" "$root/releases/$sha/app/$path"
  mkdir -p "$root/releases/$old/app/$(dirname "$path")"
  cp "$stage/$path" "$root/releases/$old/app/$path"
  hashes+=("$(git hash-object "$stage/$path")")
done
# Shell mocks cannot touch real services or storage.
cat >"$tmp/mocks" <<'MOCK'
systemctl() { if [ "$1" = show ]; then echo 123; else return 0; fi; }
curl() { printf '{"status":"ok"}'; }
nginx() { return 0; }
redis-cli() { echo PONG; }
pgrep() { return 1; }
date() { if [ "$*" = '-u +%H%M' ]; then echo 1200; else command date "$@"; fi; }
df() { printf 'fs blocks used available cap root\nfixture 20000 1000 19000 5%% /\n'; }
readlink() {
  case "$1" in
    /proc/*/cwd) echo "$GITORG_ROOT/releases/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/app/server";;
    /proc/*/exe) echo "$NODE_BIN_TARGET";;
    *) command readlink "$@";;
  esac
}
rclone() { if [ -e "$FIXTURE/bad-offsite" ]; then echo bad; else cat "$FIXTURE/backup/gitorg-2026-12-28_124810.archive.gz"; fi; }
sleep() { :; }
gpg() { cat; }
MOCK
printf '#!/usr/bin/env bash\ncat >/dev/null\nexit 0\n' >"$tmp/bin/node"
chmod +x "$tmp/bin/node"
touch "$tmp/proc-environ"
export FIXTURE=$tmp
sed -e "s|export GITORG_ROOT=/var/www/gitorg|export GITORG_ROOT=$root|" \
    -e "s|export NODE_BIN_TARGET=/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node|export NODE_BIN_TARGET=$tmp/bin/node|" \
    -e "s|/var/backups/gitorg-mongo|$tmp/backup|g" \
    -e "s|/var/backups/gitorg-uploads-oneshot/oneshot.lock|$tmp/oneshot.lock|g" \
    -e 's|/proc/\$pid/environ|$FIXTURE/proc-environ|' \
    -e "s|/tmp/gitorg-safe-deploy-|$tmp/stages/gitorg-safe-deploy-|g" "$here/../deploy-operator-remote.sh" >"$tmp/operator.sh"
sed -i "2r $tmp/mocks" "$tmp/operator.sh"
run() { bash "$tmp/operator.sh" "$1" "$sha" "$old" - "$registry" "${hashes[@]}" >"$tmp/log" 2>&1; }
fail() { if run "$1"; then echo "Unexpected success: $1"; exit 1; fi; }
run Status
run Preflight
run VerifyPrepared
echo 'PASS status, preflight, prepared verification'
touch "$root/locks/recovery.state"; fail ExecutePrepared; rm "$root/locks/recovery.state"
test ! -e "$root/actions"; echo 'PASS recovery refuses'
echo corrupt >>"$stage/scripts/lib/safe-deploy-adapters.sh"
fail ExecutePrepared; test ! -e "$root/actions"
cp "$root/releases/$sha/app/scripts/lib/safe-deploy-adapters.sh" "$stage/scripts/lib/safe-deploy-adapters.sh"
echo 'PASS mismatched executor refuses'
echo unrelated >"$root/releases/$old/app/server/scripts/migrations/index.js"
fail ExecutePrepared; test ! -e "$root/actions"
cp "$root/releases/$sha/app/server/scripts/migrations/index.js" "$root/releases/$old/app/server/scripts/migrations/index.js"
echo 'PASS migration change refuses'
printf 'MEDIA_PHYSICAL_DELETE_ENABLED=1\0' >"$tmp/proc-environ"
fail ExecutePrepared; test ! -e "$root/actions"
: >"$tmp/proc-environ"
echo 'PASS physical deletion flag refuses'
exec 8<"$tmp/oneshot.lock"
flock -n 8
fail ExecutePrepared; test ! -e "$root/actions"
flock -u 8; exec 8<&-
echo 'PASS occupied flock refuses'
touch "$tmp/bad-offsite"; fail ExecutePrepared; test ! -e "$root/actions"; rm "$tmp/bad-offsite"
echo 'PASS backup mismatch refuses'
if bash "$tmp/operator.sh" Rollback "$old" "$old" "$sha" "$registry" "${hashes[@]}" >"$tmp/log" 2>&1; then echo 'wrong rollback accepted'; exit 1; fi
test ! -e "$root/actions"
bash "$tmp/operator.sh" Rollback "$old" "$old" "$prev" "$registry" "${hashes[@]}" >"$tmp/log" 2>&1 || { cat "$tmp/log"; exit 1; }
test "$(cat "$root/current.ref")" = "releases/$prev"
test "$(cat "$root/previous.ref")" = "releases/$old"
for ref in current backend frontend; do echo "releases/$old" >"$root/$ref.ref"; done
echo "releases/$prev" >"$root/previous.ref"
rm "$root/actions"
echo 'PASS explicit rollback and wrong target refusal' 
touch "$root/fail-deploy"; fail ExecutePrepared
test -e "$root/locks/recovery.state"; test -d "$root/locks/deploy.lock"
echo 'PASS failed cutover preserves recovery'
rm "$root/fail-deploy" "$root/locks/recovery.state"; rm -rf "$root/locks/deploy.lock"
run ExecutePrepared || { cat "$tmp/log"; exit 1; }
grep -Fxq "OPERATOR_CUTOVER_PASS sha=$sha" "$tmp/log"
test "$(cat "$root/current.ref")" = "releases/$sha"
test ! -e "$root/locks/deploy.lock"
echo 'PASS successful cutover'

run Monitor
grep -Fxq MONITOR_PASS "$tmp/log"
echo 'PASS monitor 11 observations'
