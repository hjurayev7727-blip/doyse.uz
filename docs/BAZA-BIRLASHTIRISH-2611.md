# A+ va DOYSE — bitta baza: reja (26.11.2026, DOY-0027, egasi 4-poll)

Egasi: «Milliy sertifikat va Yuridik fanlar bir xil baza va tizimda ishlashi kerak».

## Hozirgi holat

| | DOYSE (Yuridik fanlar, Mini App, sayt) | A+ (Milliy sertifikat ilovasi, huquq.doyse.uz) |
|---|---|---|
| Baza | Cloudflare D1 `doyse` (`1cb51e9b…`) | Cloudflare D1 `aplus` (`a6002fbb…`), 25.11 da Supabase'dan ko'chgan |
| Jadvallar | 33 ta (+ kv kalitlari) | 89 ta |
| Ilova | `apps/api` Worker + `apps/telegram` Mini App | `apps/aplus` Next.js Worker, 8 ta cron |
| Bir xil nomli jadval | — | **yo'q** (to'qnashuv tekshirildi) |

26.11 kuni allaqachon birlashtirildi (kod orqali, baza ko'chirilmadi):
- sertifikat savollari va testlari DOYSE bazasida (`sert_*`);
- sertifikat testi, Blits, Duel, Diagnostika, Aqlli mashq: XP, tanga, seriya, umumiy reyting va vazifalar;
- Mini App'da ikkala rejimda bir xil ekranlar.

A+ bazasida qolganlar: guruhlar va a'zolar, kurs rejalari, uy vazifalari, guruh quizlari, A+ obunasi va to'lovlari (Payme), promo-kodlar, referal, A+ ligasi, bot xabarlari, qo'llab-quvvatlash.

## Tanlangan yo'l: bitta D1 bazaga ko'chirish, jadval nomlari o'zgarmaydi

A+ ning 89 ta jadvali `doyse` bazasiga xuddi shu nomlar bilan ko'chiriladi. A+ ilovasining `APLUS_DB` bog'lanishi `doyse` bazasiga qaratiladi. A+ kodi deyarli o'zgarmaydi: faqat `apps/aplus/wrangler.jsonc` dagi `database_id`.

Nega shu yo'l:
- jadval nomlari to'qnashmaydi;
- A+ dagi 140 ta funksiya (RPC) va 18 ta trigger qayta yozilmaydi;
- birinchi kundan bitta baza, bitta zaxira, bitta admin;
- qaytish oson: bog'lanishni eski `aplus` bazaga qaytarish kifoya (7 kun saqlanadi).

Rad etilgan yo'l: A+ ekranlarini DOYSE Worker'ga qayta yozib, keyin ko'chirish. Bu haftalar oladi va xatolar xavfi katta. U 4-bosqichda, asta-sekin qilinadi.

## 0-bosqich natijasi (26.11, 14:40)
- Hajm: `doyse` 45,5 MB (39 jadval), `aplus` 47,4 MB (89 jadval) — birga ~93 MB (chegara 10 GB).
- Yuklama (24 soat): yozuv so'rovlari 6 945 + 6 068, o'qish 31 ming + 25 ming so'rov.
- Prod nomlari solishtirildi: to'qnashuv faqat `_cf_KV` (Cloudflare ichki) — ko'chirishda o'tkaziladi.
- Zaxira: `ZAXIRA/aplus-d1-2026-11-26-*-birlashtirish-oldi.sql` (54 MB), `ZAXIRA/doyse-d1-2026-11-26-*-birlashtirish-oldi.sql` (46 MB).
- Lokal sinov (haqiqiy ma'lumot): 129 jadval, FK xato 0, `integrity_check` ok, import ~45 s.
- A+ `MAINT=1` rejimi: `src/lib/d1/sql.ts` (yozuv rad, o'qish ishlaydi), test `tests/d1-maint.test.ts`.
- Skript: `scripts/baza-birlashtir.sh` (olchov · zaxira · sinov · `KOCHIR=ha` kochir · solishtir).

## 1-bosqich natijasi (26.11, kunduzi — egasi «hozir»)
- A+ `MAINT=1` (yozuv yopiq), cron handler MAINT da o'zi to'xtaydi (`cf-worker.ts`).
- Ikki urinish D1 tomonidan to'liq bekor qilindi (baza o'zgarmadi): 1) FK ota jadvali keyin yaratilgan; 2) aylana FK `payments.group_request_id` ↔ `group_requests.payment_id` — D1 importi `defer_foreign_keys` ni ushlamaydi.
- Yechim: `scripts/sql-tartib.py` — jadvallar FK tartibida, aylana va o'ziga FK ustunlari (`payments.group_request_id`, `topics.parent_id`) avval NULL, keyin 101 ta UPDATE; eksportdagi `DELETE FROM sqlite_sequence` chiqarilmaydi (DOYSE hisoblagichlari saqlanadi).
- 3-urinish: 169 510 so'rov, 11,7 s. `solishtir`: 89 jadvalda yozuvlar soni bir xil. doyse: 130 jadval, 18 trigger.
- `APLUS_DB` → `doyse` (`1cb51e9b…`). Eski `aplus` baza 7 kun qoladi (qaytish yo'li).

## Bosqichlar

### 0. Tayyorgarlik (xavfsiz, prodga tegmaydi) — 2–3 soat
1. Ikkala prod bazaning hajmini va jadvallardagi yozuvlar sonini o'lchash (Cloudflare kaliti kerak: `CLOUDFLARE_API_TOKEN`, faqat D1 o'qish/yozish huquqi).
2. Ikkala bazaning to'liq eksporti (`wrangler d1 export`), R2 ga va lokal ZAXIRA ga.
3. Lokal sinov: DOYSE nusxasiga A+ nusxasini qo'shish, A+ ilovasini shu bazada ishga tushirish, A+ testlari (`apps/aplus` vitest + parity) va DOYSE darvozasi (`test/gate.sh`).
4. A+ da `MAINT=1` rejimi (yozuvsiz ishlash) va uning testi.
5. Ko'chirish skripti: `scripts/baza-birlashtir.sh` — eksport → import → yozuvlar sonini solishtirish → natija hisobot.

