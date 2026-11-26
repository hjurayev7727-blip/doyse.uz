#!/bin/sh
# D1 o'tish mashqi (D1-RUNBOOK 1–2-qadam): coverage, sintetik eksport, lokal wrangler D1 ga import va tekshiruv, vaqt o'lchanadi.
set -e
cd "$(dirname "$0")/../.."
M="${TMPDIR:-/tmp}/aplus-d1-mashq"; S="${TMPDIR:-/tmp}/aplus-d1-state"
rm -rf "$M" "$S"
echo "== coverage"; npx tsx scripts/d1/coverage.mts
t0=$(date +%s)
echo "== eksport (sintetik 1381)"; npx tsx scripts/d1/export.mts --synthetic 1381 --out "$M"
echo "== import"; npx tsx scripts/d1/load.mts import "$M" --wrangler local --persist-to "$S"
echo "== verify"; npx tsx scripts/d1/load.mts verify "$M" --wrangler local --persist-to "$S"
echo "✅ MASHQ O'TDI: $(( $(date +%s) - t0 )) s"
