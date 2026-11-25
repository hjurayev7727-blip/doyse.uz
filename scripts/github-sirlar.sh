#!/bin/sh
# Bir martalik: avtomatik deploy (.github/workflows/deploy.yml) uchun GitHub secrets ni lokal fayllardan qo'yadi.
#   sh scripts/github-sirlar.sh
# Qiymatlar ekranga chiqmaydi: Cloudflare tokeni ~/.config/doyse/cf_token dan, Access qiymatlari scripts/sinov.env dan.
# Token yangilansa — shu skriptni qayta yurgizing.
set -e
cd "$(dirname "$0")/.."
gh auth status > /dev/null 2>&1 || gh auth login -h github.com -w
T="$HOME/.config/doyse/cf_token"
[ -f "$T" ] || { echo "❌ $T yo'q — Cloudflare tokenini avval: sh scripts/cf-token-qosh.sh"; exit 1; }
tr -d ' \r\n' < "$T" | gh secret set CLOUDFLARE_API_TOKEN
echo "✅ CLOUDFLARE_API_TOKEN"
# admin va A+ deploy uchun butun fayllar (gitda yo'q): CI ularni qayta yozadi
for f in sinov.env:SINOV_ENV .env.aplus:ENV_APLUS; do
  if [ -f "scripts/${f%%:*}" ]; then gh secret set "${f#*:}" < "scripts/${f%%:*}"; echo "✅ ${f#*:}"; else echo "— scripts/${f%%:*} yo'q (admin/A+ avtomatik chiqmaydi)"; fi
done
if [ -f scripts/sinov.env ]; then
  . scripts/sinov.env
  for k in ACCESS_TEAM_DOMAIN PROD_ACCESS_AUD PROD_ADMIN_EMAILS; do
    eval v=\"\$$k\"
    if [ -n "$v" ]; then printf '%s' "$v" | gh secret set "$k"; echo "✅ $k"; else echo "— $k bo'sh (admin paneli yopiq chiqadi)"; fi
  done
fi
echo "Tayyor. Endi har «git push origin main» — avtomatik prod: https://github.com/$(gh repo view --json nameWithOwner -q .nameWithOwner)/actions"
