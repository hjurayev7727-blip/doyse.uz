#!/bin/sh
# Refaktor isboti: bazaviy suratlar ESKI build (natija/eski-site) dan olinadi, keyin joriy build shu suratlar bilan solishtiriladi.
# Eski build: git stash → build_site.py → cp -R site natija/eski-site → git stash pop → build_site.py.
# Yurgizish (lokal port kerak — ilova terminalida): sh apps/web/test/vizual/eski-yangi.sh
set -e
V="$(cd "$(dirname "$0")" && pwd)"; cd "$V/../../../api"
[ -d "$V/natija/eski-site" ] || { echo "❌ $V/natija/eski-site yo'q"; exit 1; }
pkill -f "persist-to .wrangler/gate" 2>/dev/null || true; pkill -f "vizual.*server.mjs|node server.mjs" 2>/dev/null || true; sleep 2
rm -rf "$V/suratlar"
echo "1/2 baza (eski kod)…"
GATE_SAYT=1 VIZ_YANGILA=1 VIZ_SITE="$V/natija/eski-site" sh test/gate.sh > test/_viz_baza.log 2>&1 || true
grep -E "passed|failed|flaky" test/_gate_last.log || tail -5 test/_gate_last.log
echo "2/2 tekshiruv (yangi kod)…"
GATE_SAYT=1 sh test/gate.sh > test/_viz_tekshir.log 2>&1 && echo "✅ FARQ YO'Q" || echo "❌ FARQ BOR"
grep -E "passed|failed|flaky" test/_gate_last.log; grep "✘" test/_gate_last.log | sed 's/.*› //' | sort -u | head -40
