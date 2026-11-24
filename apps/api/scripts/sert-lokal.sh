#!/bin/sh
# Huquq sertifikati — lokal sinov (APL-0010): lokal D1 (sxema + migratsiyalar + namuna savollar) → wrangler dev → sayt.
# Ishga tushirish: preview «doyse-sertifikat» (launch.json) yoki: sh scripts/sert-lokal.sh  → http://localhost:9136/#/sertifikat
# Prod bazaga tegmaydi: hammasi .wrangler/sert-dev ichida.
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PWD/../../node_modules/.bin:$PATH"
P=.wrangler/sert-dev
mkdir -p "$P"
if [ ! -f "$P/.tayyor" ]; then
  for f in schema.sql migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql migrate_v35_audit.sql migrate_sert.sql; do
    wrangler d1 execute doyse --local --persist-to "$P" --file="$f" -y > /dev/null 2>&1 || echo "ogohlantirish: $f (qayta yurgizilgan bo'lishi mumkin)"
  done
  node scripts/sert-namuna-sql.mjs > "$P/namuna.sql" && wrangler d1 execute doyse --local --persist-to "$P" --file="$P/namuna.sql" -y > /dev/null && touch "$P/.tayyor"
fi
(PORT=9139 node test/aplus_mock.mjs > .wrangler/sert-mock.log 2>&1 &)
wrangler dev --local --persist-to "$P" --var MUTE:1 --var TG_SECRET:loctest --var APLUS_URL:http://127.0.0.1:9139 --var APLUS_SSO_SECRET:lokal-sinov-kaliti-0123456789abcdef0123 --var AI_ON:1 --var AI_MOCK:1 \
  --var BOT_TOKEN:123456:lokal-sinov --var APLUS_BOT_TOKEN:654321:aplus-sinov --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var ADM_DEV:1 --var DEV_ROLES:1 \
  --var SAYT_ADMINS:9103,3 --var APP_URL:http://localhost:9136 --port 9135 --inspector-port 9535 > .wrangler/sert-worker.log 2>&1 &
SITE="$(cd ../web/site && pwd)" UP=9135 PORT=9136 exec node test/devserver.mjs
