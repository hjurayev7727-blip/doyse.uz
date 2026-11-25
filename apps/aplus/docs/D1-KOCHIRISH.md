# A+ bazasini Supabase'dan D1 ga ko'chirish (TEX-0004, 4-bosqich)

25.11.2026. Branch `claude/aplus-d1-790a17`. Prodga hech narsa yozilmagan va deploy qilinmagan. Prod bazadan ma'lumot o'qilmagan: sxema migratsiya fayllaridan olingan, mashq sintetik ma'lumotda o'tkazilgan.

O'tish kechasi bajariladigan buyruqlar alohida faylda: [D1-RUNBOOK.md](D1-RUNBOOK.md).

## Qisqacha holat

| Qism | Holat |
|---|---|
| Sxema: 85 jadval, 133 indeks, 103 CHECK | ✅ D1 DDL avtomatik yaratiladi (`d1/0001_aplus.sql`). Regex va jsonb bilan yozilgan 8 ta CHECK ko'chmaydi, ro'yxati pastda. |
| 13 trigger | ✅ SQLite triggerlariga ko'chirildi (`d1/0002_triggers.sql`) |
| 140 RPC | ✅ Hammasi TypeScript'ga ko'chirildi (`src/lib/d1/rpc/`). Har biri Postgres bilan bir xil natija berishi testda tekshirilgan |
| Login: Supabase Auth → Telegram ID | ✅ Imzolangan sessiya cookie'si va `auth.*` API ning ilova ishlatadigan qismi (`src/lib/d1/auth.ts`, `session.ts`) |
| RLS | ✅ 48 siyosat D1 foydalanuvchi klientiga ko'chirildi (`src/lib/d1/rls.ts`) |
| Storage → R2 | ✅ Kod yo'li (`src/lib/d1/storage.ts`, `/api/fayl`) va nusxa skripti (`scripts/d1/r2-copy.mts`) tayyor. Fayllarning o'zi hali ko'chirilmagan |
| Google bilan kirish | ✅ O'z OAuth yo'li (`src/lib/d1/google.ts`), egasi 25.11: Google qoladi |
| Eksport, import, tekshiruv | ✅ Sintetik 1381 foydalanuvchida mashq qilindi, hammasi mos keldi (FK sikli ham) |
| Testlar | ✅ 745/745, `DB=supabase` va `DB=d1` ikkalasida ham o'tadi |
| `DB=d1\|supabase` bayrog'i | ✅ Standart qiymati `supabase`, jonli A+ ishi o'zgarmaydi |

O'tish darvozasi `npx tsx scripts/d1/coverage.mts`. Hozir **0** kod bilan chiqadi: 140/140 RPC ko'chirilgan, `auth`/`storage` ning ishlatiladigan hamma metodi D1 klientida bor. Google chaqiruvlari D1 tarmog'i bor fayllarda joiz, ogohlantirish yo'q.

## Arxitektura: o'tish = bitta sozlama

A+ kodida 182 ta fayl Supabase'ni `supabase-js` orqali chaqiradi: `from().select().eq()…`, `.rpc()`, `.auth.*`, `.storage.*`. Bu fayllar qayta yozilmadi. Buning o'rniga xuddi shu API ni D1 ustida takrorlovchi qatlam yozildi:

```
createSupabaseAdmin() ─DB=supabase─▶ Supabase (hozirgidek)
                      └DB=d1───────▶ D1 admin klienti (RLS siz)
createSupabase()      ─DB=supabase─▶ Supabase (cookie sessiya + RLS)
                      └DB=d1───────▶ D1 foydalanuvchi klienti: ap_s cookie → uid, RLS siyosatlari
   ├─ from(...)  → SQL (embed, !inner, count, or(), upsert …)      src/lib/d1/client.ts
   ├─ rpc(name)  → src/lib/d1/rpc/{money,pay,quiz,contest,group}.ts
   ├─ auth.*     → src/lib/d1/auth.ts (Telegram ID, imzolangan cookie)
   └─ storage.*  → src/lib/d1/storage.ts (R2, imzolangan havola /api/fayl)
```

