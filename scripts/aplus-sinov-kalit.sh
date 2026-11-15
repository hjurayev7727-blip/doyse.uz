#!/bin/sh
# aplus-sinov Worker'iga SUPABASE_SECRET_KEY sirini qo'yadi. Kalit buferdan o'qiladi — ekranga chiqmaydi, faylga yozilmaydi.
#   sh scripts/aplus-sinov-kalit.sh   → kutadi; shu payt Supabase panelida (aplus-sinov → API Keys) secret kalitni «Copy» qiling
set -e
cd "$(dirname "$0")/../apps/aplus"
T="$HOME/.config/doyse/cf_token"
[ -f "$T" ] || { echo "❌ Token yo'q: $T"; exit 1; }
echo "Buferda kalit kutilmoqda (5 daqiqagacha)…"
i=0
until case "$(pbpaste)" in sb_secret_*) true ;; *) false ;; esac; do
  i=$((i + 1)); [ "$i" -le 150 ] || { echo "❌ 5 daqiqada kalit nusxalanmadi."; exit 1; }
  sleep 2
done
echo "Kalit olindi, serverga qo'yilmoqda…"
pbpaste | tr -d '\r\n' | CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")" ../../node_modules/.bin/wrangler secret put SUPABASE_SECRET_KEY --env sinov
printf '' | pbcopy
echo "✅ Sir qo'yildi, bufer tozalandi. Keyin: sh scripts/deploy-admin.sh sinov"
