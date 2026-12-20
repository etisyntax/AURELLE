#!/usr/bin/env bash
# Rebuilds a fresh test database and runs every migration plus the behaviour tests.
set -euo pipefail
cd "$(dirname "$0")/.."
P="psql -h ${PGHOST:-/tmp/pg} -p ${PGPORT:-5544} -U postgres -v ON_ERROR_STOP=1 -q -X"
$P -c "drop database if exists aurelle_test" -c "create database aurelle_test" >/dev/null
$P -d aurelle_test -f tests/00_supabase_stub.sql >/dev/null 2>&1
for f in migrations/*.sql; do $P -d aurelle_test -f "$f" >/dev/null; done
$P -d aurelle_test -c "grant all on all tables in schema public to service_role; grant all on all sequences in schema public to service_role;" >/dev/null
$P -d aurelle_test -t -A -f tests/01_behaviour.sql 2>&1 | grep -E "PASS|FAIL|ERROR|---" | sed 's/^psql:[^ ]* //; s/NOTICE:  //'
