# DOYSE v33 — S2: seminar serveri (API)

Kod: `src/sem33.mjs` (yangi), `src/room.mjs`, `src/hub.mjs` (RoomHub), `src/doska.mjs`, `src/scope.mjs`, `src/index.mjs`; `src/results.mjs` — 2 qator (eski `tReport` o'rniga yangi hisobot).
Test: `test/sem33.test.mjs` (95 tekshiruv). Hamma so'rovlar — `POST /api`, tana JSON `{ a, tok?, ... }`. Ustoz (`tok` — ustoz kaliti) faqat o'z guruhlarida (`src/scope.mjs`).

## 1. Seminar konstruktori

### Reja shakli
`plan: [{ k, n }, ...]` — bosqichlar tartibi va har bosqichdagi element soni. Server me'yorlaydi (`normPlan`):

| Fan | Turlar (`k`) | Chegaralar `[min, max, standart]` |
|---|---|---|
| JH (`jh`) | `a` ⚡ Blits, `b` 📋 Brifing, `c` 🔬 Ekspertiza, `d` 🗃 Kartoteka, `T` 🗂 Tasnif, `J` 🔗 Juftlash, `D` ⚔️ Duel, `z` ⚖️ Verdikt | a 1–10 (8), b 1–8 (6), c 1–8 (4), d 1–8 (4), z 1–4 (2), T 2–12 (6), J 1–3 (1), D 3–9 (9) |
| Arena (DHN va b.) | `a` ⚡ Blits, `b` 📂 Vaziyat, `J` 🔗 Juftlash, `D` ⚔️ Duel, `T` 🗂 Tasnif, `Y` ☄️ Atamalar yomg‘iri | a 4–20 (10), b 1–6 (3), J 1–4 (2), D 3–9 (9), T 3–12 (6), Y 4–30 (10) |

- Ko'pi bilan **5 bosqich** (o'rinlar `a b c d z` — ball va dalil chegarasi o'rin bo'yicha, `site/score.js` o'zgarmagan).
- **JH: Verdikt (`z`) doim oxirida** — rejaning qayerida bo'lsa ham oxiriga ko'chadi, berilmasa ham qo'shiladi; qolgan bosqichlar ≤ 4.
- **Arena: yakuniy bosqich yo'q** (`z` turi yo'q; 5-bosqich `z` o'rnida oddiy bosqich sifatida yuradi; ovoz/SOYA/dalil yo'q).
- `D` soni 3 ga karrali (3 raund × 3). `J` soni — **to'plamlar** soni (har to'plam 4 juft, 60 s).
- Element topilmagan bosqich tashlab ketiladi (masalan, missiyada juftlash yo'q bo'lsa).

### `ses.tpl` — turlar, shablonlar
So'rov: `{ a:'ses.tpl', gr }` yoki `{ fan:'dhn' }`; ixtiyoriy `mid` (JH missiya) yoki `ts: ['d01',…]` (arena mavzulari) — mavjud elementlarga moslash.
Javob:
```json
{ "ok":1, "fan":"jh", "max":5, "zLast":1, "adv":6,
  "kinds":[{ "k":"a","ic":"⚡","n":"Blits","u":"savol","min":1,"max":10,"def":8,"sec":24,"av":10 }, …],
  "tpl":[{ "id":"klassik","n":"Klassik","plan":[{"k":"a","n":8},…,{"k":"z","n":2}],"min":23 },
         { "id":"oyinli","n":"O‘yinli","plan":[…],"min":17 },
         { "id":"tezkor","n":"Tezkor","plan":[…],"min":13 }],
  "auto":{ "id":"avto","n":"Avto" } }
```
`sec` — bitta element o'rtacha vaqti (s), `av` — mavjud elementlar soni (mid/ts berilganda), `min` — taxminiy davomiylik (daqiqa: elementlar × (vaqt + 6 s ochilish + 2 s) + har bosqichga 40 s).
Shablonlar: JH — Klassik `a8 b6 c4 d4 z2` (~23 daq), O‘yinli `a8 J1 T6 D9 z1`, Tezkor `a10 D9 z1` (~13–15 daq); arena — Klassik `a10 b3 J2 T6`, O‘yinli `Y10 J2 T6 D9 b2`, Tezkor `a10 Y8 J1 b2` (~13–15 daq).

