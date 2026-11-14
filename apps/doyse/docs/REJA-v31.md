# DOYSE v31 — ish rejasi (QARORLAR-PROFIL-v31.md asosida)

## Model
- **Profil (pk)** — Telegram akkaunt + fan uchun BITTA, abadiy kalit. Guruh o'zgarsa pk o'zgarmaydi (ko'chirish yo'q).
  - Eski pk lar (`a:<gr>:<ism>`) — o'zgarmas ID sifatida qoladi. Yangilari: `u:<tg>:<fan>`.
- **A'zolik** — yangi `mem` jadvali: `pk, tg, fan, gr (seminar guruhi yoki NULL), name, team, nch (ism o'zgartirilgan), ts`.
  - Guruhga qo'shilish = `UPDATE mem SET gr, team`. Chiqarish = `gr = NULL` (faqat ustoz/admin).
- **Kontent guruhi** — guruhsiz talaba uchun fanning umumiy kodi (jh → MEHMON — UI da ko'rinmaydi; arena → DHN/XOH/…). Mijoz `ME.gr` = `mem.gr || umumiy kod`.
- Premium — Telegram akkauntga (`pkt_`), seriya/XP — har fan (pk) da alohida.

## Server
1. `mem` jadvali + ko'chirish: `en_<tg>` dan to'ldirish; bir fanda bir nechta pk bo'lsa — eng ko'p XP lisi asosiy, qolganlari `stud.merge` bilan qo'shiladi (kv ham).
2. Yordamchilar: `memOf(S,pk)`, `grPks(S,gr)`, `pkByName(S,gr,name)`; `pkGr/pkName/grOfPk/nameOfPk/teamOfPk` — `mem` orqali.
3. Guruh bo'yicha SQL (`pk LIKE 'a:gr:%'`, `grRange`, `tg_user.gr = ?`) → `JOIN mem`.
4. `tg.reg` — faqat ism (+ start_param fani); `tg.join` — ustoz havolasi (`cfg.jtok`) / seminar QR → a'zolik + jamoa tanlash (`cfg.tmax`).
5. O'chiriladi: `fan.guest`, guruh almashishda `moveProfile`, PIN kirish (sayt), `tg.team` (→ `mem.team`).
6. Ism: 1 marta talaba (`me.rename`), keyin admin; bir xil ismda @username belgisi.
7. Ustoz/admin: havola+QR, «Yangi havola», jamoa maksimal soni, jamoaga o'tkazish, guruhdan chiqarish, boshqa guruhga o'tish so'rovini tasdiqlash; admin — guruhsizni guruhga qo'shish, akkaunt ko'chirish.

## Mijoz
- Kirish: faqat ism (Telegram ismidan taklif) → bosh sahifa. Mehmon, guruh to'ri, fanPick reload, PIN — o'chadi.
- Havola/QR → «102-guruhga qo'shildingiz — jamoangizni tanlang» → seminar.
- Bosh: guruhli — seminar kartasi tepada; fan almashtirish — Profilda (qayta yuklanmasdan).

## Sinov va reliz
- Lokal testlar + yangi `test/v31.test.mjs`; prod nusxasida (D1 `doyse_v31p`, worker `doyse-v31`, Pages branch `v31`) sinov havolasi; XP oldin/keyin hisoboti → tasdiq → prod (to'liq D1 eksport, eski kalitlar 14 kun).

## Holat (11.10 01:20)
- Server + mijoz + panel: tayyor (git: doyse_v31). Testlar: 25/27 to'plam to'liq; grow (2) va learn (6) — eski koddagi kabi sanaga bog'liq.
- Sinov: worker doyse-v31 (D1 doyse_v31p = prod 11.10 00:59 nusxasi), sayt https://v31.dosye.pages.dev; havolalar — docs/SINOV-v31.md. Telegram/Payme ga hech narsa ketmaydi (TG_API soxta, BOT_TOKEN sinov).
- Migratsiya hisoboti (prod nusxasida): profillar 266=266, XP 38 516=38 516, javoblar 15 695=15 695, faol Premium 23=23; 94 seminar a'zosi (73 jamoa bilan), 172 guruhsiz.
- Prod zaxirasi: doyse_v10/zaxira/prod_d1_20261011_0059.sql.
- Qilinmagan: fan almashtirishda sahifa hali qayta yuklanadi (parda ostida); bir xil ismda @username o'rniga guruh/#ID belgisi.
- Prod tartibi (tasdiqdan keyin): D1 eksport → migrate_v31.sql → scripts/v31_migrate.mjs (prod dan) → worker deploy → Pages deploy. Keyin: doyse-v31 worker, doyse_v31p D1 va v31 Pages deploylarini o'chirish.

## PROD (11.10 ~11:40)
- Zaxira: doyse_v10/zaxira/prod_d1_reliz_20261011_1126.sql; migratsiya SQL lari: zaxira/v31_mem_prod_*.sql, v31_jurnal_prod.sql.
- mem: 271 a'zolik (258 talaba); seminar guruhlari jurnal bo'yicha: 103=26, 104=25, 105=21; fanlar: JH+DHN ochiq, qolgan 6 «soon».
- Worker doyse-api 8e94f483, Pages aac58ae5. Birinchi 2 daqiqa: 44 so'rov, 0 xato.
- Sinov resurslari (doyse-v31 worker, doyse_v31p D1, v31 Pages) o'chirildi.
- ASOSIY KOD ENDI: doyse_v31 (git). doyse_v10 — eski (faqat zaxira papkasi uchun).

## v32 UI PROD (11.10 kech)
- Worker 6dcf159e, Pages c58c789b (git b284e62). Lokal sinov: o'yinlar ro'yxati, yomg'ir, zanjir, lite/rich, panel 5 tab — xatosiz. Prod tail: 14 so'rov, 0 xato.
- Qoldiqlar: shtab ichki chek tasdig'i faqat keng havolada; qulfli o'yin «Xabar ber» — faqat lokal; admin Bugun N ta mem.list chaqiradi.
