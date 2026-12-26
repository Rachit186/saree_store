#!/bin/bash
# Nightly database backup (MongoDB Atlas free M0 has NO automatic backups, so this is your safety net).
# Install: copy to /home/deploy/backup.sh, chmod 700, then add to cron (see deploy/DEPLOY.md, section 9).
set -euo pipefail

ENV_FILE=/home/deploy/saree-store/server/.env
BACKUP_DIR=/home/deploy/backups
KEEP_DAYS=14

# Read the database address from the app's .env, so the password is never copied into this script.
MONGO_URI=$(grep -E '^MONGO_URI=' "$ENV_FILE" | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//')
[ -n "$MONGO_URI" ] || { echo "MONGO_URI not found in $ENV_FILE"; exit 1; }

umask 077                                  # backups contain customer data: only you may read them
mkdir -p "$BACKUP_DIR"
FILE="$BACKUP_DIR/saree_store-$(date +%F_%H%M).archive.gz"

mongodump --uri="$MONGO_URI" --gzip --archive="$FILE"
[ -s "$FILE" ] || { echo "Backup file is empty!"; exit 1; }

# Model photos saved on THIS server (when Cloudinary is not configured) are files, not database records, so back them up too.
UPLOADS=/home/deploy/saree-store/server/public/uploads
if [ -n "$(find "$UPLOADS" -type f ! -name .gitignore 2>/dev/null | head -1)" ]; then
  tar czf "$BACKUP_DIR/uploads-$(date +%F_%H%M).tar.gz" -C "$(dirname "$UPLOADS")" uploads
fi

find "$BACKUP_DIR" \( -name 'saree_store-*.archive.gz' -o -name 'uploads-*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete
echo "$(date -Is) backup ok: $FILE ($(du -h "$FILE" | cut -f1))"
