# admin.doyse.uz — inventar va ko'chirish tartibi

Holat: 14.11.2026, 1-bosqich. Bu hujjat ikki eski adminni sanaydi: DOYSE shtabi (Worker + D1) va A+ admini (Next.js + Supabase).
Pastdagi 5- va 6-bo‘limlar — to'liq ro'yxatlar (har funksiya, qaysi API/RPC, o'qish yoki yozish).

## 1. Xulosa

| | DOYSE shtabi | A+ admini | Jami |
|---|---|---|---|
| Funksiyalar | 188 (server `ADMIN` xaritasi) | 89 (+ 3 ta havola sahifa) | **277** |
| Faqat o'qish (R) | 68 | 25 | 93 |
| Yozish (W) | 120 | 64 | 184 |
| UI'siz (faqat API) | 43 | — | |
| Kirish | `POST /api {a, tok}`; `tok` — Telegram Mini App (`tg.alogin`) yoki sayt sessiyasi (`web.admtok`), faqat `SAYT_ADMINS` | Supabase Auth (cookie) + `profiles.role` / `profiles.perms[]` | |
| Foydalanuvchi kaliti | `tg_user.tg` (Telegram ID) | `profiles.telegram_id` | Telegram ID |
| Premium | `sub.until` (ms) | `subscriptions` (`starts_at ≤ now < ends_at`) | |
| To'lovlar | `pay` (`amount`, `status`) | `payments` (`amount_uzs`, `status`) | |
| Guruhlar | **jadval yo'q**, kv: `groups`, `cfg_<gr>` | `groups` (`archived_at is null` = faol), `group_members.paid_until` | |

**1-bosqichda qilingan (yangi ilovada, faqat o'qish):** 3 ta ekran — umumiy ko'rsatkichlar, foydalanuvchini qidirish, foydalanuvchi kartasi (DOYSE + A+ yonma-yon).
Bu eski funksiyalardan quyidagilarning o'qish qismini qoplaydi: DOYSE `pn.today` (qisman), `stud.find`, `stud.card` (qisman), `leads.list` (Telegram ID bo'yicha); A+ #2 «Umumiy statistika» (`admin_stats()`), #3 «Ro'yxat, qidiruv», #5 «Profil kartasi» (qisman). Jami ≈ 7 ta R funksiya.
Yozish amallari (W) — hali bittasi ham yo'q (ataylab).

## 2. Ko'chirish tartibi (bosqichlar)

Qoida: avval o'qish, keyin xavfsiz yozish, oxirida pul va ommaviy xabar. Har yozish amali — tasdiq oynasi + jurnal (`admin_log` / kv `al_*`).

| Bosqich | Nima | DOYSE amallari | A+ funksiyalari | Kerak |
|---|---|---|---|---|
| **1 (shu)** | Kirish, ko'rsatkichlar, qidiruv, karta | `pn.today`, `stud.find`, `stud.card`, `leads.list` (o'qish) | #2, #3, #5 | Worker: 3 ta yangi `/api/admin/*` (4-bo‘lim) |
| **2** | Hamma ro'yxatlar (o'qish): to'lovlar navbati, obunalar, guruhlar, so'rovlar, jurnal | `pay.list`, `sub.list`, `plan.get`, `srv.stat`, `al.list`, `mem.list`, `tg.linked` | #18, #22, #41, #66, xodimlar #16, ulush #40 | Worker'da admin kaliti bilan qisqa muddatli `tok` berish yo'li (4-bo‘lim, B) |
| **3** | Xavfsiz yozish: bloklash/ochish, rol, guruhga qo'shish, shikoyat yopish | `stud.*` (merge'siz), `mem.*`, guruh sozlamalari | #6, #9, #11–12, #15, #50 | Har amal tasdiq + jurnal |
| **4** | Pul: to'lovni tasdiqlash/rad, Premium berish/olish, narxlar | `pay.approve`, `sub.grant`, `plan.set`, `ust.pul.pay` | #7–8, #14, #19–21 va To'lovlar bo'limi | Ikki bosqichli tasdiq |
| **5** | Ommaviy xabar va kontestlar | `bc.*`, `tg.post`, `ham.post`, `dhn.*.send` | Broadcast, E'lonlar, Kontestlar bo'limlari | Avval sinov yuborish (bc.test) majburiy |
| **6** | Qolganlari: kontent, seminar, doska, liga, zaxira, cron | 34 + 27 + 8 + 9 + 6 + 5 | Kontent, Manbalar, Lidlar | — |
| **Ko'chirilmaydi** | Eskirgan bir martalik | `roster.runV2`, `roster.run105`, `fix.v3`, `dhn.setup`, `arch.add` | — | — |

Eski panellar (`shtab.html`, `panel.html`/`panel33.js`, sayt `#/admin`, A+ `/admin`) har bosqich tugagach o'sha bo'lim bo'yicha yopiladi, birdaniga emas.

## 3. Yangi ilova qanday ishlaydi (1-bosqich)

- Kirish: Cloudflare Access `Cf-Access-Jwt-Assertion` JWT imzosi, issuer, `aud` va muddati tekshiriladi (`src/lib/auth.ts`). Access emaili `ADMIN_EMAILS` orqali Telegram ID'ga bog'lanadi va u `SAYT_ADMINS` da bo'lishi shart.
- Har ma'lumot o'quvchi funksiya o'zi `requireAdmin()` chaqiradi (layout'ga tayanmaydi).
- DOYSE ma'lumoti: Worker'ning yangi `/api/admin/*` yo'llari, `x-admin-key` sarlavhasi bilan (server→server).
- A+ ma'lumoti: Supabase service role (`SUPABASE_SECRET_KEY`), faqat serverda.
- Umumiy shakllar: `packages/api/src/admin.ts` (zod). Bir tomon ishlamasa, ikkinchisi baribir ko'rinadi.
- Lokal: `ADMIN_DEV=1` (faqat `next dev` + localhost so'rovi) va `ADMIN_MOCK=1` (soxta ma'lumot).

## 4. Kerakli yangi API'lar

### A. DOYSE Worker (`apps/api`) — 1-bosqich uchun, faqat o'qish

Hammasi `GET`, sarlavha `x-admin-key: <DOYSE_ADMIN_KEY>` (Worker siri, `crypto.subtle.timingSafeEqual` bilan solishtirish), CORS yo'q (server→server), javob zod sxemasi `packages/api/src/admin.ts` da.

| Yo'l | Javob (sxema) | Manba (D1/kv) |
|---|---|---|
| `/api/admin/overview` | `DoyseOverview` `{users_total, users_new_today, premium_active, payments_month_uzs, payments_month_n, groups_active}` | `tg_user` (`st='ok'`), `sub.until > now`, `pay status='paid' and done >= oy boshi`, kv `groups` |
| `/api/admin/users?tg=…` yoki `?q=…` | `DoyseUserHit[]` `{tg, name, username}` (≤20) | `tg_user` (tg teng yoki `name like`) |
| `/api/admin/user?tg=…` | `DoyseUserStatus \| null` `{tg, name, username, rol, tarif, premium_until, created_at, last_seen, groups[], payments[]}` | `tgu`, `sub`, `pay` (oxirgi 10), kv `groups` |

Eslatma: `tg_user` da username ustuni ko'rinmadi — bo'lmasa `null` qaytsin. `rol` — `abituriyent|talaba|ustoz|ekspert` yoki `null`.

### B. DOYSE Worker — 2-bosqichdan boshlab

