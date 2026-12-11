param([Parameter(Mandatory=$true)][string]$BackupFile)
$ErrorActionPreference = 'Stop'
if (!(Test-Path $BackupFile) -or (Get-Item $BackupFile).Length -eq 0) { throw "Backup file missing or empty: $BackupFile" }
Get-Content -AsByteStream $BackupFile | docker compose exec -T db pg_restore --list - | Out-Null
$count = docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "SELECT count(*) FROM pg_tables WHERE schemaname = chr(112)||chr(117)||chr(98)||chr(108)||chr(105)||chr(99)"'
if ($count.Trim() -ne '0') { throw "Refusing restore: target has $count user tables. Use an empty database." }
Get-Content -AsByteStream $BackupFile | docker compose exec -T db sh -c 'pg_restore --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
Write-Output 'Restore completed into verified empty database.'
