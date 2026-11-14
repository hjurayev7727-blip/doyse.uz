#!/bin/sh
# Skrinshot uchun dist nusxasi: docs/_shot/ = dist + mock.js (prod dist ga mock KIRMAYDI). Keyin chrome-devtools: file://…/docs/_shot/index.html, 375x812.
cd "$(dirname "$0")/.." && node build.mjs >/dev/null && rm -rf docs/_shot && cp -R dist docs/_shot && cp docs/mock.js docs/_shot/_mock.js &&
sed -i '' 's#<head>#<head><script src="_mock.js"></script>#' docs/_shot/index.html && echo "docs/_shot tayyor"