### `ses.open` (o'zgardi)
- JH: `{ a:'ses.open', gr, mid, plan:[{k,n},…] }` — aniq reja. `plan:'auto'` (eski «Avto», `makePlan`) va `plan:['T','a',…]` (eski) ishlaydi.
- Arena: `{ a:'ses.open', gr:'DHN', mid:'dmx', ts:['d01','d02'], plan:[{k,n},…] | 'auto' }`. `plan` berilmasa — eski Blits + Vaziyat (`na`, `nb`).
- `drv:1` — xona boshidan server boshqaradigan rejimda (birinchi `ses.cmd` ham shuni yoqadi).
- Javobga qo'shildi: `est` (daqiqa), `plan` ({o'rin: tur}). Xonaga yoziladi: `by` (egasi: `'*'` admin yoki ustoz id), `drv`.
- Konstruktor rejasi «oxirgi reja» sifatida saqlanadi (`lp33_<egasi>_<fan>`) — «1 bosishda seminar».

`ses.plan` (lobbida rejani almashtirish): `{ room, plan:[{k,n},…] }` — konstruktor rejasi; arena xonasida `plan` siz — arena «Avto».

### «Mening rejalarim»
- `{ a:'ses.plans', fan? }` → `{ ok, list:[{ id, n, fan, plan, ts, min }], last:{ jh:{plan,min}, dhn:{…} }, max:20 }`
- `{ a:'ses.plan.save', name, fan:'jh'|'dhn'|…, plan, id? }` → `{ ok, plan:{ id, n, fan, plan, ts, min } }` (id berilsa — yangilaydi; 20 tadan oshsa `err:'full'`)
- `{ a:'ses.plan.del', id }` → `{ ok }` / `{ err:'none' }`
Egasi bo'yicha alohida (admin — `*`, ustoz — o'z id si).

## 2. Arena bosqichlari — savol shakllari (`st.q`, mijoz renderlari JH bilan bir xil)
Hammasi `publicQuestion` shaklida: `{ id, typ, t, st, sec, s (manba), o, g?, l?, ttl? }`; to'g'ri javob (`c`) va izoh (`iz`) — faqat javob ochilganda.

