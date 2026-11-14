# doyse.uz platforma — qurish rejasi (08.11.2026, v6 namuna tasdiqlandi)

Namuna: `dizayn/platforma-v6/` (v3+v4+v5+v6 qatlamlari). Qarorlar: `docs/QARORLAR-SAYT-v2.md` (47–105).
Asosiy tamoyil: **bitta tizim, ikki eshik** — sayt Mini App bilan bir xil backend amallarini ishlatadi.

## Asosiy texnik yechim
Mini App talabasi `stok` (talaba tokeni, kv `sk_<sha>`) bilan ishlaydi. Sayt sessiyasi (`ws_<token>`, bot orqali kirish) shu talabaning
fan a'zoligi uchun `stok` oladi → sayt Mini App'ning mavjud amallarini to'g'ridan-to'g'ri chaqiradi:
`v33.home` (seriya, XP, unvon, coin, Premium), `me.stats`, `top`, `sub.status`, `pay.new`, `oyin` natijalari (`web.result` → `addAct`).
Yangi backend faqat ko'prik: `web.fans` (a'zoliklar), `web.use` (fan tanlash → stok).

## 1-bosqich — platforma qobig'i haqiqiy ma'lumot bilan
- Worker: `web.fans`, `web.use` (sessiya → stok). Ro'yxatdan o'tmagan foydalanuvchi → «Telegramda ro'yxatdan o'ting» (bot).
- Sayt: v6 qobig'i `site/` ga: menyu (Bosh · O'rganish · Mashq · Imtihon · Jonli · Reyting · Profil), kinematik hero, bugungi yo'l, mavzu muqovalari, o'yin sahifasi, pleyer.
- Haqiqiy: o'yinlar (`oyinlar`/`oyin`), seriya/XP/unvon/coin/Premium (`v33.home`), reyting (`top`), profil (`me.stats`), natija saqlash.
- O'rganish: mavzu sahifasi = konspekt (bankdagi izoh + manba) + 3 o'yin. Video bloki — video yuklanguncha ko'rsatilmaydi.
- Jonli: kod bilan kirish → Telegram ilovada xonaga (`?startapp=r_<kod>`); ustoz → `/panel`.
- Imtihon: A+ bo'limi — A+ ilovasiga havola va DOYSE ichidagi mavjud imtihon (`exam.start`), A+ API 2-bosqichda.
- Namunadagi soxta qismlar (lenta, soxta sinflar, A+ ballari) prodga chiqmaydi: haqiqiy ma'lumot bo'lmasa blok yashirinadi.
- Deploy: egasi tasdiqlagach, `_doyse_prod19/deploy.sh`.

## 2-bosqich — A+ va yagona profil
- A+ Supabase dan API (variantlar, natijalar, Blits, kunlik test, guruhlar) — A+ tomonda RPC; DOYSE Worker proksi.
- Profil ID (`HJ-…`, HUB `people`) saytda; Premium holati — to'lov tizimi avvalgidek (77-qaror).

## 3-bosqich — ustoz va kontent
- Sinflar/topshiriq saytda (ustoz paneli amallari, `tok` bilan), o'yin yaratish (D1 jadval, shablon + bankdan + AI — AI narxi oldindan aytiladi).
- Darslar: video (hosting tanlovi kerak), video ichida savol.
- Telefon raqam + SMS kirish (SMS xizmati narxi oldindan aytiladi, egasi tasdiqlaydi).
- Jonli lenta, o'ynalishlar soni, baholar (yangi hisoblagichlar).

## 2-bosqich amalga oshirildi (08.11.2026, lokal sinovdan o'tdi)
- A+ repo, branch `doyse-bolim` (yagona-tizim dan): `src/app/api/doyse/route.ts` — server-server, `DOYSE_SSO_SECRET`.
  Amallar: home (Premium, Profil ID, variantlar, sinovlar, zaif mavzular, guruhlar), mock.start/attempt/mock.save/mock.finish,
  blitz.start, daily.start, answer (submitAnswer — baholash/limit A+ kodi), finish, groups.open. A+ bazasiga migratsiya kerak EMAS.
