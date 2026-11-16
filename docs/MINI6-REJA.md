# Mini App v6 — kod rejasi (16.11.2026, egasi tasdiqladi)

Manba: tasdiqlangan prototip `docs/maket/mini-app-prototip.html` (uslub **1 · O‘yinsimon**) va `docs/STANDART-V4.md` (00-bo‘lim va undan keyingilar).

## Qarorlar (8 poll, 16.11)

| Savol | Qaror |
|---|---|
| Uslub | 1 · O‘yinsimon (krem fon, qalin hoshiya, 3D tugmalar, Baloo 2 + Nunito) |
| Qurilish | Mini App uchun **alohida yangi fayllar** (`apps/telegram/src/m6.js`, `m6.css`). `apps/web/site/v33.js` va sayt talaba sahifasiga tegilmaydi. |
| Reliz | **Hammasi bitta katta relizda**: hamma ekran + yetishmagan backend qismlari; sinovda bosib tekshiriladi; keyin bir marta prod. |
| Mavzu testi xavfsizligi | Hozircha qolsin — savollar javobi bilan telefonga boradi (egasi tanlovi). Server faqat tarif chegarasini nazorat qiladi. |
| VIP | Oyiga **49 000 so‘m**, Payme, 30 kun; VIP Premium’ning hamma imkoniyatini o‘z ichiga oladi. |
| Duel | **Asinxron raqib**: yaqin darajadagi boshqa talabaning saqlangan natijasi raqib bo‘ladi. «Do‘stni chaqirish» ham qoladi. |
| Kirill | **Avtomatik o‘girish** (lotin → kirill, qoida bo‘yicha) — butun interfeys va savollar. |
| Eski Mini App | Profil → Sozlamalar → «Eski ko‘rinish» **2 hafta**; keyin o‘chiriladi. |

## Tarif chegaralari (tasdiqlangan)

| | Mavzu testida savol | Mavzu mashqlari | Boshqa |
|---|---|---|---|
| Bepul | 5–10 | kuniga 3 ta | mavjud bepul chegaralar (Diagnostika 1/kun va h.k.) |
| ⭐ Premium | 5–20 | cheksiz | «O‘zingiz uchun dars» |
| 👑 VIP (49 000/oy) | cheklovsiz — mavzudagi hamma savol (UI’da son yozilmaydi) | cheksiz | Premium’ning hammasi |

## Arxitektura

- `apps/telegram/src/index.html` — mavjud bootstrap (Telegram, `tg.auth`, `api()` `data.js` dan) saqlanadi. `localStorage.m6_old==="1"` (Profil → «Eski ko‘rinish») bo‘lsa — eski v33 interfeysi; aks holda `m6.js` ishga tushadi va eski renderni chaqirmaydi.
- `m6.js` — yangi interfeys (5 tab, qoplamalar, test, natija). Mavjud API amallaridan foydalanadi; yangi backend amallari quyida.
- `m6.css` — faqat shu interfeys uslubi. Ranglar fayl boshidagi bitta token blokida; `test.mjs` shu qoidani tekshiradi.
- Backend — yangi modul `apps/api/src/mini6.mjs`, routerga ulanadi. Mavjud amallar o‘zgarmaydi (sayt ularga tayanadi).

## Mavjud amallardan foydalaniladi (inventar, 16.11)

`tg.auth`, `v33.home` (statistika, liga, Premium, seriya, Sud zali, jonli dars), `dt.get`/`dt.ans` (Bugungi vazifa), `bank` + `nz.my` + `prog.save/load` (mavzular), `smart.start`, `xk.due`/`xk.ans`, `weak.get`, `diag.start`/`diag.finish`, `blitz.start`, `duel.*` (do‘st bilan), `kun.get`/`kun.done`, `contest.get`/`contest.submit`, `news.list`, `ser.get`/`ser.done`, `fan.list`/`fan.use`, `me.stats`, `top`, `shop.buy`, `pair.*`, `room`/`join`/`ans`, `live.join`, `tg.join`, `sub.status`, Premium to‘lov oqimi, `hub.me`.

## Yangi backend amallari (`mini6.mjs`)