| Tur | id | Shakl | Javob (`ans.v`) |
|---|---|---|---|
| ⚡ Blits `a` | `dh_<id>` (DQ) | `typ:'tf'` yoki `'mc'` | variant indeksi |
| 📂 Vaziyat `b` | `dh_<id>` (kazus) | `typ:'mc'` | indeks |
| ⚔️ Duel `D` | `dh_<id>` (DQ mc/tf) | `typ:'mc'`/`'tf'`; arena guruhida 1 jamoa — duel juftligi yo'q, oddiy tez savollar | indeks |
| 🔗 Juftlash `J` | `dh_j.<mavzu>.<k>` | `typ:'pair', g:'J', l:[4 atama], o:[4 ta'rif], t:'Atamani ta’rifi bilan juftlang'` — JH juftlash bilan bir xil | `"2,0,3,1"` (chap i → o'ng indeks), qisman ball |
| 🗂 Tasnif `T` | `dh_t.<kartochka>` | `typ:'mc', g:'T', ttl:'Qaysi mavzuga tegishli?', t:<atama>, o:[2–4 mavzu nomi]` — JH tasnif kabi | indeks |
| ☄️ Yomg‘ir `Y` (yangi) | `dh_y.<kartochka>` | `typ:'mc', g:'Y', ttl:'Atamani toping', t:<ta'rif>, o:[4 atama], sec:15` | indeks |

Mavzu savatlari (Tasnif): mavzular ketma-ket uchtadan guruhlanadi (d01–d03, d04–d06, …). Y/J/T elementlari kartochkalardan (`A.K`) server yuklanishida yasaladi va `QA` ga **sanalmaydigan** xossa sifatida qo'shiladi (`bank.all` ga kirmaydi; eski shtab ularni chiza olmaydi — yangi pult/doska `st.q` dan oladi). Boshqa arena fanlari (XOH, KH, …) uchun ham shu turlar ishlaydi.

## 3. Doska — QR bilan ulash, faqat ko'rish
1. Doska: `{ a:'dk.qr', dev }` (dev — brauzerdagi 24–64 belgili tasodifiy id) → `{ ok, code, exp, q }`. **QR ga `q` yoziladi**: `https://t.me/<bot>?startapp=dk_<20 belgi>` (bot nomi bo'lmasa `APP_URL/panel?dk=<kod>`). 10 daqiqa; yangisi so'ralsa eskisi bekor.
2. Ustoz telefoni: `Telegram.WebApp.showScanQrPopup` → natija satri → `{ a:'dk.pair', tok, scan:<satr>, name:'2-xona doskasi' }` → `{ ok, id, name, exp, v:1 }`. (Oddiy kamera bilan skanerlansa Mini App `startapp=dk_<kod>` bilan ochiladi — C2 shu satrni `scan` qilib yuborsin.) Noto'g'ri/eskirgan — `err:'code'`.
3. Doska: `{ a:'dk.poll', dev }` (har 2–3 s) → `{ ok, tok, exp, name, who, v:1 }` (bir marta).
4. Doska: `{ a:'dk.live', tok }` → `{ ok, rooms:[{gr, room, mine?, fan?, c}], cur, top, name, nm, v:1, home }` — **`cur`** — doska egasi ochgan eng so'nggi xona (bo'lmasa birinchisi): doska o'zi shunga ulanadi. `nm` — doska nomi.
5. Doska WebSocket: `GET /api/ws?room=<cur>&role=t` → `{ id:1, a:'auth', tok }` → `{ id:1, r:{ ok:1, v:1 } }` va darhol `{ t:'bd', d }`. So'rash: `{ id, a:'bd' }` → `{ id, r:<d> }`. Boshqa har qanday amal → `{ err:'role' }`.
6. HTTP zaxira: `{ a:'dk.view', tok, room }` → `d` bilan bir xil.

Ko'rish kaliti bilan faqat: `whoami`, `dk.live`, `dk.view`, `logout` (qolgani — `err:'role'`, jumladan `ses.push`, `ses.cmd`, `ses.end`, `ses.data`, `bank.all`, `cfg`). `dk.list` da `v:1`. `{ a:'dk.name', id, name }` — nomni o'zgartirish. Eski 4 raqamli juftlash (`dk.new` / `dk.pair {code}`) va eski doska kaliti (seminar yurituvchi, `DK_A`) — o'zgarmagan (orqaga moslik); eski kalit `ses.cmd`/`ses.watch` ni chaqira olmaydi.

### Doska holati `d` (`{t:'bd'}`)
Talaba telefonidagi umumiy `st` holati (sid siz; `kk` olib tashlangan) + `x`:
```json
{ "ok":1, "ph":"q", "stg":"a", "kind":"Y", "qi":0, "qn":4, "open":"dh_y.12", "reveal":0, "pz":0, "lk":0, "ended":0, "n":24,
  "q":{ "id":"dh_y.12","typ":"mc","g":"Y","t":"…","o":["…"],"left":11234, "c":2, "iz":"…" },   // c, iz — faqat reveal=1 da
  "res":{…}, "tot":[…], "fin":{…}, "plan":{…}, "teams":[…], "snd":1, "mus":1, "rk":1?, "qr":1?, "drv":1?,
  "x":{ "snd":1, "mus":1, "aa":1, "rk":0, "qr":0, "drv":1, "url":"https://doyse.uz/talaba?room=ABCDE", "ns":5, "pos":1,
        "ans":17, "act":24,                                   // savol ochiq bo'lsa — javob berganlar / faol talabalar
        "race":[{ "n":"BAYT","p":72.4,"m":6 }], "top":[{ "n":"Ism","t":"BAYT","p":88,"ok":7,"mvp":1 }] } }   // reveal / se / end / rk da
```
`x.ns` — bosqichlar soni, `x.pos` — joriy bosqich tartib raqami (1 dan).

## 4. Pult (ustoz telefoni) — server boshqaradi
### `ses.cmd`
`{ a:'ses.cmd', tok, room, c, at?, v?, left? }` → `{ ok, st, res?, end?, id? }` yoki `{ err }`.

| `c` | Ish |
|---|---|
| `next` | Asosiy tugma: lobbi → 1-bosqich 1-savol; savol (javob ochilmagan) → javobni ochish; ochilgan → keyingi savol / bosqich yakuni (`se`, natija serverda); `se` → keyingi bo'sh bo'lmagan bosqich; JH oxirgi bosqichdan keyin → «SOYA kim?» ovozi (`vote` → `ve`) → yakun; arena — oxirgi bosqichdan keyin yakun |
| `reveal` | Javobni ochish |
| `pause` / `resume` / `pz` (almashtirish) | Pauza (faqat savol fazasida); davomda ochilgan javobdan keyingi 6 s qaytadan |
| `t15` | +15 s |
| `lock` | Talaba ekranlarini qulflash/ochish (qulfda avtomatik o'tish yo'q) |
| `rank` | Reytingni doskada ko'rsatish/yopish (`rk`; ko'rsatilganda avtomatik o'tish to'xtaydi) |
| `qr` | Katta QR ni doskada ko'rsatish (`qr`) |
| `snd` / `mus` | Effektlar / fon musiqasi (standart yoqilgan) |
| `aa` | Avtomatik keyingi savol (standart yoqilgan) |
| `end` | Yakunlash (arxiv, liga, hisobot — `ses.end` bilan bir xil) |

