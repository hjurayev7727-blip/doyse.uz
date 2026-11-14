#!/bin/sh
# Eski A+ papkasidagi (aplus-yagona, branch yagona-tizim) kodni apps/aplus ga olib keladi — tarixsiz, faqat gitdagi fayllar.
# Monorepo o'zgarishlari (paket nomi, @doyse/api ulanishi, yangi testlar) scripts/sinx-aplus-patch.py da — har sinxronlashda qayta qo'yiladi.
# A+ deployi monorepoga ko'chguncha ishlatiladi. Yurgizish: sh scripts/sinx-aplus.sh [ref]
set -e
cd "$(dirname "$0")/.."
SRC="${APLUS_SRC:-/Users/sultan/CLAUDE AI/AI STARTUPS/APLUS HUQUQ/AKTIV/aplus-yagona}"
REF="${1:-yagona-tizim}"
T=$(mktemp -d "${TMPDIR:-/tmp}/sinxa.XXXXXX"); trap 'rm -rf "$T"' EXIT
git -C "$SRC" archive "$REF" | tar -x -C "$T"
# kalitlar, yig'ilgan fayllar va eski repo xizmat fayllari kirmaydi (lock — ildizdagi package-lock.json)
rm -rf "$T"/.env* "$T/.open-next" "$T/.next" "$T/node_modules" "$T/graphify-out" "$T/tsconfig.tsbuildinfo" \
  "$T/package-lock.json" "$T/.claude" "$T/.github"
KALIT='[0-9]{8,10}:[A-Za-z0-9_-]{35}|sb_secret_[A-Za-z0-9_-]{16,}|sk-ant-[A-Za-z0-9_-]{20,}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
# kalit skaneri (bot tokeni, Supabase secret, Anthropic, JWT, private key): topilsa — to'xtaydi (namunalar `sb_secret_xxxx` kabi faqat x dan iborat bo'lsa o'tadi)
TOP=$(grep -rIhoE "$KALIT" "$T" \
  | grep -vE '^(sb_secret_|sk-ant-[a-z0-9]+-)x+$' || true)
if [ -n "$TOP" ]; then
  echo "❌ Kalitga o'xshash qator topildi — sinxronlash to'xtadi:" >&2
  grep -rIlE "$KALIT" "$T" | sed "s|$T/||" >&2
  exit 1
fi
python3 scripts/sinx-aplus-patch.py "$T" "$PWD"   # avval vaqtinchalik nusxada: yiqilsa apps/aplus buzilmaydi
git -C "$SRC" rev-parse --short "$REF" > "$T/.manba-commit"
mkdir -p apps/aplus
rsync -a --delete --exclude node_modules --exclude .next --exclude .open-next --exclude .turbo --exclude .wrangler \
  --exclude '.env*' --exclude .dev.vars --exclude '*.tsbuildinfo' --exclude next-env.d.ts "$T/" apps/aplus/
echo "✅ apps/aplus ← $(cat apps/aplus/.manba-commit) ($REF)"