### 1. Ko'chirish (prod) — tun, 10–20 daqiqa A+ yozish to'xtaydi
1. A+ yozishini to'xtatish va cronlarni o'chirish. D1 da Supabase'dagi kabi «faqat o'qish» sozlamasi yo'q, shuning uchun 0-bosqichda A+ ga `MAINT=1` muhit o'zgaruvchisi qo'shiladi: yozuv amallari «Texnik ishlar, 15 daqiqadan keyin urinib ko'ring» qaytaradi.
2. A+ bazasini eksport qilib `doyse` ga import qilish.
3. Har jadvalda yozuvlar soni ikkala bazada bir xilligini tekshirish.
4. `apps/aplus/wrangler.jsonc`: `APLUS_DB` → `doyse` bazasi. Deploy.
5. A+ ni ochish, cronlarni yoqish. Telegram'da sinash: kirish, test, guruh, to'lov sahifasi.
6. Eski `aplus` baza 7 kun «faqat o'qish» holatida qoladi, keyin o'chiriladi (tasdiq bilan).

Qaytish: `APLUS_DB` ni eski bazaga qaytarib deploy qilish. Ko'chirish paytidagi A+ yozuvlari bo'lmaydi, chunki yozish yopiq turadi.

### 2. Bitta odam — 1 kun
A+ `profiles` ↔ DOYSE `tg_user`/`mem` Telegram ID bo'yicha bog'lanadi. Admin panelda bitta odam kartasi: A+ guruhi, obunasi va DOYSE faolligi bir joyda.

### 3. Takrorlarni birlashtirish — har biri alohida reliz, 3–5 kun
| A+ | DOYSE | Natija |
|---|---|---|
| `subscriptions`, `plans` | `sub` | bitta Premium/VIP: biri sotib olsa, ikkala rejimda amal qiladi |
| `payments`, `payme_orders`, `payme_transactions` | `pay`, `ptx` | bitta Payme kassasi va hisobot |
| `coin_days` | tanga (`v33`) | bitta hamyon |
| `league_*`, `weekly_reports` | `act` + OTM ligasi | bitta reyting (kod qismi 26.11 da qilingan) |
| `duels`, `badges`, `user_badges` | `duel`, `badge` | bitta nishonlar va duel tarixi |
| `broadcasts`, `broadcast_recipients`, `bot_notices` | `tg_msg`, ommaviy xabar | bitta xabar tizimi va ro'yxat |

