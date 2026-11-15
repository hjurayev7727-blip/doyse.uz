# Manba qilib o'qiladi (. scripts/access-prod.sh): prod admin paneli uchun Cloudflare Access qiymatlari — docs/ADMIN-SINOV.md (f).
# scripts/sinov.env (gitda yo'q) da ACCESS_TEAM_DOMAIN, PROD_ACCESS_AUD, PROD_ADMIN_EMAILS to'g'ri bo'lsa ACC=1, aks holda ACC bo'sh.
# ACC bo'sh bo'lsa prod Worker Access qiymatlarisiz chiqadi: admin gateway hammaga «auth» qaytaradi (yopiq) — sayt va bot ishlayveradi.
ACC=""
if [ -f "$ROOT/scripts/sinov.env" ]; then . "$ROOT/scripts/sinov.env"; fi
if printf '%s' "$ACCESS_TEAM_DOMAIN" | grep -Eqx '[a-z0-9-]+\.cloudflareaccess\.com' \
  && printf '%s' "$PROD_ACCESS_AUD" | grep -Eqx '[0-9a-f]{32,128}' \
  && printf '%s' "$PROD_ADMIN_EMAILS" | grep -Eqx '[^[:space:]=,]+@[^[:space:]=,]+=[0-9]+(,[^[:space:]=,]+@[^[:space:]=,]+=[0-9]+)*'; then
  ACC=1
fi
