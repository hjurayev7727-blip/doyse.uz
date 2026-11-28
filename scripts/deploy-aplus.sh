#!/bin/sh
# A+ deploy (monorepo apps/aplus → Cloudflare Worker). Batafsil: docs/APLUS-DEPLOY.md
#   sh scripts/deploy-aplus.sh sinov  — aplus-preview.hjurayev7727.workers.dev (cron yo'q, bot/Payme/AI sirlari yo'q; DIQQAT: baza PROD)
#   sh scripts/deploy-aplus.sh sinovbaza — Worker aplus-sinov: ALOHIDA sinov bazasi (Supabase aplus-sinov), internetga ochiq emas,
#                                         faqat admin-sinov.doyse.uz paneli Service Binding orqali chaqiradi (docs/ADMIN-SINOV.md)
#   sh scripts/deploy-aplus.sh prod   — huquq.doyse.uz (16.11; eski aplus.hjurayev7727.workers.dev GET → 301, /api/* ishlaydi); faqat sinovga chiqarilgan A+ kodi
#   QURUQ=1 qo'shilsa — tekshiruvlar, build va `wrangler deploy --dry-run` yuradi, hech narsa chiqarilmaydi.
# Qoidalar deploy-doyse.sh bilan bir xil: faqat main, toza papka, test darvozasi, oxirgi A+ prodni o'z ichiga olgan commit.
# Sirlar faqat Cloudflare'da: build'ga faqat NEXT_PUBLIC_* (ochiq) qiymatlar beriladi; bundle'ga sir kirsa — to'xtaydi.
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd -P)"; AP="$ROOT/apps/aplus"; M="${1:-}"
case "$M" in sinov|sinovbaza|prod) ;; *) echo "foydalanish: sh scripts/deploy-aplus.sh sinov|sinovbaza|prod"; exit 2 ;; esac
SREF=rbtpkpkaeoizawopmxey   # Supabase aplus-sinov loyihasi
export PATH="$HOME/.local/node/bin:$ROOT/node_modules/.bin:$PATH"
SUB="hjurayev7727.workers.dev"
if [ "$M" = sinovbaza ]; then SITE="https://admin-sinov.doyse.uz"; ENV=sinov; KERAK="SUPABASE_SECRET_KEY"
elif [ "$M" = sinov ]; then SITE="https://aplus-preview.$SUB"; ENV=preview; KERAK="DATABASE_URL SUPABASE_SECRET_KEY"
else SITE="https://huquq.doyse.uz"; ENV=""; KERAK="DATABASE_URL SUPABASE_SECRET_KEY TELEGRAM_BOT_TOKEN TELEGRAM_WEBHOOK_SECRET CRON_SECRET PAYME_MERCHANT_ID PAYME_FORWARD_SECRET DOYSE_SSO_SECRET ANTHROPIC_API_KEY YAGONA_ID"; fi
ask() { [ -z "$HAMMASI" ] || return 0; printf '\n▶ %s [ha/yo'"'"'q]: ' "$1"; read -r a; [ "$(printf '%s' "$a" | tr -cd '[:alpha:]' | tr '[:upper:]' '[:lower:]')" = "ha" ] || { echo "To'xtatildi."; exit 1; }; }
toza() { [ -z "$(git status --porcelain)" ] || { echo "❌ $1:"; git status --short; exit 1; }; }
# A+ kodiga ta'sir qiladigan yo'llar: sinovdagi va hozirgi commit shu yo'llarda bir xil bo'lsa — DOYSE commitlari sinovni bekor qilmaydi
KOD="apps/aplus packages package.json package-lock.json"

B=$(git symbolic-ref --short -q HEAD || true)
# 28.11 (egasi polli): sinov reliz branchidan ham chiqadi; prod — faqat main
[ "$B" = main ] || [ "$M" != prod ] || { echo "❌ Prod faqat main branchdan (hozir: ${B:-aniqlanmadi})."; exit 1; }
toza "Commit qilinmagan o'zgarish bor — deploy qilinmaydi"
if git rev-parse -q --verify refs/tags/aplus-prod > /dev/null; then
  git merge-base --is-ancestor aplus-prod HEAD || { echo "❌ HEAD oxirgi A+ prod ($(git rev-parse --short aplus-prod)) ni o'z ichiga olmaydi — eski nusxa."; exit 1; }
