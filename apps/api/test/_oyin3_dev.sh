#!/bin/sh
# O'yinlar v3: lokal worker (8931) + sayt (8932). Ilova terminalida: sh test/_oyin3_dev.sh
cd "$(dirname "$0")/.." || exit 1
node_modules/.bin/wrangler dev --local --test-scheduled --persist-to .wrangler/state \
  --var MUTE:1 --var TG_SECRET:loctest --var AI_ON:1 --var AI_MOCK:1 --var BOT_TOKEN:123456:lokal-sinov \
  --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var DEV_ROLES:1 --var SAYT_ADMINS:9103,3 \
  --var APP_URL:http://localhost:8932 --port 8931 --inspector-port 9331 > .wrangler/oyin3-worker.log 2>&1 &
UP=8931 PORT=8932 exec node test/devserver.mjs
