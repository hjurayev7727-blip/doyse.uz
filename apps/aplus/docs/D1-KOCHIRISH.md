# A+ bazasini Supabase'dan D1 ga ko'chirish (TEX-0004, 4-bosqich)

25.11.2026. Branch `claude/aplus-d1-790a17`. Prodga hech narsa yozilmagan va deploy qilinmagan. Prod bazadan ma'lumot o'qilmagan: sxema migratsiya fayllaridan olingan, mashq sintetik ma'lumotda o'tkazilgan.

O'tish kechasi bajariladigan buyruqlar alohida faylda: [D1-RUNBOOK.md](D1-RUNBOOK.md).

## Qisqacha holat

| Qism | Holat |
|---|---|
| Sxema: 85 jadval, 133 indeks, 103 CHECK | ✅ D1 DDL avtomatik yaratiladi (`d1/0001_aplus.sql`). Regex va jsonb bilan yozilgan 8 ta CHECK ko'chmaydi, ular ro'yxatda bor. |
| 13 trigger | ✅ SQLite triggerlariga ko'chirildi (`d1/0002_triggers.sql`) |
| Pul funksiyalari: `payme_rpc`, `create_payme_group_order`, `create_group_request`, `create_manual_payment` va ularga bog'liq 20 ta funksiya | ✅ TypeScript'ga ko'chirildi va Postgres bilan bir xil natija berishi testda tekshirildi |
| Qolgan RPC lar | ❌ 140 tadan 136 tasi ko'chirilmagan (pastdagi ro'yxat) |
| Login (Supabase Auth → Telegram ID) | ❌ 18 fayl. Reja quyida |
| RLS bilan ishlaydigan foydalanuvchi klienti | ❌ 19 fayl |
| Storage → R2 (3 bucket, 683 MB) | ❌ 6 fayl, alohida ko'chadi |
| Eksport, import, tekshiruv skriptlari | ✅ Sintetik 1381 foydalanuvchida mashq qilindi, hammasi mos keldi |
| `DB=d1\|supabase` bayrog'i | ✅ Standart qiymati `supabase`, shuning uchun jonli A+ ishi o'zgarmaydi |

O'tish darvozasi `npx tsx scripts/d1/coverage.mts` buyrug'i. U 0 kod bilan chiqmaguncha o'tish boshlanmaydi. Hozir 1 bilan chiqadi.

## Arxitektura: o'tish = bitta sozlama

A+ kodida 182 ta fayl Supabase'ni `supabase-js` orqali chaqiradi: `from().select().eq()…` va `.rpc()`. Bu fayllarni birma-bir qayta yozish o'rniga, xuddi shu API ni D1 ustida takrorlovchi qatlam yozildi:

```
createSupabaseAdmin()  ──DB=supabase──▶  Supabase (hozirgidek)
                       └─DB=d1────────▶  src/lib/d1/client.ts  (PostgREST ga mos so'rov quruvchi)
                                           ├─ from(...)  → SQL (embed, !inner, count, or(), upsert …)
                                           ├─ rpc(name)  → src/lib/d1/rpc/*  (ko'chirilgan funksiyalar)
                                           └─ D1 binding APLUS_DB  (src/lib/d1/sql.ts)
```

