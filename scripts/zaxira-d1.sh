#!/bin/sh
# Kunlik D1 zaxirasi (14.11): prod `doyse` bazasi → EKOTIZIM/ZAXIRA/doyse-d1-kunlik-YYYY-MM-DD.sql.gz
# Jadval: scripts/uz.doyse.zaxira.plist (macOS launchd, har kuni 04:30 — eksport paytida baza bir necha soniya javob bermaydi, shuning uchun tunda; Mac uxlab qolsa — uyg'onganda yuradi).
# Nega launchd: docs/ADMIN-DOMEN.md → «Kunlik zaxira». Qo'lda: sh scripts/zaxira-d1.sh
# O'chirish faqat ZAXIRA ichida va faqat shu skript yasagan fayllar (doyse-d1-kunlik-*.sql.gz), 30 kundan eskilari.
# Deploy oldidan olinadigan zaxiralarga (doyse-d1-YYYY-MM-DD-HHMM.sql) tegilmaydi.
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"
Z="${ZAXIRA_DIR:-$(cd "$ROOT/.." && pwd)/ZAXIRA}"
export PATH="$HOME/.local/node/bin:$ROOT/node_modules/.bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
xato() { echo "❌ $(date '+%F %T') zaxira olinmadi: $1"; osascript -e "display notification \"$1\" with title \"DOYSE zaxira olinmadi\"" 2>/dev/null || true; exit 1; }
TK="$HOME/.config/doyse/cf_token"
[ -f "$TK" ] || xato "Cloudflare tokeni yo'q ($TK)"
export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$TK")"
mkdir -p "$Z"
F="$Z/doyse-d1-kunlik-$(date +%F).sql"
cd apps/api
wrangler d1 export doyse --remote --output "$F.tmp" > /dev/null 2>&1 || { rm -f "$F.tmp"; xato "wrangler d1 export yiqildi"; }
grep -q "CREATE TABLE" "$F.tmp" 2>/dev/null || { rm -f "$F.tmp"; xato "fayl bo'sh yoki buzuq"; }
mv "$F.tmp" "$F"
gzip -f "$F"
find "$Z" -maxdepth 1 -type f -name 'doyse-d1-kunlik-*.sql.gz' -mtime +30 -delete
echo "✅ $(date '+%F %T') zaxira: $F.gz ($(du -h "$F.gz" | cut -f1))"
