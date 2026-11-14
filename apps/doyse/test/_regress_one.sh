#!/bin/sh
# Bitta to'plamni A/B nusxalarida qayta yurgizish: sh test/_regress_one.sh <test> [marta=2] → test/_one.log
cd "$(dirname "$0")/.." || exit 1
ROOT=$PWD; T=$1; N=${2:-2}; : > test/_one.log
for side in old new; do
  cd "$ROOT/.wrangler/_ab/$side" || exit 1; P=$([ $side = old ] && echo 8897 || echo 8898)
  node_modules/.bin/wrangler dev --local --test-scheduled --var MUTE:0 --port $P --inspector-port $((P + 1000)) > .wrangler/regress.out 2>&1 &
  WP=$!; i=0; until curl -s -o /dev/null "http://127.0.0.1:$P/"; do i=$((i + 1)); [ $i -gt 90 ] && break; sleep 1; done
  sed "s/127\.0\.0\.1:8787/127.0.0.1:$P/g; s/localhost:8787/localhost:$P/g" "test/$T.test.mjs" > "test/_r_$T.test.mjs"
  j=0; while [ $j -lt $N ]; do j=$((j + 1)); sh test/reset.sh
    echo "$side #$j :: $(WPORT=$P node "test/_r_$T.test.mjs" 2>&1 | tail -5 | tr '\n' ' ' | cut -c1-500)" >> "$ROOT/test/_one.log"; done
  rm -f "test/_r_$T.test.mjs"; kill $WP; sleep 2
done
echo DONE >> "$ROOT/test/_one.log"
