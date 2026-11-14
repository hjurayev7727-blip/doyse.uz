# DOYSE kirish ekrani — 8-poll qarorlari (10.10.2026)

Muammo: Telegramdan kirgan talaba «Ism · 102 · jamoangizni tanlang» ekraniga qayta-qayta tushardi; guruh to'rida 101–105, Mehmon va arena kodlari (DHN, XOH, KH, MOL, MUL, FH, MH) aralash chiqardi.
Asosiy sabab: talaba jamoasi faqat telefonda (localStorage `dy_me`) saqlanardi — kesh tozalansa, Mehmondan guruhga o'tsa yoki yangi telefondan kirsa, jamoa qayta so'ralardi.

| # | Savol | Qaror |
|---|-------|-------|
| 1 | Jamoa qayerda saqlansin | Serverda: kv `tm_<pk>`; ustoz ro'yxati (`cfg.roster`) ustun. `tg.auth` / `fan.use` / `fan.guest` → `team`; `tg.team` saqlaydi. Eski talabalarning jamoasi birinchi kirishda serverga ko'chadi |
| 2 | Guruh to'ri | Telegram kirishida butunlay yashiriladi (`obGrWrap` display:none) |
| 3 | Jamoalar 2 marta yuklanishi | Faqat oxirgi so'rov javobi chiziladi (`_obTs`), tanlangan jamoa saqlanadi |
| 4 | Eski profil ma'lumoti | KIRISH dan keyin (`ownSwitch`) tozalanadi, `tgBoot` da emas |
| 5 | Guruh ro'yxatda bo'lmasa | Profil hech qachon o'chirilmaydi |
| 6 | Kesh | SW sahifa uchun 8 s kutadi; `x.js` / `xt.js` → `?v=3` |
| 7 | Xato jurnali | `cerr` → kv `cerr_<kun>` (200 tagacha; js / rej / onb / store / kirish); 09:00 kunlik dashboardda `app_err`, `onb_stuck` |
| 8 | Chiqarish | Testdan keyin darhol prod: worker 128d1565, Pages 82031520 (10.10 ~22:55) |

Testlar: `test/kirish.test.mjs` (8/8) + tg 60, fan 5, fan.multi 16, v21 64, api 65, v10 135 — hammasi o'tdi. Brauzer sinovi: Telegram initData soxtasi bilan — jamoa tanlash → KIRISH → xotira to'liq tozalanib qayta ochilganda kirish ekranisiz bosh sahifa.
Zaxira: `zaxira/pre_kirish_fix_20261010_2245.tar.gz`.
