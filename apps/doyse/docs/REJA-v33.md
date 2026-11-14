# DOYSE v33 — reliz rejasi (egasi: «RELIZNI CHIQAR», 11.10 kech)

Manba: docs/QARORLAR-v33.md (barcha bo'limlar) + dizayn/v33/namuna.html (tasdiqlangan ko'rinish — piksel darajasida emas, lekin uslub, tuzilma, matnlar shu).
Savol tuzatishlari (quiz/v33/audit_*) BU RELIZGA KIRMAYDI — alohida tasdiq.

## Umumiy qoidalar (hamma agentlar)
- Kod: Cloudflare Worker `src/*.mjs` + D1 + Pages `site/`. Mavjud uslub, izoh zichligi, nomlashga mos yozing. Mavjud helperlardan foydalaning (`S.get/S.set`, `whoAuth`, `premiumOf`, `addAct`, `capTake`, `notifyTeachers`, `mem*`…).
- Faqat o'z ish paketingiz fayllariga tegining (pastda). Boshqa paketga tegishli o'zgarish kerak bo'lsa — hisobotda yozing.
- O'zbek lotin, ‘ (o‘ g‘) va ’ (tutuq). Talabaga ko'rinadigan matn — adabiy, to'liq.
- Mijoz faylini o'zgartirsangiz — HTML dagi `?v=` ni oshiring (service worker immutable kesh).
- Testlar: `PORT=<port> sh test/run.sh <suite...>` (wrangler dev --local --port <port> --inspector-port <iport> ni avval o'zingiz ishga tushiring; reset.sh lokal D1 ni tozalaydi). Yangi xususiyatga yangi test to'plami `test/<nom>.test.mjs` (kirish.test.mjs uslubida). Mavjud to'plamlar sinmasin.
- Prodga deploy QILMANG, D1 --remote ga yozmang, Telegram'ga xabar yubormang. Commit qiling (o'z branch/worktree'ingizda), trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, git user "Sultan Juraev" <hjurayev7727@gmail.com>.
- Oxirida: `docs/API-v33-<paket>.md` — yangi/o'zgargan endpointlar (so'rov/javob shakli) va hisobot.

