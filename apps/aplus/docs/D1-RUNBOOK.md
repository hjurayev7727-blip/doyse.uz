# A+ → D1: o'tish kechasi runbook (reliz sessiyasi uchun)

Bu fayl faqat buyruqlar va ularning tartibi. Nima uchun aynan shunday qilinishi [D1-KOCHIRISH.md](D1-KOCHIRISH.md) da tushuntirilgan.
Har bir qadam faqat egasining «ha» si bilan bajariladi. Prod bazaga yozish, deploy va prod eksport ham faqat shu sessiyada bo'ladi.

## Oyna

- **Tavsiya: shanba→yakshanba, 12→13.12.2026 kechasi, 02:00–05:00 (Toshkent)**, ya'ni 12.12 21:00–24:00 UTC. Zaxira kun: 13→14.12.
- Nega aynan shu oyna:
  - A+ cronlari (UTC): 01:00 kurs (Toshkentda 06:00, GIPER vazifasi), 03:00, 07:00, 08:00, 15:00, 15:30, 16:45. Toshkent vaqti bilan 22:00 dan 06:00 gacha birorta ham cron yo'q.
  - Test kunlarida muddat 23:59 da tugaydi, oyna esa undan keyin boshlanadi.
  - GIPER 25.11–22.12 davom etadi; 12–13.12 uning o'rtasi (egasining «8–12.12» taxmini).
