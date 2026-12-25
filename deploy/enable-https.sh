#!/bin/sh
# Выпускает сертификат для aec.kg, когда домен начал указывать на этот сервер. Запускает таймер aec-https.timer,
# после успеха таймер отключается. Продлевает сертификат дальше обычный certbot.timer.
set -eu
IP=167.233.77.36
for n in aec.kg www.aec.kg; do
  for r in "https://dns.google/resolve" "https://cloudflare-dns.com/dns-query"; do
    curl -fsS -m 10 -H "accept: application/dns-json" "$r?name=$n&type=A" | grep -qF "\"data\":\"$IP\"" || { echo "$n: DNS ещё не обновился"; exit 0; }
  done
done
certbot --nginx -d aec.kg -d www.aec.kg --redirect --non-interactive --agree-tos --register-unsafely-without-email
systemctl disable --now aec-https.timer
echo "HTTPS включён"
