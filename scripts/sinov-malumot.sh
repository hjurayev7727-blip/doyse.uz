#!/bin/sh
# Sinov bazasini (doyse-sinov) prod ma'lumotining to'liq nusxasi bilan almashtiradi (14.11 polli: to'liq nusxa, har sinov chiqarishda).
#   sh scripts/sinov-malumot.sh        — deploy-doyse.sh sinov o'zi chaqiradi; qo'lda ham bo'ladi
# Manba: EKOTIZIM/ZAXIRA dagi 24 soatdan yangi zaxira; yo'q bo'lsa — prod eksporti (bir necha soniya prod bazasi javob bermaydi).
# Xavfsizlik: faqat doyse-sinov ga yoziladi — maqsad ID prod ID bilan bir xil bo'lsa yoki sinov.env ga mos kelmasa, to'xtaydi.
# Sinovda bot kaliti yo'q, cron yo'q, MUTE=1 — haqiqiy foydalanuvchilarga hech narsa ketmaydi. Video (R2) ko'chirilmaydi.
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"; API="$ROOT/apps/api"; Z="$(cd "$ROOT/.." && pwd)/ZAXIRA"
export PATH="$HOME/.local/node/bin:$ROOT/node_modules/.bin:$PATH"
T="$HOME/.config/doyse/cf_token"; [ -z "$CLOUDFLARE_API_TOKEN" ] && [ -f "$T" ] && export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"
. "$ROOT/scripts/sinov.env"
cd "$API"
python3 "$ROOT/scripts/sinov-config.py" wrangler.toml .wrangler.sinov.toml "$SINOV_D1_ID"

# --- himoya: maqsad faqat sinov bazasi ---
PROD_ID=$(sed -n 's/^database_id = "\([0-9a-f-]*\)"$/\1/p' wrangler.toml | head -1)
MAQSAD=$(sed -n 's/^database_id = "\([0-9a-f-]*\)"$/\1/p' .wrangler.sinov.toml | head -1)
[ -n "$PROD_ID" ] && [ -n "$MAQSAD" ] || { echo "❌ Baza ID lari o'qilmadi — to'xtatildi."; exit 1; }
[ "$MAQSAD" = "$SINOV_D1_ID" ] || { echo "❌ Sinov sozlamasidagi baza sinov.env ga mos emas — to'xtatildi."; exit 1; }
[ "$MAQSAD" != "$PROD_ID" ] || { echo "❌ Maqsad prod bazasi bilan bir xil — to'xtatildi."; exit 1; }
grep -q '^database_name = "doyse-sinov"$' .wrangler.sinov.toml || { echo "❌ Sinov sozlamasida baza nomi doyse-sinov emas — to'xtatildi."; exit 1; }

# --- manba: 24 soatdan yangi zaxira yoki yangi eksport ---
mkdir -p "$Z"
F=$(find "$Z" -maxdepth 1 -type f \( -name 'doyse-d1-*.sql' -o -name 'doyse-d1-*.sql.gz' \) -mmin -1440 2>/dev/null | sort | tail -1)
if [ -z "$F" ]; then
  F="$Z/doyse-d1-$(date +%F-%H%M).sql"
  echo "Yangi zaxira yo'q — prod eksporti (bir necha soniya prod bazasi javob bermaydi): $F"
  wrangler d1 export doyse --remote --output "$F"
fi
case "$F" in *.gz) U="$(mktemp "${TMPDIR:-/tmp}/sinov-d1.XXXXXX")"; gunzip -c "$F" > "$U"; F2="$U" ;; *) F2="$F"; U="" ;; esac
grep -q '^CREATE TABLE kv ' "$F2" || { echo "❌ Zaxira fayli kutilgan shaklda emas ($F) — to'xtatildi."; [ -n "$U" ] && rm -f "$U"; exit 1; }
echo "Manba: $F"

# --- sinov bazasini tozalash (faqat doyse-sinov) va import ---
L="$(mktemp "${TMPDIR:-/tmp}/sinov-drop.XXXXXX")"
wrangler d1 execute doyse-sinov --remote -c .wrangler.sinov.toml --json \
  --command "select type, name from sqlite_master where type in ('table','view') and name not like 'sqlite_%' and name not like '_cf_%'" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s)[0].results;process.stdout.write(["PRAGMA defer_foreign_keys=TRUE;",...r.filter(x=>x.type==="view").map(x=>`DROP VIEW IF EXISTS "${x.name}";`),...r.filter(x=>x.type==="table").map(x=>`DROP TABLE IF EXISTS "${x.name}";`)].join("\n")+"\n")})' > "$L"
echo "Sinovdan o'chiriladigan: $(grep -c '^DROP' "$L") ta jadval/ko'rinish"
wrangler d1 execute doyse-sinov --remote -y -c .wrangler.sinov.toml --file "$L" > /dev/null
wrangler d1 execute doyse-sinov --remote -y -c .wrangler.sinov.toml --file "$F2" | tail -3
rm -f "$L"; [ -n "$U" ] && rm -f "$U"
N=$(wrangler d1 execute doyse-sinov --remote -c .wrangler.sinov.toml --json --command "select count(*) n from kv" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)[0].results[0].n))')
echo "✅ Sinov bazasi prod nusxasi bilan yangilandi: kv da $N ta yozuv."
