#!/bin/sh
# Lokal preview bazasi (.wrangler/huquqiy-dev): sxema + migratsiyalar + seed + sinov admini 9103 (ustoz roli, fansiz — egasi holati)
cd "$(dirname "$0")/.." || exit 1
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PATH"
P=.wrangler/huquqiy-dev
d1() { wrangler d1 execute doyse --local --persist-to "$P" "$@" >/dev/null 2>&1 || echo "❌ $*"; }
d1 --file schema.sql
for m in migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql; do d1 --file "$m"; done
d1 --file test/seed.sql
d1 --command "INSERT OR REPLACE INTO tg_user (tg,r,st,lang,name,ts,blocked) VALUES (9103,'t','ok','uz','Sulton Juraev',0,0)"
echo "BAZA TAYYOR"