- **Qiymatlar.** `bool` → 0/1, `jsonb` va massivlar → JSON matn, vaqt → ISO-8601 `…Z` matn. Kodlash `src/lib/d1/schema.gen.ts` dagi ustun turlariga qarab bajariladi, shuning uchun ilova kodi `true`/obyekt/massivni avvalgidek oladi.
- **Xatolar.** SQLite xatolari Postgres kodlariga o'giriladi: `23505` (unique), `23503` (FK), `23514` (CHECK), `42501` (RLS), `21000` (filtrsiz UPDATE/DELETE).
- **Tranzaksiyalar.** D1 da faqat atomik `batch` bor. Postgres'dagi `select … for update` va advisory lock o'rniga quyidagi tartib ishlatiladi: o'qish → hisoblash → bitta batch. Batch boshida `assertStmt` holatni qayta tekshiradi. Poyga bo'lsa, funksiya Postgres qulfdan keyin qaytaradigan natijani qaytaradi. Unique indekslar ham qo'shimcha himoya beradi.
- **Oy qo'shish.** SQLite `+1 month` oy oxirini qisqartirmaydi. Buning uchun `addMonthsSql` yozildi va Postgres bilan 30 ta chegaraviy holatda solishtirildi.
- **Tekshiruv.** `tests/d1-selects.test.ts` ilovadagi 395 ta `from().select("…")` shaklini D1 klientida ishga tushiradi va hammasi o'tadi.

## Sxema

`npx tsx scripts/d1/introspect.mts` buyrug'i 109 migratsiyani PGlite'da qo'llaydi va quyidagilarni yaratadi:
- `d1/0001_aplus.sql`, `d1/schema.json`;
- `d1/inventory.json` (188 funksiya, 13 trigger, 48 siyosat);
- `src/lib/d1/schema.gen.ts`.

Migratsiya qo'shilsa, buyruq qayta ishga tushiriladi va diff ko'rib chiqiladi. `d1/0003_auth.sql` da `auth_users` va `auth_tokens` jadvallari bor.

**Ko'chmagan 8 ta CHECK:**
- regex (`~`) bilan yozilganlar: `profiles.ref_code`, `payme_orders.code`, `promo_codes.code`, `friend_codes.code`, `bot_logins.token_hash`, `ads_spend.source`, `announcements.action`;
- jsonb bilan yozilgani: `channel_posts.poll`.

Bu qiymatlarni ilova o'zi yaratadi yoki zod bilan tekshiradi.

## RPC lar (140/140)

| Fayl | RPC soni | Mazmuni |
|---|---|---|
| `money.ts` + `index.ts` | 13 | Payme, guruh to'lovi, chek bilan to'lovlar, Premium tekshiruvlari |
| `pay.ts` | 34 | Chekni tasdiqlash/rad etish/qaytarish, Stars, promo, sinov, eslatmalar, referal, hamkorlar |
| `quiz.ts` | 33 | Test va urinish dvigateli, mock, joker, AI qayta baholash, kvotalar |
| `contest.ts` | 22 | Musobaqalar, haftalik sovrin, liga, reyting |
| `group.ts` | 40 | Guruh va kurs, bot, ommaviy xabar, admin, ops, e'lonlar, `link_telegram_profile` |

Postgres'dan ataylab farq qiladigan joylar:
- **`admin_referral_milestones`.** Postgres'da bu funksiya har chaqiruvda `column reference "id" is ambiguous` xatosi bilan yiqiladi. Shuning uchun `/admin/manbalar` dagi bosqichlar ro'yxati hozir doim bo'sh. D1 nusxasi mo'ljallangan natijani qaytaradi, ya'ni o'tishdan keyin ro'yxat paydo bo'ladi.
- **Tasodifiy tanlovlar.** Blitz, diagnostika, mashq, duel, musobaqa savollari tasodifiy. Qoidalar (filtr, soni, hovuz, tartib) bir xil, lekin aniq savollar boshqacha bo'ladi. `start_daily` esa aniq bir xil (md5 tartibi).
- **`ilike`, `lower()`.** SQLite katta-kichik harfni faqat lotin harflarida e'tiborsiz qoldiradi. Admin qidiruvida kirillcha ism katta-kichik harfi bilan farq qilsa, topilmaydi.
- **Teng qiymatlar va `max(text)`.** Postgres'da ORDER BY bo'lmagan yoki teng qiymatli qatorlar tartibi D1 da boshqacha bo'lishi mumkin. Testlar ularni saralab solishtiradi.
- **Noto'g'ri uuid argumenti.** Postgres tur xatosini beradi, D1 esa «topilmadi» deb javob qaytaradi. Chaqiruvchilar uuid ni zod bilan tekshiradi.
- **`record_stars_payment`.** Bir xil to'lov ikki marta bir vaqtda kelsa, ikkinchisi unique xatosini beradi. Postgres'da ham shunday.