#### 3a. Bitta Premium — bajarildi (26.11)
Ko'priklar (`premium.sync` va `apr_` keshi) faqat o'zgarishda yoki saytga kirganda yozardi. A+ dagi 32 faol obunadan 3 tasi DOYSE da, DOYSE dagi 13 tasidan 2 tasi A+ da ko'rinardi.
Endi ikkala tomon bir-birining jadvalini shu bazadan o'qiydi:
- DOYSE `premium.mjs` `aplusOwn`: A+ ning o'z obunasi (`source <> 'doyse'`) yoki `grants_premium` guruh;
- A+ `rpc/shared.ts` `doysePremium`: DOYSE `sub` va VIP (`kv ust_/vip_`).
Ko'priklar zaxira sifatida qoladi. A+ `premium_until` ko'rinishi va `PREMIUM_SQL` ishlatilgan ikkilamchi joylar (reyting toji, e'lon auditoriyasi) hali eski qoidada.

#### 3b. Payme — ikki kassa qoladi (egasi, 26.11)
DOYSE va A+ o'z Payme kassalari bilan ishlaydi; birlashtirilmaydi. Umumiy hisobot admin «Pul» sahifasida allaqachon bor.

#### 3c. Bitta hamyon (26.11)
Hamyon 16.11 dan beri bitta (`w3t_<tg>`, A+ ko'prik `ap.*` orqali). Uzilish: DOYSE profili yo'q A+ talabasiga `nopk` qaytardi — oxirgi 7 kun faol 94 tadan 66 tasining tangasi yozilmasdi.
Egasi qarori: hamyon Telegram ID bo'yicha ochiladi (`pk = 'tg:<tg>'` → o'sha `w3t_<tg>`). Keyin DOYSE profili ochilsa, `walletEnsure` uni shu hamyonga qo'shadi.

#### 3d. Duel va nishonlar (26.11)
- Duel: A+ `duels` da 3 ta yozuv; sertifikat dueli 26.11 dan DOYSE duelida (`m6.duel.rand bank:'sert'`). Ko'chiriladigan narsa yo'q.
- Nishonlar: `me.stats` A+ `user_badges` ni Telegram ID bo'yicha qo'shadi (`engage.mjs withAplusBadges`). Bir xil yutuq DOYSE kodiga (first_test→first, q_100→q100, q_500→q500, streak_7→streak7, streak_30→streak30, contest_top3→top3), faqat A+ dagisi `ap_<code>` A+ nomi bilan.

#### 3e. «Hammaga» ommaviy xabar (26.11, egasi tanlovi)
Bot faqat o'zini ishga tushirganga yoza oladi: DOYSE boti 5 429, A+ boti 781, ikkalasida 135 kishi. Admin «Xabarlar» → «Hammaga (DOYSE + A+)»:
DOYSE boti o'z talabalariga yuboradi (kimga ketgani `bc_<h>`), A+ ga bir marta rejalashtirilgan xabar yoziladi — segment `doysesiz`
(DOYSE botida faol talaba bo'lmagan A+ foydalanuvchilari), uni A+ cron `processScheduled` yuboradi (kimga ketgani `broadcast_recipients`). 135 kishiga bir marta.
Prod: `apps/aplus/d1/0005_broadcast_doysesiz.sql` (CHECK uchun jadval qayta qurildi, 9 qator saqlandi; zaxira `ZAXIRA/broadcasts-2026-11-26-oldin-0005.json`).

### 4. A+ ekranlarini Mini App'ga (asta-sekin)
Guruh, uy vazifasi, kurs rejasi DOYSE Worker'ga ko'chgach Next.js A+ ilovasi yopiladi. Telefon: Mini App; kompyuter: doyse.uz.

## Xavflar

- **Bitta baza — bitta nosozlik nuqtasi.** D1 to'xtasa, ikkala tizim birga to'xtaydi (hozir ham Cloudflare bitta).
- **Yozish yuklamasi.** D1 bitta yozuvchi. A+ cronlari (har daqiqa `tick`) DOYSE yozuvlari bilan navbatga turadi. 1-bosqichdan keyin bir hafta kuzatiladi.
- **Hajm chegarasi** 10 GB. 0-bosqichda o'lchanadi.
- **Migratsiyalar.** A+ migratsiyalari endi `doyse` bazaga yuritiladi. Ikkala jamoa qoidasi: bitta baza, bitta migratsiya papkasi.
- **Talabalarga xabar.** 10–20 daqiqa A+ ishlamasligi tunda qilinadi, guruhlarga texnik xabar yozilmaydi (QAT'IY qoida).

## Egasidan kerak
1. Cloudflare API kaliti (faqat D1 huquqi) — clipboard skripti orqali, chatga emas.
2. 1-bosqich uchun tun vaqti (masalan 02:00–03:00).
3. Har bosqichdan oldin tasdiq: prod va bazaga yozish faqat egasi aytganda.
