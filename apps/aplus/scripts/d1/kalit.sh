#!/bin/sh
# Maxfiy qiymat clipboard'dan (chatga ham, ekranga ham chiqmaydi). Foydalanish: avval qiymatni nusxalang, keyin:
#   sh scripts/d1/kalit.sh PG_URL | SUPABASE_SECRET_KEY        → migratsiya/aplus-d1/.otish.env (600)
#   sh scripts/d1/kalit.sh GOOGLE_CLIENT_ID | GOOGLE_CLIENT_SECRET → wrangler secret (aplus)
#   sh scripts/d1/kalit.sh AUTH_SECRET                           → o'zi yaratadi (clipboard kerak emas)
set -e
cd "$(dirname "$0")/../.."
N="$1"; ENVF="$(cd ../../.. && pwd)/migratsiya/aplus-d1/.otish.env"
case "$N" in
  AUTH_SECRET) openssl rand -base64 48 | tr -d '\n' | npx wrangler secret put AUTH_SECRET --name aplus; exit ;;
  PG_URL|PG_PAROL|SUPABASE_SECRET_KEY|GOOGLE_CLIENT_ID|GOOGLE_CLIENT_SECRET) ;;
  *) echo "foydalanish: sh scripts/d1/kalit.sh PG_URL|PG_PAROL|SUPABASE_SECRET_KEY|GOOGLE_CLIENT_ID|GOOGLE_CLIENT_SECRET|AUTH_SECRET"; exit 2 ;;
esac
V="$(pbpaste | tr -d '\r\n')"
[ ${#V} -ge 10 ] || { echo "❌ clipboard bo'sh yoki juda qisqa — qiymatni nusxalang"; exit 1; }
# 2 qadam: URI ni [YOUR-PASSWORD] bilan nusxalasangiz shablon saqlanadi, keyin parolni nusxalab PG_PAROL
TPL="$ENVF.shablon"
case "$N:$V" in PG_URL:*"[YOUR-PASSWORD]"*|PG_URL:*"[YOUR-DATABASE-PASSWORD]"*)
  mkdir -p "$(dirname "$ENVF")"; printf '%s\n' "$V" | sed 's/YOUR-DATABASE-PASSWORD/YOUR-PASSWORD/' > "$TPL"
  echo "✅ URI shabloni saqlandi. Endi baza parolini nusxalang va: sh scripts/d1/kalit.sh PG_PAROL"; exit 0 ;; esac
if [ "$N" = PG_PAROL ]; then
  [ -s "$TPL" ] || { echo "❌ avval URI ni ([YOUR-PASSWORD] bilan) nusxalab: sh scripts/d1/kalit.sh PG_URL"; exit 1; }
  V="$(P="$V" T="$(cat "$TPL")" python3 -c 'import os,urllib.parse as u;print(os.environ["T"].replace("[YOUR-PASSWORD]",u.quote(os.environ["P"],safe="")))')"
  N=PG_URL; rm -f "$TPL"
fi
case "$N:$V" in PG_URL:postgres://*|PG_URL:postgresql://*|[!P]*|P[!G]*) ;; *) echo "❌ clipboard'da postgres URI emas — Supabase → Connect → Direct connection URI ni nusxalang"; exit 1 ;; esac
case "$V" in *"'"*) echo "❌ qiymatda ' belgisi bor — bu kalit emas"; exit 1 ;; esac
case "$N" in
  PG_URL|SUPABASE_SECRET_KEY)
    mkdir -p "$(dirname "$ENVF")"; touch "$ENVF"; chmod 600 "$ENVF"
    grep -v "^$N=" "$ENVF" > "$ENVF.t" || true; printf "%s='%s'\n" "$N" "$V" >> "$ENVF.t"; mv "$ENVF.t" "$ENVF"; chmod 600 "$ENVF"
    echo "✅ $N yozildi ($ENVF, ${#V} belgi)" ;;
  *) printf '%s' "$V" | npx wrangler secret put "$N" --name aplus ;;
esac
printf '' | pbcopy
echo "clipboard tozalandi"
