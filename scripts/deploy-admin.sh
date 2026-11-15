#!/bin/sh
# Admin paneli (apps/admin, Next.js + OpenNext) deploy: avval sinov, egasi bosib ko'radi, keyin prod. deploy-doyse.sh qolipi.
#   sh scripts/deploy-admin.sh sinov   — admin-sinov.doyse.uz (doyse-admin-sinov → doyse-api-sinov + aplus-sinov)
#   sh scripts/deploy-admin.sh prod    — doyse-admin (→ doyse-api, aplus); faqat admin-sinov ga chiqqan commit
#   QURUQ=1 — tekshiruvlar, build va `wrangler deploy --dry-run`; hech narsa chiqarilmaydi.
# Access qiymatlari gitda yo'q: scripts/sinov.env (docs/ADMIN-SINOV.md). Qadamlar va tekshiruv ro'yxati — o'sha hujjatda.
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"; ADM="$ROOT/apps/admin"; M="${1:-}"
case "$M" in sinov|prod) ;; *) echo "foydalanish: sh scripts/deploy-admin.sh sinov|prod"; exit 2 ;; esac
export PATH="$HOME/.local/node/bin:$ROOT/node_modules/.bin:$PATH"
export WRANGLER_SEND_METRICS=false
ask() { [ -z "$HAMMASI" ] || return 0; printf '\n▶ %s [ha/yo'"'"'q]: ' "$1"; read -r a; [ "$(printf '%s' "$a" | tr -cd '[:alpha:]' | tr '[:upper:]' '[:lower:]')" = "ha" ] || { echo "To'xtatildi."; exit 1; }; }
toza() { [ -z "$(git status --porcelain)" ] || { echo "❌ $1:"; git status --short; exit 1; }; }

B=$(git symbolic-ref --short -q HEAD || true)
[ "$B" = main ] || { echo "❌ Deploy faqat main branchdan (hozir: ${B:-aniqlanmadi})."; exit 1; }
toza "Commit qilinmagan o'zgarish bor — deploy qilinmaydi"
if git rev-parse -q --verify refs/tags/admin-prod > /dev/null; then
  git merge-base --is-ancestor admin-prod HEAD || { echo "❌ HEAD oxirgi admin-prod ($(git rev-parse --short admin-prod)) ni o'z ichiga olmaydi — eski nusxa."; exit 1; }
fi
if [ "$M" = prod ]; then
  [ "$(git rev-parse -q --verify refs/tags/admin-sinov || true)" = "$(git rev-parse HEAD)" ] || { echo "❌ Bu commit admin-sinov ga chiqarilmagan. Avval: sh scripts/deploy-admin.sh sinov"; exit 1; }
fi
git log --oneline -1

# sinov paneli prod DOYSE/A+ ga bog'lanmasin (sinov-config.py dagi kabi himoya)
node scripts/admin-config.mjs apps/admin/wrangler.jsonc

# Access qiymatlari: sinov — SINOV_*, prod — PROD_*; jamoa domeni umumiy
[ -f scripts/sinov.env ] || { echo "❌ scripts/sinov.env yo'q — docs/ADMIN-SINOV.md (b)."; exit 1; }
. scripts/sinov.env
if [ "$M" = sinov ]; then AUD="$SINOV_ACCESS_AUD"; EM="$SINOV_ADMIN_EMAILS"; ENVF="--env=sinov"; else AUD="$PROD_ACCESS_AUD"; EM="$PROD_ADMIN_EMAILS"; ENVF="--env="; fi
export CLOUDFLARE_ENV="${ENVF#--env=}"   # 15.11: build ichidagi wrangler chaqiruvlari ham shu muhitni ko'rsin («Multiple environments» ogohlantirishi)
P=$(printf '%s' "$M" | tr '[:lower:]' '[:upper:]')
printf '%s' "$ACCESS_TEAM_DOMAIN" | grep -Eqx '[a-z0-9-]+\.cloudflareaccess\.com' || { echo "❌ scripts/sinov.env: ACCESS_TEAM_DOMAIN yo'q yoki noto'g'ri."; exit 1; }
printf '%s' "$AUD" | grep -Eqx '[0-9a-f]{32,128}' || { echo "❌ scripts/sinov.env: ${P}_ACCESS_AUD yo'q yoki noto'g'ri (Access ilovasining AUD tegi)."; exit 1; }
printf '%s' "$EM" | grep -Eqx '[^[:space:]=,]+@[^[:space:]=,]+=[0-9]+(,[^[:space:]=,]+@[^[:space:]=,]+=[0-9]+)*' || { echo "❌ scripts/sinov.env: ${P}_ADMIN_EMAILS yo'q yoki noto'g'ri (email=TelegramID)."; exit 1; }