fi
if [ "$M" = prod ]; then
  # bot tugmalari va eski hostdan 301 shu domenga qaraydi — domen hali ochilmasa A+ sayti butunlay yopilib qoladi (docs/APLUS-DEPLOY.md «Domen»)
  curl -sS -o /dev/null --max-time 15 "$SITE/" || { echo "❌ $SITE ochilmayapti — avval Cloudflare'da huquq.doyse.uz ni aplus workeriga ulang."; exit 1; }
  git rev-parse -q --verify refs/tags/aplus-sinov > /dev/null || { echo "❌ A+ hali sinovga chiqarilmagan. Avval: sh scripts/deploy-aplus.sh sinov"; exit 1; }
  # shellcheck disable=SC2086
  git diff --quiet aplus-sinov HEAD -- $KOD || { echo "❌ Sinovdan keyin A+ kodi o'zgargan ($(git rev-parse --short aplus-sinov) → HEAD). Avval: sh scripts/deploy-aplus.sh sinov"; exit 1; }
fi
git log --oneline -1
# Eski A+ papkasi (aplus-yagona, yagona-tizim) — u yerdan prod deploy ochiq ekan, unda bizda yo'q commit bo'lsa,
# bu deploy o'sha o'zgarishlarni prodda o'chirib yuboradi. Eski skript ishchi papkani chiqaradi — commit qilinmagan o'zgarish ham hisob.
ESKI="${APLUS_SRC:-/Users/sultan/CLAUDE AI/AI STARTUPS/APLUS HUQUQ/AKTIV/aplus-yagona}"
if [ -d "$ESKI/.git" ] || [ -f "$ESKI/.git" ]; then
  EH=$(git -C "$ESKI" rev-parse --short yagona-tizim 2>/dev/null || true); BIZ=$(cat "$AP/.manba-commit" 2>/dev/null || true)
  if [ -n "$EH" ] && [ "$EH" != "$BIZ" ] && ! git -C "$ESKI" merge-base --is-ancestor "$EH" "$BIZ" 2>/dev/null; then
    echo "❌ Eski A+ papkasida yangi commit bor ($EH), bizda $BIZ. Avval: sh scripts/sinx-aplus.sh — keyin sinov."; exit 1
  fi
  [ -z "$(git -C "$ESKI" status --porcelain --untracked-files=no)" ] || { echo "❌ Eski A+ papkasida commit qilinmagan kod o'zgarishi bor ($ESKI) — u prodga chiqqan bo'lishi mumkin. Commit qiling va sinxronlang."; git -C "$ESKI" status --short --untracked-files=no; exit 1; }
fi

# .env* / .dev.vars apps/aplus ichida bo'lsa OpenNext ularni worker kodiga yozib yuboradi (eski yo'lda shunday bo'lgan) — to'xtatiladi
if find "$AP" -maxdepth 1 \( -name '.env*' -o -name .dev.vars \) ! -name .env.example | grep .; then echo "❌ apps/aplus da .env/.dev.vars fayli bor — sirlar bundle'ga kiradi. Faylni olib tashlang."; exit 1; fi
# build uchun ochiq qiymatlar (sir emas, brauzer kodida ko'rinadi): scripts/.env.aplus — gitda yo'q (.gitignore: .env*)
PUB="$ROOT/scripts/.env.aplus"; [ "$M" = sinovbaza ] && PUB="$ROOT/scripts/.env.aplus-sinov"
if [ "$M" = sinovbaza ] && [ ! -f "$PUB" ]; then echo "❌ $PUB yo'q (sinov bazasining 3 ta ochiq qiymati)."; exit 1; fi
if [ ! -f "$PUB" ]; then
  [ -f "$ESKI/.env.local" ] || { echo "❌ $PUB yo'q. Uch qator yozing: NEXT_PUBLIC_SUPABASE_URL=, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=, NEXT_PUBLIC_TELEGRAM_BOT_USERNAME="; exit 1; }
  grep -E '^NEXT_PUBLIC_(SUPABASE_URL|SUPABASE_PUBLISHABLE_KEY|TELEGRAM_BOT_USERNAME)=.' "$ESKI/.env.local" | sort -u -t= -k1,1 > "$PUB"
  echo "scripts/.env.aplus yaratildi (eski .env.local dan faqat 3 ta NEXT_PUBLIC_ qiymat)."
