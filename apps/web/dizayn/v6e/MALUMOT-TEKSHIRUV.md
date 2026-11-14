# v6d namunasidagi ma’lumotlar tekshiruvi (10.10.2026)

Manba — joriy kod (`src/`, `site/`). Belgilar: **OK** — mos; **XATO** — v6d da noto‘g‘ri; **UYDIRMA** — kodda yo‘q, namuna uchun o‘ylab topilgan; **?** — kodda dinamik yoki tekshirib bo‘lmadi.
Eslatma: admin paneldan o‘zgartiriladigan qiymatlar (fan holati — KV `fanlar`, tarif — KV `plan`) prodda boshqacha bo‘lishi mumkin; quyida kod standartlari.

## 1. Fanlar
| v6d da | Kodda | Manba | Holat |
|---|---|---|---|
| 8 fan: Jinoyat, DHN, XOH, Konstitutsiyaviy, Fuqarolik, Moliya, Mulk, Mehnat | aynan 8 ta | src/fan.mjs:17–24 (FAN_DEF) | OK |
| Ochiq: Jinoyat, DHN; qolgan 6 — «Tez kunda» | jh, dhn `open`; xoh, kh, fh, mol, mul, mh `soon` | src/fan.mjs:17–24 | OK (KV orqali o‘zgarishi mumkin, src/fan.mjs:26–27) |
| Ochilish tartibi ko‘rsatilmagan | XOH → KH → FH | src/fan.mjs:19, docs/QARORLAR-FANLAR-v2.md #1 | — |
| Fan ranglari (jh #F5B83D …) | shu | src/fan.mjs:17–24, site/v30.js:95–97 | OK |
| Tayyorlov yo‘li: «Jinoyat tushunchasi → Jinoyat obyekti → Obyektiv tomon → Subyektiv tomon» | Jinoyat huquqi — 15 missiya: m03 «Jinoyat tushunchasi va tasnifi», m04 «Jinoyat tarkibi: obyekt va obyektiv tomon», m05 «Jinoyatning subyektiv tomoni», m06 «Jinoyat subyekti» … | site/data.js:27–41 | **XATO** — nomlar va bo‘linish |
| «3-bo‘lim · 6 mavzudan 3 tasi», hero «Jinoyat tarkibi 12/20» | DOYSE da «bo‘lim» yo‘q — missiya (01–15) va har missiyada 5 bosqich | site/data.js:27–41, site/talaba.html:1345 («barcha 5 bosqichi») | **XATO** (A+ atamasi) |
| Hero «Bugun 8 ta savol qoldi» | kunlik maqsad — 10 savol | site/talaba.html:1321 | **XATO** (12/20 emas, x/10) |

## 2. Premium va narxlar
| v6d da | Kodda | Manba | Holat |
|---|---|---|---|
| Oylik 19 000 so‘m / 30 kun | price 19000, days 30 | src/premium.mjs:16 | OK |
| Semestr 49 000 / 120 kun, oyiga 12 250 | sem_price 49000, sem_days 120; perMonth = round(price·30/days) | src/premium.mjs:17, :323 | OK |
| Taklif «Birinchi oy — 9 900, 24 soat» | OFFER_PRICE 9900, OFFER_MS 24 soat | src/premium.mjs:96–98 | OK |
| Jamoa −25% (4 kishidan), 14 250 / 36 750 | team_pct 25, team_min 4 | src/premium.mjs:17, :73 | OK |
| Sinov 3 kun | trial 3 | src/premium.mjs:16 | OK |
| To‘lov: Payme + karta cheki | PAYME_LIVE=1; manual_on; Stars `STARS_ON` yo‘q | wrangler.toml:44, src/premium.mjs:314,328 | OK |
| Imkoniyatlar: Cheksiz mashq, Blits, Xatolar jildi | «Cheksiz mashq, Blits, Xatolar jildi» | site/v30.js:241 | OK |
| «Premium izohlar» | kodda yo‘q (faqat reja: QARORLAR-TEZLIK-v6 #22) | — | **UYDIRMA** |
| Premium oynasidagi haqiqiy ro‘yxat ko‘rsatilmagan | «Yakka mashq: barcha 5 bosqich», «Xatolar jildi — takrorlash», «Shaxsiy tahlil va tavsiyalar» | site/talaba.html:1345 | to‘ldirish kerak |
| Imtiyoz: tugagach 3 kun, muddatidan oldin uzaytirsa +3 kun | GRACE_DAYS 3, EARLY_BONUS 3 | src/premium.mjs:41–42 | v6d da yo‘q (qo‘shsa bo‘ladi) |

## 3. Seminar
| v6d da | Kodda | Manba | Holat |
|---|---|---|---|
| Jamoalar BAYT, LOGOS, SIGMA, QALQON, AMID | DEFAULT_TEAMS | src/game.mjs:22 | OK |
| Bosqichlar BLITS · BRIFING · EKSPERTIZA · KARTOTEKA · VERDIKT | STAGES a,b,c,d,z | src/game.mjs:23; site/data.js | OK |
| Xona kodi «4821» (4 raqam) | 5 belgi, alifbo `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (masalan «K7M2Q») | src/room.mjs:413, src/util.mjs:11–12 | **XATO** |
| Lobbida jamoa tanlash | «Guruh va jamoangizni tanlang» (QR bilan kelganda) | site/talaba.html:413–414, :645 | OK |
| «4/10» savol raqami | savollar soni bosqichga bog‘liq | — | ? |
| Pult tugmalari: +15 s, Pauza, Qulf | «+15 s», «⏸ Pauza / ▶ Davom», «🔇 Qulf / 🔓 Ochish», «QR» | site/panel.html:205 | OK |
| Pult asosiy tugmasi «Javobni ochish» / «Keyingi savol» | yorlig‘i serverdan (`s.go`) | site/panel.html:205 | ? |
| Pult «WebSocket — ulangan» | hozir 1,5 s polling; WebSocket — qaror (#23), hali kodda emas | QARORLAR-TEZLIK-v6 #23 | reja |
| Podium | bor | site/talaba.html, src/room.mjs | OK |

## 4. Markaz (DOYSE tabi)
| v6d da | Kodda | Manba | Holat |
|---|---|---|---|
| Tab tartibi Bosh · Tayyorlov · [DOYSE] · Dars · Profil | shu | site/v30.js:256–260 | OK |
| HAMKOR: A+ Huquq — «Milliy sertifikatga tayyorlov»; Ilmiy agent — «Maqola, dissertatsiya, patent» | shu | site/v30.js:218–219 | OK |
| «Haftaning TOP-10 · barcha fanlar» | shu | site/v30.js:239 | OK |
| «Do‘stni taklif qiling — ikkalangizga +3 kun Premium» | shu; kelgan do‘stga yana −30% (7 kun) | site/v30.js:240, src/engage.mjs:5,31,215 | OK |
| Kanal | @huquq_klubi | site/v30.js:242 | v6d da yo‘q |
| «Haftalik liga» kartasi | haftalik **musobaqa**: 20:00, 16 daqiqa, sovrin 30/14/7 kun Premium | src/center.mjs:349 | **XATO** (nomi) |
| «Mehnat huquqi tez kunda» | mh `soon`, yangi Mehnat kodeksi asosida | src/fan.mjs:24 | OK |
| Yangilik «Juma 14:00 — DHN seminari», TOP ismlari | namuna matni | — | UYDIRMA (namuna uchun) |

## 5. Bosh va Profil
| v6d da | Kodda | Manba | Holat |
|---|---|---|---|
| «78 kun» chipi | A+ tushunchasi (sertifikatgacha kun); DOYSE da yo‘q | — | **XATO** (A+ dan ko‘chgan) |
| «Bugungi qadam» | bor | site/center.js:95, site/v30.js:17 | OK |
| Kunning ishi, Duel | bor | site/center.js:97,290; src/announce.mjs | OK |
| «Aqlli mashq» | bor | site/center.js:97 | OK |
| «5 tasi ketma-ket» kombo | DOYSE da kombo yo‘q (seriya — kunlik) | — | **XATO** (A+ dan) |
| Nishonlar «4/8»: Birinchi qadam, Bir hafta, Jamoa, Duel g‘olibi, Liga, 8 fan | 11 ta: Birinchi javob, 100 ta javob, 500 ta javob, Birinchi streak kuni, 7 kunlik streak, 30 kunlik streak, Imtihonda «a’lo», Musobaqa top-3, Birinchi ish ochildi, Duel g‘olibi, Do‘st taklif qildi | src/engage.mjs:58–61 | **XATO** |
| Unvon ko‘rsatilmagan | Stajyor → Tergovchi → Katta tergovchi → Muhim ishlar bo‘yicha tergovchi → Prokuror → Bosh prokuror → Sudya → Oliy sud sudyasi → Huquq ustozi | src/engage.mjs:56, site/data.js:18 | yo‘q — DOYSE kimligi uchun muhim |
| «Eslatma vaqti 20:00» | sozlama sifatida topilmadi | — | ? |

## 6. Brend
| v6d da | Kodda | Holat |
|---|---|---|
| Shior «Barcha huquq fanlari — bitta dosyeda» | kodda yo‘q — egasi tanlagan (yangi) | yangi |
| Logo | joriy: sariq papka SVG (site/v30.js:220) | yangilanadi |

## Xulosa — v6d dagi xatolar
1. «78 kun» chipi (A+).  2. «5 tasi ketma-ket» kombo (A+).  3. «3-bo‘lim», «6 mavzudan», «12/20» — DOYSE da missiya + 5 bosqich, kunlik maqsad 10.  4. Yo‘l xaritasidagi mavzu nomlari — data.js dagi missiyalarga mos emas.  5. «Premium izohlar» — kodda yo‘q.  6. Xona kodi 4 raqam — aslida 5 belgi (harf+raqam).  7. «Haftalik liga» — aslida «haftalik musobaqa».  8. Nishonlar ro‘yxati va soni (8 emas, 11).  9. Unvonlar (Stajyor → Huquq ustozi) ko‘rsatilmagan.  10. Pult «WebSocket» — hali reja.
