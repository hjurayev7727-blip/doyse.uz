# DOYSE v32 — to'liq audit (11.10.2026)

Faqat o'qildi: kod (HEAD f722acf + commit qilinmagan ishchi daraxt) va `doyse_v31p` (prod nusxasi, faqat SELECT). Holat ustuni: **T** — ishchi daraxtda tuzatilgan (commit/deploy yo'q), **O** — ochiq.
Daraja: Y — yuqori, O' — o'rta, P — past.

## A) Haqiqiy xatolar

| # | Soha | Joy | Muammo → ta'siri | Daraja | Tuzatish | Holat |
|---|---|---|---|---|---|---|
| A1 | admin | src/a31.mjs:149-151 `acct.move` | mem ko'chiriladi, keyin `tg_user.pk` UNIQUE ga uriladi → «Akkaunt ko'chirish» doim xato, profil yarim ko'chadi | Y | avval eski `pk=NULL`, bitta `batch` | T |
| A2 | ustoz/admin | src/tg.mjs:381 (ux_ «Ajratish»), :842 `tg.unlink`, :756 `lead.regroup`, names.mjs:106 `tgKeep` | `tg_user.pk` tozalanadi, `mem` qatori qoladi → qayta ro'yxatda UNIQUE(tg,fan) → 500 | Y | `DELETE FROM mem WHERE tg=? AND pk=?` | T |
| A3 | ustoz | src/names.mjs:137 `stud.merge` | `kt` da `mt` hisobga olinmagan → XP/Premium yetim `a:<gr>:<ism>` ga ketadi | Y | `kt = mf ‖ mt ‖ legacy` | T |
| A4 | talaba/ustoz | src/tg.mjs:587 + fan.mjs:79 | j_ havola har ochilishda `tg.join` → o'tish so'rovi va ustozga xabar takrorlanadi; chiqarilgan talaba qayta kiradi | O' | `jd_<tg>_<kod>` bir marta + `gq_` takrorini o'tkazib yuborish | T |
| A5 | talaba | src/fan.mjs:89 `enrollForRoom` | qo'shma seminar QR → o'tish so'rovi yaratadi | O' | `noreq` | T |
| A6 | seminar | src/room.mjs:142 | ro'yxat jamoasi `mem.team` ustidan yozadi → ball eski jamoaga | O' | token/mem jamoasi ustun | T |
| A7 | talaba | site/talaba.html:1001 `loadLiga` | guruhsizga «LIGA · MEHMON» | O' | `ME.sgr` yo'q bo'lsa yashirish | T |
| A8 | talaba | site/center.js:223, src/center.mjs:155 | Reyting pill «MEHMON»; «Umumiy» hamma fanni aralashtiradi | O' | `ME.sgr`, `fan` bilan `topWeek` | T |
| A9 | talaba | src/center.mjs:202, :222 | Sertifikat va musobaqa TOP da «(MEHMON)» | O' | `w.sgr ‖ ''` | T |
| A10 | server | src/a31.mjs:116/128/138 | kick/move/add `tg_user.gr` ni yangilamaydi → cronlar eski guruh, Premium, menyu | O' | `syncTgu` | T |
| A11 | data | src/fan.mjs:47 `memEnsure` | yaroqsiz guruhli eski profil o'tkazib yuboriladi → bo'sh `u:` profil, XP yo'qoladi | O' | guruh yaroqsiz bo'lsa ham `gr=null` bilan yozish | T |
| A12 | data | src/tg.mjs:630 `tg.reg` | `memSet` → `saveUser` xato bo'lsa yetim mem | P | tartibni almashtirish | T |
| A13 | data | src/fan.mjs:46 | runtime ko'chirish eng ko'p XP li emas, birinchisini oladi | P | joriy pk ustun | T |
| A14 | talaba | talaba.html:1131 + a31.mjs:60 | o'chirilgan jamoadagi talaba yangi jamoa tanlay olmaydi | P | jamoa ro'yxatda bo'lmasa ruxsat | T |
| A15 | bot | src/engage.mjs:253 `students()` | joriy fani DHN bo'lgan JH talabasiga 08:00 quiz/20:00 eslatma bormaydi | P | `tgu WHERE fan='jh' GROUP BY tg` | T |
| A16 | ustoz | src/roster.mjs:104 | `tg_user.pk` bo'yicha qidiradi → «✗yo'q» | P | `tgu` | T |
| A17 | server | src/center.mjs:35 `pickSet` | statik `QZ`, `getQZ(S)` emas → muharrir tuzatishlari imtihonga tushmaydi | P | `getQZ(S)` | O |