| Amal | Kirish | Chiqish | Izoh |
|---|---|---|---|
| `m6.tier` | — | `{tier:'free'|'pro'|'vip', until}` | VIP — yangi daraja (`premium.mjs` ga `level`) |
| `m6.vip.buy` | — | Payme to‘lov havolasi | Premium oqimi bilan bir xil, 49 000, 30 kun |
| `m6.topics` | `{fan}` | `{fan, list:[{id, name, cnt, ty}]}` | mavzular xaritasi (bank kodda — D1 o‘qilmaydi); xarita, halqa va mavzu oynasi shundan |
| `m6.tq` | `{fan, topic \| topics[], n, types[]}` | `{qs:[…], cap, left, topics?}` | Mavzu testi: tarif chegarasi (10/20/hammasi), bepul kuniga 3; savollar 7 turdan. `topics` — «O‘zingiz uchun dars»: n mavzularga teng bo‘linadi |
| `m6.tq.done` | `{fan, topic \| topics[], res:[{id, ok}]}` | `{xp, coin, pct, tp:{mavzu: foiz}}` | progress (har savol o‘z mavzusiga), xatolar (Aqlli mashq), faollik |
| `m6.sinov` | `{n: 20\|30\|50\|'all'}` | `{qs, n, sample?, best}` | «O‘zingizni sinab ko‘ring» (JH 500, `sinov_data.mjs`): Premium 20/30/50, VIP yana `'all'`; bepul — doim bir xil 5 ta namuna (`sample:true`); Premium `'all'` → `e:'tier'` |
| `m6.sinov.done` | `{res:[{id, ok}]}` | `{xp, coin, pct, n, right, byLvl:{oson, orta, qiyin}, byBo:{1..10}, best}` | xp/tanga `m6.tq` qoidasi bilan, eng yaxshi natija `m6svb_<pk>`; namuna — xp/tanga yo‘q |
| `m6.jk` | `{kind:'50'|'mod'}` | `{coin}` | joker: 10 / 15 tanga yechiladi |
| `m6.fr` | — | `[{id, name, ini, streak, xp}]` | do‘stlar: juft seriya va duel sheriklari |
| `m6.duel.rand` | `{fan}` | `{id, opp:{name, ini, xp, ok}, qs}` | asinxron raqib |
| `m6.duel.rand.done` | `{id, ok}` | `{win, coin}` | |
| `m6.cal` | — | `{days:[84 ta son]}` | `act` jadvalidan |
| `m6.near` | `{fan}` | `{top3, near, place, toTop50}` | reyting shohsupasi va qo‘shnilar |
| `m6.grp` | — | `{gid, teacher, n, faces, days, next, rank}` yoki `null` | faqat 103/104/105 a’zosi |
| `m6.ml.save` / `m6.ml.list` | `{name, topics, types, n}` | ro‘yxat | «O‘zingiz uchun dars», Premium/VIP |
| `m6.sud` / `m6.sud.join` | — | `{joined, n, faces, last}` | Sud zaliga yozilish |
| do‘kon | — | — | `shop.buy` katalogiga: oltin ramka, Doysecha shlyapasi, guvohnoma foni |

## JH relizi va «O‘zingizni sinab ko‘ring» (6 poll, 16.11)

- ~~JH-only~~ (17.11 bekor, egasi: «boshqa fanlarni ham och»): talaba o‘z joriy fanida ishlaydi; fan javonida server ochiq deb bergan (`fan.list` st='open') fanlar tanlanadi (`fan.use`, yozilmagan bo‘lsa `fan.join`), qolganlari kulrang «Tez kunda». «O‘zingizni sinab ko‘ring» — faqat JH tanlanganda.
- Mashq → «Butun fan bo‘yicha»: Diagnostika kartasi o‘rnida «O‘zingizni sinab ko‘ring» (500 ta JH testi); bepulda 🔒.
- Bank: `CSU O‘QUV 2026/JINOYAT HUQUQI 1/Jinoyat huquqi 300.xlsx` va `Jinoyat huquqi 200 qo'shimcha.xlsx` (17.11, egasi tasdiqladi) → `apps/api/src/sinov_data.mjs` (id s001–s300 + s301–s500, jami 500, lv o/or/q, bo‘lim 1–10, matn o‘zgarmagan). Manbada bo‘limlar 10 ta (3 daraja × 10 toifa × 10 savol), 5 emas.
- Tanlov: tasodifiy, 30 toifadan teng ulush (darajalar almashib), tartib Oson → O‘rta → Qiyin; variantlar aralashtiriladi (manbada to‘g‘ri javob hamisha 1-variant).
- Boshlash: 20 / 30 / 50; VIP — «Hammasi · cheklovsiz» (son yozilmaydi); bepul — «5 ta namuna» (1, 3, 5, 7, 9-bo‘limlardan bittadan oson savol).
- Natija: umumiy foiz + Oson/O‘rta/Qiyin va bo‘limlar bo‘yicha foiz; namunadan keyin Premium taklifi (mavjud paywall).

## Tartib

1. Backend (`mini6.mjs`) + birlik testlari. 2. Frontend (`m6.js`, `m6.css`, `index.html` bootstrap) + `test.mjs`. 3. Lokal: `doyse-uz-tekshiruv` (9025) + `doyse-mini-tekshiruv` (9027) — har tab, har tarif bosib tekshiriladi. 4. Sinov → egasi Telegram’da tasdiqlaydi → prod.

## 30.11: eski ko‘rinish (egasi 16.11 da tanladi)

**30.11: A variant — m6.js:404,527–528, index.html:8,412–414,1725–1726** (16.11 dagi audit qatorlari). Faqat «Eski ko‘rinish» tugmasi va unga bog‘liq kod olib tashlanadi; deep-link oqimi (xona/hub/duel/sertifikat) eski fayllar bilan qoladi. 16.11 tozalashidan keyin joriy qatorlar: `m6.js:408` (Profil tugmasi), `m6.js:531–532` (`old`, `oldgo`), `index.html:8` (`m6_old` sharti; `tgWebAppStartParam` tekshiruvi qoladi), `index.html:415–417` (`#m6back` uslubi), `index.html:1728–1729` («Yangi ko‘rinish» tugmasi skripti). 30.11 gacha qilinmaydi.
