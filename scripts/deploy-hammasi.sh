#!/bin/sh
# Hammasi bittada: sayt+server, Mini App va admin paneli — avval uchalasi sinovga, egasi bosib ko'radi, keyin uchalasi prodga.
#   sh scripts/deploy-hammasi.sh
# Ikki savol: sinovga chiqarish va (bosib ko'rgandan keyin) prodga chiqarish. Ichki skriptlar qayta so'ramaydi (HAMMASI=1).
# Sinovi shu commitda turgan qism sinovga qayta chiqarilmaydi. Tekshiruvlar (main, toza papka, testlar, zaxira) ichki skriptlarda — o'zgarmagan.
# A+ bu yerga kirmaydi: o'z teglari va o'z tartibi bor (sh scripts/deploy-aplus.sh, docs/APLUS-DEPLOY.md). GitHub push ham alohida.
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"
ask() { printf '\n▶ %s [ha/yo'"'"'q]: ' "$1"; read -r a; [ "$(printf '%s' "$a" | tr -cd '[:alpha:]' | tr '[:upper:]' '[:lower:]')" = "ha" ] || { echo "To'xtatildi."; exit 1; }; }
eski() { [ "$(git rev-parse -q --verify "refs/tags/$1" || true)" != "$(git rev-parse HEAD)" ]; }   # teg HEAD da emas — qayta chiqarish kerak

. "$ROOT/scripts/access-prod.sh"
[ -n "$ACC" ] || echo "⚠️  scripts/sinov.env da PROD_ACCESS_AUD / PROD_ADMIN_EMAILS yo'q — admin paneli faqat sinovga chiqadi, prodga emas (docs/ADMIN-SINOV.md f)."

ask "Sinovga chiqaraymi: sinov.doyse.uz, Mini App sinovi, admin-sinov.doyse.uz? Prod o'zgarmaydi."
export HAMMASI=1
if eski sinov; then sh scripts/deploy-doyse.sh sinov; fi
if eski mini-sinov; then sh scripts/deploy-mini.sh sinov; fi
if eski admin-sinov; then sh scripts/deploy-admin.sh sinov; fi

printf '\nBosib ko'"'"'ring:\n  https://sinov.doyse.uz\n  https://sinov.%s.pages.dev\n  https://admin-sinov.doyse.uz\n' "${MINI_PROJECT:-doyse-mini}"
ask "Uchala sinovni bosib ko'rdingizmi va hammasi joyidami? «ha» — hammasi PRODga chiqadi (doyse.uz, mini.doyse.uz, admin)."
if eski prod; then sh scripts/deploy-doyse.sh prod; fi
if eski mini-prod; then sh scripts/deploy-mini.sh prod; fi
if [ -n "$ACC" ] && eski admin-prod; then sh scripts/deploy-admin.sh prod; fi
if [ -n "$ACC" ]; then echo "✅ Hammasi prodda ($(git rev-parse --short HEAD))."; else echo "✅ Sayt va Mini App prodda ($(git rev-parse --short HEAD)); admin paneli — faqat sinovda."; fi
