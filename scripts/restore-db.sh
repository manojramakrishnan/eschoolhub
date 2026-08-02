#!/usr/bin/env bash
# Restores the SEMS PostgreSQL database inside the "sems-postgres" Docker
# container from a .sql backup file produced by backup-db.sh
#
# Usage: ./scripts/restore-db.sh ./backups/sems-backup-20260802-090000.sql

set -euo pipefail

CONTAINER_NAME="sems-postgres"
DB_NAME="${POSTGRES_DB:-sems}"
DB_USER="${POSTGRES_USER:-sems}"

if [ "${1:-}" = "" ]; then
  echo "Usage: $0 <path-to-backup.sql>"
  exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
  echo "ERROR: Backup file not found: $BACKUP_FILE"
  exit 1
fi

if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
  echo "ERROR: The '$CONTAINER_NAME' container is not running."
  echo "Start the stack first with: docker compose up -d"
  exit 1
fi

echo "WARNING: this will overwrite existing data in database '$DB_NAME'."
read -p "Type YES to continue: " CONFIRM
if [ "$CONFIRM" != "YES" ]; then
  echo "Aborted."
  exit 1
fi

echo "Restoring '$BACKUP_FILE' into database '$DB_NAME'..."
cat "$BACKUP_FILE" | docker exec -i "$CONTAINER_NAME" psql -U "$DB_USER" -d "$DB_NAME"

echo "Restore complete."
