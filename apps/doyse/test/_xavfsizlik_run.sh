#!/bin/sh
# Xavfsizlik branch regressiyasi: bo'sh lokal D1 ga sxema, o'z worker'lari (8807 eski testlar, 8847 sayt e2e), keyin to'xtatadi
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PATH"
DB=$(ls .wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite | grep -v metadata | head -1)
if ! sqlite3 "$DB" "select 1 from kv limit 1" >/dev/null 2>&1; then
  echo "== D1 sxema"; sqlite3 "$DB" < schema.sql
  for m in migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql; do sqlite3 "$DB" < "$m" 2>/dev/null; done
fi
up() { for i in $(seq 1 60); do curl -s -o /dev/null "$1" && return 0; sleep 1; done; echo "❌ $1 ko'tarilmadi"; }

# 1) eski regressiya (8807)
wrangler dev --local --test-scheduled --var MUTE:0 --port 8807 --inspector-port 9249 > test/_xv_worker.log 2>&1 &
W1=$!; up http://127.0.0.1:8807/
sh test/_fanoyin_run.sh ${TESTS:-v21 kirish grow api premium}
kill $W1 2>/dev/null; sleep 2
cat test/_fanoyin_out.txt

# 2) release darvozasi: sayt e2e (8847 + A+ mock 8829)
curl -s -o /dev/null http://127.0.0.1:8829/ || { node test/aplus_mock.mjs > test/_xv_mock.log 2>&1 & M=$!; }
wrangler dev --local --test-scheduled --var MUTE:1 --var TG_SECRET:loctest --var APLUS_URL:http://127.0.0.1:8829 --var APLUS_SSO_SECRET:lokal-sinov-kaliti-0123456789abcdef0123 --var AI_ON:1 --var AI_MOCK:1 --var BOT_TOKEN:123456:lokal-sinov --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var ADM_DEV:1 --var DEV_ROLES:1 --var SAYT_ADMINS:9103,3 --var APP_URL:http://localhost:8828 --port 8847 --inspector-port 9289 > test/_xv_worker2.log 2>&1 &
W2=$!; up http://127.0.0.1:8847/
echo "== sayt e2e"; W=http://127.0.0.1:8847 sh test/sayt_e2e.sh 2>&1 | tail -15
kill $W2 ${M:-} 2>/dev/null
echo XV_DONE
