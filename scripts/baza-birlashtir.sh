#!/bin/bash
# A+ D1 (aplus) → DOYSE D1 (doyse): bitta baza (docs/BAZA-BIRLASHTIRISH-2611.md, DOY-0027).
# Jadval nomlari o'zgarmaydi (to'qnashuv yo'q — faqat Cloudflare ichki _cf_KV, u o'tkaziladi).
#
#   sh scripts/baza-birlashtir.sh olchov      — ikkala baza hajmi va jadvallar soni (faqat o'qish)
#   sh scripts/baza-birlashtir.sh zaxira      — ikkala baza eksporti → ../ZAXIRA (baza bir necha soniya javob bermasligi mumkin)
#   sh scripts/baza-birlashtir.sh sinov       — oxirgi zaxiralarni lokal SQLite'da birlashtirib tekshiradi (prodga tegmaydi)
#   KOCHIR=ha sh scripts/baza-birlashtir.sh kochir    — PROD: A+ ni doyse ga import qiladi (A+ MAINT=1 va cronlar o'chiq bo'lishi shart)
#   sh scripts/baza-birlashtir.sh solishtir   — har A+ jadvalida yozuvlar soni ikkala bazada bir xilmi
#
# Kalit: ~/.config/doyse/cf_token (scripts/cf-token-qosh.sh). Ulanishni almashtirish (APLUS_DB → doyse) — alohida, kod orqali.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
Z="${ZAXIRA_DIR:-$(cd "$ROOT/.." && pwd)/ZAXIRA}"
TK="$HOME/.config/doyse/cf_token"
[ -f "$TK" ] || { echo "❌ Cloudflare kaliti yo'q: $TK (sh scripts/cf-token-qosh.sh)"; exit 1; }
export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$TK")"
export WRANGLER_LOG_PATH="${TMPDIR:-/tmp}/wrangler-log"
W() { (cd apps/api && npx wrangler "$@"); }
q() { W d1 execute "$1" --remote --json --command "$2" 2>/dev/null | python3 -c "import sys,json;t=sys.stdin.read();print(json.dumps(json.loads(t[t.index('['):])[0]['results']))"; }
oxirgi() { ls -t "$Z/$1"-d1-*-birlashtirish-oldi.sql 2>/dev/null | head -1; }

case "${1:-}" in
olchov)
  for d in doyse aplus; do
    W d1 info "$d" --json 2>/dev/null | python3 -c "import sys,json;t=sys.stdin.read();d=json.loads(t[t.index('{'):]);print(d['name'], round(d['database_size']/1e6,1),'MB,', d['num_tables'],'jadval, 24 soatda yozuv so‘rovlari:', d.get('write_queries_24h'))"
  done ;;
zaxira)
  T=$(date +%F-%H%M)
  for d in aplus doyse; do
    F="$Z/$d-d1-$T-birlashtirish-oldi.sql"
    W d1 export "$d" --remote --output "$F" > /dev/null 2>&1
    grep -q "CREATE TABLE" "$F" || { echo "❌ $d eksporti buzuq"; exit 1; }
    echo "✅ $d: $F ($(du -h "$F" | cut -f1))"
  done ;;
sinov)
  A=$(oxirgi aplus); D=$(oxirgi doyse)
  [ -n "$A" ] && [ -n "$D" ] || { echo "❌ Avval: sh scripts/baza-birlashtir.sh zaxira"; exit 1; }
  python3 - "$A" "$D" <<'PY'
import sqlite3, sys, os, tempfile
A, D = sys.argv[1], sys.argv[2]
p = os.path.join(tempfile.gettempdir(), 'birlash-sinov.sqlite')
if os.path.exists(p): os.remove(p)
db = sqlite3.connect(p)
db.executescript(open(D).read())
db.executescript('\n'.join(l for l in open(A).read().splitlines() if '_cf_KV' not in l))
fk = db.execute('PRAGMA foreign_key_check').fetchall()
ok = db.execute('PRAGMA integrity_check').fetchone()[0]
n = db.execute("select count(*) from sqlite_master where type='table'").fetchone()[0]
print(f"jadvallar {n}, FK xato {len(fk)}, yaxlitlik {ok}")
sys.exit(0 if not fk and ok == 'ok' else 1)
PY
  echo "✅ lokal birlashtirish o'tdi" ;;
kochir)
  [ "${KOCHIR:-}" = "ha" ] || { echo "❌ PROD amali. A+ da MAINT=1 va cronlar o'chiq bo'lgach: KOCHIR=ha sh $0 kochir"; exit 1; }
  ESKI=$(q doyse "SELECT count(*) n FROM sqlite_master WHERE name = 'profiles'")
  [ "$ESKI" = '[{"n": 0}]' ] || { echo "❌ doyse da A+ jadvallari allaqachon bor — ikki marta import qilinmaydi"; exit 1; }
  T=$(date +%F-%H%M); F="$Z/aplus-d1-$T-kochirish.sql"
  W d1 export aplus --remote --output "$F" > /dev/null 2>&1
  python3 scripts/sql-tartib.py "$F" "$F.import"
  W d1 execute doyse --remote --file "$F.import" --yes
  echo "✅ import tugadi. Endi: sh $0 solishtir" ;;
solishtir)
  T=$(q aplus "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\_cf\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite_%'" | python3 -c "import sys,json;print(' '.join(r['name'] for r in json.load(sys.stdin)))")
  bad=0
  for t in $T; do
    a=$(q aplus "SELECT count(*) n FROM \"$t\""); d=$(q doyse "SELECT count(*) n FROM \"$t\"" || echo '[]')
    [ "$a" = "$d" ] || { echo "❌ $t: aplus $a, doyse $d"; bad=1; }
  done
  [ $bad = 0 ] && echo "✅ $(echo $T | wc -w | tr -d ' ') ta jadvalda yozuvlar soni bir xil" || exit 1 ;;
*) sed -n '2,10p' "$0"; exit 1 ;;
esac
