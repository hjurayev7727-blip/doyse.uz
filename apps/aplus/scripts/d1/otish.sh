#!/bin/sh
# A+ Supabase → D1 o'tishi (docs/D1-RUNBOOK.md, egasi 25.11 «HOZIR»). Har qadam alohida, tartib bilan:
#   tayyor  — wrangler hisobi, R2 bucket va prod D1 yaratiladi (to'xtash yo'q)
#   r2      — (25.11 dan ishlatilmaydi: faqat yangi fayllar R2 ga, eskisi Supabase'dan o'qiladi)
#   yop     — Supabase faqat o'qishga (TO'XTASH BOSHLANADI: to'lov va javob yozilmaydi)
#   kochir  — eksport (loglarsiz, tarix 30 kunlik faollar), D1 ga import, verify, biznes solishtiruvi
#   qaytar  — Supabase yana yozishga ochiladi (deploy bo'lgan bo'lsa avval: npx wrangler rollback --name aplus)
set -e
cd "$(dirname "$0")/../.."
ENVF="$(cd ../../.. && pwd)/migratsiya/aplus-d1/.otish.env"
BK="$(cd ../../.. && pwd)/migratsiya/aplus-d1/$(date +%F)"
R2O="$(cd ../../.. && pwd)/migratsiya/aplus-d1/r2"
SUPABASE_URL=$(grep '^NEXT_PUBLIC_SUPABASE_URL=' ../../scripts/.env.aplus | cut -d= -f2- | tr -d "\"'")
export SUPABASE_URL
[ -f "$ENVF" ] && { set -a; . "$ENVF"; set +a; }
need() { for v in "$@"; do eval "[ -n \"\${$v}\" ]" || { echo "❌ $v yo'q: nusxalang va sh scripts/d1/kalit.sh $v"; exit 1; }; done; }
pg() { npx tsx scripts/d1/pg.mts "$1"; }
d1() { npx wrangler d1 execute doyse --remote --json --command "$1" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(s)[0].results)))'; }

case "$1" in
tayyor)
  npx wrangler whoami
  npx wrangler r2 bucket create aplus-files 2>&1 | tail -2 || true
  npx wrangler d1 list --json | grep -q '"name": *"aplus"' || npx wrangler d1 create aplus
  echo "== prod D1:"; npx wrangler d1 list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s).find(x=>x.name==="aplus");console.log("APLUS_D1_ID="+d.uuid)})'
  echo "✅ tayyor. Keyingi: kalitlar (kalit.sh PG_URL, SUPABASE_SECRET_KEY, AUTH_SECRET), keyin: sh scripts/d1/otish.sh r2" ;;
r2)
  need SUPABASE_SECRET_KEY
  APLUS_R2_COPY=ha npx tsx scripts/d1/r2-copy.mts --out "$R2O"
  APLUS_R2_COPY=ha npx tsx scripts/d1/r2-copy.mts --out "$R2O" --verify
  echo "✅ fayllar R2 da. Keyingi: sh scripts/d1/otish.sh yop" ;;
yop)
  need PG_URL
  pg "alter database postgres set default_transaction_read_only = on"
  pg "select count(pg_terminate_backend(pid)) from pg_stat_activity where usename = 'authenticator' and pid <> pg_backend_pid()"
  pg "show default_transaction_read_only"
  echo "⏸ $(date +%H:%M) Supabase faqat o'qishda. Keyingi: sh scripts/d1/otish.sh kochir" ;;
kochir)
  need PG_URL
  mkdir -p "$BK"
  # eski fayllar R2 ga ko'chmaydi (egasi 25.11): /api/fayl R2 da yo'qini Supabase Storage'dan o'qiydi
  npx tsx scripts/d1/export.mts --out "$BK/eksport"
  APLUS_D1_REMOTE=ha npx tsx scripts/d1/load.mts import "$BK/eksport" --wrangler remote --config wrangler.jsonc --db aplus
  APLUS_D1_REMOTE=ha npx tsx scripts/d1/load.mts verify "$BK/eksport" --wrangler remote --config wrangler.jsonc --db aplus
  echo "== biznes solishtiruvi (PG | D1)"
  echo "to'lovlar:  $(pg "select count(*)::int c, coalesce(sum(amount_uzs),0)::bigint s from payments where status='paid'" | tr -d ' \n') | $(d1 "SELECT count(*) c, coalesce(sum(amount_uzs),0) s FROM payments WHERE status='paid'")"
  echo "obunalar:   $(pg "select count(*)::int c from subscriptions where ends_at > now()" | tr -d ' \n') | $(d1 "SELECT count(*) c FROM subscriptions WHERE ends_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')")"
  echo "a'zolar:    $(pg "select count(*)::int c from group_members" | tr -d ' \n') | $(d1 "SELECT count(*) c FROM group_members")"
  echo "payme:      $(pg "select state, count(*)::int c from payme_transactions group by 1 order by 1" | tr -d ' \n') | $(d1 "SELECT state, count(*) c FROM payme_transactions GROUP BY 1 ORDER BY 1")"
  echo "triggerlar (18): $(d1 "SELECT count(*) c FROM sqlite_master WHERE type='trigger'")"
  echo "✅ $(date +%H:%M) D1 to'ldi. Raqamlar teng bo'lsa — Claude ga «mos» deng: deploy (DB=d1) qilinadi" ;;
qaytar)
  need PG_URL
  pg "alter database postgres set default_transaction_read_only = off"
  pg "select count(pg_terminate_backend(pid)) from pg_stat_activity where usename = 'authenticator' and pid <> pg_backend_pid()"
  pg "show default_transaction_read_only"
  echo "↩ Supabase yana yozishda. D1 o'chirilmadi; qayta urinishdan oldin: load.mts reset" ;;
*) sed -n 2,8p "$0"; exit 2 ;;
esac
