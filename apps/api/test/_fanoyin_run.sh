#!/bin/sh
# Lokal regressiya (worker preview: 8807); testlar 8787 ni kutadi — vaqtinchalik nusxa portni almashtiradi
cd "$(dirname "$0")/.."
export WPORT=8807 PATH="$PWD/node_modules/.bin:$PATH"
: > test/_fanoyin_out.txt
for t in ${@:-games arena}; do
  sed 's#127\.0\.0\.1:8787#127.0.0.1:8807#g; s#localhost:8787#localhost:8807#g; s#8797#8807#g' test/$t.test.mjs > test/_tmp_$t.test.mjs
  sh test/reset.sh; echo "== $t" >> test/_fanoyin_out.txt
  node test/_tmp_$t.test.mjs 2>&1 | grep -v "trust settings" | tail -8 >> test/_fanoyin_out.txt
  rm -f test/_tmp_$t.test.mjs
done
echo DONE >> test/_fanoyin_out.txt
