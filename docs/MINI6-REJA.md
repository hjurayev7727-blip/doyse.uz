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
| `m6.tq` | `{fan, topic, n, types[]}` | `{qs:[…], cap, left}` | Mavzu testi: tarif chegarasi (10/20/hammasi), bepul kuniga 3; savollar 7 turdan |
| `m6.tq.done` | `{fan, topic, res:[{id, ok}]}` | `{xp, coin, pct}` | progress, xatolar (Aqlli mashq), faollik |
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

## Tartib

1. Backend (`mini6.mjs`) + birlik testlari. 2. Frontend (`m6.js`, `m6.css`, `index.html` bootstrap) + `test.mjs`. 3. Lokal: `doyse-uz-tekshiruv` (9025) + `doyse-mini-tekshiruv` (9027) — har tab, har tarif bosib tekshiriladi. 4. Sinov → egasi Telegram’da tasdiqlaydi → prod.
