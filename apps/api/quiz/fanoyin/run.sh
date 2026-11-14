#!/bin/bash
# bash quiz/fanoyin/run.sh <fan> <tNN…> — har mavzu: gen → ver (syujet davomi uchun ketma-ket), tayyorini o'tkazib yuboradi, xatoda 1 marta qayta
cd "$(dirname "$0")/../.." || exit 1
f=$1; shift
export NODE_USE_ENV_PROXY=1
for t in "$@"; do
  for k in gen ver; do
    [ -f "quiz/fanoyin/$k${V}/${f}_$t.json" ] && continue
    node quiz/fanoyin/gen.mjs $k $f $t 2>&1 | grep -v "trust settings" | grep -E "end_turn|Error|max_tokens" || true
    [ -f "quiz/fanoyin/$k${V}/${f}_$t.json" ] || node quiz/fanoyin/gen.mjs $k $f $t 2>&1 | grep -v "trust settings" | grep -E "end_turn|Error|max_tokens"
    [ -f "quiz/fanoyin/$k${V}/${f}_$t.json" ] || { echo "TO'XTADI $f $t $k"; exit 1; }
  done
  echo "TAYYOR $f $t"
done
