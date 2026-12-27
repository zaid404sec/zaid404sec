#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
export PGPASSWORD="${PGPASSWORD:-postgres}"
PGHOST="${PGHOST:-127.0.0.1}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
PGDATABASE="${PGDATABASE:-postgres}"

until pg_isready -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" >/dev/null 2>&1; do
  sleep 1
done

psql -v ON_ERROR_STOP=1 -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" \
  -f "$SCRIPT_DIR/pac-customer-payment-migration-bootstrap.sql"
psql -v ON_ERROR_STOP=1 -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" \
  -f "$APP_DIR/supabase/migrations/20261227000200_customer_level_outstanding_collections.sql"
psql -v ON_ERROR_STOP=1 -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" \
  -f "$SCRIPT_DIR/pac-customer-payment-migration-scenarios.sql"

actual="$(psql -v ON_ERROR_STOP=1 -At -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" -c "
  select
    (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname in ('washdesk_collect_customer_payment','washdesk_reverse_customer_payment'))::text
    || ':' ||
    (select count(*) from information_schema.tables
      where table_schema='public' and table_name='washdesk_customer_payment_transactions')::text
")"
test "$actual" = "2:1" || { echo "Unexpected migration object counts: $actual"; exit 1; }
echo "PASS: customer outstanding migration applied to ephemeral PostgreSQL with two owner-only RPCs and one audit table."