## Login: Telegram ID sessiyasi

- **Sessiya.** `ap_s` cookie'si: `{sub, email, exp}` + HMAC-SHA256 (`AUTH_SECRET`), muddati 30 kun. Cookie parametrlari Supabase'dagidek: Mini App iframe uchun `SameSite=None; Partitioned`.
- **Kirish yo'li o'zgarmadi** (`src/lib/auth-telegram.ts`): Telegram imzosi tekshiriladi → `admin.createUser`/`getUserById` → `generateLink` → `verifyOtp`. D1 da bular `auth_users` va bir martalik `auth_tokens` jadvallari orqali ishlaydi. Kod 5 daqiqa amal qiladi, faqat xeshi saqlanadi. `createUser` Postgres'dagi `handle_new_user` triggeri bilan bir xil profil yaratadi.
- **`proxy.ts`** `DB=d1` bo'lganda Supabase o'rniga `ap_s` imzosini tekshiradi. `supabase` rejimidagi yo'l o'zgarmagan.
- **O'tishda.** Eski Supabase sessiyalari bekor bo'ladi. Mini App va bot avtomatik kiradi. Saytdan kirganlar Telegram orqali qayta kiradi.
- **Google (egasi 25.11: qoladi).** D1 rejimida o'z OAuth 2.0 kod oqimi: `/auth/google` (state + PKCE S256, `ap_g` cookie 10 daqiqa, `path=/auth`) → Google → `/auth/callback` (state tekshiruvi, kod `oauth2.googleapis.com/token` da almashtiriladi, id_token dagi `aud`/`iss`/`exp`/`email_verified` tekshiriladi) → `auth_users` dan email bo'yicha (Supabase'dagidek yo'q bo'lsa yaratiladi) → `ap_s` sessiyasi. Kerak: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (secret) va Google Cloud konsolida «Authorized redirect URI» ga `https://huquq.doyse.uz/auth/callback` qo'shilishi. Supabase rejimi o'zgarmagan. Test: `tests/d1-google.test.ts`.

  Google orqali kirgan va Telegram'i bog'lanmagan foydalanuvchilar soni runbook'ning «Oldindan» qismidagi 5-bandda chiqariladi.

## RLS → D1 foydalanuvchi klienti

48 siyosat (`d1/inventory.json` → policies) `src/lib/d1/rls.ts` ga qo'lda ko'chirildi:
- SELECT: asosiy jadval, har bir embed, `!inner` va `count`;
- UPDATE/DELETE: USING sharti;
- INSERT va UPDATE: WITH CHECK (yangilangandan keyin tekshiriladi, buzilsa batch bekor bo'ladi);
- siyosati yo'q jadval Postgres'dagidek rad etiladi;
- anon (uid yo'q) faqat `public` rolidagi siyosatlarni ko'radi.

`SECURITY INVOKER` bo'lgan 6 ta RPC o'zi `auth.uid()` bo'yicha filtrlaydi, D1 nusxalari ham `ctx.uid` bilan shunday qiladi.

## Storage → R2

- R2 bucket `aplus-files` (binding `APLUS_FILES`), kalit `<bucket>/<yo'l>` (`receipts`, `materials`, `kitob`). Bazadagi yo'llar o'zgarmaydi.
- `upload` (qayta yozmaydi), `download`, `remove`, `createSignedUrl(s)` ishlaydi. Imzolangan havola `/api/fayl?k=…&e=…&s=…` (HMAC, `AUTH_SECRET`), muddati Supabase'dagidek. `DB=supabase` holatida bu marshrut 404 qaytaradi.
- `scripts/d1/r2-copy.mts` 683 MB fayllarni ko'chiradi. Qayta ishga tushirilsa davom etadi, manifest sha256 bilan yoziladi, `--verify` tekshiradi. Faqat `APLUS_R2_COPY=ha` bilan ishlaydi va hali ishga tushirilmagan.

## Eksport va import

- `export.mts` bitta read-only snapshot oladi va FK tartibida fayllar yozadi. FK sikli (`payments.group_request_id` ↔ `group_requests.payment_id`, `topics.parent_id`) INSERT da NULL bo'lib turadi va `85_fk_fixups.sql` da tiklanadi.
- Triggerlar ma'lumotdan **keyin** qo'llanadi (`90_triggers.sql`), aks holda referal va obuna triggerlari import paytida qayta ishlab ketadi.
- `load.mts verify` har jadval bo'yicha qator soni va ustun checksum'larini solishtiradi. Lokal mashqda tartibga bog'liq bo'lmagan qator xeshi ham tekshiriladi. Ataylab o'zgartirilgan bitta qator aniqlanadi.
- `load.mts import` bo'sh bo'lmagan bazaga yozmaydi. Qayta urinish uchun avval `load.mts reset` ishlatiladi.

## Xavflar

| Xavf | Chora |
|---|---|
| Haqiqiy workerd D1 da sinalmagan (sandboxda port ochish taqiqlangan, testlar node:sqlite da) | Runbook, «Oldindan» qismi, 2–3-bandlar: wrangler local va sinov D1 da bir marta. Ayniqsa batch ichidagi `SELECT changes()` (`cleanup_logs`) va JS sonlarining D1 da qanday bog'lanishi tekshiriladi |
| Poyga holatlari (parallel to'lov, sovrin, claim) faqat mantiq bo'yicha tekshirilgan, yuk testi yo'q | Guard + unique indeks. Sinov D1 da parallel chaqiruvlar bosib ko'riladi |
| RLS qo'lda ko'chirilgan | `tests/d1-auth.test.ts`: o'z/begona/ustoz/anon, embed, UPDATE va INSERT. Yangi siyosat qo'shilsa `rls.ts` ham yangilanadi |
| Google bilan kirish | Ko'chirildi (`src/lib/d1/google.ts`) |
| Vaqt formati (`…Z`) | Hamma yozuv `encode()` orqali o'tadi |
| D1 bitta bayonot hajmi 100 KB | Eksport 90 KB lik bo'laklarga bo'ladi |

## Qaytarish

- O'tish kechasi Supabase yozishdan yopiladi, lekin o'chirilmaydi.
- Kechasi biror tekshiruv o'tmasa: `DB=supabase` bilan oldingi versiyaga qaytiladi. Ma'lumot yo'qolmaydi.
- Ertalab trafik ochilgandan keyin qaytilsa, D1 dagi pul yozuvlari qo'lda o'tkaziladi (runbook).
- Supabase 1 hafta (TEX-0004 da 1 oy) faqat o'qish uchun zaxira bo'lib turadi.

## Fayllar

| Fayl | Nima |
|---|---|
| `scripts/d1/introspect.mts`, `ddl.ts` | Migratsiyalar → D1 DDL, inventar, ish vaqtidagi sxema |
| `d1/0001_aplus.sql`, `0002_triggers.sql`, `0003_auth.sql` | D1 sxemasi, triggerlar, auth jadvallari |
| `src/lib/d1/client.ts`, `sql.ts`, `rls.ts` | supabase-js ga mos klient, SQL adapter, RLS |
| `src/lib/d1/auth.ts`, `session.ts`, `mode.ts` | Telegram ID sessiyasi, `DB` bayrog'i |
| `src/lib/d1/storage.ts`, `src/app/api/fayl/route.ts` | R2 va imzolangan havolalar |
| `src/lib/d1/rpc/*.ts` | 140 RPC |
| `src/lib/supabase/server.ts`, `src/proxy.ts` | `DB=d1` ulanishi (standart `supabase`) |
| `scripts/d1/export.mts`, `transfer.ts`, `order.ts`, `load.mts`, `synth.ts` | Eksport, import, tekshiruv, sintetik ma'lumot |
| `scripts/d1/r2-copy.mts` | Fayllar → R2 |
| `scripts/d1/coverage.mts` | O'tish darvozasi |
| `tests/d1-*.test.ts`, `tests/helpers/parity.ts` | Postgres ↔ D1 solishtirish va D1 klienti testlari |