- **Shart:** `npx tsx scripts/d1/coverage.mts` 0 kod bilan chiqishi (25.11 dan beri chiqadi), «Mashq» qismi sinov D1 da o'tishi va Google bo'yicha qaror qabul qilingan bo'lishi kerak. Shart bajarilmasa, sana suriladi.
- **Kutilayotgan to'xtash:** taxminan 02:10–03:45, ya'ni 1,5 soat. Bu vaqtda sayt va bot ma'lumotni o'qiydi, lekin yozish (to'lov, test javobi) xato beradi. Payme xato olganda keyinroq qayta urinadi. Aniq vaqt sinov D1 dagi mashqda o'lchanadi (176 MB).

## Oldindan (T−7 … T−1)

```bash
cd "/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/doyse.uz/apps/aplus"
```

1. **Darvoza va testlar**
   ```bash
   npx tsx scripts/d1/coverage.mts
   ```
   ```bash
   npm test
   ```
2. **Mashq: haqiqiy wrangler D1 da.** Sandboxda bu qadam bajarilmagan, chunki port ochish taqiqlangan. Sintetik ma'lumot ishlatiladi.
   ```bash
   npx tsx scripts/d1/export.mts --synthetic 1381 --out "$TMPDIR/aplus-d1-mashq"
   ```
   ```bash
   npx tsx scripts/d1/load.mts import "$TMPDIR/aplus-d1-mashq" --wrangler local --persist-to "$TMPDIR/aplus-d1-state"
   ```
   ```bash
   npx tsx scripts/d1/load.mts verify "$TMPDIR/aplus-d1-mashq" --wrangler local --persist-to "$TMPDIR/aplus-d1-state"
   ```
3. **Sinov D1 (remote, ma'lumot sintetik):** `wrangler d1 create aplus-sinov` → `aplus-sinov` worker'iga `APLUS_DB`, `APLUS_FILES` (alohida sinov R2 bucket) binding'lari, `DB=d1` va o'z `AUTH_SECRET` i qo'shiladi → import va verify (`--db aplus-sinov --wrangler remote`, `APLUS_D1_REMOTE=ha`) → sinov manzilida har rol (talaba, ustoz, admin), bot va Payme bosib ko'riladi. **Import vaqti shu yerda o'lchanadi.**
4. **Fayllar R2 ga** (683 MB) bazadan oldin ko'chiriladi (egasi «ha» desa; cheklarda shaxsiy ma'lumot bor):
   ```bash
   npx wrangler r2 bucket create aplus-files
   ```
   ```bash
   APLUS_R2_COPY=ha npx tsx scripts/d1/r2-copy.mts --out "/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/migratsiya/aplus-d1/r2"
   ```
   ```bash
   APLUS_R2_COPY=ha npx tsx scripts/d1/r2-copy.mts --out "/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/migratsiya/aplus-d1/r2" --verify
   ```
   `SUPABASE_URL` va `SUPABASE_SECRET_KEY` terminalda beriladi va faylga yozilmaydi. Skript qayta ishga tushirilsa davom etadi, o'tish kechasi faqat yangi fayllarni oladi.
5. **Bog'lanmay qolgan foydalanuvchilar ro'yxati** egasiga ko'rsatiladi (faqat soni va id; telefon yoki email chatga chiqarilmaydi):
   ```sql
   select count(*) from public.profiles p left join auth.users u on u.id = p.id
   where p.telegram_id is null and (u.email is null or u.email like '%@telegram.local');
   ```
6. **Prod D1 yaratish** (egasi «ha» desa):
   ```bash
   npx wrangler d1 create aplus
   ```
   Chiqqan `database_id` reliz branchidagi `wrangler.jsonc` ga yoziladi:
   - `"d1_databases": [{ "binding": "APLUS_DB", "database_name": "aplus", "database_id": "<id>" }]`
   - `"r2_buckets": [{ "binding": "APLUS_FILES", "bucket_name": "aplus-files" }]`
   - `"vars": { "DB": "d1" }`

   Bu o'zgarish **faqat o'tish kechasi** deploy qilinadi.

   Sessiya va fayl havolalari kaliti (32+ belgi, tasodifiy, egasining terminalida yaratiladi, chatga chiqmaydi):
   ```bash
   openssl rand -base64 48 | npx wrangler secret put AUTH_SECRET --name aplus
   npx wrangler secret put GOOGLE_CLIENT_ID --name aplus      # Supabase'dagi Google mijozi bilan bir xil
   npx wrangler secret put GOOGLE_CLIENT_SECRET --name aplus  # va Google konsolida redirect URI: https://huquq.doyse.uz/auth/callback
   ```
7. **Google bilan kirish (egasi 25.11: qoladi).** Google Cloud konsolida shu OAuth mijozining «Authorized redirect URIs» ro'yxatiga `https://huquq.doyse.uz/auth/callback` qo'shiladi; 6-banddagi `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` secret'lari qo'yiladi. Sinov D1 da Google bilan bir marta kirib ko'riladi.
8. Guruhlar va kanalga bir kun oldin xabar: «13.12 kechasi 02:00–04:00 texnik ishlar».

## O'tish kechasi

O'zgaruvchilar egasining terminalida beriladi. Kalitlar chatga ham, faylga ham yozilmaydi:

```bash
export PG_URL='…supabase direct connection (5432)…'
```
```bash
export BK="/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/migratsiya/aplus-d1/$(date +%F)"
```
```bash
mkdir -p "$BK"
```

**02:00 — 1. Zaxira** (to'liq, Supabase dagi kunlik zaxiradan tashqari):
```bash
pg_dump "$PG_URL" -Fc --no-owner -f "$BK/aplushuquq.dump"
```
```bash
pg_restore -l "$BK/aplushuquq.dump" | wc -l
```

**02:10 — 2. Supabase'ni yozishdan yopish:**
```sql
alter database postgres set default_transaction_read_only = on;
select pg_terminate_backend(pid) from pg_stat_activity where usename = 'authenticator' and pid <> pg_backend_pid();
```
Tekshiruv: Supabase'ga yangi ulanishda `show default_transaction_read_only;` → `on`. A+ da test javobini yuborib ko'riladi: xato chiqishi kerak.

**02:12 — 2a. Oxirgi fayllar R2 ga** (faqat yangilari; Supabase Storage o'qish uchun ochiq qoladi):
```bash
APLUS_R2_COPY=ha npx tsx scripts/d1/r2-copy.mts --out "/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/migratsiya/aplus-d1/r2"
```

**02:15 — 3. Eksport** (bitta read-only snapshot, papka repodan tashqarida):
```bash
npx tsx scripts/d1/export.mts --out "$BK/eksport"
```

**02:25 — 4. Import va tekshiruv:**
```bash
APLUS_D1_REMOTE=ha npx tsx scripts/d1/load.mts import "$BK/eksport" --wrangler remote --config wrangler.jsonc --db aplus
```
```bash
APLUS_D1_REMOTE=ha npx tsx scripts/d1/load.mts verify "$BK/eksport" --wrangler remote --config wrangler.jsonc --db aplus
```
`verify` har jadval bo'yicha qator soni va checksum'ni manifest bilan solishtiradi. FK sikli `85_fk_fixups.sql` da tiklanadi, triggerlar oxirida qo'llanadi (`90_triggers.sql`). Natija «hammasi mos» bo'lmasa, jarayon to'xtatiladi va «Qaytarish A» bajariladi.

**02:50 — 5. Biznes tekshiruvi.** Bir xil savol ikki tomonda beriladi va javoblar teng bo'lishi kerak:

| Savol | Supabase (`psql "$PG_URL"`) | D1 (`npx wrangler d1 execute aplus --remote --command`) |
|---|---|---|
| To'langan summa | `select count(*), sum(amount_uzs) from payments where status='paid'` | `SELECT count(*), sum(amount_uzs) FROM payments WHERE status='paid'` |
| Faol obunalar | `select count(*) from subscriptions where ends_at > now()` | `SELECT count(*) FROM subscriptions WHERE ends_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')` |
| Guruh a'zolari | `select group_id, count(*) from group_members group by 1 order by 1` | `SELECT group_id, count(*) FROM group_members GROUP BY 1 ORDER BY 1` |
| Ochiq Payme | `select state, count(*) from payme_transactions group by 1` | `SELECT state, count(*) FROM payme_transactions GROUP BY 1` |
| Triggerlar | — | `SELECT count(*) FROM sqlite_master WHERE type='trigger'` → 18 |

**03:00 — 6. Deploy** `DB=d1`, `APLUS_DB` va `APLUS_FILES` binding'lari va `AUTH_SECRET` bilan. Bu reliz sessiyasining odatiy prod deploy yo'li (`scripts/deploy-aplus.sh`), 6-oldindan qadamdagi `wrangler.jsonc` bilan.

**03:15 — 7. Jonli tekshiruv:**
- Mini App (A+ bot → «Milliy sertifikat») ochiladi va bugungi qadam ko'rinadi. Eski sessiyalar bekor bo'lgan, Mini App avtomatik kiradi.
- Sayt: «Telegram orqali kirish» ishlaydi, `/app` ochiladi. Chiqish ham ishlaydi.
- Ustoz: material PDF havolasi ochiladi (`/api/fayl`, R2). Admin: chek rasmi ochiladi.
- Bot: `/start`, menyu tugmasi.
- Payme: yangi buyurtmada faqat `CheckPerformTransaction` (pul yechilmaydi):
  ```bash
  curl -s https://huquq.doyse.uz/api/pay/payme -H "x-payme-forward: $PAYME_FORWARD_SECRET" -H 'content-type: application/json' -d '{"id":1,"method":"CheckPerformTransaction","params":{"amount":1,"account":{"order_id":"AXXXXXXXXX"}}}'
  ```
  Kutilgan javob: `-31050 Order not found`. Bu javob D1 ishlayotganini ko'rsatadi.
- Admin: to'lovlar ro'yxati, guruh a'zolari.
- `npx wrangler tail aplus`: `D1:` yoki `ko'chirilmagan` degan xato chiqmasligi kerak.

**03:45 — 8. Qaror (ha/yo'q).** «Ha» bo'lsa trafik ochiq qoladi. «Yo'q» bo'lsa «Qaytarish A» bajariladi.

**06:00 — 9. GIPER vazifasi** (`/api/cron/kurs`, 01:00 UTC) loglarda kuzatiladi. 08:00 eslatmasi ham kuzatiladi.

## Qaytarish

**A — trafik ochilmasdan oldin (ma'lumot yo'qolmaydi):**
```bash
npx wrangler rollback --name aplus
```
```sql
alter database postgres set default_transaction_read_only = off;
select pg_terminate_backend(pid) from pg_stat_activity where usename = 'authenticator' and pid <> pg_backend_pid();
```
Taxminan 5 daqiqa davom etadi. D1 bazasi o'chirilmaydi. Keyingi urinishdan oldin jadvallar tozalanadi (import bo'sh bo'lmagan bazaga yozmaydi):
```bash
APLUS_D1_REMOTE=ha npx tsx scripts/d1/load.mts reset "$BK/eksport" --wrangler remote --config wrangler.jsonc --db aplus
```

**B — trafik ochilgandan keyin:** avval «A» bajariladi. Keyin o'tish vaqtidan beri D1 ga yozilgan pul yozuvlari Supabase'ga qo'lda qo'shiladi:
```bash
npx wrangler d1 execute aplus --remote --json --command "SELECT * FROM payments WHERE created_at > '<o''tish vaqti ISO>'" > "$BK/qaytarish-payments.json"
```
`payme_orders`, `payme_transactions`, `group_requests`, `subscriptions` (id > eksportdagi maksimal id) va `group_members` (`paid_until` o'zgargan) uchun ham shu buyruq bajariladi. Har bir yozuv Supabase'ga ko'rib chiqilgandan keyin kiritiladi. Payme tranzaksiyalarining holati Payme kabineti bilan solishtiriladi.

## Keyin

- Supabase **1 hafta** faqat o'qish uchun qoladi (`default_transaction_read_only = on`), keyin egasi loyihani pauza qiladi yoki o'chiradi.
- `$BK` papkasida shaxsiy ma'lumot bor. U repodan tashqarida turadi va 1 oydan keyin egasining tasdig'i bilan o'chiriladi.
- A+ talaba interfeysi yopiladi (TELEFON-BITTA-ILOVA, 6-qadam).
