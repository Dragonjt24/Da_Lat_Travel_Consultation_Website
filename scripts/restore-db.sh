#!/usr/bin/env sh
set -eu
if [ "$#" -ne 1 ]; then echo "Usage: $0 backups/file.dump" >&2; exit 2; fi
file=$1
test -s "$file" || { echo "Backup file missing or empty: $file" >&2; exit 2; }
docker compose exec -T db pg_restore --list < "$file" >/dev/null
count=$(docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "SELECT count(*) FROM pg_tables WHERE schemaname NOT IN (\047pg_catalog\047,\047information_schema\047)"')
if [ "$count" != "0" ]; then
  echo "Refusing restore: target has $count user tables. Use an empty database." >&2
  exit 1
fi
docker compose exec -T db sh -c 'pg_restore --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$file"
echo "Restore completed into verified empty database."
