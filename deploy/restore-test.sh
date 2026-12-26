#!/bin/bash
# Proves your backups work, WITHOUT touching live data: restores the newest backup into a separate database called saree_restore_test.
# Look at it in Atlas (Browse Collections), then delete that database. Usage: bash restore-test.sh [backup-file]
set -euo pipefail
ENV_FILE=/home/deploy/saree-store/server/.env
MONGO_URI=$(grep -E '^MONGO_URI=' "$ENV_FILE" | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//')
FILE="${1:-$(ls -t /home/deploy/backups/saree_store-*.archive.gz | head -1)}"
echo "Restoring $FILE into database saree_restore_test ..."
mongorestore --uri="$MONGO_URI" --gzip --archive="$FILE" --nsFrom='saree_store.*' --nsTo='saree_restore_test.*'
echo "Done. Check it in Atlas, then delete the saree_restore_test database."
