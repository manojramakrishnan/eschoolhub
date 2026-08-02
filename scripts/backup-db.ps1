# Backs up the SEMS PostgreSQL database running inside the "sems-postgres"
# Docker container to a timestamped .sql file under ..\backups\
#
# Usage: .\scripts\backup-db.ps1

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackupDir = Join-Path $ScriptDir "..\backups"
$ContainerName = "sems-postgres"
$DbName = "sems"
$DbUser = "sems"
$Timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$BackupFile = Join-Path $BackupDir "sems-backup-$Timestamp.sql"

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$running = docker ps --format "{{.Names}}" | Select-String -Pattern "^$ContainerName$"
if (-not $running) {
    Write-Host "ERROR: The '$ContainerName' container is not running."
    Write-Host "Start the stack first with: docker compose up -d"
    exit 1
}

Write-Host "Backing up database '$DbName' from container '$ContainerName'..."
docker exec $ContainerName pg_dump -U $DbUser -d $DbName | Out-File -Encoding utf8 $BackupFile

Write-Host "Backup complete: $BackupFile"
