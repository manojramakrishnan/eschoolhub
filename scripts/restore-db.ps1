# Restores the SEMS PostgreSQL database inside the "sems-postgres" Docker
# container from a .sql backup file produced by backup-db.ps1
#
# Usage: .\scripts\restore-db.ps1 -BackupFile .\backups\sems-backup-20260802-090000.sql

param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile
)

$ErrorActionPreference = "Stop"

$ContainerName = "sems-postgres"
$DbName = "sems"
$DbUser = "sems"

if (-not (Test-Path $BackupFile)) {
    Write-Host "ERROR: Backup file not found: $BackupFile"
    exit 1
}

$running = docker ps --format "{{.Names}}" | Select-String -Pattern "^$ContainerName$"
if (-not $running) {
    Write-Host "ERROR: The '$ContainerName' container is not running."
    Write-Host "Start the stack first with: docker compose up -d"
    exit 1
}

Write-Host "WARNING: this will overwrite existing data in database '$DbName'."
$confirm = Read-Host "Type YES to continue"
if ($confirm -ne "YES") {
    Write-Host "Aborted."
    exit 1
}

Write-Host "Restoring '$BackupFile' into database '$DbName'..."
Get-Content $BackupFile | docker exec -i $ContainerName psql -U $DbUser -d $DbName

Write-Host "Restore complete."
