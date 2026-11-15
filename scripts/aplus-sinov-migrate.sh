#!/bin/sh
# A+ SINOV bazasiga (Supabase loyihasi aplus-sinov) migratsiyalar + seed.
#   sh scripts/aplus-sinov-migrate.sh
# Baza paroli buferdan (pbpaste) o'qiladi — ekranga chiqmaydi, faylga yozilmaydi.
# Loyiha ref kodda qat'iy: bu skript prod bazaga (aplushuquq) hech qachon ulanmaydi.
set -e
REF=rbtpkpkaeoizawopmxey
cd "$(dirname "$0")/../apps/aplus"
PW=$(pbpaste | tr -d '\r\n')
[ -n "$PW" ] || { echo "❌ Bufer bo'sh. Supabase panelida parolni «Copy» qiling, keyin qayta yurgizing."; exit 1; }
case "$PW" in *" "*|http*|postgres*) echo "❌ Buferda parol emas, boshqa narsa turibdi. Faqat parolning o'zini nusxalang."; exit 1 ;; esac
ENC=$(PW="$PW" node -e 'process.stdout.write(encodeURIComponent(process.env.PW))')
# Session pooler manzili loyihaga qarab aws-1 yoki aws-0; to'g'ridan-to'g'ri manzil faqat IPv6
for U in "postgres.$REF:$ENC@aws-1-eu-central-1.pooler.supabase.com:5432" \
         "postgres.$REF:$ENC@aws-0-eu-central-1.pooler.supabase.com:5432" \
         "postgres:$ENC@db.$REF.supabase.co:5432"; do
  H=${U##*@}
  echo "→ $H"
  if DATABASE_URL="postgresql://$U/postgres" ../../node_modules/.bin/tsx scripts/migrate.ts --seed; then
    echo "✅ A+ sinov bazasi tayyor ($REF)."; exit 0
  fi
done
echo "❌ Uch manzilning hech biri bilan ulanib bo'lmadi (parol noto'g'ri yoki baza hali tayyor emas)."; exit 1