fi
for k in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY NEXT_PUBLIC_TELEGRAM_BOT_USERNAME; do
  grep -q "^$k=." "$PUB" || { echo "❌ $PUB da $k yo'q."; exit 1; }
done
# sinov va prod bazasi hech qachon aralashmasin: sinovbaza — faqat sinov loyihasi, qolganlari — hech qachon sinov loyihasi emas
if [ "$M" = sinovbaza ]; then grep -q "^NEXT_PUBLIC_SUPABASE_URL=https://$SREF\.supabase\.co$" "$PUB" || { echo "❌ $PUB sinov bazasiga ($SREF) qaramayapti."; exit 1; }
else grep -q "$SREF" "$PUB" && { echo "❌ $PUB sinov bazasiga qarayapti — prod/preview uchun emas."; exit 1; }; fi
grep -vE '^(NEXT_PUBLIC_[A-Z0-9_]+=|#|$)' "$PUB" > /dev/null && { echo "❌ $PUB da NEXT_PUBLIC_ dan boshqa qator bor — u yerda sir saqlanmaydi."; exit 1; }

# test darvozasi: vitest + next typegen + tsc
npx turbo run test --filter=@doyse/aplus
toza "Testlar papkani o'zgartirdi — deploy qilinmaydi"
if git ls-files | grep -vE "(^|/)\.env\.example$" | grep -E "(^|/)\.dev\.vars|(^|/)\.env|\.wshim|_demo\.json|cf_token|sinov\.env$"; then echo "❌ Maxfiy fayl gitda — deploy qilinmaydi."; exit 1; fi

# build: next build (Google Fonts — internet kerak, sandbox'da yiqiladi) → OpenNext paketlash.
# OpenNext o'zi `npm run build` chaqiradi, A+ da u `build:next` — shuning uchun next build'ni o'zimiz, OpenNext qo'yadigan
# standalone sozlamalari bilan yurgizamiz (monorepo ildizi — fayl izlash ildizi), keyin --skipNextBuild.
LOG="${TMPDIR:-/tmp}/aplus-build.log"; echo "build: $SITE (log: $LOG)"
( cd "$AP" && rm -rf .next .open-next && set -a && . "$PUB" && set +a \
  && NEXT_PUBLIC_SITE_URL="$SITE" YAGONA_ID=1 NEXT_TELEMETRY_DISABLED=1 NEXT_PRIVATE_STANDALONE=true NEXT_PRIVATE_OUTPUT_TRACE_ROOT="$ROOT" \
     next build > "$LOG" 2>&1 \
  && opennextjs-cloudflare build --skipNextBuild >> "$LOG" 2>&1 ) || { tail -30 "$LOG"; echo "❌ Build yiqildi (to'liq: $LOG)."; exit 1; }
# bundle'ga faqat NEXT_PUBLIC_* kirishi mumkin
node -e 'import(process.argv[1]).then(m => { const bad = Object.values(m).flatMap(o => Object.keys(o)).filter(k => !k.startsWith("NEXT_PUBLIC_")); if (bad.length) { console.error("❌ Worker kodiga sir yozilgan: " + [...new Set(bad)].join(", ")); process.exit(1); } })' "$AP/.open-next/cloudflare/next-env.mjs"
toza "Build papkani o'zgartirdi — deploy qilinmaydi"

if [ -n "$QURUQ" ]; then
  (cd "$AP" && wrangler deploy --dry-run --outdir "${TMPDIR:-/tmp}/aplus-quruq" --env "$ENV" 2>&1 | grep -E "Total Upload|dry-run|rror")
  echo "✅ QURUQ: tekshiruvlar, build va dry-run o'tdi, hech narsa chiqarilmadi ($SITE)."; exit 0
fi

