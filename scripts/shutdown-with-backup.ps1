# Safely stops the SEMS stack: takes a database backup first, then stops the
# containers WITHOUT deleting the data volume (no "-v" flag).
#
# Usage: .\scripts\shutdown-with-backup.ps1

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

& (Join-Path $ScriptDir "backup-db.ps1")

Write-Host "Stopping containers (data volume is preserved)..."
docker compose -f (Join-Path $ScriptDir "..\docker-compose.yml") down

Write-Host "Done. Containers stopped and a backup was saved under .\backups\"
