#!/bin/sh
# Bir marta: Cloudflare tokenini yashirin so'raydi va saqlaydi.
mkdir -p "$HOME/.config/doyse" && chmod 700 "$HOME/.config/doyse"
printf "Cloudflare API token (yozilganda ko'rinmaydi): "; stty -echo; read -r TOK; stty echo; echo
printf '%s' "$TOK" > "$HOME/.config/doyse/cf_token" && chmod 600 "$HOME/.config/doyse/cf_token"
echo "✅ Saqlandi. Endi DOYSE_DEPLOY.command ni bosing."; read -r _