- **Qiymatlar.** `bool` → 0/1, `jsonb` va massivlar → JSON matn, vaqt → ISO-8601 `…Z` matn. Kodlash va o'qish `src/lib/d1/schema.gen.ts` dagi ustun turlariga qarab bajariladi. Shu sababli ilova kodi `true`/obyekt/massivni avvalgidek oladi.
- **Xatolar.** SQLite xatolari Postgres kodlariga o'giriladi (`23505` unique, `23503` FK, `23514` CHECK), chunki ilova `error.code` ni tekshiradi.
- **Tranzaksiyalar.** D1 da interaktiv tranzaksiya yo'q, faqat `batch` bor, u atomik. Postgres'dagi `select … for update` o'rniga quyidagi tartib ishlatiladi: o'qish → hisoblash → bitta batch. Batch boshida `assertStmt` holatni qayta tekshiradi (masalan, «tranzaksiya hali state=1»). Holat o'zgargan bo'lsa, butun batch bekor bo'ladi. Unique indekslar (`payments_receipt_unique`, `payments_one_pending`, `payme_tx_one_active`) poyga holatini ham ushlaydi.
- **Oy qo'shish.** SQLite `+1 month` oy oxirini qisqartirmaydi (31.01 + 1 oy = 03.03). Postgres esa 28.02 beradi. Buning uchun `addMonthsSql` yozildi va u Postgres bilan 30 ta chegaraviy holatda solishtirildi.

## Jadvallar → D1 sxemasi

`npx tsx scripts/d1/introspect.mts` barcha 109 migratsiyani PGlite'da qo'llaydi va yakuniy katalogni o'qiydi. Natijada quyidagilar paydo bo'ladi:

- `d1/0001_aplus.sql`: D1 DDL (FK tartibida, PK/FK/unique/partial indekslar, oddiy CHECK lar);
- `d1/schema.json`: to'liq sxema, `d1/inventory.json`: 188 funksiya, 13 trigger, 48 RLS siyosati;
- `src/lib/d1/schema.gen.ts`: ishlash vaqtida ishlatiladigan ixcham sxema.

Migratsiya qo'shilsa, shu buyruq qayta ishga tushiriladi va diff ko'rib chiqiladi.

Turlar: `uuid/text/enum` → TEXT, enum uchun `CHECK IN (…)`; `int2/4/8` → INTEGER; `numeric/float` → REAL; `bool` → INTEGER CHECK (0,1); `jsonb`/massiv → TEXT (JSON); `timestamptz` → TEXT ISO; `date` → TEXT `YYYY-MM-DD`. `serial/identity` → `INTEGER PRIMARY KEY AUTOINCREMENT`.

**Ko'chmagan 8 ta CHECK.** Bular regex (`~`) bilan yozilgan: `profiles.ref_code`, `payme_orders.code`, `promo_codes.code`, `friend_codes.code`, `bot_logins.token_hash`, `ads_spend.source`, `announcements.action`. Yana bittasi jsonb bilan: `channel_posts.poll`. Bu qiymatlarni ilova o'zi yaratadi yoki tekshiradi. Xavf past, lekin admin formalaridagi zod tekshiruvi saqlanishi kerak.

## RPC → TypeScript

| Holat | RPC | Qayerda |
|---|---|---|
| ✅ | `payme_rpc` (+ `payme_rpc_core`, `payme_now`) | `src/lib/d1/rpc/money.ts` |
| ✅ | `create_payme_group_order` (+ `group_option`, `discounted`, `discount_code_for`, `premium_credit`) | shu yerda |
| ✅ | `create_group_request` | shu yerda |
| ✅ | `create_manual_payment` (+ `plan_available`) | shu yerda |
| ✅ | `consume_premium_credit`, `add_premium_days`, `referrer_of` | money.ts va triggerlar ichida |
| ❌ | qolgan 136 ta | `npx tsx scripts/d1/coverage.mts --list` |

Pul funksiyalarida tekshiruvlar Postgres'dagidek qoldi:
- **Summa faqat serverda hisoblanadi:** guruh varianti yoki tarif narxi → chegirma (`discounted`, 1000 ga yaxlitlash) → Premium krediti. Klientdan summa olinmaydi.
- **Payme idempotentligi.** Takroriy `CreateTransaction`/`PerformTransaction` eski natijani qaytaradi. 12 soatlik timeout. Bitta buyurtmada bitta faol tranzaksiya bo'ladi. Refund holatida obuna qisqaradi, navbatdagi obunalar suriladi va a'zolik muddati qaytadi.
- **Chek.** `fake_receipts ≥ 2` bo'lsa blok. Bitta kutilayotgan qo'lda to'lov va chek hash dublikati avval so'rov bilan, keyin unique indeks bilan tekshiriladi. Ikki parallel so'rov testda sinaldi.