Eski 188 amalni qayta yozmaslik uchun: `POST /api/admin/token` (`x-admin-key` + `x-admin-tg`, tg `SAYT_ADMINS` da bo'lsa) → 15 daqiqalik oddiy panel `tok`. Keyin yangi ilova serverdan `POST /api {a, tok}` ni proksi qiladi; jurnal (`logAdmin`) o'zgarishsiz ishlaydi.

### C. A+ / Supabase

- `admin_stats()` hozir service role bilan chaqiriladi — ichida `auth.uid()` / admin tekshiruvi bo'lsa, service role uchun ruxsat kerak (sinalmagan).
- `profiles.telegram_id` ga indeks bor (unique) — qidiruv uchun yetarli. Ism qidiruvi `ilike` — ko'p foydalanuvchida `pg_trgm` indeksi foydali (shart emas).
- Yozish bosqichlarida A+ RPC'lari `p_admin uuid` kutadi: yangi admin uchun `profiles` da egasining `id` si ishlatiladi (Telegram ID orqali topiladi).

---

## 4a. Matnlar va sozlamalar — qayerda turadi (8-poll, 3-qaror)

| Nima | Qayerda | Panelda | Amal |
|---|---|---|---|
| DOYSE fan nomlari | kod `apps/api/src/fan.mjs` FAN_DEF + kv `fanlar[id].n` ustidan yoziladi | **Ha** — «Matnlar va sozlamalar» | `adm.fan.name` (yangi, gateway) |
| DOYSE fanni ochish/yopish | kv `fanlar[id].st` | Ha | `fan.open` (ochilganda «xabar ber» bosganlarga xabar) |
| DOYSE tarif narxlari, to'lov usullari, chegirma, karta matni | kv `plan` | **Ha** — oldin/keyin bilan | `plan.set` |
| DOYSE guruh: bepul / faqat Premium / masofaviy | kv `cfg_<gr>` | Ha | `plan.free`, `plan.ponly`, `grp.*` |
| DOYSE yangiliklar | kv `news` | Ha | `news.add`, `news.del`, `news.set` |
| DOYSE «seminarga faqat bot orqali» | kv `tgreq` | Ha | `tg.req` |
| A+ bot matnlari (salom, ertalab, kechqurun) | Supabase `app_settings.bot_texts` | **Ha** | `saveBotTexts` |
| A+ e'lonlar (bannerlar, karusel) | `announcements` | Ha | `saveAnnouncement`, `setAnnouncementStatus`, `deleteAnnouncement` |
| A+ karta, Payme, billing, imtihon sanasi, Premium klub | `app_settings` | Ha | `savePaymentSettings`, `savePaymeSetting`, `setBillingMode`, `setExamDate`, `setPremiumKlub` |
| A+ tariflar, promo-kodlar | `plans`, `promo_codes` | Ha | `savePlan`, `togglePlan`, `createPromo` … |
| **DOYSE bot matnlari** (uz/ru/en, ~150 kalit) | **kod** `apps/api/src/i18n.mjs` | Yo'q | relizning oxirgi bosqichi: kv `txt_bot` ustidan yozish |
| **Sayt va Mini App matnlari, bannerlar, bo'lim nomlari** | **kod** `apps/web/site/*.html`, `apps/web/dizayn/platforma-v6/*.js` | Yo'q | oxirgi bosqich — `apps/web` ga tegadi (oldin xabar beriladi, kesh `V` oshiriladi) |
| Fan rangi/ikonkasi | kod FAN_DEF (kv `fanlar` ustidan yozish mumkin) | Yo'q | kerak bo'lsa `adm.fan.name` kabi |
| A+ sayt matnlari | kod `apps/aplus/src/**/*.tsx` | Yo'q | rejada yo'q |

## 5. DOYSE shtabi — to‘liq ro‘yxat

Manba: `apps/api/src/index.mjs` (router), 30 ta modulning `ADMIN_*` obyektlari. Mijozlar: `apps/web/site/shtab.html` (+`shtab21.js`, `shtab_dhn.js`, `shtab_dk.js`), `apps/web/site/panel.html` + `panel33.js` (v33 telefon paneli — asosiy joriy panel), `apps/web/site/doska.js`, `apps/web/dizayn/platforma-v6/admin.js`, `admin2.js`, `st6.js`, `st7.js`.
`center.js`/`center.mjs`, `st4.js`, `v19.js` — talaba (Mini App/sayt) kodi, admin amali yo'q.

**Jami: 188 admin amali** (server `ADMIN` xaritasi) — R: 68, W: 120. Bundan 43 tasining UI'si yo'q (faqat API orqali / qo'lda).
Kirish uchun alohida 6 ta PUBLIC amal (pastda).

#### 1. Transport

- Hammasi bitta endpoint: `POST https://doyse.uz/api`, `Content-Type: application/json`, tana `{ "a": "<action>", "tok": "<panel token>", ...params }`.
- Javob har doim HTTP 200 + JSON; xato — `{ "err": "auth" | "role" | "gr" | "unknown" | "slow" | "srv" ... }`. Muvaffaqiyat — odatda `{ "ok": 1, ... }`.
- Tana limiti 30 KB (admin `bk.import` — 2 MB). CORS: faqat `doyse.uz`, `www.doyse.uz`, `dosye.pages.dev` (+`EXTRA_ORIGIN`).
- GET: `/api?action=ping|stats|jonli|video|hamjamiyat|akst|ak|oyin|oyinlar|vid` — ommaviy, admin emas.

#### 2. Admin auth (bugun)

| Bosqich | Qanday |
|---|---|
| Panel tokeni | `tok` — tana maydoni (header/cookie emas). 48 belgi, 12 soat. kv `tk_<sha256(tok)>`: admin → qiymat = exp (son); ustoz → `{"e":exp,"t":"<ustoz id>"}`; doska → `{"e","t":"*"|id,"dk":1,"id"}`. |
| Tekshiruv | `index.mjs handle()`: `ADMIN[a]` bo'lsa `authOf(S, b.tok)` (`auth.mjs`). `null` → `{err:'auth'}`. `au.admin` → to'g'ridan-to'g'ri; aks holda `teacherCall()` (`scope.mjs`) — ustoz faqat o'z guruhlari (ROOM_A / GR_A / ID_A / FREE_A ro'yxatlari, qolgani `{err:'role'}`). Doska kaliti `dkGate()` bilan cheklanadi. |
| SAYT_ADMINS | `wrangler.toml [vars] SAYT_ADMINS = "1912830573"` (vergul/bo'shliq bilan ro'yxat). `siteAdmin(S,tg,u)` = `u.st==='ok' && !u.blocked && tg ∈ SAYT_ADMINS`. To'liq admin tokeni faqat shu shart bilan beriladi. |
| Yo'l A — Telegram Mini App | `{a:'tg.alogin', init:<Telegram.WebApp.initData>}` (`tg.mjs:626`). initData HMAC `BOT_TOKEN` bilan, 24 soat. `tg_user.r='t'` + SAYT_ADMINS → admin tokeni; `r='w'` → ustoz tokeni (`opt.tid`). Xato: `init`, `noteacher`, `noadmin`. shtab.html va panel33.js shu yo'l. |
| Yo'l B — sayt sessiyasi | Sayt sessiyasi `ws_<32 belgi>` (kv, 30 kun; Telegram bot orqali `web.login.*` yoki Google). `{a:'web.admtok', token:<SES>}` (`sayt4.mjs:117`) → SAYT_ADMINS bo'lsa `issueToken`. admin.js/admin2.js: `dy_adm` localStorage. (Mijozda `need:'code'` tarmog'i bor, serverda yo'q — o'lik kod.) |
| Yo'l C — parol | `login`/`setup`/`recover`/`chpw` (`auth.mjs`). Prodda admin uchun `{err:'tgonly'}` (faqat `TG_API` = 127.0.0.1 lokal testda). Ustoz paroli (tch.set) prodda ham ishlaydi → ustoz tokeni. IP blok: 5 xato → 15 daq. |
| Jurnal | Har admin amali `logAdmin()` → kv `al_<ts36>_<rnd>` (faqat `LOG_A` to'plamidagilar); `al.list` o'qiydi. «Uning nomidan» (`ko.start full`) — har amal jurnalga. |
| IP limit | `web.*`, `tg.alogin`, `pay.*` — IP bo'yicha (strict: 10, oddiy: 60) `ipSlow()`. |

Kirish PUBLIC amallari: `init` (R), `setup` (W), `login` (W), `recover` (W) — `auth.mjs`; `tg.alogin` — `tg.mjs:626`; `web.admtok` — `sayt4.mjs:117`.

#### 3. D1 jadvallar (asosiy)

| Ma'lumot | Jadval | Kalit / muhim ustunlar |
|---|---|---|
| Telegram foydalanuvchi | `tg_user` | `tg` PK (Telegram ID), `r` ('s' talaba, 't' admin-o'qituvchi, 'w' seminarchi ustoz), `st` ('ok' = ro'yxatdan o'tgan), `name`, `phone`, `gr`, `pk`, `lang`, `opt` (JSON: tid, promo...), `ts` (ro'yxat vaqti, ms), `seen`, `blocked` |
| Fan a'zoligi (profil) | `mem` | `pk` PK (`a:<gr>:<ism>` shakli), `tg`, `fan`, `gr`, `name`, `team`, `ts`; UNIQUE(tg, fan) |
| Birlashgan ko'rinish | `tgu` (VIEW) | mem ⨝ tg_user: `pk, tg, r, lang, name, phone, gr, sgr, fan, team, st, opt, ts, seen, blocked` |
| To'lov buyurtmalari | `pay` | `id` PK, `pk`, `gr`, `name`, `method` (click/payme/stars/manual/admin/gift), `amount` (so'm), `days`, `status` (new/pending/paid/cancel/refund), `ext`, `note`, `ts`, `done` |
| Obuna (Premium) | `sub` | `pk` PK, `until` (ms), `trial`, `src`, `ts` |
| Payme tranzaksiya | `ptx` | `id` PK, `oid` (pay.id), `amount`, `state` (1/2/-1/-2), `time/ctime/ptime/xtime`, `reason` |
| Ustoz ulushi | `ustpul` | `oid` PK, `ust` (ustoz tg), `tg`, `sum`, `ts`, `paid` |
| Faollik | `act` | (`pk`,`day`) PK, `n`, `ok` |
| Guruhlar | **jadval yo'q** — `kv`: `groups` (JSON massiv), `cfg_<gr>` (teams, open, free, ponly, masof, tmax, rosterList, jtok, freeUntil), `lg_<gr>` (liga), `or_<gr>` (ochiq xona), `rm_<kod>` (xona) |
| Ustozlar | **kv** `tch` (massiv: id, name, groups, on, s/h parol xeshi) |
| Seminar arxivi | `arch` (id, gr, ts, json), `log` (jonli xona hodisalari) |
| Boshqa | `kv` (k,v) — deyarli hamma sozlama; `stat` (day,k,n — so'rov/xato/rr hisoblagichlar); `snap_*` (zaxira); `cap`, `badge`, `ref`, `cres`, `duel`, `qpoll`, `qans`, `prog`, `tg_chat` (gr→chat), `tg_msg` |

#### 4. Statistika va user lookup — javob shakllari

#### `pn.today` — «Bugun» paneli (asosiy umumiy statistika) — `panel.mjs:28`
So'rov: `{a:'pn.today', tok, g?:'<gr>'}`. Javob:
```
{ ok, role:'a'|'t', day:'YYYY-MM-DD', groups:[...], sys:[...],
  active,          // bugun act da qatnashgan pk soni
  prem,            // sub.until > now soni
  newU,            // bugun ro'yxatdan o'tgan talabalar (admin: tg_user r='s' ts>=bugun)
  live:[{gr, room, pend:[...], lec?}],          // ochiq jonli xonalar = faol guruhlar
  sems:[{id, gr, ts, mid, n}],                  // bugungi seminarlar
  // faqat admin:
  revDay, revMon,  // tushum so'm (paid, method∉admin/gift/stars, gr≠'ak')
  pays:[{id, gr, name, amount, days, ts}],      // kutayotgan qo'lda cheklar
  qr,              // ochiq savol shikoyatlari soni
  a7:[{day, n}],   // 7 kunlik faollik
  alerts:{err, rr, req, obLeft, obErr},
  // bitta guruh tanlanganda:
  inactive:[...], hw:[{id, mnom, due, open, n, nd}] }
```

#### `plan.get` — tarif + pul statistikasi — `premium.mjs:597`
`{ ok, plan:{price, days, stars, trial, manual, click, payme, stars_on, manual_on, yr_price, yr_days, yr_on, team_pct, team_min, sale_pct, sale_until}, stat:{act, tri, sum, stars}, prov:{click, payme, stars, test} }` — `act` faol obuna, `tri` sinov, `sum` jami so'm tushum (stars/admin/ak'siz), `stars` Stars summasi.

#### `srv.stat` — server holati — `ops.mjs:207`
`{ ok, v, d1ms, today:{req, err, rr, ws, ...}, yday:{...}, day, limits:{req, doreq, d1w, d1r}, counts:{a (arch), p (prog), l (log), s (oxirgi snapshot kuni)}, rooms:[{gr, room, mid, ph, idle, joined, ws}], errs:[...], sv }`

#### `sayt.stats` — sayt/Hamjamiyat — `sayt4.mjs:187`
`{ ok, games, pub, wait, newDay, ugPlays, catPlays, feedDay, byType:{type:n}, creators:[{n,p}], ai:{usd, n}, aiLim, aiOn, reports }`

#### `GET /api?action=stats` — ommaviy (auth yo'q, 1 soat kesh) — `ops.mjs:88 pubStats`
`{ ok, n:{talaba, ustoz, dars, javob, t}, p:{m, y, trial}, fans:[{id, n, c, st, q, m}] }` — talaba = tg_user r='s' blocked=0; ustoz = r∈(t,w); dars = arch soni; javob = SUM(act.n).

#### User lookup
| Endpoint | So'rov | Javob maydonlari |
|---|---|---|
| `stud.find` (`teacher.mjs:304`) — ism bo'yicha | `{a, tok, q:'≥2 belgi', gr?}` | `{ok, list:[{gr, name, src:['ro‘yxat'|'bot'|'ilova'], pk}]}` (≤40, roster + mem + prog bo'yicha) |
| `stud.card` (`teacher.mjs:308`) — karta | `{a, tok, pk?, gr?, name?}` | `{ok, gr, name, pks, mpk, profile:{team, inRoster, variants, status, why, last, idle, alsoIn, tg:[{tg, name, ph:'…1234', lang, b, ts, seen}], premium, pays:[{id, method, amount, days, status, ts, done}]}, sum:{att,total,rate,semAvg,semSum,mvp,lp,ex}, seminars, practice:{days,n,ok,xp,recent}, quiz:{n,ok}, contests, duels, hw, mistakes, cheats, row}`; topilmasa `{err:'none'}` |
| `leads.list` (`leads.mjs:10`) — barcha bot talabalari (Telegram ID bilan) | `{a, tok, off?}` (1000 tadan) | `{ok, now, next, list:[{tg, name, phone, gr, lang, reg, step, ts, seen, blocked, last, n, prem, until, pays, ref}]}` — **Telegram ID bo'yicha alohida lookup endpoint yo'q**; leads.list yoki stud.card.profile.tg orqali |
| `stud.list` (`names.mjs:112`) | `{a, tok, gr}` | `{ok, list:[{name, sem, ..., flags:['cyr'|'one'|'fmt'|'sim'], sim?, canon}]}` |
| `sub.list` (`premium.mjs:691`) | `{a, tok, gr?}` | `{ok, now, list:[{gr, name, until, trial, src, on}]}` (≤300) |
| `pay.list` (`premium.mjs:623`) | `{a, tok, status?}` | `{ok, list:[{id, gr, name, method, amount, days, status, note, ts, done}]}` (≤200) |
| `tg.linked` (`tg.mjs:957`) | `{a, tok, gr}` | `{ok, list:[{n, ph, b}]}` |
| `mem.list` (`a31.mjs:141`) | `{a, tok, gr}` | `{ok, gr, tmax, teams:[{t, ..., list:[{pk,name}]}], none:[{pk,name}], req, jreq}` |

#### 5. Funksiyalar (188)

Ustun «ustoz ham» — `scope.mjs` bo'yicha seminarchi ustoz ham chaqira oladi (o'z guruhlari bilan cheklangan). Qolganlari — faqat SAYT_ADMINS admin. «D1 / kv» — handler tanasida ko'rinadigan jadvallar va kv kalit prefikslari (ichki funksiyalarga o'tganlari ko'rinmasligi mumkin).

#### Statistika (10)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Guruh faollik hisoboti | `act.report` | — (UI yo'q) | activity.mjs:501 | R | kv:lg_* | ustoz ham |
| Faol emaslar ro'yxati | `act.inactive` | — (UI yo'q) | activity.mjs:518 | R | kv | ustoz ham |
| Xona-guruh bog'lanishi | `act.rooms` | — (UI yo'q) | activity.mjs:551 | R | kv |  |
| DHN natijalari (guruh) | `dhn.report` | shtab_dhn.js | dhn.mjs:251 | R | tgu, kv:dhp_*,dhx_*,dhd_* | ustoz ham |
| Server holati (D1, limitlar, xonalar, xatolar) | `srv.stat` | shtab.html, panel33.js, admin2.js | ops.mjs:207 | R | arch, log, prog, snap_kv, stat, kv:or_*,rm_*,rn_*,errs* |  |
| Xatolar ro'yxatini tozalash | `srv.errclear` | — (UI yo'q) | ops.mjs:228 | W | kv:errs* |  |
| «Bugun» paneli (faol, Premium, tushum, jonli xonalar) | `pn.today` | panel33.js, admin2.js | panel.mjs:28 | R | act, arch, mem, pay, stat, sub, tg_user, kv:orl_*,rm_*,ob_stat* | ustoz ham |
| Sayt/Hamjamiyat statistikasi (o'yinlar, AI xarajati) | `sayt.stats` | admin.js | sayt4.mjs:187 | R | kv:feed*,cw_*,aib_* |  |
| Admin amallari jurnali | `al.list` | shtab21.js, admin2.js | shtab21.mjs:91 | R | kv |  |
| Kunlik hisobot (ko'rish / send:1 yuborish) | `teacher.daily` | — (UI yo'q) | teacher.mjs:294 | W | kv | TG send:1 da; ustoz ham |

#### Foydalanuvchilar (12)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Telegram akkaunt almashsa profillarni ko'chirish | `acct.move` | panel33.js, admin2.js | a31.mjs:223 | W | mem, ref, tg_user | XAVFLI |
| Bot foydalanuvchilari (lidlar) ro'yxati, 1000 tadan sahifa | `leads.list` | — (UI yo'q) | leads.mjs:10 | R | act, pay, ref, sub, tg_user | telefonlar bor |
| Guruh talabalari ro'yxati + ism belgilari | `stud.list` | shtab.html, panel33.js, admin2.js | names.mjs:112 | R | kv | ustoz ham |
| Talabalarni birlashtirish/qayta nomlash | `stud.merge` | shtab.html, shtab21.js, admin2.js | names.mjs:129 | W | act, arch, badge, log, pay, prog, sub, tg_user | XAVFLI: 8 jadval; ustoz ham |
| «Talaba ko'zi bilan»/«uning nomidan» token | `ko.start` | panel33.js, admin2.js | panel.mjs:81 | W | kv:sk_*,imp_* | imp — jurnalga; ustoz ham |
| Talabaga maqtov/eslatma (bot DM) | `stud.nudge` | panel33.js | sem33.mjs:670 | W | tgu, kv:ndl_* | TG DM; ustoz ham |
| Maqtov/eslatma tarixi | `stud.nudge.log` | — (UI yo'q) | sem33.mjs:689 | R | kv:ndl_* | ustoz ham |
| Talabani ism bo'yicha qidirish | `stud.find` | panel33.js, admin2.js | teacher.mjs:304 | R | kv | ustoz ham |
| Talaba kartasi (profil, to'lov, faollik) | `stud.card` | panel33.js, admin2.js | teacher.mjs:308 | R | kv | ustoz ham |
| Lidni boshqa guruhga ko'chirish | `lead.regroup` | — (UI yo'q) | tg.mjs:861 | W | kv | TG |
| Talabaning Telegram bog'lanishini uzish | `tg.unlink` | shtab.html | tg.mjs:947 | W | mem, tg_user, tgu |  |
| Guruhdagi Telegram bog'lanishlar | `tg.linked` | shtab.html | tg.mjs:957 | R | tgu |  |

#### To'lovlar (14)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Akademiya so'rovlari (kurs/sertifikat) | `ak.reqs` | admin2.js | akprog.mjs:134 | R | kv |  |
| Akademiya so'rovini bajarildi deb belgilash | `ak.req.done` | admin2.js | akprog.mjs:139 | W | kv |  |
| Chek rasmini ko'rish (Telegram file) | `pay.photo` | panel33.js, admin2.js | panel.mjs:69 | R | kv:pf_* | TG getFile |
| Tarif sozlamalari + daromad statistikasi | `plan.get` | shtab.html, panel33.js, admin2.js | premium.mjs:597 | R | kv, pay, sub |  |
| Tarif narxi/kunlar/usullar/chegirma | `plan.set` | shtab.html, shtab21.js, admin2.js | premium.mjs:603 | W | kv:plan* | PUL: narx |
| Guruhni bepul qilish/olish | `plan.free` | shtab.html, shtab21.js, admin2.js | premium.mjs:614 | W | kv:cfg_* |  |
| Guruhni «faqat Premium» qilish | `plan.ponly` | shtab.html | premium.mjs:619 | W | kv:cfg_* |  |
| To'lovlar ro'yxati (status filtri, 200 ta) | `pay.list` | shtab.html, panel33.js, admin2.js | premium.mjs:623 | R | pay |  |
| Qo'lda to'lov chekini tasdiqlash/rad etish | `pay.approve` | shtab.html, shtab21.js, panel33.js, admin2.js | premium.mjs:629 | W | tgu | PUL: Premium beradi; TG talabaga |
| Talabaga Premium kun qo'shish/ayirish | `sub.grant` | shtab.html, shtab21.js, panel33.js, admin2.js | premium.mjs:638 | W | pay | PUL: sub + pay(method=admin) |
| Payme tayyorlik tekshiruvi | `pay.selftest` | — (UI yo'q) | premium.mjs:647 | R | kv, pay, ptx |  |
| Obunalar ro'yxati (guruh bo'yicha, 300) | `sub.list` | shtab.html, panel33.js | premium.mjs:691 | R | mem, sub | ustoz ham |
| Ustozlarga to'lanadigan ulushlar (balans) | `ust.pul` | st7.js | sinf.mjs:250 | R | kv:ust_* | pul |
| Ustoz ulushini «to'landi» deb yopish | `ust.pul.pay` | st7.js | sinf.mjs:254 | W | kv | PUL: ustpul.paid |

#### Guruhlar (22)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Guruh taklif havolasi (yangilash) | `grp.link` | panel33.js, admin2.js | a31.mjs:106 | W | kv:jt_*,cfg_* | ustoz ham |
| Guruh masofaviy rejimi | `grp.masof` | shtab.html, panel33.js | a31.mjs:114 | W | kv:cfg_* | ustoz ham |
| Yangi masofaviy guruh (admin — darhol; ustoz — so'rov) | `grp.mnew` | panel33.js, admin2.js | a31.mjs | W | kv:cfg_*,groups*,tch*,grq | ustoz ham; tugash sanasi (until) majburiy |
| Guruh so'rovlari ro'yxati | `grp.reqs` | admin | a31.mjs | R | kv:grq | |
| Guruh so'rovini tasdiqlash | `grp.approve` | admin | a31.mjs | W | kv:cfg_*,groups*,tch*,grq | |
| Guruh so'rovini rad etish | `grp.reject` | admin | a31.mjs | W | kv:grq | |
| Jamoa sig'imi (max a'zo) | `grp.tmax` | panel33.js | a31.mjs:136 | W | kv:cfg_* | ustoz ham |
| Guruh a'zolari jamoa bo'yicha + so'rovlar | `mem.list` | panel33.js, admin2.js | a31.mjs:141 | R | kv | ustoz ham |
| A'zoni jamoaga o'tkazish | `mem.team` | panel33.js | a31.mjs:151 | W | kv | ustoz ham |
| A'zoni guruhdan chiqarish | `mem.kick` | panel33.js | a31.mjs:157 | W | kv | TG xabar; ustoz ham |
| Jurnalda bor, a'zolikda yo'qlar | `mem.orph` | panel33.js | a31.mjs:165 | R | tg_user | ustoz ham |
| Guruhdan-guruhga o'tish so'rovini hal qilish | `mem.move` | panel33.js | a31.mjs:186 | W | kv:gq_* | TG; ustoz ham |
| Havola orqali kirish so'rovini hal qilish | `mem.jreq` | panel33.js | a31.mjs:198 | W | kv:gj_*,gjp_*,cfg_* | TG; ustoz ham |
| Talabani guruh/jamoaga qo'shish | `mem.add` | panel33.js | a31.mjs:211 | W | kv | TG; ustoz ham |
| Barcha guruhlar sozlamasi (jamoa, missiya, liga, jonli xona) | `cfg` | shtab.html, panel33.js, doska.js, admin.js, admin2.js | group.mjs:210 | R | kv:rm_* | ustoz ham |
| Guruhlar ro'yxatini o'zgartirish | `groups.set` | shtab.html, shtab21.js, admin2.js | group.mjs:223 | W | kv:groups* |  |
| Jamoa nomlari/tarkibi | `teams.set` | shtab.html, shtab21.js, admin2.js | group.mjs:232 | W | mem, kv:cfg_*,lg_* | liga ko'chadi; ustoz ham |
| Ochiq missiyalar (mavzular) | `open.set` | shtab.html, shtab21.js, admin2.js | group.mjs:260 | W | kv:cfg_* | TG: yangi mavzu xabari; ustoz ham |
| Guruh ro'yxati (jurnal) | `roster.get` | shtab.html | roster.mjs:70 | R | kv | ustoz ham |
| Guruh ro'yxatini saqlash | `roster.set` | shtab.html, shtab21.js, admin2.js | roster.mjs:71 | W | kv:cfg_* | ustoz ham |
| Ro'yxatga bitta talaba | `roster.addOne` | shtab.html | roster.mjs:79 | W | kv | ustoz ham |
| Ro'yxatdan o'chirish | `roster.del` | shtab.html | roster.mjs:80 | W | kv | ustoz ham |
| Ro'yxat rejasi bo'yicha tartiblash (bir martalik) | `roster.apply` | shtab21.js, admin2.js | roster.mjs:82 | W | kv | XAVFLI |
| 103/104 ro'yxat + liga qayta hisob (bir martalik) | `roster.runV2` | — (UI yo'q) | roster.mjs:84 | W | kv | eskirgan |
| 105 rejasi (bir martalik) | `roster.run105` | shtab.html | roster.mjs:86 | W | kv, kv:roster* | eskirgan |

