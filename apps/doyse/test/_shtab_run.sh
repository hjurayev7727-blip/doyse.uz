#!/bin/sh
# Shtab kirishi (tg.alogin) regressiyasi ALOHIDA lokal bazada (.wrangler/shtab-test): umumiy dev bazasi (.wrangler/state) ga tegmaydi,
# shuning uchun ishlab turgan preview serverlar va ularning sinov sessiyalari buzilmaydi.
# Ishlatish (ilova terminalida — sandbox 127.0.0.1 ni bloklaydi):  sh test/_shtab_run.sh [test…]     standart: i18n v22
# Worker muhiti: .dev.vars + wrangler.toml; SAYT_ADMINS — test admin id lari (6100, ID0). Natija: test/_shtab_out.log
cd "$(dirname "$0")/.." || exit 1
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PATH"
P=.wrangler/shtab-test PORT=8877 OUT=test/_shtab_out.log
export ID0=300000   # v21/v22 admin id; 5100 grow, 5301 teacher, 6001 tg, 6100 i18n/retain, 7700001 sem33 — hammasi worker SAYT_ADMINS da
rm -rf "$P"; : > "$OUT"
d1() { wrangler d1 execute doyse --local --persist-to "$P" "$@" >/dev/null 2>&1; }
d1 --file schema.sql || { echo "❌ sxema yozilmadi" | tee -a "$OUT"; exit 1; }
for m in migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql; do d1 --file "$m"; done
wrangler dev --local --test-scheduled --persist-to "$P" --var MUTE:0 --var SAYT_ADMINS:5100,5301,6001,6100,7700001,$ID0 --port $PORT --inspector-port 9297 > test/_shtab_worker.log 2>&1 &
W=$!
trap 'kill $W 2>/dev/null' EXIT INT TERM
i=0; until curl -s -o /dev/null "http://127.0.0.1:$PORT/"; do i=$((i + 1)); [ $i -gt 90 ] && { echo "❌ worker ko'tarilmadi (test/_shtab_worker.log)" | tee -a "$OUT"; exit 1; }; sleep 1; done
RESET="DELETE FROM kv; DELETE FROM log; DELETE FROM arch; DELETE FROM prog; DELETE FROM snap_kv; DELETE FROM snap_arch; DELETE FROM snap_prog; DELETE FROM stat; DELETE FROM tg_user; DELETE FROM tg_chat; DELETE FROM sub; DELETE FROM pay; DELETE FROM ptx; DELETE FROM act; DELETE FROM qpoll; DELETE FROM qans; DELETE FROM badge; DELETE FROM ref; DELETE FROM cap; DELETE FROM cres; DELETE FROM duel; DELETE FROM mem;"
for t in ${@:-i18n v22}; do
  # test fayllari 8787 portni va standart bazani kutadi — vaqtinchalik nusxada almashtiriladi
  if grep -q -- "--persist-to" "test/$t.test.mjs"; then cp "test/$t.test.mjs" "test/_tmp_$t.test.mjs"   # o'z worker'i va bazasi bor (teacher, retain)
  else sed "s#127\.0\.0\.1:8787#127.0.0.1:$PORT#g; s#localhost:8787#localhost:$PORT#g; s#d1 execute doyse --local#d1 execute doyse --local --persist-to $P#g" "test/$t.test.mjs" > "test/_tmp_$t.test.mjs"; fi
  d1 --command "$RESET"; d1 --file test/seed.sql
  echo "== $t" >> "$OUT"
  WPORT=$PORT node "test/_tmp_$t.test.mjs" 2>&1 | grep -v "trust settings" | tail -12 >> "$OUT"
  rm -f "test/_tmp_$t.test.mjs"
done
# sayt e2e (E2E=1): shu alohida bazada, sayt worker o'zgaruvchilari bilan (SAYT_ADMINS=9103,3); A+ mock 8829 bo'lmasa o'zi ko'taradi
if [ -n "$E2E" ]; then
  kill $W 2>/dev/null; sleep 2
  curl -s -o /dev/null http://127.0.0.1:8829/ || { node test/aplus_mock.mjs > test/_shtab_mock.log 2>&1 & M=$!; trap 'kill $W $M 2>/dev/null' EXIT INT TERM; }
  d1 --command "$RESET"; d1 --file test/seed.sql
  wrangler dev --local --test-scheduled --persist-to "$P" --var MUTE:1 --var TG_SECRET:loctest --var APLUS_URL:http://127.0.0.1:8829 --var APLUS_SSO_SECRET:lokal-sinov-kaliti-0123456789abcdef0123 --var AI_ON:1 --var AI_MOCK:1 --var BOT_TOKEN:123456:lokal-sinov --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var ADM_DEV:1 --var DEV_ROLES:1 --var SAYT_ADMINS:9103,3 --var APP_URL:http://localhost:8828 --port $PORT --inspector-port 9297 > test/_shtab_worker2.log 2>&1 &
  W=$!; i=0; until curl -s -o /dev/null "http://127.0.0.1:$PORT/"; do i=$((i + 1)); [ $i -gt 90 ] && break; sleep 1; done
  echo "== sayt e2e" >> "$OUT"
  DB=$(ls "$P"/v3/d1/miniflare-D1DatabaseObject/*.sqlite | grep -v metadata | head -1) W=http://127.0.0.1:$PORT sh test/sayt_e2e.sh 2>&1 | tail -25 >> "$OUT"
fi
echo SHTAB_DONE >> "$OUT"
cat "$OUT"
