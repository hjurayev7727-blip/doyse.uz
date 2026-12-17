#!/bin/sh
# DOYSE deploy (monorepo): avval sinov sayti, egasi bosib ko'radi, keyin prod.
#   sh scripts/deploy-doyse.sh sinov   — sinov.doyse.uz ga (o'z bazasi, bot jim, cron yo'q)
#   sh scripts/deploy-doyse.sh prod    — doyse.uz ga; faqat shu commit sinovga chiqarilgan bo'lsa
#   QURUQ=1 qo'shilsa — tekshiruvlar va build yuradi, hech narsa chiqarilmaydi.
# Eski qoidalar saqlangan (DOYSE/CLAUDE.md 3-bo'lim): faqat main, toza papka, test darvozasi, oxirgi prodni o'z ichiga olgan commit.
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"; API="$ROOT/apps/api"; WEB="$ROOT/apps/web"; SITE="$ROOT/apps/sayt/dist"; M="${1:-}"   # 11.12.2026 (X3/X4): doyse.uz = yangi sayt (apps/sayt/dist); eski apps/web/site chiqarilmaydi
# 11.12: build oldidan dist hali yo'q bo'lishi mumkin — '[ -d ] &&' set -e bilan skriptni jim to'xtatardi
# 28.11 xavfsizlik (DOY-0030): apps/web/site butunlay Pages ga yuklanadi — sir/xom fayl tushib qolsa, deploy to'xtaydi
BAD=$([ ! -d "$SITE" ] || find "$SITE" -type f \( -name '.env*' -o -name '.dev.vars' -o -name '*.md' -o -name '*.bak' -o -name '*.sql' -o -name '*.map' -o -name '*.pem' -o -name '*.key' \) | head -5)
[ -z "$BAD" ] || { echo "❌ apps/web/site da ommaga chiqmasligi kerak bo'lgan fayl: $BAD"; exit 1; }
case "$M" in sinov|prod) ;; *) echo "foydalanish: sh scripts/deploy-doyse.sh sinov|prod"; exit 2 ;; esac
export PATH="$HOME/.local/node/bin:$ROOT/node_modules/.bin:$PATH"
# 20.11 (egasi): «Sayt tayyorlanmoqda» davrida prod QULFLANGAN — faqat egasi «chiqar» degach: RELIZ=1 (haqiqiy sayt, qulf o'zi ochiladi); API_FAQAT=1 — faqat Worker (sayt oynachada qoladi)
BQ="$HOME/.config/doyse/bakim-yoqiq"
if [ "$M" = prod ] && [ -f "$BQ" ] && [ -z "$RELIZ" ] && [ -z "$API_FAQAT" ]; then echo "🔒 doyse.uz — «Sayt tayyorlanmoqda» (qulf: $BQ). Prodga faqat egasi aytganda: RELIZ=1 sh scripts/deploy-doyse.sh prod. Faqat server tuzatishi: API_FAQAT=1."; exit 1; fi
ask() { [ -z "$HAMMASI" ] || return 0; printf '\n▶ %s [ha/yo'"'"'q]: ' "$1"; read -r a; [ "$(printf '%s' "$a" | tr -cd '[:alpha:]' | tr '[:upper:]' '[:lower:]')" = "ha" ] || { echo "To'xtatildi."; exit 1; }; }
# 20.11: tarmoq Cloudflare'ga uzilib turadi — har wrangler chaqiruvi 3 martagacha qayta uriniladi (15 daqiqalik darvozani qayta yurgizmaslik uchun)
wrangler() { n=0; until command wrangler "$@"; do n=$((n+1)); [ "$n" -ge 3 ] && return 1; echo "↻ wrangler qayta urinish ($n/3)…"; sleep 15; done; }
toza() { [ -z "$(git status --porcelain)" ] || { echo "❌ $1:"; git status --short; exit 1; }; }

B=$(git symbolic-ref --short -q HEAD || true)
# 28.11 (egasi polli): sinov reliz branchidan ham chiqadi; prod — faqat main
[ "$B" = main ] || [ "$M" = sinov ] || { echo "❌ Prod faqat main branchdan (hozir: ${B:-aniqlanmadi})."; exit 1; }
toza "Commit qilinmagan o'zgarish bor — deploy qilinmaydi"
if git rev-parse -q --verify refs/tags/prod > /dev/null; then
  git merge-base --is-ancestor prod HEAD || { echo "❌ HEAD oxirgi prod ($(git rev-parse --short prod)) ni o'z ichiga olmaydi — eski nusxa."; exit 1; }
fi
if [ "$M" = prod ]; then
  :   # 20.11 (egasi polli): sinov bosqichi majburiy emas — prod to'g'ridan chiqadi
