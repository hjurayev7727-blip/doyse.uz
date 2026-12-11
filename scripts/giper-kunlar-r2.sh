#!/bin/sh
# GIPER kun fayllarini R2 ga yuklaydi (giper-kunlar-r2.py chiqishi). kun.json oxirida: u bo'lmaguncha bot shu kunni yubormaydi.
#   sh scripts/giper-kunlar-r2.sh <chiqish papkasi>
set -e
S="$(cd "$1" && pwd -P)"
cd "$(dirname "$0")/../apps/aplus"
export PATH="$HOME/.local/node/bin:$PWD/../../node_modules/.bin:$PATH"
T="$HOME/.config/doyse/cf_token"
if [ -f "$T" ]; then export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"; fi
qoy() { wrangler r2 object put "aplus-files/giper/$1" --file "$S/$1" --content-type "$2" --remote > /dev/null && echo "✅ $1"; }
for d in "$S"/[0-9][0-9]; do
  n=$(basename "$d")
  for f in "$d"/*.pdf; do qoy "$n/$(basename "$f")" application/pdf; done
  qoy "$n/kun.json" application/json
done
echo "Tayyor."