#### Ustozlar (9)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Seminarchi ustozlar ro'yxati | `tch.list` | shtab.html, panel33.js, admin2.js | auth.mjs:163 | R | kv:tch* |  |
| Ustoz qo'shish/tahrirlash (ism, guruh, parol, on/off) | `tch.set` | shtab.html, panel33.js, admin2.js | auth.mjs:164 | W | kv, kv:tch* | ustoz sessiyalari yopiladi |
| Ustozni o'chirish | `tch.del` | shtab.html, shtab21.js, admin2.js | auth.mjs:181 | W | kv, kv:tch* |  |
| Ustozni botga ulash kodi (10 daq.) | `tg.code` | shtab.html | tg.mjs:908 | W | kv:tch*,tgcode* |  |
| Ustozga bot orqali xabar | `tch.msg` | — (UI yo'q) | tg.mjs:933 | W | tg_user, kv:tch* | TG xabar |
| Ustoz/Creator arizalari ro'yxati | `tch.reqs` | panel33.js, admin.js, admin2.js, st6.js | tg.mjs:944 | R | kv |  |
| Arizani tasdiqlash (guruhlar biriktiriladi) | `tch.approve` | panel33.js, admin.js, admin2.js, st6.js | tg.mjs:945 | W | kv:tq_* | TG: arizachiga bot xabari |
| Arizani rad etish | `tch.reject` | panel33.js, admin.js, admin2.js, st6.js | tg.mjs:946 | W | kv:tq_* | TG xabar |
| O'qituvchi huquqini olib tashlash | `tg.unteach` | shtab.html | tg.mjs:964 | W | kv | TG |

#### Ustozlar (sayt) (3)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Sayt ustozlari ro'yxati (sinflar bilan) | `ust.list` | st7.js | sinf.mjs:236 | R | kv, kv:clsu_* |  |
| Ustozni bloklash/ochish | `ust.block` | st7.js | sinf.mjs:241 | W | kv:ust_* |  |
| Ustozga VIP berish/olish | `ust.vip` | st7.js | sinf.mjs:246 | W | kv:ust_* |  |

#### Kontent (42)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Fanni ochish/yopish | `fan.open` | panel33.js, admin2.js | dhn.mjs:177 | W | kv:fanlar* |  |
| Fan mavzulari (DHN/arena) | `dhn.topics.get` | shtab_dhn.js, panel33.js | dhn.mjs:270 | R | kv | ustoz ham |
| Fan mavzularini ochish/yopish | `dhn.topics.set` | shtab_dhn.js | dhn.mjs:271 | W | kv | ustoz ham |
| DHN guruhi bir martalik sozlash | `dhn.setup` | — (UI yo'q) | dhn.mjs:277 | W | tgu, kv:groups*,cfg_*,dhcl* | eskirgan |
| Do'kon, poyga, chat va kazus banki holati | `shop.view` | admin.doyse.uz | y9.mjs:1 | R | kv:y9shop,y9season,y9chat,y8kzbank | 26.11: Mini App'dan ko'chdi |
| Sovg'a qo'shish (tangada; grand=1 — mavsum bosh sovrini) | `shop.item` | admin.doyse.uz | y9.mjs:1 | W | kv:y9shop | 26.11 |
| Sovg'ani o'chirish | `shop.del` | admin.doyse.uz | y9.mjs:1 | W | kv:y9shop | o'chiradi |
| Sovg'a buyurtmasi: topshirildi (1) yoki rad (0 — tanga qaytadi) | `shop.order` | admin.doyse.uz | y9.mjs:1 | W | kv:y9shop, tanga | 26.11 |
| Mavsum poygasini ochish (reyting noldan) | `season.open` | admin.doyse.uz | y9.mjs:1 | W | kv:y9season | eski mavsum y9season_prev ga |
| Yopiq kazus qo'shish (variantlar har qatorda) | `kazus.add` | admin.doyse.uz | y9.mjs:1 | W | kv:y8kzbank | 26.11 |
| Chat yozuvini o'chirish (ban=1 — muallifni bloklash) | `chat.del` | admin.doyse.uz | y9.mjs:1 | W | kv:y9chat,y9ban | o'chiradi |
| «Qonun o'zgardi» yozuvi (del — o'chirish) | `qonun.add` | admin.doyse.uz | y8.mjs:1 | W | kv:y8qn | faqat lex.uz havolasi; qs — JSON |
| Bozor: tasdiq kutayotgan materiallar | `mk.queue` | admin.doyse.uz | bozor.mjs:1 | R | kv:mk_list,sh_list,sh_ev | 28.11 |
| Bozor materialini tasdiqlash | `mk.ok` | admin.doyse.uz | bozor.mjs:1 | W | kv:mk_list,sh_list,sh_ev | 28.11 |
| Bozor materialini rad etish | `mk.no` | admin.doyse.uz | bozor.mjs:1 | W | kv:mk_list,sh_list,sh_ev | 28.11 |
| Bozorga DOYSE materiali qo'shish | `mk.official` | admin.doyse.uz | bozor.mjs:1 | W | kv:mk_list,sh_list,sh_ev | 28.11 |
| Sahna: tasdiq kutayotgan chiqishlar | `sh.queue` | admin.doyse.uz | bozor.mjs:1 | R | kv:mk_list,sh_list,sh_ev | 28.11 |
| Sahna chiqishini tasdiqlash | `sh.ok` | admin.doyse.uz | bozor.mjs:1 | W | kv:mk_list,sh_list,sh_ev | 28.11 |
| Sahna chiqishini rad etish | `sh.no` | admin.doyse.uz | bozor.mjs:1 | W | kv:mk_list,sh_list,sh_ev | 28.11 |
| Sahna: ustoz efiri e'loni (vaqt: 2026-12-01 19:00) | `sh.event` | admin.doyse.uz | bozor.mjs:1 | W | kv:mk_list,sh_list,sh_ev | 28.11 |
| Yangiliklar ro'yxati | `news.get` | panel33.js, admin2.js | fan.mjs:172 | R | kv:news* |  |
| Yangiliklarni almashtirish | `news.set` | — (UI yo'q) | fan.mjs:174 | W | kv:news* |  |
| Yangilik qo'shish | `news.add` | panel33.js, admin2.js | fan.mjs:175 | W | kv:news* |  |
| Yangilik o'chirish | `news.del` | panel33.js, admin2.js | fan.mjs:176 | W | kv:news* |  |
| Fanlar holati | `fan.st` | panel33.js, admin2.js | fan.mjs:178 | R | kv |  |
| O'yinlar (g31) boshqaruv ro'yxati | `g31.adm` | panel33.js, admin2.js | g31.mjs:113 | R | kv |  |
| O'yin sozlamasi | `g31.set` | panel33.js, admin2.js | g31.mjs:119 | W | kv:g* |  |
| Yangilik qoralamalari | `news.drafts` | panel33.js, admin2.js | g31.mjs:127 | R | kv |  |
| Qoralamani chop etish | `news.pub` | panel33.js, admin2.js | g31.mjs:128 | W | kv:news* |  |
| Qoralamani tashlash | `news.drop` | panel33.js, admin2.js | g31.mjs:135 | W | kv |  |
| Savollar banki (to'liq) | `bank.all` | shtab.html | group.mjs:220 | R | kv | ustoz ham |
| Savol muharriri: ro'yxat | `qz.list` | — (UI yo'q) | learn.mjs:403 | R | kv |  |
| Savolni tekshirish | `qz.check` | — (UI yo'q) | learn.mjs:416 | R | kv |  |
| Savolni saqlash | `qz.save` | shtab21.js, admin2.js | learn.mjs:417 | W | kv:qe_*,qe_ver* |  |
| Savolni yashirish/o'chirish | `qz.del` | shtab21.js, admin2.js | learn.mjs:428 | W | kv:qe_*,qe_ver* |  |
| Savolni aslga qaytarish | `qz.reset` | — (UI yo'q) | learn.mjs:433 | W | kv:qe_*,qe_ver* |  |
| Ommaviy o'yinlar tasdiq navbati | `ug.queue` | admin.js | sayt3.mjs:582 | R | kv:ugq*,ug_* |  |
| O'yinni katalogga tasdiqlash | `ug.ok` | admin.js | sayt3.mjs:587 | W | kv:ug_* | TG muallifga |
| O'yinni rad etish (sabab) | `ug.no` | admin.js | sayt3.mjs:588 | W | kv:ug_* | TG muallifga |
| Videoni katalogga qo'shish/tasdiqlash | `vid.set` | admin.js | sayt3.mjs:590 | W | kv:vidc_*,vid_* |  |
| Videoni rad etish | `vid.no` | admin.js | sayt3.mjs:596 | W | kv:vidc_* |  |
| Creator videolari navbati | `vid.queue` | admin.js | sayt3.mjs:597 | R | kv |  |
| Videoni o'chirish | `vid.del` | — (UI yo'q) | sayt3.mjs:598 | W | kv:vid_* |  |
| Katalog + shikoyatlar | `ug.cat` | admin.js | sayt4.mjs:197 | R | kv:ugpub*,ug_* |  |
| O'yinni «Tavsiya» qilish | `ug.feat` | admin.js | sayt4.mjs:205 | W | kv:ug_* |  |
| Katalogdan yashirish | `ug.hide` | admin.js | sayt4.mjs:206 | W | kv:ug_*,ugpub* | TG muallifga |
| O'yin shikoyatlarini tozalash | `ug.repclear` | admin.js | sayt4.mjs:212 | W | kv:ugrep_* |  |
| O'yin to'liq matni | `ug.full` | — (UI yo'q) | sayt4.mjs:213 | R | kv:ug_* |  |
| Savol shikoyatlari ro'yxati | `qr.list` | shtab.html, shtab21.js, admin2.js | shtab21.mjs:92 | R | kv |  |
| Shikoyat holatini o'zgartirish | `qr.set` | shtab21.js, admin2.js | shtab21.mjs:93 | W | kv |  |

#### Vazifalar (8)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Uy vazifalari: kim bajardi | `hw.list` | panel33.js | learn.mjs:364 | R | tgu, kv:hw_* | ustoz ham |
| Seminar uchun uy vazifasini berish | `hw.make` | shtab21.js, panel33.js, admin2.js | learn.mjs:384 | W | arch | TG talabalarga; ustoz ham |
| Nazorat sanalari | `nz.get` | — (UI yo'q) | learn.mjs:390 | R | kv:nz_* | ustoz ham |
| Nazorat sanalarini saqlash | `nz.set` | shtab21.js, admin2.js | learn.mjs:394 | W | kv:nz_* | ustoz ham |
| Quiz vazifasi yaratish | `qvz.new` | panel33.js | qvz.mjs:16 | W | kv:qvz_* | ustoz ham |
| Quiz vazifalari va natijalar | `qvz.list` | panel33.js | qvz.mjs:25 | R | kv | ustoz ham |
| Quiz vazifasini o'chirish | `qvz.del` | — (UI yo'q) | qvz.mjs:31 | W | kv:qvz_* | ustoz ham |
| Davomat jurnali (sana oralig'i) | `att.journal` | panel33.js | teacher.mjs:300 | R | kv | ustoz ham |

#### Seminar (27)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| DHN Sinf Blitsi yaratish (QR) | `dhn.cls.new` | — (UI yo'q) | dhn.mjs:186 | W | kv:dhc_*,dhcl* | ustoz ham |
| Sinf Blitsi boshqaruvi | `dhn.cls.go` | — (UI yo'q) | dhn.mjs:194 | W | kv:dhc_* | ustoz ham |
| Sinf Blitsi proyektor holati | `dhn.cls.res` | shtab_dhn.js | dhn.mjs:210 | R | kv:dhc_* | ustoz ham |
| Sinf Blitslari ro'yxati | `dhn.cls.list` | shtab_dhn.js | dhn.mjs:239 | R | kv:dhcl* | ustoz ham |
| Sinf Blitsini yakunlash | `dhn.cls.end` | — (UI yo'q) | dhn.mjs:272 | W | kv:dhc_* | ustoz ham |
| Natijani ligaga qo'shish (+tuzatish) | `ses.liga` | shtab.html | results.mjs:373 | W | kv:rm_* | ustoz ham |
| Jonli seminar ochish | `ses.open` | shtab.html, shtab21.js, shtab_dhn.js, panel33.js, admin2.js | room.mjs:434 | W | kv, kv:lp_*,qhide*,or_*,rm_*,cfg_*,odr_*,orl_*,lp* | TG guruhga; ustoz ham |
| Lobbida rejani almashtirish | `ses.plan` | shtab.html | room.mjs:504 | W | kv:lp_* | ustoz ham |
| Seminar holatini boshqarish (savol, pauza, natija) | `ses.push` | shtab.html | room.mjs:516 | W | log | WS; ustoz ham |
| Dalilni jamoaga ochish/sotish | `ses.unlock` | shtab.html | room.mjs:573 | W | kv | ustoz ham |
| Dalil sotib olish | `ses.buy` | shtab.html | room.mjs:581 | W | kv | ustoz ham |
| Seminar log ma'lumoti (delta) | `ses.data` | shtab.html | room.mjs:583 | R | kv | ustoz ham |
| Ro'yxatda yo'q talabani qabul qilish | `ses.approve` | shtab.html, shtab21.js, panel33.js, admin2.js | room.mjs:600 | W | tg_user | TG; ustoz ham |
| Kirish so'rovini rad etish | `ses.reject` | shtab.html, shtab21.js, panel33.js, admin2.js | room.mjs:615 | W | kv | TG; ustoz ham |
| Talabani xonadan chiqarish | `ses.kick` | shtab.html, shtab21.js, admin2.js | room.mjs:623 | W | kv | ustoz ham |
| Chiqarilganni qaytarish | `ses.unkick` | shtab.html | room.mjs:630 | W | kv | ustoz ham |
| Seminarni yakunlash | `ses.end` | shtab.html, shtab21.js, admin2.js | room.mjs:636 | W | kv:or_* | TG natija; ustoz ham |
| Musobaqada qatnashmaganlarga eslatma | `ct.nudge` | — (UI yo'q) | sem33.mjs:563 | W | kv | TG |
| Konstruktor shablonlari | `ses.tpl` | panel33.js | sem33.mjs:565 | R | kv | ustoz ham |
| «Mening rejalarim» | `ses.plans` | panel33.js | sem33.mjs:574 | R | kv:spl_*,lp* | ustoz ham |
| Rejani saqlash | `ses.plan.save` | — (UI yo'q) | sem33.mjs:579 | W | kv:spl_* | ustoz ham |
| Rejani o'chirish | `ses.plan.del` | — (UI yo'q) | sem33.mjs:590 | W | kv:spl_* | ustoz ham |
| Pult buyrug'i (RoomHub) | `ses.cmd` | panel33.js | sem33.mjs:597 | W | kv | ustoz ham |
| Pult ma'lumoti (javoblar, kim yo'q) | `ses.pult` | panel33.js | sem33.mjs:605 | R | log, kv:rm_* | ustoz ham |
| «Ustoz kuzatyapti» signali | `ses.watch` | panel33.js | sem33.mjs:625 | W | kv | WS; ustoz ham |
| Dars hisoboti | `ses.report` | panel33.js | sem33.mjs:633 | R | kv:rm_* | ustoz ham |
| Zaif mavzular xaritasi | `sem.weak` | panel33.js | sem33.mjs:640 | R | arch, log | kesh yozadi; ustoz ham |

#### Doska (8)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Doskani (proyektor) ulash | `dk.pair` | panel33.js, admin2.js | doska.mjs:72 | W | kv:dkl*,tk_*,dkt_* | token beradi; ustoz ham |
| Doska nomi | `dk.name` | panel33.js, admin2.js | doska.mjs:93 | W | kv:dkl* | ustoz ham |
| Ulangan doskalar | `dk.list` | panel33.js, admin2.js | doska.mjs:99 | R | kv:dkl*,tk_* | ustoz ham |
| Doskani uzish | `dk.del` | panel33.js, admin2.js | doska.mjs:106 | W | kv:dkl*,tk_* | ustoz ham |
| Doska: joriy xona | `dk.live` | doska.js | doska.mjs:116 | R | kv:rm_*,dkl*,dkhm_* | ustoz ham |
| Doska holati (HTTP) | `dk.view` | doska.js | doska.mjs:127 | R | kv | ustoz ham |
| Telefon pulti buyrug'i | `dk.cmd` | — (UI yo'q) | doska.mjs:129 | W | kv:dkhm_* | ustoz ham |
| Doska holati | `dk.state` | panel33.js | doska.mjs:137 | R | kv:rm_* | ustoz ham |

#### Liga/Arxiv (9)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Ligani arxivdan qayta hisoblash | `liga.rebuild` | — (UI yo'q) | activity.mjs:526 | W | arch, kv:lg_*,lg_bak_*,lgp_* | dry rejim bor; ustoz ham |
| Ligani to'liq almashtirish/tozalash | `liga.set` | shtab.html, shtab21.js, admin2.js | group.mjs:270 | W | kv:lg_* | XAVFLI; ustoz ham |
| Liga ballarini qo'shish (delta) | `liga.add` | shtab.html, shtab21.js, admin2.js | group.mjs:286 | W | kv:lg_* | ustoz ham |
| Seminar natijasini arxivga yozish | `arch.add` | shtab.html | group.mjs:302 | W | arch |  |
| Arxiv (oxirgi 150) | `arch.list` | shtab.html, panel33.js | group.mjs:315 | R | arch | ustoz ham |
| Arxivni tozalash | `arch.clear` | shtab.html | group.mjs:321 | W | arch | XAVFLI: o'chiradi |
| Arxivga tushmagan xonalar | `arch.orphans` | shtab.html | results.mjs:349 | R | kv |  |
| Yo'qolgan seminarni logdan tiklash | `arch.rescue` | shtab.html | results.mjs:352 | W | kv:rm_*,or_* |  |
| Davomatni qo'lda tuzatish | `arch.att` | shtab.html | results.mjs:384 | W | kv | ustoz ham |

#### Xabar yuborish (15)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| DHN tadbiri e'loni (go:1 yuboradi, pin) | `dhn.ev.set` | — (UI yo'q) | dhngp.mjs:132 | W | kv, kv:dhn_ev_* | TG guruhga |
| DHN tadbirini bekor qilish | `dhn.ev.off` | — (UI yo'q) | dhngp.mjs:151 | W | kv:dhn_ev_* |  |
| «Qaytish» taklifi ro'yxati (ko'rish) | `dhn.back.list` | — (UI yo'q) | dhngp.mjs:153 | R | kv:dhn_back_v* |  |
| «Qaytish» taklifini yuborish | `dhn.back.send` | — (UI yo'q) | dhngp.mjs:155 | W | kv, kv:dhn_back_v* | TG broadcast |
| DHN guruh jadvali on/off | `dhn.gp.set` | — (UI yo'q) | dhngp.mjs:169 | W | kv, kv:dhn_gp_off* |  |
| Jadval slotini hozir yuborish | `dhn.gp.run` | — (UI yo'q) | dhngp.mjs:171 | W | kv | TG guruhga |
| Jadval holati | `dhn.gp.status` | — (UI yo'q) | dhngp.mjs:172 | R | kv:dhn_gp_off* |  |
| Hamjamiyat kunlik postini chiqarish | `ham.post` | — (UI yo'q) | hamjamiyat.mjs:109 | W | kv | TG |
| Auditoriya soni (all/gr/prem/free/inc) | `bc.count` | shtab21.js, admin2.js | shtab21.mjs:59 | R | kv | ustoz ham |
| Ommaviy xabar sinovi (o'zimga) | `bc.test` | shtab21.js, admin2.js | shtab21.mjs:61 | W | kv:bct_* | TG adminga; ustoz ham |
| Ommaviy xabar yuborish | `bc.send` | shtab21.js, admin2.js | shtab21.mjs:69 | W | cap, kv:bct_* | XAVFLI: TG broadcast; ustoz ham |
| Yuborilgan xabarlar tarixi | `bc.list` | shtab21.js, admin2.js | shtab21.mjs:87 | R | kv | ustoz ham |
| DHN guruhiga e'lon/quiz | `tg.dhnpost` | — (UI yo'q) | tg.mjs:855 | W | kv | TG guruhga |
| Guruh chatiga post (liga/matn) | `tg.post` | shtab.html, shtab21.js, admin2.js | tg.mjs:921 | W | tg_chat, kv:lg_* | TG guruhga |
| O'qituvchilarga sinov xabari | `tg.test` | shtab.html | tg.mjs:974 | W | kv | TG |

#### Bot (3)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Bot holati (webhook, chatlar, ulanganlar) | `tg.status` | shtab.html | tg.mjs:872 | R | tg_chat, tg_user, tgu, kv:tgreq* |  |
| Webhook/menyu sozlash | `tg.setup` | shtab.html | tg.mjs:886 | W | kv | Telegram API |
| Seminarga faqat bot orqali kirish majburiy | `tg.req` | shtab.html | tg.mjs:918 | W | kv:tgreq* |  |

#### Zaxira (6)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Bir martalik tuzatish v3 | `fix.v3` | — (UI yo'q) | fixv3.mjs:0 | W | kv | eskirgan |
| Eksport (kv/arch/prog/sub/pay) | `bk.export` | shtab.html | ops.mjs:104 | R | arch, kv, pay, prog, sub | shaxsiy ma'lumot |
| Import | `bk.import` | shtab.html | ops.mjs:127 | W | arch, kv, pay, prog, sub | XAVFLI |
| Qo'lda snapshot | `bk.snap` | shtab.html | ops.mjs:175 | W | kv |  |
| Snapshotlar ro'yxati | `bk.snaps` | shtab.html | ops.mjs:180 | R | snap_arch, snap_kv, snap_prog |  |
| Snapshotdan tiklash | `bk.restore` | shtab.html | ops.mjs:188 | W | arch, kv, prog, snap_arch, snap_kv, snap_prog | XAVFLI |

#### Cron (qo'lda) (5)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Grow cronini ishga tushirish | `grow.run` | — (UI yo'q) | grow.mjs:322 | W | kv | TG xabarlar |
| Engage/musobaqa cronini ishga tushirish | `engage.run` | — (UI yo'q) | leads.mjs:25 | W | kv | TG xabarlar |
| Learn cronini ishga tushirish | `learn.run` | — (UI yo'q) | learn.mjs:438 | W | kv | TG |
| Retain ishlari (sovg'a, jang...) | `retain.run` | — (UI yo'q) | retain.mjs:331 | W | kv | TG; gift dry:1 |
| Retain holati | `retain.status` | — (UI yo'q) | retain.mjs:332 | R | kv:rt_gift_last*,rt_bt*,rt_bt_hist*,dip_idx*,rt_refw_* |  |

#### Kirish (3)

| Funksiya | action (`a`) | Mijoz fayli | Server handler | R/W | D1 / kv | Izoh |
|---|---|---|---|---|---|---|
| Kim kirganini aniqlash (rol, guruhlar) | `whoami` | shtab.html, panel33.js | auth.mjs:161 | R | kv | ustoz ham |
| Chiqish (tokenni o'chirish) | `logout` | shtab.html, panel33.js, doska.js | auth.mjs:187 | W | kv:tk_*,tok* | ustoz ham |
| Admin parolini almashtirish (prodda parol yo'li o'chiq) | `chpw` | shtab.html | auth.mjs:194 | W | kv | barcha tokenlar bekor |

#### 6. Xavfli amallar (yangi panelda tasdiq oynasi bilan)

- **Pul**: `pay.approve`, `sub.grant`, `plan.set`, `plan.free`, `plan.ponly`, `ust.pul.pay`.
- **Ommaviy Telegram**: `bc.send` (bc.test sinovisiz `notest`), `dhn.back.send`, `dhn.ev.set go:1`, `dhn.gp.run`, `tg.post`, `tg.dhnpost`, `ham.post`, `ct.nudge`, `teacher.daily send:1`, `*.run` cron'lari.
- **Ma'lumot o'chirish/qayta yozish**: `arch.clear`, `liga.set`, `bk.import`, `bk.restore`, `stud.merge`, `acct.move`, `roster.apply`, `groups.set`, `tch.del`.
- **Shaxsiy ma'lumot chiqishi**: `leads.list` (telefon), `bk.export` (pay/sub), `stud.card`.

#### 7. Migratsiya uchun eslatma

- Yangi Next.js admin bitta proksi orqali `POST /api {a, tok}` chaqirsa yetadi; server o'zgarishsiz qoladi. Token olish: Telegram Login (Mini App initData → `tg.alogin`) yoki sayt sessiyasi → `web.admtok`.
- Eskirgan / bir martalik (ko'chirmaslik mumkin): `roster.runV2`, `roster.run105`, `fix.v3`, `dhn.setup`, `arch.add` (server o'zi yozadi, v10+).
- Hozir 2 ta parallel admin UI bor: eski `shtab.html` (seminar, zaxira, bot, liga) va `panel33.js` v33 (Bugun · Pul · Odamlar · Kontent · Yana) + sayt `#/admin` (admin.js/admin2.js: navbat, ariza, katalog, statistika).

---

## 6. A+ admini — to‘liq ro‘yxat

Manba: `/Users/sultan/CLAUDE AI/AI STARTUPS/APLUS HUQUQ/AKTIV/aplus-yagona`. Faqat o'qildi, hech narsa o'zgartirilmadi.

- Barcha yo'llar `src/app/admin/` ga nisbatan.
- Barcha DB chaqiruvlari `createSupabaseAdmin()` orqali ketadi (service role, RLS chetlab o'tiladi). Huquq kod ichida tekshiriladi.
- Deyarli har bir W amal `logAdmin()` → `admin_log` jadvaliga yozadi.
- Ko'p W amallar `notifyUser()` orqali Telegram bot xabarini yuboradi.

**Jami: 90 funksiya — 26 R, 64 W.** (#90 «hub» sahifalari faqat navigatsiya, uni chiqarib tashlasangiz: 89 funksiya, 25 R.)

#### 1. Funksiyalar jadvali

Huquq ustuni: `role:admin` = `requireRole("admin")`; `perm:X` = `requirePerm(X)` yoki `can(profile, X)` (admin har doim o'tadi); `staff` = `requireStaff()`.

#### Statistika / Bugun
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 1 | Kutilayotgan ishlar soni (cheklar, so'rovlar, shikoyatlar) + eng eski kutilayotgan | `page.tsx`, `_ui/data.ts adminCounts` | `payments`, `group_requests`, `reports` (count) | R | staff | Ustoz faqat o'z guruhlarini ko'radi |
| 2 | Umumiy statistika (odamlar, daromad, faollik, konversiya) | `page.tsx` | RPC `admin_stats()` | R | role:admin | So'rov matni 3-bo'limda |

#### Foydalanuvchilar
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 3 | Ro'yxat, filtr, qidiruv, sahifalash | `foydalanuvchilar/page.tsx`, `list.tsx` | RPC `admin_users(p_filter,p_q,p_offset,p_limit)`, `groups` | R | perm:premium | |
| 4 | Excel eksport | `foydalanuvchilar/excel/route.ts` (GET) | RPC `admin_users` + `profiles` | R | perm:premium | 1000 tagacha |
| 5 | Profil kartasi (obuna, to'lovlar, guruhlar, natijalar) | `foydalanuvchilar/[id]/page.tsx` | `profiles, subscriptions, payments, group_members, groups, attempts, daily_usage, documents, topic_skill` | R | perm:premium | |
| 6 | Rolni o'zgartirish | `[id]/panel.tsx` → `setRole` | RPC `admin_set_role(p_admin,p_user,p_role)` | W | role:admin | Bot xabari. O'zini tushira olmaydi |
| 7 | Premium berish (N kun yoki N oy) | `setRole` yonida → `grantPremium` | RPC `add_premium_days(p_user,p_days,p_source='promo')` | W | perm:premium | **Pul qiymati**. Bot xabari |
| 8 | Premiumni olib qo'yish (sabab bilan) | `revokePremium` | `subscriptions` DELETE (kelajakdagi) + UPDATE `ends_at=now` | W | perm:premium | **O'chirish** + bot xabari |
| 9 | To'lovsiz guruhga qo'shish (+N oy) | `addToGroup` | `group_members` UPSERT (`paid_until`), `add_premium_days(source='group')` | W | perm:groups | Bot xabari |
| 10 | Shaxsiy bot xabari | `messageUser` | `notifyUser` | W | perm:broadcast | **Xabar yuboradi** |
| 11 | Bloklash (sabab bilan) | `blockUser` | `profiles.blocked_at/blocked_reason` | W | role:admin | Admin bloklanmaydi |
| 12 | Blokdan chiqarish | `unblockUser` | `profiles.blocked_at=null` | W | role:admin | Bot xabari |
| 13 | Ommaviy: belgilanganlarga xabar (≤500) | `list.tsx` → `bulkMessage` | `notifyUser` sikl, 25/s | W | perm:broadcast | **Ommaviy xabar** |
| 14 | Ommaviy: belgilanganlarga N kun Premium | `bulkPremium` | `add_premium_days` sikl | W | perm:premium | **Pul qiymati**, ommaviy |
| 15 | Ommaviy: belgilanganlarni guruhga | `bulkAddGroup` | `group_members` UPSERT (ignoreDuplicates) | W | perm:groups | Bot xabarlari |

#### Xodimlar
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 16 | Xodimlar ro'yxati | `xodimlar/page.tsx` | `profiles` (role ≠ student / perms) | R | role:admin | |
| 17 | Qo'shimcha huquqlar va ustoz ulushi % | `foydalanuvchilar/actions.ts setStaff` | `profiles.perms[]`, `profiles.teacher_share` | W | role:admin | Huquqlarni kengaytiradi |

#### To'lovlar / Premium
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 18 | To'lovlar ro'yxati, chek rasmi, tarix | `tolovlar/page.tsx`, `parts.tsx` | `payments`, `profiles`, Storage chek | R | perm:payments | |
| 19 | Chekni tasdiqlash | `tolovlar/actions.ts approvePayment` | RPC `approve_payment(p_admin,p_payment)` → `afterGroupPaymentApproved`, `trackPayment`, `flushReferralNotices` | W | RPC ichida (admin / payments / guruh ustozi) | **PUL**. Premium yoki guruhga qo'shadi |
| 20 | Chekni rad etish (sabab) | `rejectPayment` | RPC `reject_payment(p_admin,p_payment,p_reason)` | W | RPC ichida | **PUL**. Bot xabari |
| 21 | To'lovni qaytarish (refund) | `refundPayment` | RPC `refund_payment(p_admin,p_payment,p_reason)` | W | RPC ichida | **PUL**. Premium/a'zolik bekor qilinadi |
| 22 | Dars so'rovlari (guruhga yozilish + chek) | `sorovlar/page.tsx` | `group_requests` (+`groups`, `payments`, `profiles`) | R | requireUser + ustoz o'z guruhlari | Tasdiq/rad — №19–20 amallari |
| 23 | Tariflar ro'yxati | `tariflar/page.tsx` | `plans`, `app_settings.group_course` | R | role:admin | |
| 24 | Tarif yaratish/tahrirlash | `sozlamalar/actions.ts savePlan` | `plans` INSERT/UPDATE | W | role:admin | **Narx** |
| 25 | Tarif tartibi yuqoriga/pastga | `tariflar/actions.ts movePlan` | `plans.sort` | W | role:admin | |
| 26 | Tarifni yoqish/o'chirish | `togglePlan` | `plans.is_active` | W | role:admin | |
| 27 | Tarifni o'chirish | `deletePlan` | `plans` DELETE (ishlatilgan bo'lsa faqat yashiradi) | W | role:admin | **O'chirish** |
| 28 | Dars (guruh) umumiy narxlari | `saveCourseOptions` | `app_settings` key `group_course` | W | role:admin | **Narx** |
| 29 | Promo-kodlar ro'yxati | `promo/page.tsx` | `promo_codes` | R | perm:premium | |
| 30 | Promo yaratish | `promo/actions.ts createPromo` | `promo_codes` INSERT | W | perm:premium | Bepul kun / chegirma |
| 31 | Promo tahrirlash | `updatePromo` | `promo_codes` UPDATE | W | perm:premium | |
| 32 | Promo yoqish/o'chirish | `togglePromo` | `promo_codes.active` | W | perm:premium | |
| 33 | Promo o'chirish | `deletePromo` | `promo_codes` DELETE (ishlatilgan bo'lsa nofaol) | W | perm:premium | **O'chirish** |
| 34 | Rekvizitlar/sozlamalar ko'rish | `sozlamalar/page.tsx` | `app_settings` | R | role:admin | |
| 35 | Karta rekvizitlari | `savePaymentSettings` | `app_settings` key `manual_payment` | W | role:admin | **PUL**: to'lov kartasi |
| 36 | Payme tugmasi yoq/o'chir | `savePaymeSetting` | `app_settings` key `payme` | W | role:admin | **PUL** |
| 37 | Dars to'lov nazorati: test/real | `setBillingMode` | `app_settings` key `billing` | W | role:admin | Real rejimda a'zolarni chiqaradi |
| 38 | Imtihon sanasi | `setExamDate` | `app_settings` key `exam_date` | W | role:admin | |
| 39 | Premium klub (maslahat, yopiq musobaqa) | `setPremiumKlub` | `app_settings` key `premium_klub` | W | role:admin | |
| 40 | Ustozlar ulushi (oyma-oy) | `ulush/page.tsx` | `payments`, `profiles.teacher_share` | R | role:admin | Pul hisobi, faqat o'qish |

#### Guruhlar
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 41 | Guruhlar ro'yxati (arxiv, ustoz filtri) | `guruhlar/page.tsx`, `load.ts loadGroups`, `form-data.ts` | `groups`, `bot_chats`, `course_plans`, `profiles` | R | requireUser (groups yoki ustoz) | |
| 42 | Guruh kartasi + hisobot | `guruhlar/[id]/page.tsx`, `load.ts loadGroup`, `report.ts groupReport` | `groups`, `group_requests`, `group_members`, `assignments`, `attempts`, `daily_usage` | R | groups yoki shu guruh ustozi | |
| 43 | Guruh Excel | `guruhlar/[id]/excel/route.ts` (GET) | `groups`, a'zolar | R | groups yoki ustoz | |
| 44 | Guruh yaratish | `guruhlar/actions.ts createGroup` | `groups` INSERT, `group_courses` UPSERT, `bot_chats`, `profiles.teacher_share`; o'quvchi ustoz qilinadi | W | perm:groups | Narx variantlari (`options`). Bot xabari |
| 45 | Guruhni tahrirlash / ustoz almashtirish | `updateGroup` | `groups` UPDATE (+ yuqoridagi) | W | perm:groups | Narx. Bot xabari |
| 46 | Arxivlash / arxivdan chiqarish | `archiveGroup` | `groups.archived_at`, `accepts_requests=false` | W | perm:groups | |
| 47 | Guruhni o'chirish | `deleteGroup` | a'zo bo'lsa arxiv, bo'lmasa `groups` DELETE | W | perm:groups | **O'chirish** |
| 48 | Guruh nusxasi | `duplicateGroup` | `groups` INSERT, `group_courses` INSERT | W | perm:groups | |
| 49 | Guruh a'zolariga Premium berish belgisi | `foydalanuvchilar/actions.ts setGroupPremium` | `groups.grants_premium` | W | perm:groups | **Pul qiymati** |
| 50 | A'zo qo'shish (@username/telefon, +N oy) | `[id]/parts.tsx` → `addMember` | `profiles` qidiruv, `group_members` UPSERT, `add_premium_days` | W | perm:groups | Bot xabari |
| 51 | A'zoni chiqarish | `removeMember` | `group_members` DELETE | W | groups yoki ustoz | **O'chirish**. Bot xabari |
| 52 | Boshqa guruhga ko'chirish | `moveMember` | `group_members` UPSERT + DELETE (`paid_until` saqlanadi) | W | perm:groups | Bot xabari |
| 53 | To'lov muddatini uzaytirish (+3/+7/+14 kun / bepul oy) | `extendMember` → `lib/billing.ts decideExtension` | `group_members.paid_until, red_at, ext_requested_at, notice_key` | W | groups yoki ustoz | **PUL** (bepul oy) |
| 54 | Guruhga bot xabari | `messageGroup` | `group_members` → `profiles(telegram_id, bot_enabled)`, `botApi().sendMessage` | W | groups yoki ustoz | **Ommaviy xabar** |
| — | Guruh nazorati | `guruhlar/[id]/nazorat/page.tsx` | — | — | — | Faqat `/ustoz/natija?g=` ga redirect; sanalmadi |

#### Variantlar / Savollar (Kontent)
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 55 | Shikoyatlar ro'yxati + savol ko'rinishi/tahriri | `shikoyatlar/page.tsx` | `reports`; savol muharriri `@/app/app/kontent/savollar/[id]/editor` | R | role: admin/author/reviewer | Savol bazasining o'zi `/app/kontent` da (admin papkasidan tashqarida) |
| 56 | Shikoyatni qabul qilish/rad etish | `src/app/app/kontent/actions.ts resolveReport` → `decideReport` | `reports`, savol `review` holatiga; xabar egasiga +3 kun Premium | W | role: reviewer/admin | Pul qiymati (+3 kun). Bot javobi |
| 57 | Shikoyatni qayta ochish | `reopenReport` | `reports`, savolni qaytarish | W | role: reviewer/admin | |

#### Manbalar / Hamkorlar
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 58 | Manba/kanal/referal statistikasi | `manbalar/page.tsx` | RPC `admin_source_stats, admin_channel_links, admin_referrers, admin_ref_top, admin_ref_week, admin_referral_milestones`; `ads_spend` | R | role:admin | Sahifada №7 `grantPremium` ham bor |
| 59 | Hamkor belgisi (20% komissiya) | `manbalar/actions.ts setPartner` | RPC `admin_set_partner(p_admin,p_user,p_on)` | W | role:admin | **PUL** |
| 60 | Hamkorga to'landi deb belgilash | `payoutPartner` | RPC `admin_payout_partner(p_admin,p_user)` | W | role:admin | **PUL** |
| 61 | Reklama xarajatini kiritish | `addSpend` | `ads_spend` INSERT | W | role:admin | Pul hisobi |
| 62 | Referal bosqich sovg'asi (5 — e-kitob, 10 — sertifikat) | `decideMilestone` | RPC `admin_decide_milestone`, `sendEbooks`, `botApi.sendMessage` | W | role:admin | Bot xabari, fayl yuboradi |

#### Lidlar / Yordam
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 63 | Lidlar (AI xulosa, issiq/sovuq) | `lidlar/page.tsx` | `support_leads` | R | perm:support | |
| 64 | Lid javobini tasdiqlash/tahrirlash/rad etish | `lidlar/actions.ts decideLeadAction` → `lib/support-server decideLead` | `support_leads` | W | perm:support | **Xabar yuboradi** (inson tasdig'i) |
| 65 | Qaytarish qoralamalarini hammasini yuborish (≤100) | `sendAllReengageAction` | `support_leads` kind `reengage3/7` | W | perm:support | **Ommaviy xabar** |
| 66 | Yordam suhbatlari (bot + ilova) | `yordam/page.tsx` | `support_messages` (+`profiles`) | R | staff | |

#### Ommaviy xabar (broadcast)
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 67 | Xabarlar ro'yxati, segment soni | `xabar/page.tsx` | `broadcasts`, RPC `broadcast_count(p_segment)` | R | perm:broadcast | Segmentlar: all, free, premium, inactive3, not_onboarded, no_diagnostic |
| 68 | Qoralama saqlash / o'ziga namuna (rasm bilan) | `xabar/actions.ts saveBroadcast` | `broadcasts` INSERT/UPDATE, `uploadPhoto` | W | perm:broadcast | |
| 69 | Rejalashtirish | `scheduleBroadcast` | `broadcasts.status='scheduled', scheduled_at` | W | perm:broadcast | Cron `processScheduled` yuboradi |
| 70 | Rejani bekor qilish | `unscheduleBroadcast` | `broadcasts` | W | perm:broadcast | |
| 71 | Partiyani yuborish | `sendBatch` → `lib/broadcast-server runBatch` | RPC `claim_broadcast`, `broadcast_targets`, `broadcast_count`; `broadcast_recipients` | W | perm:broadcast | **OMMAVIY XABAR** |
| 72 | Yuborilganni Telegramdan o'chirish | `deleteSentBatch` → `deleteBatch` | `broadcast_recipients`, `broadcasts` | W | perm:broadcast | **O'chirish** (foydalanuvchilar chatidan) |
| 73 | Qoralamani o'chirish | `deleteDraft` | `broadcasts` DELETE (draft/tested/scheduled) | W | perm:broadcast | O'chirish |
| 74 | Nusxa olish | `duplicateBroadcast` | `broadcasts` INSERT | W | perm:broadcast | |

#### E'lonlar
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 75 | E'lonlar ro'yxati / tahrir sahifasi | `elonlar/page.tsx`, `tahrir/page.tsx` | `announcements` | R | role:admin | |
| 76 | E'lon yaratish/tahrirlash | `elonlar/actions.ts saveAnnouncement` | `announcements` INSERT/UPDATE | W | role:admin | Ommaviy ko'rinadi |
| 77 | Holatini o'zgartirish | `setAnnouncementStatus` | `announcements.status` | W | role:admin | |
| 78 | O'chirish | `deleteAnnouncement` | `announcements` DELETE | W | role:admin | **O'chirish** |

#### Kontestlar (Musobaqalar)
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 79 | Musobaqalar ro'yxati, savollar | `musobaqalar/page.tsx` | `contests`, `questions`, `topics` | R | role:admin | |
| 80 | Yaratish (+ hammaga e'lon) | `musobaqalar/actions.ts createContest` | `topics`, RPC `contest_pick(p_n,p_topic)`, `contests` INSERT; `profiles` (bot_enabled) → `broadcast()` | W | role:admin | **OMMAVIY XABAR** (`announce`) |
| 81 | Tahrirlash (nom, vaqt, davomiylik) | `updateContest` | `contests` UPDATE | W | role:admin | |
| 82 | Bekor qilish | `cancelContest` | ishtirokchi yo'q → `contests` DELETE; bor → `ends_at=now` | W | role:admin | **O'chirish** |
| 83 | G'oliblarga sovrin (+N kun Premium) | `giftWinners` | `contest_entries` rank=1, `add_premium_days(source='prize')` | W | role:admin | **Pul qiymati**. Bot xabari |
| 84 | Nusxa (yangi savollar bilan) | `duplicateContest` | `contest_pick`, `contests` INSERT | W | role:admin | |
| 85 | Bitta savolni almashtirish | `replaceContestQuestion` | `contest_pick`, `contests.question_ids` | W | role:admin | |

#### Bot / Vazifalar / Jurnal
| # | Funksiya | Sahifa/fayl | Ma'lumotga kirish | R/W | Huquq | Izoh |
|---|---|---|---|---|---|---|
| 86 | Bot matnlarini ko'rish | `bot-matnlar/page.tsx` (`lib/bot-texts-server`) | `app_settings` key `bot_texts` | R | role:admin | |
| 87 | Bot matnlarini saqlash (salom, eslatmalar) | `bot-matnlar/actions.ts saveBotTexts` | `app_settings` key `bot_texts` | W | role:admin | Hammaga ketadigan matn |
| 88 | Guruh vazifalari (yozma javob, quiz natijasi) | `vazifalar/page.tsx` | `group_homeworks, homework_answers, group_quizzes, group_quiz_answers` | R | role:admin | |
| 89 | Faollik jurnali | `jurnal/page.tsx` | `admin_log` | R | role:admin | |
| 90 | Hub sahifalari (Odamlar, Kontent, Yana) | `odamlar/`, `kontent/`, `yana/page.tsx` (`_ui/hub.tsx`) | — (havolalar ro'yxati) | R | staff | Faqat navigatsiya |

#### 2. Admin auth

| Narsa | Qiymat |
|---|---|
| Kirish | Supabase Auth (cookie sessiya, `@supabase/ssr` `createServerClient`). `requireUser()` (`src/lib/auth.ts`) `supabase.auth.getClaims()` → `sub` = user id; yo'q bo'lsa `/kirish` |
| Profil | `profiles` RLS klient orqali o'qiladi. `blocked_at` bo'lsa → `/bloklangan` |
| Rol | `profiles.role` enum `user_role`: `student, teacher, author, reviewer, admin` |
| Qo'shimcha huquqlar | `profiles.perms text[]`: `payments, groups, broadcast, premium, support`. `can(profile, perm)` = admin YOKI perm ro'yxatda |
| Panelga kirish | `layout.tsx` → `requireStaff()`: `isStaff` = role ∈ {admin, author, reviewer} yoki `perms.length > 0`. Ustoz → `/ustoz` ga, qolganlar → `/app` |
| Har amal | Qayta tekshiradi: `requireRole(...)`, `requirePerm(...)` yoki `can()`. Pul RPC'lari (`approve_payment`, `reject_payment`, `refund_payment`, `admin_set_role`, `admin_set_partner`) `p_admin` ni DB ichida ham tekshiradi |
| Env ro'yxati | Yo'q, adminlar env'dan olinmaydi; faqat DB `role`/`perms` |
| Menyu | `_ui/sections.ts ADMIN_TABS` + `tabsFor(role, perms)` |

#### 3. Supabase jadvallari (asosiy ustunlar)

| Jadval | Asosiy ustunlar |
|---|---|
| `profiles` | `id uuid PK → auth.users`, `full_name`, `role user_role`, **`telegram_id bigint unique`**, `telegram_username`, `phone`, `region`, `bot_enabled bool`, `perms text[]`, `teacher_share smallint 0–100`, `blocked_at`, `blocked_reason`, `onboarded_at`, `diagnostic_at`, `partner bool`, `ref_code`, `discount_*`, `trial_used_at`, `created_at` |
| `subscriptions` (Premium) | `id`, `user_id → profiles`, `plan` ('premium'), `starts_at`, `ends_at`, `source` (payment/group/promo/prize), `payment_id → payments`. Faol Premium = `starts_at <= now() and ends_at > now()` |
| `payments` | `id`, `user_id`, `provider payment_provider` (manual, click, payme, uzum, stars), `amount_uzs`, `months`, `status payment_status` (pending, paid, rejected, refunded), `external_id`, `receipt_path`, `receipt_sha256`, `reviewed_by`, `plan_code → plans`, `reject_reason`, `group_request_id → group_requests`, `promo_code`, `credit_uzs`, `fake`, `created_at`, `paid_at` |
| `plans` | `code PK`, `title`, `months`, `price_uzs`, `list_price_uzs`, `ends_on`, `is_active`, `sort` |
| `promo_codes` | `code`, `active`, `used`, `created_by`, … |
| `app_settings` | `key PK`, `value jsonb`, `updated_at`, `updated_by`. Kalitlar: `manual_payment, payme, billing, exam_date, premium_klub, group_course, bot_texts` |
| `groups` | `id`, `teacher_id → profiles`, `name`, `invite_code`, `free_code`, `grants_premium`, `accepts_requests`, `archived_at`, `seats`, `options jsonb` (narx variantlari: code/title/price_uzs/months/list_price_uzs/until), `tg_chat_id`, `tg_title`, `billing_day 1–28`, `quiz_days`, `personal_care`, `created_at` |
| `group_members` | PK (`group_id`, `user_id`), `joined_at`, **`paid_until timestamptz`**, `premium_granted_at`, `expiry_notified_at`, `ext_requested_at`, `red_at`, `notice_key` |
| `group_requests` | `id`, `user_id`, `group_id`, `full_name`, `phone`, `status` (pending/joined/rejected), `option_code`, `payment_id → payments`, `tg_invite`, `created_at`, `decided_at` |
| `group_courses` / `course_plans` | guruh ↔ kurs rejasi (`group_id`, `plan_id`) |
| `admin_log` | `actor`, `action`, `target text`, `detail jsonb` |
| Boshqa | `reports`, `broadcasts`, `broadcast_recipients`, `announcements`, `contests`, `contest_entries`, `support_leads`, `support_messages`, `ads_spend`, `bot_chats` |

RPC'lar: `admin_stats, admin_users, admin_set_role, add_premium_days, approve_payment, reject_payment, refund_payment, broadcast_count, broadcast_targets, claim_broadcast, contest_pick, admin_set_partner, admin_payout_partner, admin_decide_milestone, admin_source_stats, admin_channel_links, admin_referrers, admin_ref_top, admin_ref_week, admin_referral_milestones`.

#### 4. Dashboard so'rovlari

`adminCounts` (`_ui/data.ts`), `head: true, count: "exact"`:
```ts
payments.select("*",head).eq("status","pending").is("group_request_id",null)      // perm:payments
group_requests.select("*",head).eq("status","pending")[.in("group_id", ustoz guruhlari)]
reports.select("*",head).eq("status","open")                                       // admin/author/reviewer
// eng eski:
payments.select("created_at").eq("status","pending").is("group_request_id",null).order("created_at").limit(1)
group_requests.select("created_at").eq("status","pending").order("created_at").limit(1)
```
`admin_stats()` (oxirgi ta'rif `20261008000070_stats_onboarding.sql`, `security definer`, Toshkent kuni `uz_today()`):
```sql
'active_today'     count(*) daily_usage where day = today and questions > 0
'active_yesterday' … day = today-1
'new_today'        count(*) profiles where created_at >= day0
'new_not_onboarded' profiles bugun, onboarded_at is null, attempts yo'q
'users_total'      count(*) profiles
'premium_active'   count(distinct user_id) subscriptions where starts_at <= now() and ends_at > now()
'rev_today'/'_n'   sum(amount_uzs)/count payments where status='paid' and paid_at >= day0
'rev_month'/'_n'   … paid_at >= month0
'stars_month_n'    … provider='stars' and paid_at >= month0
'group_month'/'_n' … group_request_id is not null and paid_at >= month0
'answers_today'    count(*) attempt_answers where answered_at >= day0
'attempts_today' / 'finished_today' / 'daily_today' (mode='daily') / 'blitz_today' (label='blitz')  from attempts
'payers_total'     count(distinct user_id) payments where status='paid'
'new_30', 'new_30_onboarded', 'new_30_diag'   profiles created_at >= now()-30d
'req_30', 'req_30_joined'  group_requests created_at >= now()-30d (status='joined')
```
Faol guruhlar uchun alohida stat yo'q. Guruhlar ro'yxatida `archived_at is null` = faol (`loadGroups({archived:false})`).

#### 5. Env (Supabase)

| Env | Ishlatilishi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL (ikkala klient) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | anon/publishable (`createSupabase`, RLS) |
| `SUPABASE_SECRET_KEY` | service role (`createSupabaseAdmin`, `serverEnv()`) |
| Boshqa | `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET` (cf-worker) |

#### 6. Versiyalar

| Paket | package.json | o'rnatilgan |
|---|---|---|
| next | `16.4.5` | 16.4.5 |
| @opennextjs/cloudflare | `^1.20.15` | 1.20.16 |
| wrangler | `^4.157.0` | 4.157.0 |
| @supabase/supabase-js | `^2.117.2` | 2.117.2 |
| @supabase/ssr | `^0.12.7` | 0.12.7 |

#### Deploy namunasi

`open-next.config.ts`:
```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
```

`wrangler.jsonc`:
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "aplus",
  "main": "cf-worker.ts",
  "compatibility_date": "2026-10-20",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "triggers": { "crons": ["0 1 * * *", "0 15 * * *", "0 3 * * *", "0 7 * * *", "0 8 * * *", "30 15 * * *", "45 16 * * *"] },
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" },
  // preview: prod bazasi, lekin cron yo'q va bot/Payme sirlari berilmaydi (EKOTIZIM/migratsiya/preview-deploy.sh)
  "env": { "preview": { "name": "aplus-preview", "triggers": { "crons": [] } } }
}
```

`cf-worker.ts`: OpenNext `fetch` + `scheduled`. `scheduled` cron'ni `cf-crons.ts CRONS` orqali yo'lga moslaydi. U `NEXT_PUBLIC_SITE_URL` ga `Authorization: Bearer ${CRON_SECRET}` bilan GET yuboradi. Fayl `export * from "./.open-next/worker.js"` qatorini ham o'z ichiga oladi (Durable Objects).

`next.config.ts` (qisqa): `experimental.serverActions.bodySizeLimit = "6mb"`, `experimental.staleTimes.dynamic = 30`. `headers()` hamma yo'lga quyidagilarni qo'yadi: `nosniff`, `Referrer-Policy strict-origin-when-cross-origin`, `CSP frame-ancestors 'self' https://*.telegram.org`, `Permissions-Policy camera=(), microphone=(), geolocation=()`. `/sw.js` uchun alohida no-cache va CSP.

package.json skriptlarida deploy/preview skripti yo'q: deploy tashqi skript orqali (`EKOTIZIM/migratsiya/preview-deploy.sh`).
