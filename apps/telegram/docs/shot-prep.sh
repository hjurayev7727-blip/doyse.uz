#!/bin/sh
# Skrinshot uchun dist nusxasi: docs/_shot/ = dist + mock.js + xona-sim.js (faqat ?sim=1 da ishlaydi; prod dist ga KIRMAYDI). Keyin chrome-devtools: file://…/docs/_shot/index.html, 375x812.
cd "$(dirname "$0")/.." && node build.mjs >/dev/null && rm -rf docs/_shot && cp -R dist docs/_shot && cp docs/mock.js docs/_shot/_mock.js && cp docs/xona-sim.js docs/_shot/_sim.js && cp docs/ug-play.html docs/_shot/ && cp docs/bosib-test.js docs/_shot/_bosib.js &&
sed -i '' 's#<head>#<head><script src="_mock.js"></script><script src="_sim.js"></script>#' docs/_shot/index.html && echo "docs/_shot tayyor"
