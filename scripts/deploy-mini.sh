#!/bin/sh
# DOYSE Telegram Mini App (mini.doyse.uz) deploy — alohida Cloudflare Pages loyihasi (doyse-mini), sayt (dosye) tegilmaydi.
#   sh scripts/deploy-mini.sh sinov   — sinov.doyse-mini.pages.dev ga (faqat ko'rinish: pages.dev da /api ishlamaydi)
#   sh scripts/deploy-mini.sh prod    — mini.doyse.uz ga; faqat shu commit sinovga chiqarilgan bo'lsa
#   QURUQ=1 qo'shilsa — tekshiruvlar va build yuradi, hech narsa chiqarilmaydi.
# Server (Worker) bu skript bilan chiqmaydi: /api — doyse-api ning mini.doyse.uz/api* route'i (sh scripts/deploy-doyse.sh).
# Batafsil: docs/MINI-APP.md
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"; M="${1:-}"; P="${MINI_PROJECT:-doyse-mini}"
case "$M" in sinov|prod) ;; *) echo "foydalanish: sh scripts/deploy-mini.sh sinov|prod"; exit 2 ;; esac
export PATH="$HOME/.local/node/bin:$ROOT/node_modules/.bin:$PATH"
ask() { [ -z "$HAMMASI" ] || return 0; printf '\n▶ %s [ha/yo'"'"'q]: ' "$1"; read -r a; [ "$(printf '%s' "$a" | tr -cd '[:alpha:]' | tr '[:upper:]' '[:lower:]')" = "ha" ] || { echo "To'xtatildi."; exit 1; }; }
toza() { [ -z "$(git status --porcelain)" ] || { echo "❌ $1:"; git status --short; exit 1; }; }

B=$(git symbolic-ref --short -q HEAD || true)
# 28.11 (egasi polli): sinov reliz branchidan ham chiqadi; prod — faqat main
[ "$B" = main ] || [ "$M" = sinov ] || { echo "❌ Prod faqat main branchdan (hozir: ${B:-aniqlanmadi})."; exit 1; }
toza "Commit qilinmagan o'zgarish bor — deploy qilinmaydi"
if git rev-parse -q --verify refs/tags/mini-prod > /dev/null; then
  git merge-base --is-ancestor mini-prod HEAD || { echo "❌ HEAD oxirgi Mini App prod ($(git rev-parse --short mini-prod)) ni o'z ichiga olmaydi — eski nusxa."; exit 1; }
fi
if [ "$M" = prod ]; then
  [ "$(git rev-parse -q --verify refs/tags/mini-sinov || true)" = "$(git rev-parse HEAD)" ] || { echo "❌ Bu commit Mini App sinoviga chiqarilmagan. Avval: sh scripts/deploy-mini.sh sinov"; exit 1; }
fi
git log --oneline -1

# Mini App umumiy fayllarni apps/web/site dan oladi — sayt ham yig'iladi; testlar: dist to'liqligi, ranglar, kontrast
npx turbo run build test --filter=@doyse/telegram...
toza "Build yoki testlar papkani o'zgartirdi — deploy qilinmaydi"
D="$ROOT/apps/telegram/dist"
[ -f "$D/index.html" ] && [ -f "$D/_headers" ] || { echo "❌ $D to'liq emas."; exit 1; }
# dist da maxfiy fayl bo'lmasin (statik sayt — hammaga ochiq)
if find "$D" -name '.dev.vars' -o -name '.env*' -o -name '*cf_token*' -o -name '*.sql' | grep -q .; then echo "❌ dist da maxfiy fayl — deploy qilinmaydi."; exit 1; fi
[ -z "$QURUQ" ] || { echo "✅ QURUQ: tekshiruvlar o'tdi, hech narsa chiqarilmadi."; exit 0; }

BQ="$HOME/.config/doyse/bakim-yoqiq"   # 20.11: «Sayt tayyorlanmoqda» davrida Mini App prodi ham qulflangan — faqat RELIZ=1
if [ "$M" = prod ] && [ -f "$BQ" ] && [ -z "$RELIZ" ]; then echo "🔒 Reliz qulflangan ($BQ). Faqat egasi aytganda: RELIZ=1 sh scripts/deploy-mini.sh prod"; exit 1; fi
T="$HOME/.config/doyse/cf_token"
if [ -f "$T" ]; then export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"; else echo "⚠️  Token yo'q ($T) — wrangler login ishlatiladi (1 soat)."; fi

if [ "$M" = sinov ]; then
  ask "Mini App sinoviga (sinov.$P.pages.dev) chiqaraymi? mini.doyse.uz o'zgarmaydi."
  wrangler pages deploy "$D" --project-name "$P" --branch sinov --commit-dirty=true
  git tag -f mini-sinov HEAD
  echo "✅ Sinov: https://sinov.$P.pages.dev — ranglar/sahifalarni ko'ring (bu manzilda ma'lumot yuklanmaydi, bu normal). Keyin: sh scripts/deploy-mini.sh prod"
  exit 0
fi

ask "Sinov ko'rinishini (sinov.$P.pages.dev) ko'rdingizmi va joyidami?"
ask "Mini App'ni mini.doyse.uz ga chiqaraymi? Bot tugmalari o'zgarmaydi — hozircha uni faqat /mini_sinov orqali siz ochasiz."
wrangler pages deploy "$D" --project-name "$P" --branch main --commit-dirty=true
git tag -f mini-prod HEAD
echo "✅ mini.doyse.uz tayyor ($(git rev-parse --short HEAD)). Telegram'da botga /mini_sinov yozing."
