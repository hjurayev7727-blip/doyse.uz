#!/bin/sh
# Mahalliy D1 ni tozalash (wrangler dev ishlab turganda ham)
cd "$(dirname "$0")/.."
npx wrangler d1 execute doyse --local --command "DELETE FROM kv; DELETE FROM log; DELETE FROM arch; DELETE FROM prog; DELETE FROM snap_kv; DELETE FROM snap_arch; DELETE FROM snap_prog; DELETE FROM stat; DELETE FROM tg_user; DELETE FROM tg_chat; DELETE FROM sub; DELETE FROM pay; DELETE FROM ptx; DELETE FROM act; DELETE FROM qpoll; DELETE FROM qans; DELETE FROM badge; DELETE FROM ref; DELETE FROM cap; DELETE FROM cres; DELETE FROM duel; DELETE FROM mem;" >/dev/null 2>&1
npx wrangler d1 execute doyse --local --file test/seed.sql >/dev/null 2>&1
