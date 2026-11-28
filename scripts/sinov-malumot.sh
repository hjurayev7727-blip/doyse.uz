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
export WRANGLER_LOG_PATH="${WRANGLER_LOG_PATH:-${TMPDIR:-/tmp}/wrangler-log}"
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
  wrangler d1 export doyse --remote -y --output "$F"
fi
case "$F" in *.gz) U="$(mktemp "${TMPDIR:-/tmp}/sinov-d1.XXXXXX")"; gunzip -c "$F" > "$U"; F2="$U" ;; *) F2="$F"; U="" ;; esac
grep -q '^CREATE TABLE kv ' "$F2" || { echo "❌ Zaxira fayli kutilgan shaklda emas ($F) — to'xtatildi."; [ -n "$U" ] && rm -f "$U"; exit 1; }
echo "Manba: $F"
# 28.11: 26.11 birlashtirishdan keyin aylana FK (payments ↔ group_requests) — D1 importi FK ni darhol tekshiradi, eksport tartibi «no such table» beradi
O="$(mktemp "${TMPDIR:-/tmp}/sinov-tartib.XXXXXX")"; python3 "$ROOT/scripts/sql-tartib.py" "$F2" "$O"; [ -n "$U" ] && rm -f "$U"; F2="$O"; U="$O"

# --- sinov bazasini tozalash (faqat doyse-sinov) va import ---
L="$(mktemp "${TMPDIR:-/tmp}/sinov-drop.XXXXXX")"
# D1 bitta buyruqni 100 KB bilan cheklaydi (SQLITE_TOOBIG) — katta kv qatorlari (ulashish rasmlari) API orqali parametr bilan yoziladi
K="$(mktemp "${TMPDIR:-/tmp}/sinov-k.XXXXXX")"
python3 "$ROOT/scripts/sinov-katta-qator.py" "$F2" "$K"
# 15.11: import tarmoq xatosida ikki marta yiqilgan, `| tail` esa xatoni yashirgan — tozalash+import 3 martagacha, xato aniq ko'rinadi
tozala() {
  wrangler d1 execute doyse-sinov --remote -c .wrangler.sinov.toml --json 2>/dev/null \
    --command "select type, name from sqlite_master where type in ('table','view') and name not like 'sqlite_%' and name not like '_cf_%'" \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s)[0].results;process.stdout.write(["PRAGMA defer_foreign_keys=TRUE;",...r.filter(x=>x.type==="view").map(x=>`DROP VIEW IF EXISTS "${x.name}";`),...r.filter(x=>x.type==="table").map(x=>`DROP TABLE IF EXISTS "${x.name}";`)].join("\n")+"\n")})' > "$L"
  echo "Sinovdan o'chiriladigan: $(grep -c '^DROP' "$L") ta jadval/ko'rinish"
  wrangler d1 execute doyse-sinov --remote -y -c .wrangler.sinov.toml --file "$L" > /dev/null
}
i=1; until tozala && wrangler d1 execute doyse-sinov --remote -y -c .wrangler.sinov.toml --file "$K.sql" > "$K.log" 2>&1; do
  tail -5 "$K.log" 2>/dev/null; [ "$i" -lt 3 ] || { echo "❌ Sinov bazasiga import 3 urinishda ham o'tmadi (tarmoq?). Prod o'zgarmagan."; exit 1; }
  echo "Import yiqildi — qayta urinish ($i/2)…"; i=$((i+1)); sleep 5
done; tail -3 "$K.log"
ACC="${CLOUDFLARE_ACCOUNT_ID:-$(node -e 'fetch("https://api.cloudflare.com/client/v4/accounts",{headers:{Authorization:"Bearer "+process.env.CLOUDFLARE_API_TOKEN}}).then(r=>r.json()).then(j=>{if(!j.success||j.result.length!==1)process.exit(1);console.log(j.result[0].id)})')}"
[ -n "$ACC" ] || { echo "❌ Cloudflare hisob ID aniqlanmadi (CLOUDFLARE_ACCOUNT_ID bering)."; exit 1; }
ACC="$ACC" DB="$MAQSAD" node -e '
  const rows = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  (async () => {
    for (const r of rows) {
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.ACC}/d1/database/${process.env.DB}/query`, {
        method: "POST", headers: { Authorization: "Bearer " + process.env.CLOUDFLARE_API_TOKEN, "Content-Type": "application/json" },
        body: JSON.stringify({ sql: "INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)", params: [r.k, r.v] }) });
      const j = await res.json();
      if (!j.success) { console.error("❌ katta qator yozilmadi:", r.k, JSON.stringify(j.errors)); process.exit(1); }
    }
    console.log(`katta qatorlar yozildi: ${rows.length}`);
  })();' "$K.json"
rm -f "$L" "$K" "$K.sql" "$K.json" "$K.log"; [ -n "$U" ] && rm -f "$U"
# fanlar ro'yxati keshi (index.mjs: stats, kalitda `fanv`) — yangi ma'lumot darhol ko'rinsin
wrangler d1 execute doyse-sinov --remote -y -c .wrangler.sinov.toml --command "INSERT INTO kv (k, v) VALUES ('fanv', '$(date +%s)000') ON CONFLICT(k) DO UPDATE SET v = excluded.v" > /dev/null 2>&1
N=$(wrangler d1 execute doyse-sinov --remote -c .wrangler.sinov.toml --json --command "select count(*) n from kv" 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)[0].results[0].n))')
[ "${N:-0}" -gt 1000 ] 2>/dev/null || { echo "❌ Import tugallanmadi: kv da ${N:-?} ta yozuv (kutilgan: minglab)."; exit 1; }
echo "✅ Sinov bazasi prod nusxasi bilan yangilandi: kv da $N ta yozuv."
