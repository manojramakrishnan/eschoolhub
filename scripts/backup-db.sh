#!/usr/bin/env bash
# Backs up the SEMS PostgreSQL database running inside the "sems-postgres"
# Docker container to a timestamped .sql file under ../backups/
#
# Usage: ./scripts/backup-db.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="$SCRIPT_DIR/../backups"
CONTAINER_NAME="sems-postgres"
DB_NAME="${POSTGRES_DB:-sems}"
DB_USER="${POSTGRES_USER:-sems}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_FILE="$BACKUP_DIR/sems-backup-$TIMESTAMP.sql"

mkdir -p "$BACKUP_DIR"

if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
  echo "ERROR: The '$CONTAINER_NAME' container is not running."
  echo "Start the stack first with: docker compose up -d"
  exit 1
fi

echo "Backing up database '$DB_NAME' from container '$CONTAINER_NAME'..."
docker exec "$CONTAINER_NAME" pg_dump -U "$DB_USER" -d "$DB_NAME" > "$BACKUP_FILE"

echo "Backup complete: $BACKUP_FILE"
