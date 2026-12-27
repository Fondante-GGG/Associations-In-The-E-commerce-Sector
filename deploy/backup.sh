#!/bin/sh
# Раз в сутки: дамп базы и архив файлов, хранение 14 дней.
set -u
umask 077  # в копиях персональные данные, читать их может только владелец
while true; do
  stamp=$(date +%F-%H%M)
  if pg_dump -h db -U "$POSTGRES_USER" -Fc "$POSTGRES_DB" -f "/backups/db-$stamp.part" \
    && tar czf "/backups/media-$stamp.tar.gz" -C /media .; then
    mv "/backups/db-$stamp.part" "/backups/db-$stamp.dump"
    find /backups -type f -mtime +14 -delete
    echo "backup $stamp ok"
  else
    echo "backup $stamp FAILED" >&2
  fi
  sleep 86400
done
