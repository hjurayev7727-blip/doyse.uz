# DOYSE v33 — S1: talaba serveri (API kelishuvi)

Manba: docs/QARORLAR-v33.md, docs/REJA-v33.md (S1), dizayn/v33/namuna.html. Kod: `src/v33.mjs`, ma'lumot: `src/serial_data.mjs`, test: `test/v33.test.mjs`.
Hamma amallar `POST /api` `{a, stok, ...}` (talaba tokeni; PIN bilan `gr+name+pin` ham ishlaydi — `whoAuth`). Xato: `{err:'auth'}`.
«Talaba ko'zi» (stok.ko) — yozuvchi amallar `{err:'ko'}` (index.mjs KO_BLOCK).

## Qoidalar (qarorlar va tanlangan sonlar)

| Narsa | Qiymat |
|---|---|
| Unvonlar (XP) | 🥉 Bronza 0 · 🥈 Kumush 1 500 · 🥇 Oltin 5 000 · 💎 Olmos 12 000 (namunadagi RANKS bilan bir xil) |
| XP | mavjud `scoreOf`: prog.xp + 2 × to'g'ri javoblar (act) + seminar prestiji (sx). Unvon umrbod XP bo'yicha; do'konda XP sarflash unvonni tushirmaydi (`xpFree` = XP − sarflangan) |
| Tanga topish | har to'g'ri javob (act.ok, barcha rejimlar va bot quizi) — 1 · Bugungi vazifa — +10 · serial qismi (birinchi marta) — +5 · seriya 7 / 30 / 100 kun — +50 / +200 / +500 (bir martadan) · xush kelibsiz — 50. Hisob v33 ishga tushgan paytdan (eski to'g'ri javoblar tangaga aylanmaydi) |
| DOYSE SHOP (11.10, 8-poll: arzon emas — mehnat bilan) | 💡 Maslahat 200 (≤ 9) · ✂️ 50/50 300 (≤ 9) · ❄️ Seriyani muzlatish 400 (≤ 3 ta zaxira) · 🖼️ Oltin ramka 1 500 · 🎨 «Tungi sud» mavzusi 2 500 · ⭐ Premium 7 kun 3 000 (30 kunda 1 marta, `grantDays(…, 'shop')`) · 🏅 «Huquq bilimdoni» nishoni 4 000 (Profilda) · 📜 DOYSE sertifikati 6 000 (Profilda «Sertifikatni ochish» → site/diploma.html). Hammasi coinda (11.10: valyuta nomi foydalanuvchiga «coin», ru «коины», en «coins»; kodda tanga/coins) |
| Musobaqa sovrini | 11.10 gacha: 🥇 30 / 🥈 14 / 🥉 7 kun Premium (arena fanlarida faqat 1-o'ringa) + 500/300/200/100 coin. **18.10 dan** (`ctNew(cid)`): Premium yo'q; har fan reytingida TOP-10 ga 100, 90 … 10 coin, kamida 10/20 ball; TOP-3 ga «top3» nishoni. Bir marta: `$.ct_<cid>` (hamyon), `ct_pz_<cid>_<pk>` |
| Muzlatish | kecha seriya (≥ 10 javob) bajarilmagan, undan oldingi kun bajarilgan bo'lsa — 00:00 dan keyingi birinchi soatlik cron 1 muzlatishni sarflaydi; kun `fzd_<pk>` ga yoziladi va `engage.streakOf` uni bajarilgan kun deb hisoblaydi. Juft seriyada ham sherikni himoya qiladi |
| Bugungi vazifa | 10 savol: ≤ 3 «Xato kitobi»dan (muddati kelganlar, eng eskisi) + 2 keyingi seminar mavzusidan (faqat guruhdagilar) + qolgani yangi (ochiq mavzular, ko'rilmaganlar avval — `seenOrder`). Kun ichida o'zgarmaydi. Yakuni: act +10, kd_ belgisi (me.stats.kd), +10 tanga, juft seriya belgisi |
| Keyingi seminar mavzusi | guruhda (sgr) hali ochilmagan birinchi mavzu (JH — cfg.open, DHN — ochiq mavzular); hammasi ochiq bo'lsa — oxirgisi |
| Xato kitobi | xato → +1 kun; muddati kelganda to'g'ri → +3 kun, yana to'g'ri → +7 kun, yana to'g'ri → kitobdan chiqadi; muddatidan oldingi to'g'ri javob hisobga olinmaydi; ≤ 300 savol |
| Serial | JH «Jinoyat ishi», DHN «Davlat qurish» — har birida 14 qism (hikoya + 3 savol + davomi). Har talabaga o'zining 1-qismidan; yangi qism har kuni 09:00 (Toshkent) da ochiladi; o'tkazib yuborilganlar ochiq qoladi. Boshqa fanlarda `ser: null` |
| Simulyator | 50 savol (ochiq mavzular, 4 variantli), 60 daqiqa; bepul — haftasiga 1 marta, Premium — cheksiz. Baho prognozi: ≥ 86% → 5 (a’lo), 71–85% → 4 (yaxshi), 56–70% → 3 (qoniqarli), < 56% → 2 |
| Juft seriya | kun ikkalasi ham Bugungi vazifani bajarsa (yoki muzlatish bilan himoyalansa) hisoblanadi; biri bajarmasa — seriya ikkalasida uziladi. Biri bajarganda sherigiga bot xabari (`capSend`, 'norm' — kunlik limit ichida) |
| Sud zali | mavjud yakshanba 20:00–20:20 musobaqasi (center.mjs), faqat ma'lumot |

## `v33.home` — Bosh/Profil uchun bitta so'rov
`{a:'v33.home', stok}` →
```
{ ok, t, fan:'jh'|'dhn'|…, prem:0|1,
  pp:{ until, free, trial, grace, temp, price?, full?, days?, offerUntil?, offerK?, team?, trialDays? },   // 11.10 Premium kartasi: narx — bepul/sinov/imtiyoz/≤3 kun qolganda; offerUntil>0 — faqat faol of_ taklifi (taymer)
  rank:{ i, k:'bronza'|'kumush'|'oltin'|'olmos', name, at, xp, next:{k,name,at}|null, pct, up:{from,to,name}|null },  // up — tantana (bir marta qaytadi)
  xp, xpFree, coins, inv:{fz,h5,hn}, own:['fr_oltin',…], fr:'', th:'', premAt:ms|0 (tanga evaziga Premium yana qachon), nb:0|1, cert:0|1,
  streak:{ streak, today, best, alive, fz, frozen:['YYYY-MM-DD'] },
  dt:{ n:10, answered, right, done:0|1, mix:{n,x,s} },          // bugungi sessiya bo'lsa — uning holati, bo'lmasa — reja
  xk:{ total, due, by:[{d:1,n},{d:3,n},{d:7,n}] },                // by — muddati kelganlar bosqich bo'yicha («Bugun · 3-kun · 7-kun»)
  ser:{ fan, n, e, total, avail, done, ep, t, ready:0|1, miss, nextAt, end } | null,
  pair:{ name, n, me:0|1, them:0|1, since } | null,
  sud:{ cid, open, close, fmt:'klassik'|'tasnif'|'aralash', live:0|1 },
  sim:{ last:{ts,n,right,pct,grade,gname}|null, left:1|0|-1 },  // -1 — cheksiz (Premium)
  stats:{ total, correct, acc },
  shop:[{id, ic, n, d, p, cur:'t'|'xp'}] }
```
Birinchi chaqiruvda hamyon yaratiladi (+50 tanga) va joriy unvon «ko'rilgan» deb belgilanadi (tantanasiz). D1: bitta `db.batch` (act seriyasi, XP, 11 ta kv kalit) + Premium tekshiruvi; juft bo'lsa +2 o'qish.

## DOYSE SHOP
- `shop.buy` {id} → `{ok, id, coins, inv, own}`; Premium: `{ok, id:'prem7', until, coins, premAt}`.
  Xatolar: `item`, `coins` {need, have}, `owned`, `max` {max}, `month` {next}, `retry` (parallel xarid), `slow`.
- `shop.cert` {} → `{ok, id, url:'…/diploma?d=<id>'}` (faqat sertifikat sotib olinganda; `dip_<id>` — joriy ism, fan, unvon, XP, sana; `dip.get` kind:'cert').
  Balans o'zgarishi atomar: bitta `UPDATE kv … WHERE balans ≥ narx`.
- `shop.equip` {fr?:'fr_oltin'|'', th?:'th_tungi'|''} → `{ok, fr, th}` (faqat sotib olingan).
- Server helper (S2/room uchun): `import { useHelp } from './v33.mjs'` — `await useHelp(S, pk, '50' | 'hint')` → `true` (inventardan 1 ta yechildi) / `false` (yo'q).

## Bugungi vazifa
- `dt.get` {} → `{ok, d, st (seminar mavzusi|null), qs:[{id, t, k?, q, o, c, e, s, why:'n'|'x'|'s'}], a:[null|int…], done}`
  (mashq rejimi — `c`, `e` bor; `s` — «📚 Manba: …»). Kun ichida qayta chaqirilsa — o'sha savollar va javoblar.
- `dt.ans` {i, j} (bitta: i — savol indeksi, j — variant, -1 — javobsiz) yoki {ans:[j…]} → `{ok, a, right}`;
  hammasi javob berilganda: `{…, done:1, res:{n, right, coins, streak, pair?, notified?}}` (yakun — bir marta, `dtf_<kun>_<pk>` belgisi).

## Xato kitobi
- `xk.ans` {res:[{id, ok:0|1}]} (≤ 80) → `{ok, n (o'zgargan), total, due, by}` — mijoz har mashqdan keyin yuboradi
  (Blits, Aqlli mashq, DHN rejimlari, o'yinlar…). Server o'zi yozadi: Bugungi vazifa, serial, simulyator, bot quizi (engage.onPollAnswer).
- `xk.due` {n?≤20} → `{ok, qs:[{id, t, q, o, c, e, s, step}], total, due, by}`.

## Serial
- `ser.get` {ep?} → `{ok, info, ep, t, s:[gaplar], qs:[{id, t, q, o, c, e, s}], done, right, cliff}` (cliff — faqat yechilgandan keyin);
  yopiq qism: `{err:'locked', nextAt, info}`; fan serialsiz: `{err:'fan'}`.
- `ser.done` {ep, ans:[j,j,j]} → `{ok, ep, right, n, cliff, coins, info}` (qayta yuborish: `dup:1`, hisoblanmaydi).
  `info` = home dagi `ser` bilan bir xil.

## Juft seriya
- `pair.invite` {} → `{ok, code, url:'https://t.me/<bot>?startapp=pair_<code>'}` (juftlikda bo'lsa `paired`).
- `pair.join` {code ('pair_…' ham bo'ladi)} → `{ok, with (sherik ismi)}`; xatolar `code`, `self`, `paired`, `taken`.
  Mijoz: Mini App `start_param` `pair_…` bilan ochilsa — `pair.join` chaqiradi (tg.auth bunga tegmaydi).
- `pair.leave` {} → `{ok}` (ikkalasida ham bekor).

## Imtihon simulyatori
- `sim.start` {} → `{ok, n:50, min:60, ends, qs:[{id, t, k?, q, o, s}]}` (javoblarsiz); bepul limit: `{err:'limit', week}`.
- `sim.finish` {ans:[j|null…]} → `{ok, ts, n, right, pct, grade:5|4|3|2, gname, late:0|1, per:{mavzu:[n,ok]}, rev:[{id, c, a, e, s}]}`.
  Vaqt tugagandan keyin ham qabul qilinadi (`late:1`); act, Xato kitobi, JH mavzu statistikasi (lt_) yangilanadi.

## Cron
- `v33Hourly` (index.mjs soatlik ro'yxatida): kuniga bir marta (`v33fz_<kun>`) — muzlatishlar (shaxsiy va juft), eskirgan `dtf_`/`simw_`/`v33fz_` belgilarini tozalash.

## kv kalitlari (pk — fan profili)
`w3_` hamyon · `fzd_` muzlatilgan kunlar · `xk_` Xato kitobi · `dt_` bugungi vazifa · `dtf_<kun>_` yakun belgisi · `ser3_` serial ·
`sim_` / `simr_` / `simw_<hafta>_` simulyator · `ji3_` / `jc3_<kod>` taklif · `jr3_` juftlik havolasi · `jp3_<id>` juftlik holati.
(`sr_` va `pa_` prefikslari band — series.mjs va bot callback'lari; `sr_` ni engage har kuni tozalaydi.)

## Boshqa fayllardagi kichik o'zgarishlar
- `src/engage.mjs`: `streakOf` muzlatilgan kunlarni (`fzd_<pk>`) hisobga oladi; `onPollAnswer` — bot quizi javobi «Xato kitobi»ga (dinamik import).
- `src/center.mjs`: `me.stats` kv batch'iga `fzd_<pk>` qo'shildi (qo'shimcha so'rov bo'lmasin).
- `src/index.mjs`: PUBLIC_V33, KO_BLOCK ga yozuvchi amallar, soatlik `v33Hourly`.

## Hisobot (S1)
- Testlar: `test/v33.test.mjs` — 304 tekshiruv (ma'lumot validatsiyasi, unvon/tantana, tanga/do'kon/atomarlik, serial ochilishi, 1-3-7, vazifa aralashmasi, juft + bot xabari, simulyator limiti, bot quizi → kitob, cron muzlatishi).
- Ochiq masalalar: pastdagi ro'yxat (agent hisobotida).