- DOYSE: `web.aplus` proksi (APLUS_URL var, APLUS_SSO_SECRET secret), saytda `dizayn/platforma-v6/aplus.js` (6 savol turi, taymer, navigatsiya, natija/75, hujjatlar tahlili, Blits/kunlik, guruhlar, Profil ID profilda).
- Lokal sinov: `test/aplus_mock.mjs` (soxta A+), launch `doyse-aplus-mock`.
- Prodga chiqarish tartibi (egasi tasdig'i bilan): 1) bir xil tasodifiy kalit → A+ `DOYSE_SSO_SECRET` va DOYSE `APLUS_SSO_SECRET`;
  2) A+: doyse-bolim → yagona-tizim, Cloudflare deploy; 3) DOYSE: sayt-v2 → main, deploy.sh.

## 3-bosqich amalga oshirildi (08.11.2026, lokal sinovdan o'tdi)
Server: `src/sayt3.mjs` (yangi D1 jadvali yo'q, hammasi kv). Sayt: `dizayn/platforma-v6/ustoz.js` (build_site.py ga qo'shilgan).
- **Sinflar** (`#/sinf`): `web.tok` — sayt sessiyasi → ustoz panel tokeni (faqat `r='w'` seminarchi ustoz; admin saytdan token olmaydi, /panel).
  Panelning mavjud amallari (`qvz.new/list/del`, `hw.list`, `stud.list`) scope.mjs orqali — faqat o'z guruhlari (boshqa guruh → `role`).
  Topshiriq: darslik bankidan quiz (mavzular ≤10, 10/20/30 savol, 1/3/7 kun) — talaba Telegram ilovasida bajaradi, natija saytda.
- **O'yin yaratish** (`#/yarat`, `#/u/<id>`): Viktorina/Tasnif/Xotira shablonlari, «Bankdan to'ldirish», tahrirlash/o'chirish,
  havola + QR, pleyerda o'ynash. kv `ug_<id>`, `ugl_<tg>` (≤50). AI bilan yaratish — tugma «tez kunda» (narx aytilib, tasdiqdan keyin).
- **Hisoblagichlar va lenta**: `web.result` → `op_<id>` o'ynalish + `feed` (ro'yxatdagi ism-familiya, mehmon — ismsiz).
  `web.rate` (1–5, bitta foydalanuvchi bitta baho). `GET /api?action=jonli` (60 s kesh). O'yin sahifasida baho + son, «Jonli» sahifada lenta.
- **Video dars**: admin `vid.set {key:'jh-m01', yt, title, qs:[{at,q,o,c,e}]}` (ustoz tokeni — `role`). `GET /api?action=video` (60 s kesh).
  Mavzu sahifasida YouTube (youtube-nocookie) + belgilangan soniyada pauza va savol. CSP: script-src youtube.com, frame-src youtube-nocookie.
  Hosting tanlovi: YouTube (bepul, «ro'yxatda yo'q» rejimi). Boshqa hosting kerak bo'lsa — egasi aytadi.
- **Telefon + SMS**: `web.sms.start/check` — raqam `tg_user.phone` da (botda ulangan) bo'lishi kerak; 6 xonali kod, 5 daqiqa, 5 urinish,
  raqamga daqiqada 1 / kuniga 5 SMS. Provayder Eskiz.uz (`SMS_TOKEN` secret, `SMS_FROM`). Kalit qo'yilmaguncha `off` — saytda
  «SMS kirish hali yoqilmagan». SMS narxi va Eskiz shartnomasi — egasi tasdig'i bilan.
- Lokal sinov: launch `--var SMS_DEV:1` (kod javobda qaytadi — faqat lokal), sinov ustozi tg=5 (MEHMON), admin video `vid.set`.
- Tekshirilmagan: video ichidagi savolning o'zi (videoni ijro etish avtomatik sinovda yo'q), haqiqiy Eskiz yuborish, prod CSP.

