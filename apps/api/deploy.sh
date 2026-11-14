#!/bin/sh
# DOYSE: server (Worker) + sayt (Pages) ni joylash (baza o'zgarmaydi), keyin GitHub ga toza snapshot. Ishga tushirish: sh deploy.sh
# Kirish: ~/.config/doyse/cf_token faylidagi Cloudflare API token (muddatsiz) — bir marta qo'yiladi, login kerak emas.
# 20.10 (docs/PAPKALAR-BIRLASHTIRISH.md): faqat main, toza papka va oxirgi prodni o'z ichiga olgan commit deploy qilinadi.
set -e
cd "$(dirname "$0")"
# 14.11 (egasi qarori): DOYSE endi monorepodan chiqariladi — EKOTIZIM/doyse.uz, `sh scripts/deploy-doyse.sh sinov|prod`.
# Bu repodan oddiy deploy yopiq: ikki joydan chiqarish bir-birining ishini prodda o'chirib yuborardi.
# Faqat favqulodda qaytarish uchun: QAYTARISH=1 sh deploy.sh (yangi repodan chiqqan versiya buzilgan bo'lsa).
if [ "$QAYTARISH" != 1 ]; then
  echo "❌ Bu repodan deploy yopilgan. Yangi joy: EKOTIZIM/doyse.uz — sh scripts/deploy-doyse.sh sinov|prod"
  echo "   Yangi ish shu yerda boshlangan bo'lsa: main ga commit qiling, keyin doyse.uz da: sh scripts/sinx-doyse.sh"
  exit 1
fi
echo "⚠️  QAYTARISH rejimi: eski repodan prodga chiqariladi."
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PATH"
ask() { printf '\n▶ %s [ha/yo'"'"'q]: ' "$1"; read -r a; [ "$(printf '%s' "$a" | tr -cd '[:alpha:]' | tr '[:upper:]' '[:lower:]')" = "ha" ] || { echo "To'xtatildi."; exit 1; }; }

B=$(git symbolic-ref --short -q HEAD || true)
[ "$B" = main ] || { echo "❌ Deploy faqat main branchdan (hozir: ${B:-detached})."; exit 1; }
# wrangler commitni emas, papkani yuklaydi — chala ish prodga ketmasin
[ -z "$(git status --porcelain)" ] || { echo "❌ Commit qilinmagan o'zgarish bor — deploy qilinmaydi:"; git status --short; exit 1; }
git merge-base --is-ancestor prod HEAD || { echo "❌ HEAD oxirgi prod ($(git rev-parse --short prod)) ni o'z ichiga olmaydi — eski nusxa."; exit 1; }
git log --oneline -1
# 11.11: test darvozasi — yiqilsa deploy to'xtaydi (test/gate.sh: serversiz testlar + sayt e2e, o'z bazasida)
sh test/gate.sh || { echo "❌ Test darvozasi yiqildi — deploy qilinmaydi."; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "❌ Testlar papkani o'zgartirdi — deploy qilinmaydi:"; git status --short; exit 1; }

ask "1/2 Worker (server) va saytni PRODga deploy qilaymi?"
T="$HOME/.config/doyse/cf_token"
if [ -f "$T" ]; then export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"; else echo "⚠️  Token yo'q ($T) — wrangler login ishlatiladi (1 soat)."; fi
wrangler deploy
wrangler pages deploy site --project-name dosye --branch main --commit-dirty=true
git tag -f prod HEAD

ask "2/2 GitHub (hjurayev7727-blip/doyse main) ga toza snapshot push qilaymi?"
git fetch -q origin main
if git ls-tree -r --name-only HEAD | grep -E "(^|/)\.dev\.vars|\.wshim|_demo\.json|cf_token"; then echo "❌ Maxfiy fayl daraxtda — push qilinmadi."; exit 1; fi
S=$(git commit-tree "HEAD^{tree}" -p origin/main -m "$(git log -1 --format=%s) (prod $(git rev-parse --short HEAD))")
git push origin "$S:refs/heads/main"
git ls-remote origin main
echo "✅ Tayyor."
