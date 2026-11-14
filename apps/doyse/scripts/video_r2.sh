#!/bin/sh
# To'liq video ma'ruzalarni R2 ga yuklash (src/video.mjs, binding VID → bucket doyse-video). Ilova terminalida, _doyse_studicata ichida:
#   sh scripts/video_r2.sh
# Fayl: site/video/<k>.mp4 (gitda yo'q — lokal siqilgan nusxa). Bepul 3 daqiqa — site/video/<k>-boshi.mp4 (Pages).
set -e
cd "$(dirname "$0")/.."
T="$HOME/.config/doyse/cf_token"; [ -f "$T" ] && export CLOUDFLARE_API_TOKEN="$(tr -d ' \r\n' < "$T")"
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PATH"
O=$(wrangler r2 bucket create doyse-video 2>&1 || true); echo "$O" | tail -3
echo "$O" | grep -qiE "created|already exists" || { echo "❌ Bucket yaratilmadi (R2 yoqilganini tekshiring) — to'xtatildi."; exit 1; }
for f in site/video/*.mp4; do
  case "$f" in *-boshi.mp4) continue ;; esac
  k=$(basename "$f"); echo "→ $k"; wrangler r2 object put "doyse-video/$k" --file "$f" --content-type video/mp4 --remote
done
echo "✅ R2 tayyor"
