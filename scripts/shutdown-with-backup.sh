#!/usr/bin/env bash
# Safely stops the SEMS stack: takes a database backup first, then stops the
# containers WITHOUT deleting the data volume (no "-v" flag).
#
# Usage: ./scripts/shutdown-with-backup.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

"$SCRIPT_DIR/backup-db.sh"

echo "Stopping containers (data volume is preserved)..."
docker compose -f "$SCRIPT_DIR/../docker-compose.yml" down

echo "Done. Containers stopped and a backup was saved under ./backups/"