## 3-bosqich sayqali (08.11.2026, 30-poll, QARORLAR-SAYT-v2 106–127) — lokal sinovdan o'tdi
- **12 shablon**: Viktorina, Tasnif, Xotira + Juftlash, To‘g‘ri/Noto‘g‘ri, Ketma-ketlik, Bo‘sh joy, G‘ildirak, Anagramma, Krossvord, So‘z izlash,
  Guruhlash (`dizayn/platforma-v6/oyin12.js` + `oyin12.css`, test: `oyin12-test.html`). Pleyer dispatch va `PCOUNT` build_site.py da.
- **Creator = ustoz** (114): sidebar «Creator» (Studiya, Sinflar, O‘yin yaratish), nishon, studiya (o‘yinlar, o‘ynalish, baho, coin), haftalik Creatorlar.
- **Muharrir**: jonli ko‘rinish, matndan import, rasm (640px webp → kv `ugm_`, `GET /api/ugm/<id>`), sozlamalar (vaqt, urinish, tartib, rang).
- **Limit** (117): talaba bepul 1 ta, Premium/Creator cheksiz; ortig‘ida Premium oynasi (`startapp=prem_doyse`).
- **Hamjamiyat katalogi** (107, 116): `pub` → `wait` → admin `ug.queue` / `ug.ok` / `ug.no` → `GET /api?action=hamjamiyat` → Mashq sahifasida.
  Admin tasdiq UI hali panelda yo‘q — hozircha API orqali (keyingi qadam).
- **O‘yin sahifasi** `#/u/<id>`: TOP-10, baho (to‘ladigan yulduzlar, natija ekranida ham), ulashish: Mini App (`startapp=u_<id>`, v33.js → saytga, imzo sessionStorage’da) + sayt.
- **Coin** (115): katalogdagi o‘yin har 100 o‘ynalishda muallifga 50 coin (o‘zi hisoblanmaydi; Creator’ning talaba profili bo‘lsa).
- **Sinflar** (118–120): Topshiriqlar (istalgan o‘yin `web.gt.*` + darslik quizi; diagramma, qiyin savollar), Talabalar (karta), Jurnal + CSV,
  Seminar (doska/panel), Xabar (`bc.test` → `bc.send`), Taklif (havola + QR, `grp.link`).
- **Jonli xona** (112): `web.live.new` / `live.join` / `live.state` / `live.ans` / `web.live.next` — kod + QR, 1,5 s so‘rov, Viktorina/Bo‘sh joy/G‘ildirak/To‘g‘ri-Noto‘g‘ri.
- **Video** (121, 122): Creator mavzu sahifasida «Video qo‘shish» → YouTube → video ustida «Shu yerda savol»; guruhlari ko‘radi (`web.vid.my`),
  umumiyga admin `vid.set {from}`.
- **Bosh** (123, 124): bo‘sh qiymat yashirin, «Topshiriqlar», «Hozir o‘ynashyapti» (to‘liq ism-familiya). SMS olib tashlandi (125).
- **AI yaratish** (111): tugma bor, yoqilmagan — narx 1 namuna bilan hisoblanib, egasi tasdig‘idan keyin.
- Tekshirilmagan: haqiqiy telefonda sensorli sudrash (tartib, guruh), Mini App’dan `startapp=u_` o‘tish (Telegram kerak), prod CSP/YouTube, coin berilishi (100 o‘ynalish).

## Admin, AI, tekshiruv (08.11.2026, 12-poll 128–139) — lokal sinovdan o'tdi
- **#/admin** (`dizayn/platforma-v6/admin.js`, server `src/sayt4.mjs`): `web.admtok` — faqat tg_user r='t' sessiyasi. Bo'limlar: Tasdiq navbati
  (o'yin: o'ynab ko'rish, ko'rish, tasdiq/rad sabab bilan; Creator videosi: `vid.set {from}` / `vid.no`), Creator arizalari (`tch.reqs/approve/reject`,
  guruh tanlash), Katalog (`ug.cat`, `ug.feat` «Tavsiya», `ug.hide`, shikoyatlar `ug.report` → `ugrep_`), Statistika (`sayt.stats`, AI xarajati).
  Tasdiq/rad — muallifga bot xabari (`ugNotify`), studiyada sabab.
