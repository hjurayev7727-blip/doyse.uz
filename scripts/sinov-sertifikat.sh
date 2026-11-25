#!/bin/sh
# Milliy sertifikat (APL-0010) → sinov.doyse.uz: deploy, keyin D1 jadvallari va sinov uchun namuna savollar.
# Tartib muhim: deploy sinov bazasini prod nusxasi bilan yangilaydi (sinov-malumot.sh) — sert_* jadvallari prodda yo'q, shuning uchun migratsiya deploydan KEYIN.
# Ishga tushirish (asosiy papkadan, main toza bo'lishi shart): sh scripts/sinov-sertifikat.sh
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PATH"
HAMMASI=1 sh scripts/deploy-doyse.sh sinov
T="$HOME/.config/doyse/cf_token"
[ -f "$T" ] && export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"
cd apps/api
wrangler d1 execute doyse-sinov --remote -y -c .wrangler.sinov.toml --file migrate_sert.sql
node scripts/sert-namuna-sql.mjs > "${TMPDIR:-/tmp}/sert-namuna.sql"
wrangler d1 execute doyse-sinov --remote -y -c .wrangler.sinov.toml --file "${TMPDIR:-/tmp}/sert-namuna.sql"
echo "✅ Sinov tayyor: https://sinov.doyse.uz/#/milliy (12 ta namuna savol — Konstitutsiya; haqiqiy baza keyingi bosqichda)"