**Payme callbacklari.** Marshrut `/api/pay/payme` o'zgarmagan, u `createSupabaseAdmin().rpc("payme_rpc")` ni chaqiradi. `DB=d1` bo'lganda Payme (DOYSE uzatgan) to'g'ridan-to'g'ri D1 ga yozadi. Manzil o'zgarmaydi, DOYSE tomonida hech narsa qilinmaydi.

**Qolganlarni ko'chirish tartibi (taklif).** 111 ta RPC API marshrutlaridan ishlatiladi: bot, cron, `/api/doyse` (Mini App ko'prigi), admin API. 4 tasi faqat admin sahifalarida, 21 tasi faqat A+ talaba sahifalarida ishlatiladi. Talaba interfeysi bu ko'chirishdan keyin yopiladi (TELEFON-BITTA-ILOVA, 6-qadam). Agar u avval yopilsa, bu 21 ta RPC ni ko'chirish shart emas. Har bir ko'chirilgan RPC uchun `tests/d1-parity.test.ts` dagi kabi Postgres bilan solishtirish testi yoziladi.

## Login: Supabase Auth → Telegram ID

Hozir 18 faylda Supabase Auth ishlatiladi: `getClaims`, `verifyOtp`, `admin.createUser`/`generateLink`, Google OAuth. Yana 19 fayl RLS bilan ishlaydigan foydalanuvchi klienti `createSupabase()` dan foydalanadi. `DB=d1` bo'lsa `createSupabase()` xato beradi. Bu ataylab qilingan: tayyor bo'lmagan yo'l jim ishlab ketmasligi kerak.

Reja:
1. **Sessiya:** imzolangan cookie (HMAC, `AUTH_SECRET`), ichida `uid` va `tg`. Telegram Mini App `initData` va bot login (`bot_logins`) tekshiruvlari mavjud. Ular sessiyani Supabase o'rniga shu cookie'ga yozadi. DOYSE bilan yagona hisob `web.login.init` orqali bo'ladi (`sertifikat-2411` da tayyor).
2. **Google:** `auth_users` (id, email) eksport qilinadi (`80_auth_users.sql`). Google OAuth'dan kelgan email shu jadval orqali eski `profiles.id` ga bog'lanadi. Parol xeshlari va tokenlar ko'chirilmaydi.
3. **RLS o'rniga:** 48 siyosat (`d1/inventory.json` → policies) asosan `auth.uid() = user_id`. Foydalanuvchi klienti (19 fayl) admin klient + `requireUser()` dagi `uid` filtri bilan almashtiriladi. Har fayl qo'lda ko'rib chiqiladi, shu qism eng xavfli.
4. **Bog'lanmay qolganlar.** `profiles` da `telegram_id` yo'q va emailli Google hisobi ham bo'lmagan foydalanuvchilar o'tishdan oldin egasiga ro'yxat qilib beriladi (runbook, 0-qadam).

O'tishdan keyin eski Supabase sessiyalari bekor bo'ladi. Mini App va bot avtomatik kiradi. Saytdan kirganlar qayta kiradi.

## Storage → R2

Bucketlar: `receipts` (cheklar), `materials` (PDF, rasm), `kitob`. Jami 683 MB. Fayllar bazadan alohida, o'tishdan **oldin** ko'chiriladi. Avval nusxa olinadi, keyin havolalar `storage.from()` dan R2 binding'ga almashtiriladi (6 fayl). Yo'llar (`receipt_path` va boshqalar) o'zgarmaydi: R2 kaliti = Supabase yo'li. `DB=d1` holatida `storage.*` hozircha «ko'chirilmagan» xatosini qaytaradi.

## Xavflar

