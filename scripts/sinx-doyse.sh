#!/bin/sh
# Eski DOYSE repodagi (main) kodni olib keladi va monorepo tuzilmasiga taqsimlaydi:
#   apps/api (server), apps/web (sayt), packages/ui/tokens.css (ranglar).
# Deploy monorepoga ko'chguncha ishlatiladi; ko'chgandan keyin — kerak emas. Yurgizish: sh scripts/sinx-doyse.sh [ref]
set -e
cd "$(dirname "$0")/.."
# 14.11: eski repo deployi yopildi, yangi ish shu repoda (apps/web, apps/api). Bu skript ularni eski repo nusxasi bilan
# USTIDAN YOZADI — yangi o'zgarishlar yo'qoladi. Faqat eski repoda qolgan ishni olib kelish kerak bo'lsa va farqni ko'rib chiqib:
[ "$SINX_MAJBURIY" = 1 ] || { echo "❌ Yopilgan: eski repo endi manba emas. Majburan (yangi o'zgarishlar ustidan yoziladi!): SINX_MAJBURIY=1 sh scripts/sinx-doyse.sh"; exit 1; }
SRC="${DOYSE_SRC:-/Users/sultan/CLAUDE AI/AI STARTUPS/DOYSE/AKTIV/_doyse_prod19}"
REF="${1:-main}"
T=$(mktemp -d "${TMPDIR:-/tmp}/sinx.XXXXXX"); trap 'rm -rf "$T"' EXIT
git -C "$SRC" archive "$REF" | tar -x -C "$T"
rm -f "$T/node_modules" "$T/.DS_Store" "$T/package-lock.json"
python3 scripts/sinx-patch.py "$T" "$PWD"   # avval vaqtinchalik nusxada: yiqilsa apps/ buzilmaydi
git -C "$SRC" rev-parse --short "$REF" > "$T/_api/.manba-commit"
mkdir -p apps/api apps/web packages/ui
rsync -a --delete --exclude .turbo --exclude .wrangler --exclude .wrangler.sinov.toml --exclude .dev.vars --exclude node_modules --exclude .claude "$T/_api/" apps/api/
# yig'ilgan fayllar saqlanadi (build qayta yasaydi)
rsync -a --delete --exclude .turbo --exclude node_modules --exclude .claude \
  --exclude site/platforma.js --exclude site/platforma.css --exclude site/platforma.js.map --exclude site/index.html \
  --exclude site/doysecha.js --exclude site/oyin3core.js --exclude site/oyin3.css --exclude site/fan \
  "$T/_web/" apps/web/
cp "$T/_tokens.css" packages/ui/tokens.css
echo "✅ apps/api, apps/web ← $(cat apps/api/.manba-commit) ($REF)"