# darvoza: admin va u tayanadigan paketlar (build + test), keyin OpenNext build
npx turbo run build test --filter=@doyse/admin...
(cd "$ADM" && opennextjs-cloudflare build)
toza "Build yoki testlar papkani o'zgartirdi — deploy qilinmaydi"
if git ls-files | grep -vE "(^|/)\.env\.example$" | grep -E "(^|/)\.dev\.vars|(^|/)\.env|\.wshim|_demo\.json|cf_token|sinov\.env$"; then echo "❌ Maxfiy fayl gitda — deploy qilinmaydi."; exit 1; fi

# wrangler hech qachon savol bermasin (15.11: interaktiv savol prod deployni uch marta to'xtatgan) — stdin bo'sh
dep() { (cd "$ADM" && wrangler deploy "$ENVF" --var "CF_ACCESS_TEAM_DOMAIN:$ACCESS_TEAM_DOMAIN" --var "CF_ACCESS_AUD_ADMIN:$AUD" --var "ADMIN_EMAILS:$EM" "$@" < /dev/null); }
dep --dry-run --outdir "$ADM/.open-next/dry"
[ -z "$QURUQ" ] || { echo "✅ QURUQ: tekshiruvlar, build va dry-run o'tdi, hech narsa chiqarilmadi."; exit 0; }

T="$HOME/.config/doyse/cf_token"
if [ -f "$T" ]; then export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"; else echo "⚠️  Token yo'q ($T) — wrangler login ishlatiladi."; fi

if [ "$M" = sinov ]; then
  ask "Admin panelni SINOVga (admin-sinov.doyse.uz → sinov bazasi) chiqaraymi? Prod va A+ o'zgarmaydi."
  dep
  git tag -f admin-sinov HEAD
  echo "✅ Admin sinov: https://admin-sinov.doyse.uz — docs/ADMIN-SINOV.md (d) bo'yicha tekshiring, keyin: sh scripts/deploy-admin.sh prod"
  exit 0
fi

ask "admin-sinov.doyse.uz ni docs/ADMIN-SINOV.md (d) ro'yxati bo'yicha tekshirdingizmi?"
ask "Admin panelni PRODga (doyse-admin → prod DOYSE va A+) chiqaraymi? Domen admin.doyse.uz alohida, panelda ulanadi."
# A+ prod monorepodan chiqmaguncha (aplus-prod tegi yo'q) proddagi A+ da /api/admin/* yo'q — panel A+ ni so'ramaydi, faqat DOYSE
if git rev-parse -q --verify refs/tags/aplus-prod > /dev/null; then dep; else echo "ℹ️  A+ prod monorepodan chiqmagan — panel A+ siz chiqadi (ADMIN_APLUS_OFF=1)."; dep --var "ADMIN_APLUS_OFF:1"; fi
git tag -f admin-prod HEAD
echo "✅ Admin prod Worker yangilandi ($(git rev-parse --short HEAD)). admin.doyse.uz ga ulash — docs/ADMIN-SINOV.md (f)."
