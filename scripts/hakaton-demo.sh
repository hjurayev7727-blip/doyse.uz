#!/bin/sh
# LexHackathon lokal demo (egasi 12-poll 20.11): prod ko'rinishi + kirish, huquq AI, mehmon 4 bo'lim, «Bugun» paneli.
# Internet va botsiz ishlaydi: worker 9115, sayt http://localhost:9116, A+ mock 9119. Baza — faqat namunaviy ma'lumot (.wrangler/hakaton-dev).
# Kirish: oyna haqiqiy, bot o'rniga ekran chetidagi sinov tugmasi (scripts/hakaton-demo/tugma.js) tasdiqlaydi.
# AI: apps/api/.dev.vars da ANTHROPIC_API_KEY bo'lsa haqiqiy javob (pulli), bo'lmasa soxta (AI_MOCK).
cd "$(dirname "$0")/../apps/api" || exit 1
ROOT="$(cd ../.. && pwd)"
export PATH="$HOME/.local/node/bin:$ROOT/node_modules/.bin:$PATH"
export WRANGLER_LOG_PATH="${TMPDIR:-/tmp}/wrangler-log"
P=.wrangler/hakaton-dev; mkdir -p .wrangler
# oldingi ishga tushirishdan qolgan jarayonlar (faqat shu demoning portlari)
for p in 9115 9116 9119; do lsof -ti "tcp:$p" | xargs kill 2>/dev/null; done
trap 'kill $(jobs -p) 2>/dev/null' EXIT INT TERM

[ -f ../web/site/index.html ] || (cd ../web && python3 dizayn/platforma-v6/build_site.py) || exit 1
cp "$ROOT/scripts/hakaton-demo/tugma.js" ../web/site/hakaton-demo.js
grep -q hakaton-demo.js ../web/site/index.html || sed -i '' 's#</body>#<script src="/hakaton-demo.js" defer></script></body>#' ../web/site/index.html

YANGI=0
if [ ! -d "$P" ]; then
  YANGI=1
  d1() { wrangler d1 execute doyse --local --persist-to "$P" "$@" >/dev/null 2>&1 || echo "❌ baza: $*"; }
  d1 --file schema.sql
  for m in migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql migrate_v35_audit.sql; do d1 --file "$m"; done
  d1 --file test/seed.sql
  d1 --file "$ROOT/scripts/hakaton-demo/kurslar.sql"   # Kurslar katalogi (ak_list, ak_c_, ak_l_ — faqat kontent, 20.11 zaxirasidan)
  d1 --command "INSERT OR REPLACE INTO tg_user (tg,r,st,lang,name,ts,blocked) VALUES (9103,'t','ok','uz','Namuna Ustoz',0,0)"
fi
# XOH/KH/FH o'yin kontenti prodda R2 da — lokal R2 ga qo'yiladi (gate.sh dagi kabi)
FOK=$(sed -n "s/.*FO_KEY = '\(.*\)'.*/\1/p" src/fo_key.mjs)
[ -f "$P/.fo-$FOK" ] || { wrangler r2 object put "doyse-video/data/$FOK" --file data/fanoyin.json --local --persist-to "$P" >/dev/null 2>&1 && : > "$P/.fo-$FOK" || echo "❌ fanoyin.json lokal R2 ga qo'yilmadi"; }

AI="--var AI_MOCK:1"; grep -q '^ANTHROPIC_API_KEY=.' .dev.vars 2>/dev/null && AI=""
PORT=9119 node test/aplus_mock.mjs > .wrangler/hakaton-mock.log 2>&1 &
# shellcheck disable=SC2086
wrangler dev --local --test-scheduled --persist-to "$P" --var MUTE:1 --var TG_SECRET:loctest --var APLUS_URL:http://127.0.0.1:9119 --var APLUS_SSO_SECRET:lokal-sinov-kaliti-0123456789abcdef0123 --var AI_ON:1 $AI --var BOT_TOKEN:123456:TEST-token-only-for-local --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var SAYT_ADMINS:3 --var APP_URL:http://localhost:9116 --port 9115 --inspector-port 9515 > .wrangler/hakaton-worker.log 2>&1 &
# birinchi ishga tushishda: 103-guruh, 12 talaba, reyting, seminar (test/_demo.mjs) — worker tayyor bo'lgach
[ "$YANGI" = 1 ] && (i=0; until curl -s -m 2 -o /dev/null http://127.0.0.1:9115/api || [ $i -gt 60 ]; do i=$((i+1)); sleep 1; done; node test/_demo.mjs http://127.0.0.1:9115/api > .wrangler/hakaton-seed.log 2>&1 &)
# namunaviy sinf (ustoz 9103 + 12 talaba) — bir marta, _demo.mjs dan keyin
[ -f "$P/.sinf" ] || (i=0; until curl -s -m 2 -o /dev/null http://127.0.0.1:9115/api || [ $i -gt 60 ]; do i=$((i+1)); sleep 1; done; [ "$YANGI" = 1 ] && sleep 25; node "$ROOT/scripts/hakaton-demo/sinf.mjs" http://127.0.0.1:9115 > .wrangler/hakaton-sinf.log 2>&1 && : > "$P/.sinf") &
UP=9115 PORT=9116 node test/devserver.mjs &
wait
