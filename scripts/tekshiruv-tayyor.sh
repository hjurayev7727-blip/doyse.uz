#!/bin/sh
# 5 rol tekshiruvi uchun LOKAL baza: prod zaxirasi + 5 sinov foydalanuvchisi (mehmon, bepul, Premium, VIP, ustoz).
#   sh scripts/tekshiruv-tayyor.sh   — lokal Worker (launch.json: doyse-uz-tekshiruv) bir marta ishga tushgandan keyin
# Faqat lokal fayl (apps/api/.wrangler/tekshiruv-dev) — Cloudflare'ga hech narsa yuborilmaydi.
# Sinov foydalanuvchilari: tg 900000001..900000004; sessiya tokenlari docs/tekshiruv/rollar.json ga yoziladi (gitga kirmaydi).
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"; Z="$(cd "$ROOT/.." && pwd)/ZAXIRA"
DB=$(find "$ROOT/apps/api/.wrangler/tekshiruv-dev/v3/d1" -name '*.sqlite' ! -name 'metadata*' 2>/dev/null | head -1)
[ -n "$DB" ] || { echo "❌ Lokal baza topilmadi — avval lokal Worker'ni ishga tushiring (launch.json: doyse-uz-tekshiruv)."; exit 1; }
F=$(find "$Z" -maxdepth 1 -type f -name 'doyse-d1-*.sql' | sort | tail -1)
[ -n "$F" ] || { echo "❌ ZAXIRA da .sql zaxira yo'q."; exit 1; }
echo "Lokal baza: $DB"; echo "Manba: $F"

# eski jadvallarni o'chirib, zaxirani to'liq yuklash (lokal sqlite — 100 KB chegarasi yo'q)
sqlite3 "$DB" "SELECT 'DROP '||type||' IF EXISTS \"'||name||'\";' FROM sqlite_master WHERE type IN ('view','table') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type='table'" | sqlite3 "$DB"
sqlite3 "$DB" < "$F"

# 5 rol: tokenlar 32 belgi [a-z0-9] (sayt.mjs who()), muddat 2033 yilgacha (ms)
tok() { LC_ALL=C tr -dc 'a-z0-9' < /dev/urandom | head -c 32; }
T1=$(tok); T2=$(tok); T3=$(tok); T4=$(tok); E=2000000000000   # millisoniya (util.mjs now = Date.now)
sqlite3 "$DB" <<SQL
DELETE FROM tg_user WHERE tg BETWEEN 900000001 AND 900000004;
INSERT INTO tg_user (tg, r, lang, name, st, ts, seen, blocked) VALUES
 (900000001,'s','uz','Sinov Bepul','ok',strftime('%s','now'),strftime('%s','now'),0),
 (900000002,'s','uz','Sinov Premium','ok',strftime('%s','now'),strftime('%s','now'),0),
 (900000003,'s','uz','Sinov VIP','ok',strftime('%s','now'),strftime('%s','now'),0),
 (900000004,'t','uz','Sinov Ustoz','ok',strftime('%s','now'),strftime('%s','now'),0);
INSERT OR REPLACE INTO kv (k, v) VALUES
 ('ws_$T1', '{"tg":900000001,"name":"Sinov Bepul","exp":$E}'),
 ('ws_$T2', '{"tg":900000002,"name":"Sinov Premium","exp":$E}'),
 ('ws_$T3', '{"tg":900000003,"name":"Sinov VIP","exp":$E}'),
 ('ws_$T4', '{"tg":900000004,"name":"Sinov Ustoz","exp":$E}'),
 ('vip_900000003', '{"until":$E}'),
 ('ust_900000004', '{"tg":900000004,"ism":"Sinov Ustoz","ish":"TDYU","ijt":[],"ochiq":1,"holat":"ok","vip_until":0,"kod":"SINOV1","ts":$E}');   -- studiya ustozi: haqiqiy ust_ yozuvi shakli (sinf.mjs web.ust.me)
-- Premium: DOYSE o'zi sotgan obuna (sub jadvali, fan profili orqali) — A+ ham uni «doyse_premium» deb ko'radi
INSERT OR IGNORE INTO mem (pk, tg, fan, gr, name, nch, ts) VALUES ('u:900000002:jh', 900000002, 'jh', '', 'Sinov Premium', 0, $E);
INSERT OR REPLACE INTO sub (pk, until, trial, src, ts) VALUES ('u:900000002:jh', $E, 0, 'payme', $E);
SQL
mkdir -p "$ROOT/docs/tekshiruv"
printf '{"mehmon":"","bepul":"%s","premium":"%s","vip":"%s","ustoz":"%s"}\n' "$T1" "$T2" "$T3" "$T4" > "$ROOT/docs/tekshiruv/rollar.json"
echo "✅ Lokal tekshiruv bazasi tayyor: kv $(sqlite3 "$DB" 'select count(*) from kv') ta yozuv, 4 ta sinov foydalanuvchisi + mehmon."
echo "   Brauzerda rolni yoqish: localStorage.setItem('dy_web', <token>) — tokenlar docs/tekshiruv/rollar.json da."
