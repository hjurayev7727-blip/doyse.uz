#!/bin/sh
# Eski DOYSE repodagi (main) kodni apps/doyse ga qayta olib keladi va monorepo o'zgarishlarini ustiga qo'yadi.
# Deploy monorepoga ko'chguncha ishlatiladi; ko'chgandan keyin — kerak emas. Yurgizish: sh scripts/sinx-doyse.sh [ref]
set -e
cd "$(dirname "$0")/.."
SRC="${DOYSE_SRC:-/Users/sultan/CLAUDE AI/AI STARTUPS/DOYSE/AKTIV/_doyse_prod19}"
REF="${1:-main}"
T=$(mktemp -d "${TMPDIR:-/tmp}/sinx.XXXXXX"); trap 'rm -rf "$T"' EXIT
git -C "$SRC" archive "$REF" | tar -x -C "$T"
rm -f "$T/node_modules" "$T/.DS_Store" "$T/package-lock.json"
python3 scripts/sinx-patch.py "$T" "$PWD"   # avval vaqtinchalik nusxada: yiqilsa apps/doyse buzilmaydi
git -C "$SRC" rev-parse --short "$REF" > "$T/.manba-commit"
# yig'ilgan fayllar va lokal holat saqlanadi (build qayta yasaydi)
rsync -a --delete --exclude .turbo --exclude .wrangler --exclude .dev.vars --exclude node_modules --exclude .claude \
  --exclude site/platforma.js --exclude site/platforma.css --exclude site/platforma.js.map --exclude site/index.html \
  --exclude site/doysecha.js --exclude site/oyin3core.js --exclude site/oyin3.css --exclude site/fan \
  "$T/" apps/doyse/
echo "✅ apps/doyse ← $(cat apps/doyse/.manba-commit) ($REF)"
