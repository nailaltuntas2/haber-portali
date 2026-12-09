#!/usr/bin/env bash
# Otomatik yedekleme: veritabanı + yüklenen dosyalar. Cron örneği (her gece 03:00):
#   0 3 * * * /yol/haber-portali/scripts/backup.sh /yedekler
set -euo pipefail
DEST="${1:-./backups}"; KEEP_DAYS="${KEEP_DAYS:-14}"
mkdir -p "$DEST"; TS=$(date +%Y%m%d-%H%M)
cd "$(dirname "$0")/.."
source .env 2>/dev/null || true
pg_dump "${DATABASE_URL%%\?*}" | gzip > "$DEST/db-$TS.sql.gz"
[ -d storage/uploads ] && tar czf "$DEST/uploads-$TS.tar.gz" storage/uploads
find "$DEST" -type f -mtime +"$KEEP_DAYS" -delete
echo "Yedek alındı: $DEST ($TS)"
