# DOYSE v33 — C2: ustoz/admin paneli (hisobot)

Fayllar: `site/panel.html` (qobiq), `site/panel33.js`, `site/panel33.css` (yangi; `x.js`/`x.css` endi panelda yuklanmaydi — C1 o'zgartirishlari panelni buzmaydi). `data.js`, `shtab21.js` (Ommaviy xabar, Shikoyatlar, Amallar jurnali) — avvalgidek.
Dizayn: `dizayn/v33/namuna.html` (Ustoz — binafsha, Admin — oltin), Telegram/tizim temasi, oddiy rejim (avtomatik + profil/Sozlama), o'tishlar ≤ 300 ms.
Skrinshotlar: `dizayn/v33/c2/` (390 va 1280, yorug'/qorong'i, har tab + lobbi, pult, hisobot, maqtov, doska ulandi, Yana → Texnik, Odamlar «⋯»).
UI sinovi: `node test/panel33.ui.mjs <port>` (headless Chrome CDP orqali, 47 tekshiruv: konstruktor, sudrab joylash, lobbi → pult → yakun → hisobot, 👀, doska QR, rollar, tablar).

## Tuzilma
- Rol almashtirgich: ustoz — «Talaba · Ustoz», admin — «Talaba · Ustoz · Admin». Talaba → «Talaba ko'zi bilan» (`ko.start` → `talaba?ko=1`).
- Ustoz: Bugun (bir bosishda seminar — `ses.plans.last[fan]`, so'rovlar, zaif mavzu, vazifa) · Seminar (konstruktor → lobbi → pult → hisobot) · Guruhim (`mem.*`, `grp.link`, `grp.tmax`, `sub.list`) · Jurnal (`att.journal`, `sem.weak`, arxiv → hisobot) · Vazifa (`hw.list`, `hw.make`).
- Admin: Bugun · Pul · Odamlar · Kontent · Yana (Seminar va pult, Ommaviy xabar, Shikoyatlar, Doska, Sozlama + «Texnik»: Lidlar, Amallar jurnali, Server, O'quv, Arxiv va liga). Keng jadvallar — `shtab` (`wide()`).
- Pult: `ses.cmd` (`at` bilan, `stale` → yangilanadi), `ses.pult` (WS `{t:'chg'}` — 300 ms, `{t:'ba'}` — sanoq darhol), WS uzilsa 1/3/8/15 s, WS yo'q bo'lsa 3 s so'rov; xona `sessionStorage` (`dySem`) — sahifa qayta ochilsa pult tiklanadi.
- Doska: Telegram'da `showScanQrPopup` → `dk.pair {scan}`; Telegram'siz — havola yoki eski 4 raqam. `startapp=dk_<kod>` (hash `tgWebAppStartParam`/`start_param`) yoki `?dk=<kod>` — kirgach avtomatik `dk.pair`, so'ng nomini o'zgartirish (`dk.name`).

## Server (src) — 2 ta kichik ulanish
1. `src/scope.mjs`: `hw.make` → `ID_A` (ustoz faqat o'z guruhi arxiv yozuvi uchun uyga vazifani qayta beradi). Avval ustozga `role` qaytardi.
2. `src/panel.mjs` `pn.today` (faqat admin): `a7: [{day, n}]` — 7 kunlik faol talabalar (`act_day` indeksi), «7 kunlik faollik» grafigi uchun. Yo'q bo'lsa grafik chizilmaydi.

## Boshqa paketlarga
- C1: talaba ilovasi ustozni `panel` + `location.hash` bilan yuboradi (`tg.auth → teacher`), shuning uchun `startapp=dk_<kod>` panelga yetib keladi — **hash saqlanib qolsin** (hozirgi `location.replace('panel'+location.hash)`). Ekran ≥ 900 px bo'lsa `shtab` ga ketadi — u holda dk_ ishlamaydi (shtabda ishlov yo'q).
- `test/v22.test.mjs` soxta Telegram'ni 9911 da ochadi (.dev.vars TG_API ga qaramaydi) — boshqa portda yuritilsa bot tekshiruvlari tushadi (paketga bog'liq emas).