Tekshirildi, toza: `?v=` hamma o'zgargan JS da oshirilgan (center.js 28, dhn.js 25, v30.js 7, xt.js 4); `fan.guest`, PIN, eski `tg.team` chaqiruvlari yo'q; mijozdagi barcha `api({a})` nomlari serverda bor.

## B) Takrorlangan UI (talaba: yuklanish tartibi x.js → center.js → modes.js → dhn.js → fan.js → v30.js → games.js → xt.js; oxirgisi yutadi)

| # | Nima | Joylar | Daraja | Tavsiya |
|---|---|---|---|---|
| B1 | Kunning ishi | xt.js:72 (doimiy qator), xt.js:71 `nextStep`→`kiOpen` (modes.js:76), xt.js:95 «Detektiv»; yana «Kunlik ish» (boshqa narsa, nomi o'xshash) | Y | xt.js:72 ni olib tashlash; «Kunlik ish» nomini o'zgartirish |
| B2 | Reyting 3–4 xil | xt.js:95 `topOpen`, v30.js:227 TOP-10, talaba.html:992 liga, center.js:243 | Y | bitta `topOpen` (Umumiy/Guruh/Liga); qolganlari unga havola |
| B3 | Premium taklifi 5 joyda | modes.js:80-91 `premHome`, v30.js:122 `v3Off`, v30.js:229, talaba.html:993 (`go('doy')`), :931 `premCard` | Y | Boshda bitta karta + Xatolar jildidagi `premCard`; Profil → `premSheet()` |
| B4 | Fan almashtirish | v30.js:118 chip (xt.js:36 bosib ketgan — ko'rinmaydi), fan.js:14/42 o'lik, dhn.js:45 yashirin `#fanSw` | Y | xt sarlavhasidagi fan nomi → `v3Fans()`; qolganini o'chirish |
| B5 | Nishonlar | xt.js:95, xt.js:141 pill, xt.js:138 bo'lim (bir ekranda 2) | O' | faqat Profil bo'limi |
| B6 | Duel, Musobaqa | xt.js:73/95 (birida qulf bor, birida yo'q), xt.js:44/95 | O' | Boshda qoldirish, qulfni bir xil qilish |
| B7 | Profil 3 ta | talaba.html:982+xt.js:132, games.js:140 `fgProfil`, dhn.js:239 (o'lik) | O' | bitta renderer + fan bloklari |
| B8 | Bosh/sarlavha o'lik kodi | center.js:86-112, v30.js:107/116/252/253 | O' | o'chirish (u yerdagi tuzatish talabaga yetmaydi) |
| B9 | Seriya | xt.js:35, xt.js:136, talaba.html:988, yashirin `#top` :431-438 | P | pill + ID karta |
| B10 | Eski modal/sozlamalar | center.js:114 `newsV20`, :124 `PROF_X`, talaba.html:994 / games.js:148 / dhn.js:246 | P | o'chirish/birlashtirish |
| B11 | Seminar boshqaruvi | panel.html:168/191/213 va shtab.html:245/645/1040, shtab_dhn.js:82 | Y | Panel «Seminar»; shtab faqat doska |
| B12 | To'lov tasdiqlash/Premium berish | panel.html:156-159/272/275 va shtab.html:1637/1668/1671 | Y | faqat Panel «Pul» (ikki kishi bir chekni tasdiqlashi mumkin) |
| B13 | Ustozlar CRUD | panel.html:244-258 va shtab.html:1444-1459/1701 | O' | Panel «Odamlar» |
| B14 | Talaba kartasi | panel.html:260/262 va teacher.js:75/77, shtab.html:1472-1501 | O' | Panel kartasi + rename/merge unga |
| B15 | Jamoalar, xabar, arxiv | panel `mem.*` (284/299) va shtab `saveTeams`/roster (1518-1559); panel `tXab` (338) va shtab21.js `renderXab`; arxiv 168 va 1104 | O' | Panel Guruhim; bitta xabar formasi |

Panel tablari hozir 4 ta (Bugun·Seminar·Odamlar/Guruhim·Profil) — qarorlardagi 5 tab hali yo'q.

## C) Bot xabarlari

Cron: har soat + 00:00 + Du 09:00. Cheklov `cap(tg,day,n)`, `CAP=2` (engage.mjs:20), tg bo'yicha; `must` cheklovni chetlab o'tadi.
Asosiy turlar (Toshkent): 08:00 quiz (+09:00 qayta), 12:00 guruh quiz, 18:00 winback 3/7 kun, Se/Ju 18:00 A+ promo, 20:00 seriya eslatmasi, 09:00 imtihon sanog'i, 18:00 uy vazifasi, soatlik grow (sinov tugashi, taklif, to'lov), Du 09:00 liga/faolsizlar, Du 10:00 sovg'a, Sha 18:00 – Yak 23:00 musobaqa (4 ta), seminar natijasi/missiya, ommaviy xabar.

| # | Muammo | Joy | Ta'sir | Daraja | Tuzatish |
|---|---|---|---|---|---|
| C1 | 08:00 quiz doim 1-o'rinni oladi; 2-o'rin uchun promo foydali eslatmani yutadi | engage.mjs:289/307/313, center.mjs:382 | 10.10: 229 talabadan 220 tasi limitga yetdi → 20:00 seriya eslatmasi deyarli hech kimga bormadi | Y | ustuvorlik: quiz+seriya alohida «core»; promo faqat `n==0` bo'lsa |
| C2 | Belgi (mark) cap dan oldin qo'yiladi | grow.mjs:83/90/103/130/143 (cap :156), learn.mjs:471/487/490, premium.mjs:224 | limitga uchragan xabar abadiy yo'qoladi, `of_` taklifi baribir yaratiladi (10.10: 17 `gn_ox_`) | O' | avval `capTake`, keyin mark (winBack kabi) |
| C3 | Faolsiz talabaga kuniga 2 quiz | engage.mjs:289 + :348/356 | 08:00 quiz + 18:00 «sog'indik»+quiz | O' | 3+ kun faolsizni 08:00 dan chiqarish |
| C4 | Cap ni chetlab o'tuvchilar | shtab21.js:66 (hisobga ham qo'shmaydi), grow.mjs:120, tg.mjs:687 (har missiya alohida), center.mjs:392-411, results.mjs:152 | Yakshanba 4–5 xabar | O' | ommaviy xabar ham hisobga qo'shilsin; missiyalar bitta xabarda |
| C5 | Bir tg — bir necha fan profili | tg.mjs:705 liga, retain.mjs:86 sovg'a (pk bo'yicha) | 7 talabada (maks 3 profil) liga 2–3 marta, sovg'a ikki marta | P | tg bo'yicha jamlash |
| C6 | Musobaqa/seminar: DM + guruh chati | center.mjs:381-394, results.mjs:178 | bir xabar 2 joyda; seminar oxirida ~4 xabar 1 daqiqada | P | rank-up natija ichida |
| C7 | Cap olinadi, yuborish xato bo'lsa ham | engage.mjs:274/294 | 09:00 qayta urinish 2-o'rinni yeydi | P | yuborilgandan keyin hisoblash |
| C8 | Ustozlarga Du «faolsiz yo'q» har guruhga | activity.mjs:473-476 | adminga ~13 xabar | P | `tNone` ni olib tashlash, bitta jamlama |

Takroriy cron ishga tushishi yo'q (hammasida `markOnce`). Sayt push yubormaydi.
`cap` (10.03–10.10): kunlik 200–449 xabar; maks n=4 faqat CAP=2 dan oldin (10.03–10.05).

## D) Mashqda savol takrori

Ildiz: ochiq mavzular kam (101/102/MEHMON — 39–40 savol, 103–105 — 60 savol; DHN d01–d03 — 90) va web rejimlar ko'rilganini chiqarib tashlamaydi. Bankda takror yo'q (QZ 340: 0; DHN 450: 1 yaqin juft).

| Rejim | Tanlovchi | Ko'rilgani chiqariladimi |
|---|---|---|
| Blits (JH) | modes.mjs:55-56 | yo'q — 4–5 urinishdan keyin deyarli hammasi takror (asosiy shikoyat) |
| Aqlli mashq | modes.mjs:84-86 | yo'q (faqat bitta sessiya ichida) |
| Zaif mavzular | learn.mjs:291 | yo'q |
| Sinov | learn.mjs:231-234 | yo'q |
| Imtihon | center.mjs:171-172 | yo'q (30 savol 39–60 dan) |
| Variant V1–V10, Kunlik ish | center.mjs:182, :109 | ataylab bir xil |
| DHN Blits | dhn.mjs:37-45 + `dhsn_` | ha, lekin tugagach eng eskisi emas, tasodifiy; «to'g'ri/noto'g'ri» atigi 18 → 5-raunddan takror |
| Bot quiz | engage.mjs:163-169 | ha, yangisi tugasa butun bankdan tasodifiy; `qpoll`: 2133 so'rovning 276 tasi (13%) takror, 227 tasi o'sha kuni |

**Minimal tuzatish:** src/gameq.mjs da `seenPick(S,pk,pool,n,r)` / `seenAdd(S,pk,ids,300)` (kv `sn_<pk>`, eskisi oldinda): avval ko'rilmagan, keyin eng eski ko'rilganlar. modes.mjs:56, :85-86, learn.mjs:232/291, center.mjs:172 da qo'llash; dhn.mjs:37 va engage.mjs:166 da «eng eskisi birinchi». Narxi: har start 1 o'qish + 1 yozish. Pool baribir 4–6 Blitsda tugaydi — m01–m03 ga savol qo'shish yoki mavzu ochish kerak.

## E) Bazadagi muammolar (doyse_v31p)

| # | Topilma | Son / misol | Daraja | Tuzatish |
|---|---|---|---|---|
| E1 | JH progressi ko'chmagan | tg 5236944192 (Abdumoʻminov Hamidjon): `prog a:MEHMON:…` 3427 XP, mem da faqat xoh/dhn; `en_` da jh yo'q | Y | mem ga `(a:MEHMON:…, jh, gr NULL)` qo'shish; migratsiya hisobotiga «XP>0 yetim prog» tekshiruvi |
| E2 | Yetim `prog` (pk mem da yo'q) | 118 (117 tasi 84 bayt, XP=0; 48 tasi `a:MEHMON:`) | P | 14 kundan keyin tozalash |
| E3 | Yetim kv (pk li kalitlar) | 117/430 `a:MEHMON:` kalit mem da yo'q; eng ko'p `dta_` 56, `fu_` 34, `sx_` 30, `of_` 21, `gn_` 21 | P | eski kalitlar bilan 14 kundan keyin tozalash |
| E4 | `pkt_` (Premium→tg) yetim | 4 ta, `a:MEHMON:` (Hamidjon, Jurayev Husan, Adizov, Abdusattorov); faol sub yo'q | P | E1 bilan |
| E5 | Yetim act/badge/pay/cres | act 2 pk (`a:XOH:abdusattorov sanjarbek` 7 kun), badge 2, pay 1 (`DW7ZMDUBBW`, 15 200, `new`), cres 7 pk (10.04 musobaqa) | P | pay — bekor qilish; qolgani tarix |
| E6 | Ro'yxatda qotib qolganlar | st≠ok: phone 11, name 5, group 4, lang 3, pin 1, newpin 1 (jami 25; 12 tasi so'nggi 7 kunda kirgan) | O' | `pin/newpin/group` holatlari v31 da yo'q → `name` ga o'tkazish; phone qadamini tekshirish |
| E7 | Toza | bir xil ism 0; mem↔tg_user nomuvofiqlik 0; 7 tg da bir necha profil (C5) | — | — |
| E8 | Xato jurnali | `cerr_*` yo'q; `errs` da 1 yozuv (D1 o'qish limiti, «teams») | P | mijoz xatolarini yig'ish hali ishlamaydi |

## Ustuvor tartib
1. A1–A16 tuzatishlarini commit + test (hozir faqat ishchi daraxtda).
2. E1 (yo'qolgan 3427 XP) — prod migratsiyasidan oldin.
3. C1–C2 (xabar ustuvorligi, mark/cap tartibi).
4. D — `seenPick` + savol qo'shish.
5. B — o'lik kodni o'chirish, keyin 5 tabli panel.
