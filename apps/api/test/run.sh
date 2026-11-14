#!/bin/sh
# Test to'plamlarini boshqa portdagi wrangler dev ga qarshi yuritish: PORT=8797 sh test/run.sh tg fan api ...
cd "$(dirname "$0")/.." && P=${PORT:-8787}
for t in "$@"; do
  sed "s/127.0.0.1:8787/127.0.0.1:$P/g; s/localhost:8787/localhost:$P/g" test/$t.test.mjs > test/_p_$t.test.mjs
  sh test/reset.sh; printf '== %s: ' "$t"; node test/_p_$t.test.mjs 2>&1 | tail -6; rm -f test/_p_$t.test.mjs
done