T="$HOME/.config/doyse/cf_token"
if [ -f "$T" ]; then export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"; else echo "⚠️  Token yo'q ($T) — wrangler login ishlatiladi (1 soat)."; fi
cd "$AP"
# yangi build'da sir kodga yozilmaydi — worker ishlashi uchun hammasi Cloudflare'da bo'lishi shart (faqat nomlar o'qiladi)
W=aplus; [ -n "$ENV" ] && W="aplus-$ENV"
BOR=$(wrangler secret list --name "$W" 2>/dev/null | grep -oE '"name": *"[A-Za-z0-9_]+"' | cut -d'"' -f4)
YOQ=""; for k in $KERAK; do printf '%s\n' "$BOR" | grep -qx "$k" || YOQ="$YOQ $k"; done
if [ "$M" = sinovbaza ]; then
  # Access qiymatlari — sinov paneli bilan bir xil (scripts/sinov.env, gitda yo'q); A+ ichki route'i shu JWT ni tekshiradi
  [ -f "$ROOT/scripts/sinov.env" ] || { echo "❌ scripts/sinov.env yo'q — docs/ADMIN-SINOV.md (b)."; exit 1; }
  . "$ROOT/scripts/sinov.env"
  [ -n "$ACCESS_TEAM_DOMAIN" ] && [ -n "$SINOV_ACCESS_AUD" ] && [ -n "$SINOV_ADMIN_EMAILS" ] || { echo "❌ scripts/sinov.env to'liq emas."; exit 1; }
  ask "A+ SINOV serverini (aplus-sinov → sinov bazasi $SREF) chiqaraymi? Prod A+ va uning bazasi o'zgarmaydi."
  wrangler deploy --env sinov --var "CF_ACCESS_TEAM_DOMAIN:$ACCESS_TEAM_DOMAIN" --var "CF_ACCESS_AUD_ADMIN:$SINOV_ACCESS_AUD" --var "ADMIN_EMAILS:$SINOV_ADMIN_EMAILS" --var "SAYT_ADMINS:1912830573" < /dev/null
  git tag -f aplus-sinovbaza HEAD
  [ -z "$YOQ" ] || echo "⚠️  $W da sir yo'q:$YOQ — qo'ying: cd apps/aplus && pbpaste | npx wrangler secret put SUPABASE_SECRET_KEY --env sinov"
  echo "✅ aplus-sinov tayyor. Keyin: sh scripts/deploy-admin.sh sinov"
  exit 0
fi
[ -z "$YOQ" ] || { echo "❌ Cloudflare'da ($W) sir yo'q:$YOQ — deploy qilinsa bot/to'lov ishlamaydi."; exit 1; }

if [ "$M" = sinov ]; then
  ask "A+ sinoviga ($SITE) chiqaraymi? Prod o'zgarmaydi, lekin sinov PROD bazasini ishlatadi."
  wrangler deploy --env preview
  git tag -f aplus-sinov HEAD
  echo "✅ Sinov tayyor: $SITE — bosib ko'ring, keyin: sh scripts/deploy-aplus.sh prod"
  exit 0
fi

ask "A+ sinovini ($(printf '%s' "https://aplus-preview.$SUB")) bosib ko'rdingizmi va hammasi joyidami?"
echo "Hozirgi prod versiyasi (qaytarish uchun):"; wrangler deployments list --name aplus 2>/dev/null | grep -E "Version|Created" | head -4 || true
ask "A+ ni PRODga ($SITE) chiqaraymi?"
# admin paneli (docs/ADMIN-SINOV.md f): A+ ichki /api/admin/* route'i shu Access qiymatlarini tekshiradi; bo'lmasa yopiq
. "$ROOT/scripts/access-prod.sh"
if [ -n "$ACC" ]; then wrangler deploy --env "" --var "CF_ACCESS_TEAM_DOMAIN:$ACCESS_TEAM_DOMAIN" --var "CF_ACCESS_AUD_ADMIN:$PROD_ACCESS_AUD" --var "ADMIN_EMAILS:$PROD_ADMIN_EMAILS" --var "SAYT_ADMINS:1912830573"
else echo "⚠️  scripts/sinov.env da PROD_ACCESS_AUD / PROD_ADMIN_EMAILS yo'q — A+ admin route'i yopiq chiqadi (sayt va bot ishlaydi)."; wrangler deploy --env ""; fi
git tag -f aplus-prod HEAD
echo "✅ A+ prod tayyor: $SITE ($(git rev-parse --short HEAD)). Muammo bo'lsa 15 daqiqa ichida: cd apps/aplus && npx wrangler rollback --name aplus"
if [ -z "$HAMMASI" ] && git remote get-url origin > /dev/null 2>&1; then
  ask "GitHub (yopiq repo) ga push qilaymi?"
  git push origin main
fi
