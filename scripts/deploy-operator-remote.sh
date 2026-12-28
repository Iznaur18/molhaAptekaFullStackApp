#!/usr/bin/env bash
# Production operator wrapper, invoked by deploy-windows.ps1. No standalone migrations.
set -euo pipefail
export LC_ALL=C
export GITORG_ROOT=/var/www/gitorg
export NODE_BIN_TARGET=/usr/local/lib/nodejs/node-v24.24.0-linux-x64/bin/node
export SAFE_DEPLOY_ADAPTER=prod GITORG_DEPLOY_MODE=production
export API2_REQUIRED=1 ALLOW_PUSH_MAIN=0 CONTOUR=full
export SKIP_SERVER_DEPS=0 MIGRATIONS_BACKWARD_COMPATIBLE=0
export DEPLOY_ESTIMATED_MINUTES=45
export DEPLOY_PHASE=plan APPLY_SYSTEMD=0 EXECUTE_LIVE=0
root=$GITORG_ROOT
mode=${1:?}; sha=${2:?}; old=${3:?}; rollback=${4:?}; registry=${5:?}
shift 5
hashes=("$@")
paths=(scripts/safe-deploy-remote.sh scripts/lib/safe-deploy-ops.sh scripts/lib/deploy-guards.sh scripts/lib/safe-release.sh scripts/lib/safe-deploy-adapters.sh)
stop() { echo "OPERATOR_STOP: $*" >&2; exit 1; }
is_sha() { [[ "$1" =~ ^[0-9a-f]{40}$ ]]; }
assert_ref() { [ "$(cat "$root/$1.ref")" = "releases/$2" ] || stop "$1 differs"; }
services() {
  local unit
  for unit in gitorg-api gitorg-api2 gitorg-worker nginx mongod redis-server; do
    systemctl is-active --quiet "$unit" || stop "$unit inactive"
  done
  for port in 4444 4445; do
    [ "$(curl -fsS -m 5 "http://127.0.0.1:$port/health")" = '{"status":"ok"}' ] || stop "health $port"
  done
  [ "$(curl -q -fsS -m 10 https://gitorg.ru/health)" = '{"status":"ok"}' ] || stop 'public health'
}
no_recovery() {
  [ ! -e "$root/locks/deploy.lock" ] && [ ! -e "$root/locks/recovery.state" ] || stop 'lock/recovery present; manual review required'
}
verify_scripts() {
  local dir="$1" i
  for i in "${!paths[@]}"; do
    [ -f "$dir/${paths[i]}" ] && [ ! -L "$dir/${paths[i]}" ] || stop "script missing/symlink ${paths[i]}"
    [ "$(git hash-object "$dir/${paths[i]}")" = "${hashes[i]}" ] || stop "script mismatch ${paths[i]}"
  done
}
fresh_backup() {
  local latest name hash remote_hash age
  local entries
  entries=$(find /var/backups/gitorg-mongo -maxdepth 1 -type f -name 'gitorg-*.archive.gz' -printf '%T@ %p\n' | sort -nr)
  [ -n "$entries" ] || stop 'no backup'
  latest=${entries%%$'\n'*}; latest=${latest#* }
  name=${latest##*/}
  [[ "$name" =~ ^gitorg-[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{6}\.archive\.gz$ ]] || stop 'unexpected backup filename'
  age=$(( $(date +%s) - $(stat -c %Y "$latest") ))
  [ "$age" -ge 0 ] && [ "$age" -lt 86400 ] || stop 'backup older than 24h'
  gzip -t "$latest" || stop 'backup gzip invalid'
  hash=$(sha256sum "$latest"); hash=${hash%% *}
  remote_hash=$(rclone cat "selectel:gitorg-backups/mongo/$name.gpg" | gpg --batch --pinentry-mode loopback --passphrase-file /root/.gitorg-backup-pass --decrypt | sha256sum) || stop 'offsite read/decrypt failed'
  [ "$hash" = "${remote_hash%% *}" ] || stop 'offsite SHA256 differs'
  echo "BACKUP_VERIFIED $name"
}
db_check() (
  cd "$root/releases/$old/app/server"
  [ "$(git hash-object scripts/migrations/index.js)" = "$registry" ] || stop 'migration registry differs: separate approval needed'
  "$NODE_BIN_TARGET" --input-type=module <<'JS'
import dotenv from "dotenv";
import mongoose from "mongoose";
import { readFileSync } from "node:fs";
dotenv.config({quiet:true});
try {
  for (const key of ["MEDIA_PHYSICAL_DELETE_ENABLED","ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED"]) {
    if (![undefined,"","0","false"].includes(process.env[key])) throw Error("physical deletion enabled");
  }
  const ids = [...readFileSync("scripts/migrations/index.js","utf8").matchAll(/\bid:\s*["']([^"']+)["']/g)].map(x=>x[1]);
  if (!ids.length || new Set(ids).size !== ids.length) throw Error("invalid registry");
  await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,autoCreate:false,serverSelectionTimeoutMS:5000});
  const db=mongoose.connection.db;
  const applied=(await db.collection("app_migrations").find({},{projection:{_id:1}}).toArray()).map(x=>String(x._id));
  const pending=ids.filter(x=>!applied.includes(x)).length;
  const unknown=applied.filter(x=>!ids.includes(x)).length;
  const filter={status:{$in:["pending","processing"]}};
  const onec=await db.collection("onecimportjobs").countDocuments(filter);
  const bulk=await db.collection("productbulkimportjobs").countDocuments(filter);
  console.log("MIGRATIONS",ids.length,applied.length,"PENDING",pending,"UNKNOWN",unknown,"ONEC_ACTIVE",onec,"BULK_ACTIVE",bulk);
  if(pending||unknown||onec||bulk||ids.length!==applied.length) process.exitCode=1;
} catch(e) { console.error("DB_GATE_FAILED",e.name); process.exitCode=1; }
finally { await mongoose.disconnect(); }
JS
)
preflight() {
  local unit hm
  no_recovery
  for ref in current backend frontend; do assert_ref "$ref" "$old"; done
  local previous
  previous=$(cat "$root/previous.ref")
  [[ "$previous" =~ ^releases/[0-9a-f]{40}$ ]] && [ -d "$root/$previous" ] || stop 'invalid previous ref'
  hm=$(date -u +%H%M)
  # Conservative guard in addition to the executor's own backup window.
  [ "$((10#$hm))" -gt 430 ] && [ "$((10#$hm))" -lt 2300 ] || stop 'outside operator time window'
  if pgrep -f '[g]itorg-mongo-backup|[g]itorg-backup-offsite|[m]ongodump|[r]clone.*gitorg-backups' >/dev/null; then stop 'backup running'; else [ "$?" -eq 1 ] || stop 'backup process check failed'; fi
  local oneshot=/var/backups/gitorg-uploads-oneshot/oneshot.lock
  [ -f "$oneshot" ] && flock -n "$oneshot" true || stop 'oneshot unavailable'
  [ "$(df -Pm "$root" | awk 'NR==2 {print $4}')" -ge 2135 ] || stop 'disk space'
  [ "$(df -Pi "$root" | awk 'NR==2 {print $4}')" -ge 5000 ] || stop 'inodes'
  services
  nginx -t
  [ "$(redis-cli ping)" = PONG ] || stop 'redis'
  for unit in gitorg-api gitorg-api2 gitorg-worker; do
    local pid
    pid=$(systemctl show -p MainPID --value "$unit")
    [ "$(readlink "/proc/$pid/cwd")" = "$root/releases/$old/app/server" ] || stop "$unit cwd"
    [ "$(readlink "/proc/$pid/exe")" = "$NODE_BIN_TARGET" ] || stop "$unit runtime"
    tr '\0' '\n' <"/proc/$pid/environ" | awk -F= '
      $1=="MEDIA_PHYSICAL_DELETE_ENABLED" || $1=="ACCOUNT_MEDIA_PHYSICAL_DELETE_ENABLED" {
        if ($2!="" && $2!="0" && $2!="false") bad=1
      }
      END {exit bad}
    ' || stop "$unit physical deletion flag"
  done
  fresh_backup
  db_check || stop 'read-only DB gate'
  echo PREFLIGHT_PASS
}
verify_prepared() (
  local rel="$root/releases/$sha" incoming="$root/incoming/$sha" tmp dir
  [ "$(cat "$rel/app/.deploy-sha")" = "$sha" ] || stop 'stage sha'
  [ "$(cat "$rel/runtime")" = "$NODE_BIN_TARGET" ] || stop 'stage runtime'
  [ "$(readlink "$rel/app/server/uploads")" = "$root/server/uploads" ] || stop 'uploads link'
  [ "$(readlink "$rel/app/server/.env")" = "$root/server/.env" ] || stop 'env link'
  [ "$(git hash-object "$rel/app/server/scripts/migrations/index.js")" = "$registry" ] || stop 'stage registry'
  (cd "$incoming" && sha256sum -c MANIFEST.sha256) || stop 'manifest'
  git -C "$root" bundle verify "$incoming/bundle.git" || stop 'bundle'
  tmp=$(mktemp -d)
  trap 'rm -rf -- "$tmp"' EXIT
  tar -xzf "$incoming/dist.tgz" -C "$tmp"
  diff -qr "$tmp" "$rel/dist" || stop 'stage dist mismatch'
  verify_scripts "$rel/app"
  shopt -s nullglob
  local dirs=(/tmp/gitorg-safe-deploy-"$sha".*)
  [ "${#dirs[@]}" -eq 1 ] && [ -d "${dirs[0]}" ] && [ ! -L "${dirs[0]}" ] || stop 'ambiguous/missing staged executor'
  verify_scripts "${dirs[0]}"
  echo "PREPARED_EXECUTOR=${dirs[0]}"
  echo PREPARED_VERIFICATION_PASS
)
cutover() {
  local dir="$1" action="$2" target="$3" executor token out rc=0 release_rc=0
  verify_scripts "$dir"
  no_recovery
  assert_ref current "$old"
  export REMOTE_SCRIPTS_ROOT="$dir" APPROVED_SHA="$sha"
  export DEPLOY_PHASE=execute APPLY_SYSTEMD=1 EXECUTE_LIVE=1
  executor="$dir/scripts/safe-deploy-remote.sh"
  out=$(bash "$executor" acquire) || stop 'acquire failed'
  token=$(printf '%s\n' "$out" | tail -n 1 | tr -d '\r')
  [ -n "$token" ] && [ "$(cat "$root/locks/deploy.lock/token")" = "$token" ] || stop 'lock token mismatch'
  export DEPLOY_LOCK_TOKEN="$token"
  if [ "$(cat "$root/current.ref")" != "releases/$old" ] ||
     { [ "$action" = rollback ] && [ "$(cat "$root/previous.ref")" != "releases/$target" ]; } ||
     [ ! -d "$root/releases/$target" ]; then
    bash "$executor" release-lock || stop 'refs changed and release failed'
    stop 'refs changed during acquire'
  fi
  bash "$executor" "$action" || rc=$?
  echo "CUTOVER_RC=$rc"
  bash "$executor" release-lock || release_rc=$?
  echo "RELEASE_RC=$release_rc"
  [ "$rc" -eq 0 ] && [ "$release_rc" -eq 0 ] || stop 'cutover failed; do not retry'
  for ref in current backend frontend; do assert_ref "$ref" "$target"; done
  assert_ref previous "$old"
  services
  no_recovery
  echo "OPERATOR_CUTOVER_PASS sha=$target"
}
monitor() {
  local initial i
  initial=$(systemctl show gitorg-api gitorg-api2 gitorg-worker -p MainPID -p NRestarts)
  for i in $(seq 0 10); do
    assert_ref current "$sha"
    no_recovery
    services
    [ "$(systemctl show gitorg-api gitorg-api2 gitorg-worker -p MainPID -p NRestarts)" = "$initial" ] || stop 'runtime changed'
    echo "MONITOR $i/10 $(date -u +%FT%TZ)"
    df -Pm "$root"
    if [ "$i" -lt 10 ]; then sleep 60; fi
  done
  echo MONITOR_PASS
}
case "$mode" in
  Status)
    date -u
    for ref in current previous backend frontend; do echo "$ref=$(cat "$root/$ref.ref")"; done
    for marker in deploy.lock recovery.state; do
      if [ -e "$root/locks/$marker" ]; then echo "$marker PRESENT"; else echo "$marker ABSENT"; fi
    done
    df -Pm "$root"; free -m; services; echo STATUS_PASS; exit 0 ;;
  Monitor) is_sha "$sha" || stop 'invalid SHA'; monitor; exit 0 ;;
  Preflight|VerifyPrepared|ExecutePrepared|Rollback) ;;
  *) stop 'unknown mode' ;;
esac
is_sha "$sha" && is_sha "$old" && is_sha "$registry" || stop 'invalid SHA'
[ "${#hashes[@]}" -eq 5 ] || stop 'missing script hashes'
for hash in "${hashes[@]}"; do is_sha "$hash" || stop 'invalid script hash'; done

case "$mode" in
  Preflight) preflight ;;
  VerifyPrepared) preflight; verify_prepared ;;
  ExecutePrepared)
    [ "$sha" != "$old" ] || stop 'already live'
    preflight
    verify_prepared
    shopt -s nullglob
    dirs=(/tmp/gitorg-safe-deploy-"$sha".*)
    [ "${#dirs[@]}" -eq 1 ] || stop 'ambiguous stage'
    cutover "${dirs[0]}" deploy "$sha" ;;
  Rollback)
    is_sha "$rollback" && [ "$sha" = "$old" ] && [ "$rollback" != "$old" ] || stop 'invalid rollback target'
    preflight
    assert_ref previous "$rollback"
    [ "$(git hash-object "$root/releases/$rollback/app/server/scripts/migrations/index.js")" = "$registry" ] || stop 'rollback changes registry'
    cutover "$root/releases/$old/app" rollback "$rollback" ;;
esac
