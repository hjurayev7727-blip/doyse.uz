#!/bin/sh
# 14.11: kirish relizini brauzerda bosib tekshirish — worker 9015, sayt 9016, A+ mock 8859
cd "$(dirname "$0")/.." && export PATH="$HOME/.local/node/bin:$PATH"
(PORT=8859 node test/aplus_mock.mjs > .wrangler/kirish-mock.log 2>&1 &)
(node_modules/.bin/wrangler dev --local --test-scheduled --persist-to .wrangler/kirish-dev --var MUTE:1 --var TG_SECRET:loctest --var APLUS_URL:http://127.0.0.1:8859 --var APLUS_SSO_SECRET:lokal-sinov-kaliti-0123456789abcdef0123 --var BOT_TOKEN:123456:lokal-sinov --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var APP_URL:http://localhost:9016 --port 9015 --inspector-port 9415 > .wrangler/kirish-worker.log 2>&1 &)
UP=9015 PORT=9016 exec node test/devserver.mjs