fi
git log --oneline -1
# Eski repo hali ishlatilayotgan bo'lsa: u yerdan prodga chiqqan versiya biz olib kelgan versiya bilan bir xil bo'lishi shart —
# aks holda bu deploy u yerdan chiqqan o'zgarishlarni prodda o'chirib yuboradi (14.11 da shunday bo'lishiga oz qoldi).
ESKI="${DOYSE_SRC:-/Users/sultan/CLAUDE AI/AI STARTUPS/DOYSE/AKTIV/_doyse_prod19}"
if [ -d "$ESKI/.git" ] || [ -f "$ESKI/.git" ]; then
  EP=$(git -C "$ESKI" rev-parse --short prod 2>/dev/null || true); BIZ=$(cat apps/api/.manba-commit 2>/dev/null || true)
  if [ -n "$EP" ] && [ "$EP" != "$BIZ" ] && ! git -C "$ESKI" merge-base --is-ancestor "$EP" "$BIZ" 2>/dev/null; then
    echo "❌ Eski repodan prodga yangi versiya chiqqan ($EP), bizda $BIZ. Avval: sh scripts/sinx-doyse.sh — keyin sinov."; exit 1
  fi
fi

# sayt har deployda qayta yig'iladi (yig'ilgan fayllar gitda yo'q), keyin to'liq darvoza
# 20.11 (egasi polli): darvoza = faqat tez serversiz unit testlar (e2e va vizual deployda yo'q); TESTSIZ=1 — testlarsiz
npx turbo run build
# 16.12: unit darvoza turbo orqali (= apps/api «npm test» = GATE_UNIT=1 test/gate.sh); shu fayllar bilan o'tgan bo'lsa keshdan tiklanadi
[ -n "$TESTSIZ" ] || npx turbo run test --filter=@doyse/server || { echo "❌ Unit testlar yiqildi — deploy qilinmaydi."; exit 1; }
toza "Build yoki testlar papkani o'zgartirdi — deploy qilinmaydi"
[ -f "$SITE/index.html" ] && [ -f "$SITE/_headers" ] || { echo "❌ $SITE to'liq emas (index.html, _headers)."; exit 1; }
BAD=$(find "$SITE" -type f \( -name '.env*' -o -name '.dev.vars' -o -name '*.md' -o -name '*.bak' -o -name '*.sql' -o -name '*.map' -o -name '*.pem' -o -name '*.key' \) | head -5)
[ -z "$BAD" ] || { echo "❌ $SITE da ommaga chiqmasligi kerak bo'lgan fayl: $BAD"; exit 1; }
# 16.11 audit: Worker hajmi darvozasi — bepul chegara 3 MiB (gzip, wrangler hisobi); 2,8 MiB (2867 KiB) dan oshsa to'xtaydi
WOUT=$(mktemp -d "${TMPDIR:-/tmp}/doyse-wout.XXXXXX")   # 21.11: shablonsiz mktemp macOS da tizim papkasini oladi (sandbox rad etadi)
(cd "$API" && wrangler deploy --dry-run --outdir "$WOUT" > "$WOUT/log.txt" 2>&1) || { cat "$WOUT/log.txt"; echo "❌ wrangler deploy --dry-run yiqildi — deploy qilinmaydi."; exit 1; }
WGZ=$(sed -n 's/.*gzip: \([0-9.]*\) KiB.*/\1/p' "$WOUT/log.txt" | tail -1)
[ -n "$WGZ" ] || { cat "$WOUT/log.txt"; echo "❌ Worker hajmini o'lchab bo'lmadi — deploy qilinmaydi."; exit 1; }
awk -v g="$WGZ" 'BEGIN { exit !(g <= 2867) }' || { echo "❌ Worker hajmi (gzip) $WGZ KiB > 2867 KiB — deploy qilinmaydi. Katta banklarni (fanoyin_data.mjs) R2/D1 ga ko'chiring."; exit 1; }
echo "Worker hajmi (gzip): $WGZ KiB / 2867 KiB"; rm -rf "$WOUT"
# .env.example — bo'sh namuna fayllar ruxsat; haqiqiy .env, .dev.vars, token fayllari — to'xtatiladi
if git ls-files | grep -vE "(^|/)\.env\.example$" | grep -E "(^|/)\.dev\.vars|(^|/)\.env|\.wshim|_demo\.json|cf_token|sinov\.env$"; then echo "❌ Maxfiy fayl gitda — deploy qilinmaydi."; exit 1; fi
[ -z "$QURUQ" ] || { echo "✅ QURUQ: tekshiruvlar o'tdi, hech narsa chiqarilmadi."; exit 0; }

T="$HOME/.config/doyse/cf_token"
if [ -f "$T" ]; then export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"; else echo "⚠️  Token yo'q ($T) — wrangler login ishlatiladi (1 soat)."; fi
cd "$API"

