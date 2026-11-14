#!/bin/sh
# DOYSE prod holati (faqat o'qish): worker versiyasi, sayt fayllari, oxirgi server xatolari, DHN guruhi bugungi quizi.
# Kirish: ~/.config/doyse/cf_token (TOKEN_QOYISH.command bilan bir marta qo'yiladi). Ishga tushirish: sh scripts/tekshir.sh
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PATH"
T="$HOME/.config/doyse/cf_token"
[ -f "$T" ] && export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")" || echo "⚠️  Token yo'q ($T) — wrangler login kerak bo'ladi."
q() { npx wrangler d1 execute doyse --remote --json --command "$1" 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{for(const r of JSON.parse(s)[0].results)console.log("  "+JSON.stringify(r))}catch{console.log("  (o‘qib bo‘lmadi)")}})'; }
echo "== Worker"; npx wrangler deployments list 2>/dev/null | grep -E "Created|Version\(s\)" | tail -2
echo "== Sayt"; curl -sL https://doyse.uz/talaba | grep -o "dhn.js?v=[0-9]*\|games.js?v=[0-9]*\|v33.js?v=[0-9]*" | tr '\n' ' '; echo
echo "== API"; curl -s -X POST https://doyse.uz/api -H 'content-type: text/plain' -d '{"a":"dhn.gp.status"}'; echo
echo "== Oxirgi server xatolari"; q "SELECT substr(v,1,400) v FROM kv WHERE k = 'errs'"
D=$(TZ=Asia/Tashkent date +%F)
echo "== DHN bugun ($D)"; q "SELECT k, substr(v,1,120) v FROM kv WHERE k LIKE 'dhn_ev_$D%' OR k LIKE 'dhn_gp_$D%'"
q "SELECT COUNT(DISTINCT p.id) savol, COUNT(a.tg) javob, COUNT(DISTINCT a.tg) talaba FROM qpoll p LEFT JOIN qans a ON a.poll = p.id WHERE p.chat = -1004333402453 AND p.ts >= strftime('%s','$D') * 1000 - 5*3600000"
