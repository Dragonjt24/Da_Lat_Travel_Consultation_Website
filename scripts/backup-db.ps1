$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path backups | Out-Null
$stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
$file = "backups/dalattravel-$stamp.dump"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' | Set-Content -AsByteStream $file
if ((Get-Item $file).Length -eq 0) { throw "Backup is empty: $file" }
Get-Content -AsByteStream $file | docker compose exec -T db pg_restore --list - | Out-Null
Write-Output "Verified backup: $file"
