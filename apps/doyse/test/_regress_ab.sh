#!/bin/sh
# A/B regressiya: joriy ishchi papka va 8b1ca61 (11.11 tahlilidan oldin) — har biri O'Z nusxa papkasida (.wrangler/_ab/old, new),
# o'z lokal bazasi va MUTE:0 sozlamali Worker bilan. Testlardagi reset va `wrangler d1 --local` ham shu nusxa ichida qoladi — preview bazasiga tegmaydi.
# Ilova terminalida: sh test/_regress_ab.sh → test/_ab_old.log, test/_ab_new.log
cd "$(dirname "$0")/.." || exit 1
ROOT=$PWD; NM=$(cd node_modules && pwd -P); AB=$ROOT/.wrangler/_ab
rm -rf "$AB" "$ROOT/.wrangler/_base84"; mkdir -p "$AB/old" "$AB/new"
git archive 8b1ca61 | tar -x -C "$AB/old"
git ls-files -z | grep -zv '^node_modules$' | xargs -0 tar -cf - 2>/dev/null | tar -x -C "$AB/new"
run() {   # $1 papka, $2 port, $3 log
  cd "$1" || return
  rm -f node_modules; ln -s "$NM" node_modules; cp "$ROOT/.dev.vars" .dev.vars 2>/dev/null
  mkdir -p .wrangler; cp -R "$ROOT/.wrangler/state" .wrangler/state
  node_modules/.bin/wrangler dev --local --test-scheduled --var MUTE:0 --port "$2" --inspector-port $(($2 + 1000)) > .wrangler/regress.out 2>&1 &
  WP=$!; i=0
  until curl -s -o /dev/null "http://127.0.0.1:$2/"; do i=$((i + 1)); [ $i -gt 90 ] && { echo "worker ko'tarilmadi" > "$3"; kill $WP; cd "$ROOT"; return; }; sleep 1; done
  : > "$3"
  for f in test/*.test.mjs; do
    t=$(basename "$f" .test.mjs); [ "$t" = sinf ] && continue
    sed "s/127\.0\.0\.1:8787/127.0.0.1:$2/g; s/localhost:8787/localhost:$2/g; s/127\.0\.0\.1:8797/127.0.0.1:$2/g" "$f" > "test/_r_$t.test.mjs"
    sh test/reset.sh
    out=$(WPORT=$2 node "test/_r_$t.test.mjs" 2>&1 | grep -v "^STEP" | tail -5 | tr '\n' ' ' | cut -c1-700)
    echo "$t :: $out" >> "$3"; rm -f "test/_r_$t.test.mjs"
  done
  kill $WP; cd "$ROOT"
}
run "$AB/old" 8897 "$ROOT/test/_ab_old.log"
run "$AB/new" 8898 "$ROOT/test/_ab_new.log"
echo DONE >> "$ROOT/test/_ab_new.log"
