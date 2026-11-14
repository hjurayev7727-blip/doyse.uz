#!/bin/sh
# Vaqtinchalik (18.10): hamma *.test.mjs ni 8797 portdagi wrangler dev ga qarshi, har biridan oldin reset bilan. Natija: test/_re8797.log
cd "$(dirname "$0")/.."
: > test/_re8797.log
for f in test/teacher.test.mjs test/v10.test.mjs; do
  t=$(basename "$f" .test.mjs)
  sed 's/127\.0\.0\.1:8787/127.0.0.1:8797/g; s/localhost:8787/localhost:8797/g' "$f" > "test/_r_$t.test.mjs"
  sh test/reset.sh
  out=$(WPORT=8797 node "test/_r_$t.test.mjs" 2>&1 | grep -v "^STEP" | grep '✗' | cut -c1-200)
  echo "$t :: $out" | tee -a test/_re8797.log
  rm -f "test/_r_$t.test.mjs"
done
echo DONE | tee -a test/_re8797.log
