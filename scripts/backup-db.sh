#!/usr/bin/env sh
set -eu
mkdir -p backups
stamp=$(date -u +%Y%m%dT%H%M%SZ)
file="backups/dalattravel-${stamp}.dump"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$file"
test -s "$file" || { echo "Backup file is empty: $file" >&2; exit 1; }
docker compose exec -T db pg_restore --list < "$file" >/dev/null
echo "Verified backup: $file"
