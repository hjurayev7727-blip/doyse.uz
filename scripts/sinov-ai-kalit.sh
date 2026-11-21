#!/bin/sh
# 21.11 (egasi polli): doyse-api-sinov ga ANTHROPIC_API_KEY qo'yadi — sinovda AI ustoz javob beradi (byudjet AI_BUDGET_USD, prod bilan bir hisob).
# Kalit buferdan o'qiladi — ekranga chiqmaydi, faylga yozilmaydi.
#   sh scripts/sinov-ai-kalit.sh   → kutadi; shu payt kalitni (sk-ant-…) «Copy» qiling
set -e
cd "$(dirname "$0")/../apps/api"
T="$HOME/.config/doyse/cf_token"
[ -f "$T" ] || { echo "❌ Token yo'q: $T"; exit 1; }
echo "Buferda Anthropic kaliti (sk-ant-…) kutilmoqda (5 daqiqagacha)…"
i=0
until pbpaste | tr -d '\r\n' | grep -q '^sk-ant-[A-Za-z0-9_-]\{20,\}$'; do
  i=$((i + 1)); [ "$i" -le 150 ] || { echo "❌ 5 daqiqada kalit nusxalanmadi."; exit 1; }
  sleep 2
done
echo "Kalit olindi, serverga qo'yilmoqda…"
pbpaste | tr -d '\r\n' | CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")" ../../node_modules/.bin/wrangler secret put ANTHROPIC_API_KEY --name doyse-api-sinov
printf '' | pbcopy
echo "✅ Kalit qo'yildi, bufer tozalandi. Keyin: TESTSIZ=1 HAMMASI=1 sh scripts/deploy-doyse.sh sinov"
