#!/bin/sh
# Deploy darvozasi (11.11): bittasi yiqilsa — 1 bilan chiqadi va deploy.sh to'xtaydi. Yurgizish: sh test/gate.sh
# 1) serversiz testlar (Payme routeri, ustoz ulushi, Swiss hisobi)
# 2) sayt e2e (kirish, rollar, admin faqat SAYT_ADMINS, to'lov yo'llari) — o'z workeri (8847) va ALOHIDA bazasi
#    (.wrangler/gate): ishlab turgan lokal worker bazasiga tegmaydi, SQLITE_BUSY bo'lmaydi.
# Sanaga bog'liq yiqilayotgan to'plamlar (premium, v21, grow, v22) hozircha kirmaydi — tuzatilgach GATE_EXTRA ga qo'shiladi.
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PATH"
bad=0
run() { printf '== %s: ' "$1"; shift; if "$@" > test/_gate_last.log 2>&1; then tail -1 test/_gate_last.log; else bad=1; echo "YIQILDI"; cat test/_gate_last.log; fi; }

for t in payme_router.test.mjs ustpul.unit.mjs swiss.unit.mjs akextra.unit.mjs o3mini.unit.mjs shoh.unit.mjs jonli.unit.mjs zanjir.unit.mjs xato.unit.mjs qoida.unit.mjs; do run "$t" node "test/$t"; done
run kb.unit.mjs node --import ./test/_cfstub.mjs test/kb.unit.mjs
run dars.unit.mjs node --import ./test/_cfstub.mjs test/dars.unit.mjs   # 14.11: Ustoz studiyasi — ssenariy tozalash, sinf xonasi, signallar
run dosye.unit.mjs node --import ./test/_cfstub.mjs test/dosye.unit.mjs   # 14.11: Talaba dosye stoli — o'z qatori, shohsupa, bosqich ko'rinishi
run javob.unit.mjs node --import ./test/_cfstub.mjs test/javob.unit.mjs   # 14.11: to'g'ri javob bitta o'ringa yopishmasin
run google.unit.mjs node --import ./test/_cfstub.mjs test/google.unit.mjs   # 14.11: Google ID token imzosi, aud, iss, muddat
# 13.11: qator oxiridagi «+» izoh ichida qolsa, keyingi qator chaqiruvga aylanadi (Ustoz sahifasi shunday yiqilgan)
run "izohdagi +" sh -c '! grep -nE "[[:space:]]//[^\"]*[+][[:space:]]*$" ../web/dizayn/platforma-v6/*.js'

# monorepo CI: GATE_UNIT=1 — faqat serversiz testlar (port ochilmaydi)
[ -z "$GATE_UNIT" ] || { [ "$bad" = 0 ] && echo "✅ Serversiz testlar o'tdi."; exit $bad; }

up() { for i in $(seq 1 60); do curl -s -o /dev/null "$1" && return 0; sleep 1; done; return 1; }
# 8847 band bo'lsa — begona (yoki oldingi yurgizishdan qolgan) worker: uning kodi va bazasi boshqa, natija yolg'on bo'ladi
port() { { lsof -ti tcp:8847 -sTCP:LISTEN; lsof -ti tcp:9289 -sTCP:LISTEN; } 2>/dev/null | sort -u; }   # 9289 — inspektor porti: u band bo'lsa ham worker ko'tarilmaydi
[ -z "$(port)" ] || { echo "❌ 8847 yoki 9289-port band (pid $(port | tr '\n' ' ')) — avval to'xtating: kill -9 <pid>"; exit 1; }
M=""; curl -s -o /dev/null http://127.0.0.1:8829/ || { node test/aplus_mock.mjs > test/_gate_mock.log 2>&1 & M=$!; }
wrangler dev --local --test-scheduled --persist-to .wrangler/gate --var MUTE:1 --var TG_SECRET:loctest --var APLUS_URL:http://127.0.0.1:8829 --var APLUS_SSO_SECRET:lokal-sinov-kaliti-0123456789abcdef0123 --var AI_ON:1 --var AI_MOCK:1 --var BOT_TOKEN:123456:lokal-sinov --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var ADM_DEV:1 --var DEV_ROLES:1 --var SAYT_ADMINS:9103,3 --var APP_URL:http://localhost:8828 --port 8847 --inspector-port 9289 > test/_gate_worker.log 2>&1 &
W=$!
# kill $W faqat o'ramni o'ldiradi: wrangler'ning asl node jarayoni yetim qolib, workerd'ni qayta-qayta ko'taradi — nomi bo'yicha ham to'xtatamiz
stop() { kill $W $M 2>/dev/null; pkill -f 'persist-to .wrangler/gate' 2>/dev/null; sleep 1; kill -9 $(port) 2>/dev/null; }   # $(port): wrangler o'lganda workerd bolasi yetim qolib, portni ushlab turardi
if up http://127.0.0.1:8847/; then
  curl -s -o /dev/null -X POST -d '{"a":"init"}' http://127.0.0.1:8847/api   # D1 fayli yaratilsin
  DB=$(ls .wrangler/gate/v3/d1/miniflare-D1DatabaseObject/*.sqlite 2>/dev/null | grep -v metadata | head -1)
  if [ -z "$DB" ]; then bad=1; echo "== sayt e2e: YIQILDI (lokal baza topilmadi)"; else
    if ! sqlite3 "$DB" "select 1 from kv limit 1" > /dev/null 2>&1; then
      sqlite3 "$DB" < schema.sql
      for m in migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql; do sqlite3 "$DB" < "$m" 2>/dev/null; done
    fi
    DB="$DB" W=http://127.0.0.1:8847 run "sayt e2e" sh test/sayt_e2e.sh
  fi
else bad=1; echo "== sayt e2e: YIQILDI (worker 8847 ko'tarilmadi)"; tail -20 test/_gate_worker.log; fi
stop
[ "$bad" = 0 ] && echo "✅ Darvoza o'tdi." || echo "❌ Darvoza yiqildi."
exit $bad