## Paketlar
- **S1 — talaba serveri** (yangi `src/v33.mjs` + `src/index.mjs` da ro'yxatga olish): unvonlar (Bronza→Kumush→Oltin→Olmos, XP dan), tanga + do'kon (seriya muzlatish, profil ramka/mavzu, seminar 50/50 va maslahat, Premium kunlari), kunlik serial (JH «Jinoyat ishi», DHN «Davlat qurish» — har kun 1 qism: hikoya + 3 savol, mavjud banklardan/kazuslardan; kamida 14 qism har fanda), «Xato kitobi» 1-3-7 kunlik takror, aqlli «Bugungi vazifa» (5 yangi + 3 takror + 2 seminarga), do'st bilan juft seriya, imtihon simulyatori (50 savol, vaqt, baho prognozi), «Sud zali» = mavjud yakshanba 20:00 musobaqasi (faqat ma'lumot), Story kartasi ma'lumoti, AI ovoz — server kerak emas (mijozda speechSynthesis).
- **S2 — seminar serveri** (`src/room.mjs`, `src/doska.mjs`, `src/dhn.mjs`, `src/teacher.mjs`, kerak bo'lsa yangi `src/sem33.mjs`): konstruktor (aniq reja + har bosqich savol soni; «Mening rejalarim» saqlash; 3 shablon), DHN bosqichlari (Blits, Vaziyat, Juftlash — DK kartochkalaridan, Duel — DQ, Tasnif — mavzu bo'yicha, Atamalar yomg'iri jamoaviy) JH dagi sxema bilan, DHN da yakuniy bosqich yo'q; doska QR ulash + eslab qolish + doska FAQAT KO'RSATADI (faqat o'qish kaliti); seminarni ustoz telefoni boshqaradi, telefon ekrani o'chsa ham seminar to'xtamasin (server tomonda taymer/holat — RoomHub); pult uchun: javob bermaganlar ro'yxati, ilovadan chiqqanlar, «👀 Ustoz kuzatyapti» signal, ovoz/musiqa holati; dars tugagach Telegram'ga avtomatik hisobot ustozga; zaif mavzular xaritasi (mavzu × guruh); talabaga 1 bosishda maqtov/eslatma (bot DM).
- **C1 — talaba ilovasi** (`site/talaba.html`, `x.css`, `x.js`, `xt.js`, `v30.js`, `g31.js`, `center.js` talaba qismi, `modes.js`): namuna dizayni, DOYSE bitta lenta, o'yinlar Mashq karuselida, reyting Bosh kartasidan, S1 xususiyatlari UI, lite rejim, haptik, fan rangidagi fon.
- **C2 — ustoz/admin paneli** (`site/panel.html`, `teacher.js`, `learn_teacher.js`, `shtab*.js` faqat kerak bo'lsa): namuna dizayni; Ustoz 5 tab (Bugun·Seminar·Guruhim·Jurnal·Vazifa), konstruktor, pult (aylanib yurish), dars hisoboti, zaif mavzular xaritasi, maqtov/eslatma; Admin 5 tab, Yana = 5 + «Texnik»; Telegram ichida QR skaner (`Telegram.WebApp.showScanQrPopup`) bilan doska ulash; talaba ilovasidagi rol almashtirgich → /panel (tg.alogin).
- **C3 — doska** (`site/doska.html`): namuna doska ekranlari (Ulash QR, Savol, Javob, Yakun, kutish ekrani), faqat ko'rsatadi, Wake Lock + ko'rinmas video zaxira, oflayn oxirgi holat, PWA (Mac Chrome/Safari Dock'ka o'rnatish — manifest start_url doska uchun alohida `doska.webmanifest`), Telegram Desktop'da `requestFullscreen` (Bot API 8.0) — ishlasa.

Tartib: S1 ∥ S2 → C1 ∥ C2 ∥ C3 → birlashtirish, to'liq test, prod.

## PROD (11.10 ~19:30)
- Zaxira: ../DOYSE_ZAXIRA/prod_d1_v33_20261011_1929.sql (doyse_v10 papkasi topilmadi — eski zaxiralar yo'q).
- Worker 5a7a55b0, Pages a32c5103 (git 9657697 + tuzatishlar). D1 sxemasi o'zgarmadi (yangi ma'lumot kv da).
- Testlar: 31 to'plam — hammasi o'tdi (grow vaqtga sezgir, qayta yurganda 52/52; learn — eski sanaga bog'liq xatolar).
- Savollar: DHN 32, JH QZ/karta 20, seminar 44 + 2 dalil, serial 84 (24 tuzatildi) — 2-tekshiruvdan o'tdi.
- Mac: ~/Applications/DOYSE Doska.app (Chrome --app=https://doyse.uz/doska, alohida profil), Dock'ka qo'shildi.
- Qoldiqlar: ses.help (50/50, maslahat) seminarda hali stub; yangi matnlar i18n da yo'q (ru/en da o'zbekcha); Safari Add to Dock, Telegram Desktop fullscreen, doska ovozi — real qurilmada sinalmagan.

## PROD 2 (12.10 ~00:00)
- Zaxira: ../DOYSE_ZAXIRA/prod_d1_v33b_20261011_2358.sql. Worker bdb3007e, Pages c3008c5c.
- Ichida: namunaga moslash (talaba+panel), DOYSE SHOP + coin, 18.10 dan TOP-10 coin sovrini, Premium birinchi o'rinda + Kristall uslubi, fan aralashuvi tuzatildi, DHN o'yinlari, 50/50 va maslahat.
- Testlar: 34 to'plam o'tdi (learn — eski sanaga bog'liq).
