#!/bin/bash
# Update the live site. Run on the server:  bash ~/saree-store/deploy/deploy.sh
# (First time: follow deploy/DEPLOY.md.)  Builds on the server, which needs about 1 GB free RAM (the 4 GB VPS is fine).
set -euo pipefail
APP="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP"

if [ -d .git ]; then git pull --ff-only; else echo "(not a git folder: using the files you uploaded)"; fi

[ -f server/.env ] || { echo "Missing server/.env"; exit 1; }
[ -f client/.env.production ] || { echo "Missing client/.env.production (copy client/.env.production.example)"; exit 1; }
[ -f admin/.env.production ] || { echo "Missing admin/.env.production (copy admin/.env.production.example)"; exit 1; }

npm ci --prefix server --omit=dev
npm ci --prefix client
npm ci --prefix admin
npm run build --prefix client
npm run build --prefix admin

sudo mkdir -p /var/www/saree-store/shop /var/www/saree-store/admin
sudo rsync -a --delete client/dist/ /var/www/saree-store/shop/
sudo rsync -a --delete admin/dist/ /var/www/saree-store/admin/

pm2 reload saree-api --update-env 2>/dev/null || pm2 start deploy/ecosystem.config.cjs
pm2 save
echo "Deployed. Check: curl -s https://YOURDOMAIN/api/health"
