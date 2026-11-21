#!/bin/sh
# «Sayt tayyorlanmoqda» oynachasi (egasi 20.11, 23-noyabr gacha; 21.11 egasi +1 sutka). doyse.uz (Pages «dosye», main) — faqat shu oynacha (503); /api, bot, Mini App, A+ tegilmaydi.
#   sh scripts/bakim.sh sinash   — oldindan ko'rish: https://bakim-test.dosye.pages.dev (prod tegilmaydi)
#   sh scripts/bakim.sh yoq      — doyse.uz ni oynachaga o'tkazadi va relizni QULFLAYDI (prod deploy faqat RELIZ=1 bilan)
#   sh scripts/bakim.sh och      — faqat qulfni olib tashlaydi. Haqiqiy saytni chiqarish: RELIZ=1 sh scripts/deploy-doyse.sh prod (qulf o'zi ochiladi)
set -e
cd "$(dirname "$0")/bakim"
export PATH="$HOME/.local/node/bin:$(cd ../.. && pwd)/node_modules/.bin:$PATH"
T="$HOME/.config/doyse/cf_token"; [ -f "$T" ] && export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"
Q="$HOME/.config/doyse/bakim-yoqiq"
case "${1:-}" in
  sinash) wrangler pages deploy public --project-name dosye --branch bakim-test --commit-dirty=true; echo "👀 https://bakim-test.dosye.pages.dev" ;;
  yoq) wrangler pages deploy public --project-name dosye --branch main --commit-dirty=true; mkdir -p "$(dirname "$Q")"; date +%F > "$Q"; echo "🔒 doyse.uz — «Sayt tayyorlanmoqda». Reliz qulflandi: $Q" ;;
  och) rm -f "$Q"; echo "🔓 Qulf olindi (saytning o'zi hali oynacha: RELIZ=1 sh scripts/deploy-doyse.sh prod)" ;;
  *) echo "foydalanish: sh scripts/bakim.sh sinash|yoq|och"; exit 2 ;;
esac
