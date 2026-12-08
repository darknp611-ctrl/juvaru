#!/usr/bin/env bash
set -euo pipefail

DB_URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:5432/postgres}"

for f in supabase/migrations/*.sql; do
  echo "Applying migration: $f"
  psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$f" >/dev/null
done

for t in supabase/tests/*.sql; do
  echo "Running DB test: $t"
  psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$t" >/dev/null
done

echo "DB tests PASSED."