if [ "$M" = sinov ]; then
  [ -f "$ROOT/scripts/sinov.env" ] || { echo "❌ scripts/sinov.env yo'q — docs/SINOV-MUHITI.md dagi bir martalik sozlashni bajaring."; exit 1; }
  . "$ROOT/scripts/sinov.env"
  python3 "$ROOT/scripts/sinov-config.py" wrangler.toml .wrangler.sinov.toml "$SINOV_D1_ID"
  ask "Sinov saytiga (sinov.doyse.uz) chiqaraymi? Prod o'zgarmaydi."
  # 14.11 polli: sinov bazasi har chiqarishda prod nusxasi bilan yangilanadi (o'tkazib yuborish: MALUMOTSIZ=1)
  [ -n "$MALUMOTSIZ" ] || sh "$ROOT/scripts/sinov-malumot.sh"
  FOK=$(sed -n "s/.*FO_KEY = '\(.*\)'.*/\1/p" src/fo_key.mjs); wrangler r2 object put "doyse-video-sinov/data/$FOK" --file data/fanoyin.json --remote > /dev/null || { echo "❌ FO R2 ga (sinov) yuklanmadi"; exit 1; }   # 19.11: src/fo.mjs
  BZK=$(sed -n "s/.*BAZA_KEY = '\(.*\)'.*/\1/p" src/baza_key.mjs); wrangler r2 object put "doyse-video-sinov/data/$BZK" --file data/baza.json --remote > /dev/null || { echo "❌ BAZA R2 ga (sinov) yuklanmadi"; exit 1; }   # 17.12: src/baza.mjs
  wrangler deploy -c .wrangler.sinov.toml
  wrangler pages deploy "$SITE" --project-name dosye --branch sinov --commit-dirty=true
  git tag -f sinov HEAD
  echo "✅ Sinov tayyor: https://sinov.doyse.uz — bosib ko'ring, keyin: sh scripts/deploy-doyse.sh prod"
  exit 0
fi

# har prod deploy oldidan baza zaxirasi (o'tkazib yuborish: ZAXIRASIZ=1)
if [ -z "$ZAXIRASIZ" ]; then
  Z="$ROOT/../ZAXIRA/doyse-d1-$(date +%F-%H%M).sql"
  # -y: wrangler savoli bitta tugmani oladi, ortidan bosilgan Enter keyingi «ha/yo'q» savoliga bo'sh javob bo'lib tushib, deploy uch marta to'xtagan (15.11)
  wrangler d1 export doyse --remote -y --output "$Z" || { echo "❌ Zaxira olinmadi — deploy to'xtatildi (baribir davom etish: ZAXIRASIZ=1)."; exit 1; }
  echo "zaxira: $Z"
fi
ask "Worker (server) va saytni PRODga (doyse.uz) chiqaraymi?"
FOK=$(sed -n "s/.*FO_KEY = '\(.*\)'.*/\1/p" src/fo_key.mjs); wrangler r2 object put "doyse-video/data/$FOK" --file data/fanoyin.json --remote > /dev/null || { echo "❌ FO R2 ga (prod) yuklanmadi"; exit 1; }   # 19.11: XOH/KH/FH o'yin kontenti (src/fo.mjs) — Worker'dan oldin
BZK=$(sed -n "s/.*BAZA_KEY = '\(.*\)'.*/\1/p" src/baza_key.mjs); wrangler r2 object put "doyse-video/data/$BZK" --file data/baza.json --remote > /dev/null || { echo "❌ BAZA R2 ga (prod) yuklanmadi"; exit 1; }   # 17.12: yangi savol bazasi (src/baza.mjs) — Worker'dan oldin
# admin paneli (docs/ADMIN-SINOV.md f): Access qiymatlari gitda yo'q, har prod deployda --var bilan beriladi (bermasa keyingi deploy ularni o'chiradi)
. "$ROOT/scripts/access-prod.sh"
if [ -n "$ACC" ]; then wrangler deploy --var "CF_ACCESS_TEAM_DOMAIN:$ACCESS_TEAM_DOMAIN" --var "CF_ACCESS_AUD_ADMIN:$PROD_ACCESS_AUD" --var "ADMIN_EMAILS:$PROD_ADMIN_EMAILS"
else echo "⚠️  scripts/sinov.env da PROD_ACCESS_AUD / PROD_ADMIN_EMAILS yo'q — admin gateway yopiq chiqadi (sayt va bot ishlaydi)."; wrangler deploy; fi
if [ -z "$API_FAQAT" ]; then
  wrangler pages deploy "$SITE" --project-name dosye --branch main --commit-dirty=true
  git tag -f prod HEAD
  [ -z "$RELIZ" ] || rm -f "$BQ"
else echo "ℹ️  API_FAQAT: faqat Worker chiqdi — sayt (oynacha) va prod tegi o'zgarmadi."; fi
echo "✅ Prod tayyor: https://doyse.uz ($(git rev-parse --short HEAD))"
if [ -z "$HAMMASI" ] && git remote get-url origin > /dev/null 2>&1; then
  ask "GitHub (yopiq repo) ga push qilaymi?"
  git push origin main
fi