- `at` — telefonda ko'ringan holat kaliti (`st.at`, masalan `"q:0:3:1"` = ph:si:idx:reveal). `next`/`reveal` da mos kelmasa — `{ err:'stale', st }` (kechikkan ikkinchi bosish ikki qadam o'tkazmaydi).
- `v` — bayroq uchun aniq qiymat (0/1). `left` (ms, 1000–600000) — `next` da savol vaqti (ixtiyoriy).
- Bajariladi xonaning RoomHub'ida navbat bilan (taymer bilan to'qnashmaydi). WebSocket orqali ham (`{id, a:'ses.cmd', c}`, `role=t` ulanish).

`st` (pult holati):
```json
{ "ph":"q","si":0,"stg":"a","kind":"Y","idx":2,"qn":4,"ns":5,"reveal":0,"pz":0,"lk":0,"rk":0,"qr":0,"snd":1,"mus":1,"aa":1,
  "dl":1760000000000,"left":12000,"ended":0,"drv":1,"at":"q:0:2:0","sv":1760000000000 }
```

### Server taymeri (telefon uxlasa ham)
`drv` xonada RoomHub alarm: savol muddati + 3 s (GRACE) → javob ochiladi; **hamma faol talaba javob bergan** va savol ochilganiga ≥ 4 s → darhol ochiladi; javob ochilganidan **6 s** → keyingi savol (yoki bosqich yakuni, natija serverda). Pauza / qulf / reyting ko'rsatilganda — to'xtaydi. Bosqich yakunidan keyingi bosqichni ustoz boshlaydi (`next`) — 06.10 qarori. Hisob-kitob va ball — eski `ses.push` orqali, o'zgarmagan.

### `ses.pult`
`{ a:'ses.pult', tok, room }` →
```json
{ "ok":1, "gr":"DHN", "mid":"dmx", "mnom":"…", "fan":"dhn", "plan":{…}, "st":{…pult holati…},
  "q":{ …publicQuestion…, "c":2, "iz":"…", "left":12000, "bonus":0 },          // to'g'ri javob — faqat ustozga
  "cnt":{ "ans":17, "act":24, "ok":11, "all":25 },                                // javob berdi / faol (3 marta chiqqan — faol emas) / to'g'ri / jami
  "miss":[{ "n":"Ism Familiya", "t":"BAYT", "sids":["…"] }],                     // javob bermaganlar (ism-ism)
  "out":[{ "n":"…", "t":"…", "ex":2, "lt":1760000000000, "lock":0, "sids":["…"] }],   // ilovadan chiqqanlar (oxirgisi birinchi; lock — 3 marta, javob yopiq)
  "bd":1,                                                                        // ulangan doskalar soni
  "res":{…}|null }                                                               // se fazasida bosqich natijasi
```
Yangilash: pult WebSocket'ida `{t:'chg'}` kelganda (debounce ~300 ms) va `{t:'ba'}` — faqat sanoq.

