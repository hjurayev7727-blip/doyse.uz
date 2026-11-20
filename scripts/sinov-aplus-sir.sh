#!/bin/sh
# doyse-api-sinov ga APLUS_SSO_SECRET qo'yadi (A+ preview dagi DOYSE_SSO_SECRET bilan BIR XIL qiymat). Sir buferdan o'qiladi — ekranga chiqmaydi, faylga yozilmaydi.
#   sh scripts/sinov-aplus-sir.sh   → kutadi; shu payt sirni o'z yozuvingizdan «Copy» qiling (kamida 32 belgi, bo'shliqsiz)
set -e
cd "$(dirname "$0")/../apps/api"
T="$HOME/.config/doyse/cf_token"
[ -f "$T" ] || { echo "❌ Token yo'q: $T"; exit 1; }
echo "Buferda sir kutilmoqda (5 daqiqagacha)…"
i=0
until [ "$(pbpaste | tr -d '\r\n' | wc -c | tr -d ' ')" -ge 32 ] && ! pbpaste | grep -q '[[:space:]]'; do
  i=$((i + 1)); [ "$i" -le 150 ] || { echo "❌ 5 daqiqada sir nusxalanmadi."; exit 1; }
  sleep 2
done
echo "Sir olindi, serverga qo'yilmoqda…"
pbpaste | tr -d '\r\n' | CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")" ../../node_modules/.bin/wrangler secret put APLUS_SSO_SECRET --name doyse-api-sinov
printf '' | pbcopy
echo "✅ Sir qo'yildi, bufer tozalandi. Keyin: HAMMASI=1 MALUMOTSIZ=1 sh scripts/deploy-doyse.sh sinov"