- **AI** (`web.ug.ai`): Claude Sonnet 5.5 (`@anthropic-ai/sdk`, structured output, `fallbacks: "default"`), manba: matn / DOYSE mavzusi / erkin;
  JK moddasi ko'rsatilgan elementlar `jk_data` (lex.uz matni) bilan ikkinchi chaqiruvda tekshiriladi, muharrirda ✓/⚠ belgisi + lex.uz havolasi,
  savolda «Manba: JK N-modda (lex.uz)». Byudjet `aib_<oy>` ($10, `AI_BUDGET_USD`), tugasa adminlarga xabar; Creator yoki Premium; kuniga 10 ta.
  Yoqish: `wrangler secret put ANTHROPIC_API_KEY` + `AI_ON = "1"`. Lokal: `AI_MOCK:1` (chaqiruvsiz). Taxminiy narx: bitta o'yin ≈ $0,04–0,06
  (generatsiya ~3k kirish/2,5k chiqish + tekshiruv) — haqiqiy namuna kalit qo'yilgach o'lchanadi.
- **Tekshirildi**: Mini App `startapp=u_` → imzolangan initData (sinov kaliti) bilan sayt, avtomatik kirish, soxta imzo rad; coin — 100-o'ynalishda
  hamyon +50 (o'z o'yini hisoblanmaydi); prod CSP bilan YouTube API va iframe yuklanadi, CSP xatosi yo'q; video ichidagi savol (pauza → savol →
  izoh → davom) soxta pleyer bilan; Ketma-ketlik va Guruhlash — `pointerType: touch` hodisalari bilan sudrash (mobil emulyatsiya).
- **Tekshirilmagan**: iOS Simulator (sandbox `simctl` ni bloklaydi), haqiqiy YouTube ijrosi (panelda video chizilmadi), haqiqiy Anthropic chaqiruvi.

## Mini App panellari saytda (08.11.2026, 12-poll 140–151) — lokal sinovdan o'tdi
- **Sinflar** (`ustoz.js`): + «Guruh» (so'rovlar qabul/rad, jamoalar, jamoaga o'tkazish, chiqarish, ro'yxatsizlarni qo'shish, nofaollar,
  eslatish/maqtash `stud.nudge`, Premium ro'yxati, qidiruv) va «Vazifa» (`hw.make` yakunlangan seminardan, joriy vazifalar, bajarmaganlarga eslatma).
- **Seminar** (`seminar.js`): konstruktor (ma'ruza, mavzular, jamoa/solo/akademik, rejalar, bosqich muharriri), lobbi + QR + so'rovlar,
  pult `#/pult/<xona>` (WebSocket `role=t`, polling zaxira), hisobot. Ko'chirilmagan: ochiq dars (`od.*`), `sem.weak` xaritasi, bo'ron soniyasi.
- **Admin** (`admin2.js`): Pul (chek → ikkinchi tasdiq oynasi, Premium berish), Odamlar (talabalar, ustozlar, guruhlar + havola/QR, masofaviy guruh),
  Kontent (fanlar, Premium o'yinlar, yangiliklar), Yana (ommaviy xabar sinov → yuborish, shikoyatlar, amallar jurnali, doska, server).
  Ko'chirilmagan: «talaba ko'zi bilan» (`ko.start`), tarif tahriri (paneldagi havola).
- **A+ Dars** (`aplusdars.js` + A+ `src/app/api/doyse/dars.ts`, commit 4c9a093): talaba (kun, material «O'qidim», topshiriq, jonli quiz TOP-5,
  qarzlar, reyting), guruhga qo'shilish (tarif, ism, telefon, chek rasmi → A+ anti-soxta tekshiruvlari; Payme), ustoz (KPI, a'zolar, natija,
  materiallar, so'rovlar — faqat ko'rish; amallar A+ Ustoz rejimida). Haqiqiy Supabase'da sinalmagan (mock).
- Test: `sh test/sayt_e2e.sh` 117/117; UI — Sinflar 7 yorliq, Admin 8 yorliq, A+ Dars (talaba/ustoz) 375 va 1280 da, xatosiz.
