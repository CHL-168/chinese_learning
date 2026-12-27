#!/usr/bin/env bash
# Isolated, disposable local Supabase only. Never link/push/deploy remotely.
set -euo pipefail
umask 077
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
scratch="$(mktemp -d)"
cli="$scratch/cli/node_modules/.bin/supabase"
pid=""
cleanup() {
  rc=$?
  trap - EXIT
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  if [[ -x "$cli" && -f "$scratch/local/supabase/config.toml" ]]; then
    (cd "$scratch/local"; "$cli" stop --no-backup) >/dev/null 2>&1 || true
  fi
  rm -rf "$scratch"
  exit "$rc"
}
trap cleanup EXIT
command -v docker >/dev/null
docker info >/dev/null
command -v psql >/dev/null
npm install --prefix "$scratch/cli" --no-audit --no-fund supabase@3.8.0
mkdir -p "$scratch/local"
cd "$scratch/local"
"$cli" init
# Explicitly copy just the production gateway code; never copy .env, linked
# project metadata, secret configuration, migrations from a remote project.
for name in huayu-class-seat huayu-fixed-accounts; do
  mkdir -p "supabase/functions/$name"
  cp "$ROOT/supabase/functions/$name/index.ts" "supabase/functions/$name/index.ts"
done
cat >> supabase/config.toml <<'EOF'
[functions.huayu-class-seat]
verify_jwt = false
[functions.huayu-fixed-accounts]
verify_jwt = false
EOF
# Startup emits developer keys; don't expose even isolated test credentials.
"$cli" start -x studio,logflare,vector,edge-runtime >"$scratch/start.log" 2>&1 || { echo "Local Supabase startup failed (no production action performed)"; exit 1; }
"$cli" status -o env >"$scratch/status.env"
# Local Supabase CLI output only, never repo or user credentials.
set -a
source "$scratch/status.env"
set +a
node -e 'for(const k of ["API_URL","DB_URL"]){const u=new URL(process.env[k]); if(!["127.0.0.1","localhost","::1","[::1]"].includes(u.hostname))process.exit(1)}; if(!process.env.ANON_KEY||!process.env.SERVICE_ROLE_KEY)process.exit(1)'
python3 "$ROOT/tests/backend-ci/bootstrap.py" >"$scratch/bootstrap.sql"
psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f "$scratch/bootstrap.sql"
# Check function/schema reload before exercising paths.
"$cli" functions serve --no-verify-jwt >"$scratch/edge.log" 2>&1 &
pid=$!
ready=false
for _ in $(seq 1 90); do
  kill -0 "$pid" 2>/dev/null || break
  status="$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS -H 'Origin: https://chl-168.github.io' "$API_URL/functions/v1/huayu-class-seat" || true)"
  if [[ "$status" == "204" ]]; then ready=true; break; fi
  sleep 2
done
[[ "$ready" == true ]] || { echo "Local Edge runtime did not become ready"; exit 1; }
node "$ROOT/tests/backend-ci/acceptance.mjs"