### `ses.watch` — «👀 Ustoz kuzatyapti»
`{ a:'ses.watch', tok, room, sid | sids:[…] }` (sids — `miss[].sids` / `out[].sids`, ≤ 10) → `{ ok, n }` — signal yetgan qurilmalar soni (bitta qurilmaga 15 s da 1 marta; ulanmagan bo'lsa `n:0`). Bot xabari emas.

### Talaba ilovasi (`st` ga qo'shilgan maydonlar)
`snd`, `mus` (0/1), `rk?`, `qr?`, `drv?`, `aa?`. Yangi WebSocket xabari: `{ t:'watch', m:'👀 Ustoz kuzatyapti', ts }` — ovozsiz ko'rsatish.

### WebSocket xabarlari (umumiy)
| Kimga | Xabar |
|---|---|
| talaba (`role` siz) | `{t:'st', d}` (avvalgidek), `{t:'watch', m, ts}` (yangi) |
| pult/shtab (`role=t`, ustoz kaliti) | `{t:'chg', k}` (avvalgidek), `{t:'ba', q, n, of}` (yangi: javob berganlar soni), RPC `ses.cmd`, `ses.pult`, `ses.watch` |
| doska (`role=t`, QR kaliti → `v`) | `{t:'bd', d}`, `{t:'ba', q, n, of}`; RPC faqat `bd` |

## 5. Dars hisoboti
- Seminar yakunida avtomatik: admin(lar) va shu guruh ustoziga bot xabari (`capTake 'must'`), eski «Seminar hisoboti» o'rniga:
  davomat x / y (y — botdagi a'zolar ∪ ro'yxat ∪ kelganlar), o'rtacha %, eng qiyin savol (to'g'ri %), jamoalar (JH), yulduzlar, ortda qolganlar (< 50% yoki 2+ chiqish), kelmaganlar.
- `{ a:'ses.report', tok, room }` → 
```json
{ "ok":1, "gr":"103", "mid":"m03", "mnom":"…", "fan":"jh", "room":"ABCDE", "id":"ABCDE_1760…", "d":"2026-10-11", "t0":…, "t1":…, "min":31,
  "att":{ "x":22, "y":24, "absent":["…"] }, "avg":74, "hard":{ "t":"…", "ok":38, "n":22 },
  "teams":[{ "n":"BAYT","p":41.2 }], "stars":[{ "n","t","pct","p","ex","mvp","miss" }], "behind":[{ … }], "text":"<bot matni (HTML)>" }
```
`pct` — to'g'ri javoblar ÷ seminar savollari (bekor qilinganlarsiz), `miss` — javob berilmagan savollar. Davom etayotgan xonada — joriy holatdan.

## 6. Zaif mavzular xaritasi
`{ a:'sem.weak', tok, gr?, days?=14 (1–60), fresh? }` → 
```json
{ "ok":1, "groups":["103","104"], "days":14, "rooms":6,
  "topics":[{ "id":"m03","n":"3-mavzu. …","fan":"jh","a":420,"pct":61 }],
  "m":{ "m03":{ "103":{ "n":210,"pct":58 }, "104":{ "n":210,"pct":64 } } },
  "weak":[{ "t":"m07","n":"…","gr":"104","pct":31 }], "ts":…, "cached":1? }
```
Manba — yakunlangan seminarlar (`arch` → xonalar → `log` javoblari, guruhlab hisoblanadi), mavzu: JH — missiya (`m03`), arena — mavzu (`d02`). Ustoz — faqat o'z guruhlari. Natija kv da 1 soat keshlanadi (`fresh:1` — qayta hisoblash).

## 7. Maqtov / eslatma (bot DM)
- Tayyor matn: `{ a:'stud.nudge', tok, gr, name, k:'p'|'r', pct?, topic?, dry:1 }` → `{ ok, name, text }`
- Yuborish: `{ a:'stud.nudge', tok, gr, name, k, text }` (ustoz tahrirlagan, ≤ 700) → `{ ok, name }`. Xabar: «👏/🔔 Ustozingizdan xabar» + matn.
- Cheklovlar: bitta talabaga 6 soatda 1 (`err:'often', next`), ustozga kuniga 40 (`err:'limit'`), talabaning kunlik bot limiti (`capTake 'norm'`, `err:'cap'`), topilmasa `err:'nf'`.
- Jurnal: `{ a:'stud.nudge.log', tok, gr }` → `{ ok, list:[{ ts, by, n, k, x }] }` (oxirgi 100).

## 8. Seminar yordami — ½ 50/50 va 💡 maslahat (do'konda sotib olinadi, S1 `useHelp`)
`{ a:'ses.help', room, sid, stok (yoki gr+name+pin), kind:'50'|'hint', q? }` →
`{ ok, kind:'50', q, hide:[i, j] }` · `{ ok, kind:'hint', q, hint:'💡 …', hide?:[i] }`.
- Faqat ochiq savolda (ph `q`, javob ochilmagan, pauza/qulf emas, muddat o'tmagan), xonaga qo'shilgan (`join`), javob bermagan, 3 marta chiqmagan talaba.
- **Bosqichda 1 ta** (har qanday turi) — talaba profili (pk) bo'yicha. Yozuv: `log` `kind='help'`, `a={k, s:bosqich, pk, h?}`; shart va yozuv bitta atomar `INSERT … SELECT … WHERE NOT EXISTS`. Keyin `useHelp` (inventar −1); inventar bo'lmasa yozuv o'chiriladi.
- **50/50**: faqat bitta javobli `mc`, ≥ 4 variant — 2 ta tasodifiy noto'g'ri variant (to'g'risi hech qachon). `tf` (2 variant), `multi`, `num`, `err`, `ev` — yo'q.
- **Maslahat** (`mc`, `tf`, `num`, `err`, `ev`): (1) JH savoli manbasidagi JK moddasining **nomi** («💡 JK 26-modda — «…»») — manba qatori savolda allaqachon ko'rinadi, nomi yangi ma'lumot; nomda to'g'ri variant matni yoki variantda modda raqami bo'lsa ishlatilmaydi; (2) aks holda (≥ 3 variant, `tf` emas) — bitta noto'g'ri variant olib tashlanadi (`hide`); (3) `tf`/`num` uchun moddasiz maslahat yo'q (bitta variantni olib tashlash = javob) → `type`, inventar sarflanmaydi.
- Yordamsiz: Verdikt (JH `z`) va o'yin elementlari (T/J/D/Y, `q.g`).
- **Ball**: 50/50 bilan berilgan to'g'ri javob — savol balining ko'pi bilan 50% (`site/score.js` `HELP50 = 0.5`, tezlik bonusi ham); to'g'ri javoblar soni va jamoa/guruh foizi (dalil chegarasi) o'zgarmaydi. Maslahat balga ta'sir qilmaydi.
- Xatolar: `kind`, `room`, `sid`, `auth`, `ko` (Talaba ko'zi), `closed`, `kicked`, `type`, `nojoin`, `cheat`, `answered`, `used`, `none` (inventarda yo'q).
- Pult: `ses.pult` → `cnt.hp5`, `cnt.hpn` — xonada ishlatilgan 50/50 va maslahatlar soni. Eski shtab (`ses.data`) `help` qatorlarini olmaydi.
- Talaba ilovasi (`site/talaba.html` `lvHelp`): savol ostida «½ 50/50 (n)» va «💡 Maslahat (n)» (inventar — `v33.home` `inv.h5/hn`), 0 bo'lsa yoki bosqichda ishlatilgan bo'lsa — o'chiq, «Do‘konda sotib olish» havolasi; 50/50 — variantlar xiralashadi, maslahat — chip.

## Mijozlar uchun eslatma
- **C2 (panel)**: konstruktor — `ses.tpl` + `ses.plans`; ochish — `ses.open {plan:[…], drv:1}`; pult — `ses.cmd` (`at` bilan), `ses.pult` (`chg`/`ba` da), `ses.watch`; QR — `showScanQrPopup` → `dk.pair {scan}`; `startapp=dk_<kod>` bilan ochilsa ham `dk.pair {scan:'dk_<kod>'}`; hisobot — `ses.report`, xarita — `sem.weak`, maqtov — `stud.nudge`.
- **C3 (doska)**: `dk.qr` → QR(`q`) → `dk.poll` → `dk.live` (`cur`) → WS `role=t` + `auth` → `{t:'bd'}` / `{t:'ba'}`; uzilsa `dk.view`. Ovoz — `x.snd`/`x.mus`, reyting — `x.rk` + `x.race`/`x.top`, katta QR — `x.qr` + `x.url`.
- **C1 (talaba)**: `{t:'watch'}` ni ko'rsatish; arena bosqichlari: `g:'Y'` (yangi, `mc` kabi), `g:'J'` (`pair`), `g:'T'` (`mc`) — JH renderlari.

## Hisobot (S2)
- Server boshqaradigan rejim faqat `ses.cmd` ishlatilgan (yoki `drv:1` bilan ochilgan) xonada yoqiladi; eski shtab (`ses.push`) va bot pulti avvalgidek ishlaydi. Bir xonani bir vaqtda eski shtab va yangi pult boshqarmasin.
- Hisobot `results.mjs` dagi 2 joyda eski `notifyTeachers('tReport')` o'rniga `semReportSend` (S2 paketidan tashqari fayl — minimal o'zgarish).
- Kartochkalardan yasalgan Y/J/T elementlari cron'dagi `closeStale` yo'lida ham `QA` da (modul yuklanishida) — arxiv matni va ball to'g'ri.
- Arena guruhlari bitta jamoali (`arenaAutoSetup`) — Duel juftligi va «jamoaviy» yomg'ir amalda hamma birga o'ynaydi; jamoa ko'p bo'lsa ham arena xonasida duel juftligi hisoblanmaydi (sardor/duel bloki `!r.fan` sharti bilan, o'zgartirilmadi).