| Xavf | Ta'siri | Chora |
|---|---|---|
| 136 RPC, auth, RLS hali ko'chirilmagan | O'tish hozir mumkin emas | Darvoza `coverage.mts`. Taxminiy ish hajmi 1,5–2 hafta |
| RLS yo'q: foydalanuvchi filtri unutilsa, boshqa odamning ma'lumoti ko'rinadi | Maxfiylik | 19 faylni ko'rib chiqish va har marshrut uchun «begona uid» testi |
| D1 batch ≠ Postgres tranzaksiyasi | Poyga holati | `assertStmt` va unique indekslar. Pul yo'llari testda tekshirilgan |
| Import paytida triggerlar ishlab ketishi | Referal va obunalar ikki marta yoziladi | Triggerlar ma'lumotdan **keyin** qo'llanadi (`90_triggers.sql`). Testda tekshirilgan |
| Vaqt formati (`…+00:00` o'rniga `…Z`) | Matn solishtirish | Hamma yozuv `encode()` orqali o'tadi. Ilova `new Date()` ishlatadi |
| `LIKE` farqi | Qidiruv | `like` → GLOB (katta-kichik harf farqlanadi, Postgres'dagidek). `ilike` → LIKE: katta-kichik harf faqat lotin harflarida e'tiborsiz qoldiriladi, kirill harflarida esa farqlanadi. Admin qidiruvida kirillcha ism bo'lsa, bu hisobga olinadi |
| D1 bitta bayonot hajmi 100 KB | Katta matnli qatorlar | Eksport 90 KB lik bo'laklarga bo'ladi |
| Sandboxda `wrangler --local` ishlamadi (port ochish taqiqlangan) | Mashq node:sqlite da o'tdi, haqiqiy workerd D1 da emas | Reliz sessiyasi runbook'dagi «Mashq» qismini wrangler bilan bir marta qaytaradi |

## Qaytarish (rollback)

- O'tish kechasi Supabase yozishdan yopiladi (`default_transaction_read_only`), lekin o'chirilmaydi.
- Kechasi biror tekshiruv o'tmasa: `DB=supabase` bilan oldingi versiyaga qaytiladi va Supabase yozish uchun ochiladi. Ma'lumot yo'qolmaydi, chunki D1 ga hali hech kim yozmagan.
- Ertalab trafik ochilgandan keyin qaytilsa, D1 ga yozilgan pul jadvallari Supabase'ga qo'lda o'tkaziladi (runbook, «Qaytarish»).
- Supabase **1 hafta** faqat o'qish uchun zaxira bo'lib turadi (TEX-0004: 1 oy). Keyin egasi yopadi.

## Fayllar

| Fayl | Nima |
|---|---|
| `scripts/d1/introspect.mts`, `ddl.ts` | Migratsiyalar → D1 DDL, inventar, ish vaqtidagi sxema |
| `d1/0001_aplus.sql`, `d1/0002_triggers.sql` | D1 sxemasi va triggerlar |
| `src/lib/d1/` | Klient (shim), SQL adapter, pul RPC lari, `dbMode()` |
| `src/lib/supabase/server.ts` | `DB=d1` bayrog'i (standart `supabase`) |
| `scripts/d1/export.mts`, `transfer.ts`, `order.ts` | Postgres → import fayllari, checksum |
| `scripts/d1/load.mts` | Import va tekshiruv (`--sqlite` yoki `--wrangler local\|remote`) |
| `scripts/d1/synth.ts` | Sintetik 1381 foydalanuvchi (shaxsiy ma'lumotsiz) |
| `scripts/d1/coverage.mts` | O'tish darvozasi |
| `tests/d1-parity.test.ts`, `tests/d1-route.test.ts` | Postgres ↔ D1 solishtirish, `DB=d1` dagi Payme marshruti |
| `d1/wrangler.sinov.jsonc` | Faqat lokal mashq uchun wrangler sozlamasi |
