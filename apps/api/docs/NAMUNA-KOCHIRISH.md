# Namuna → haqiqiy kod: ko'chirish ro'yxati (13.10)

Qoida (egasi, 13.10): tasdiqlangan — ya'ni e'tiroz bildirilmagan — barcha namuna qismlari saqlanadi va prod asosiga (site/talaba.html, panel33) ko'chiriladi. Namuna fayli: `dizayn/darslik/doyse-prototip.html` (`node dizayn/darslik/prototip.mjs`). Qarorlar: `docs/QARORLAR-QUIZ-NURPAY.md` (1–108).
Ish joyi: toza nusxa `../_doyse_head` (DHN sessiyasi ishisiz). Lokal ko'rish: `test/_devsrv.mjs` + `test/_tglink.mjs` (test tokeni). Deploy — faqat egasining buyrug'i bilan.

## Talaba
| Qism | Qaror | Holat |
|---|---|---|
| Rangli tab-bar, «Tayyorlov» nomi | 92 | ✅ kodda |
| Tayyorlov: sarlavhasiz, o'yinlar karuseli, mashqlar ilova rangidagi kartalar, bepul → 1/kun → Premium tartibi, limit chizig'i | 101, 106–108 | ✅ kodda |
| Mavzular — bitta ro'yxat, nom + progress, JK yozuvisiz | 84, 100 | ✅ kodda |
| Kun testi — to'liq ekran, manba bir marta | 38, 108 | ✅ kodda |
| Kanal: DOYSE tabida ixcham banner, test o'rtasida (3-savoldan keyin) pastdan oyna, ilovadan chiqmasdan, qaytganda tekshiruv; `chn.sub` (@huquq_jurayev) | 42–46, 55, 86–87 | ✅ kodda: quiz() va modes.js mashqlari (Diagnostika, Aqlli, Darslik testi, Quiz vazifasi …) — 3-savoldan keyin; seminarga kirishdan oldin; matn joyiga mos |
| Barcha test va mashqlar to'liq ekran (Diagnostika, Aqlli, Blits, Darslik testi, Moslashtirish, Quiz vazifasi) | 38–41 | ✅ kodda: modes.js (Diagnostika, Aqlli, Blits, Darslik testi, Imtihon variantlari, Moslashtirish, NurPay bobi, Quiz vazifasi) — fSheet butun ekran + ✕ |
| Mavzu ichi — bitta ro'yxat, faqat nomlar | 93 | ✅ kodda (to'liq ekran, «dalillar» tugmasi yo'q) |
| Bosh: Quiz vazifasi «Bugungi vazifa» ichida | 95 | ✅ kodda |
| Kunlik serial = NurPay (serial uslubida), Kunning ishi va alohida NurPay ekrani olib tashlanadi | 96, 102–105 | ✅ kodda: JH serial = «NurPay ishi» (149 qism, 447 savol, Opus tekshiruvi); yangi kalit ser4_ (eski progress ser3_ da); Bosh kartasida joriy mavzuning 10 qismi; manbasiz savolga — darslik bobi («D:XIV»); seminar «NurPay bobi» bandi shu savollardan |
| Profil: faqat liga, nishonlarsiz, anonimsiz; XP = bilim, tanga = faqat Do'kon (Premium ham tanga bilan) | 88–91 | ✅ kodda: «liga» so'zi, nishonlar bo'limi va do'kondagi nishon olib tashlandi, «XP · bilim»; anonim prodda yo'q edi; do'kon allaqachon faqat coin |
| Yangi o'yinlar: Bo'ron, Juftlash, Moslashtirish, Tasnif (Premium), yakka + guruh | 62–65, 98, 109–110 | ✅ kodda: Tayyorlov — ⚡ Bo'ron, 🔗 Juftlash (Moslashtirish shu yerda), 🗂 Tasnif (Premium; g31.start → yOyin); seminar — Bo'ron bandi (B), yangi Juftlash/Tasnif kontenti; test/oyin33 |
| Onboarding: «SOYA kim?» matni | 79 | ✅ kodda (ru tarjimasi ⏳) |

## Ustoz / admin
| Qism | Qaror | Holat |
|---|---|---|
| Reja manbasi: faqat Avto + Konstruktor; konstruktorda barcha bandlar (yoqish + son), band qatori faqat nom + son, Saqlash yo'q | 58–61, 80 | ✅ kodda (panel33.js) |
| Avto — konstruktordagi tanlovdan, har darsda boshqacha, ↻ | 81 | ✅ kodda (tanlov mahalliy eslab qolinadi: kPool_<fan>) |
| Mavzular to'ri (bir nechta), bandda alohida | 47–49 | ✅ kodda: JH ham bir nechta mavzu, tepadagi tanlov barcha bandlarga; bandda alohida ✎ — olib tashlandi (qaror 80) |
| Verdikt majburiy emas; «SOYA kim?» ovozi yo'q | 78–79 | ✅ kodda: sem33 normPlan (Verdikt ixtiyoriy), step — oxirgi bosqichdan keyin yakun; onboarding matni |
| Bo'ron — vaqtni ustoz belgilaydi | 63 | ✅ kodda: konstruktorda «⏱ N s / savol ✎», server r.bsec |
| Pult: savol to'liq, jonli diagramma, ◀ ▶ 🔄 ⏭ +15 s ⏸ 👁 ⚠, ⬆⬇ qiyinlik; javob berganlar vaqti bilan | 50–53, 82 | ✅ kodda: ses.pult (al, dist, sx, d, lv), ses.cmd prev/skip/swap/bad/lv; ⚠ — kv qhide (keyingi rejalarda chiqmaydi) + qr_ shikoyat (Shtab → Shikoyatlar); test/pult33 |
| Doska: javobdan keyin eng tez 3 talaba | 83 | ✅ kodda: boardState x.fast/x.avg (faqat javob ochilgach), doska.js kartasi |
| Talaba ko'zi — to'liq ekran, test profil yoki tanlangan talaba | 66–67 | ✅ kodda: «Talaba» roli → darhol test profil (to'liq ekran); talaba ⋯ → «👁 Uning ko'zi bilan» (faqat ko'rish, o'z guruhi) |
| Admin «uning nomidan kirish» (faqat bosh admin) + kirishlar jurnali | 68–71 | ✅ kodda: admin → talaba ⋯ → «🕶 Uning nomidan kirish» (tasdiq, 2 soat, oltin banner); ko.start va har amal — admin jurnalida (al_); test/ko33 |
| Seminarda Premium o'yinlar hamma uchun ochiq | 99 | ✅ prodda allaqachon: seminarda o'yin bo'yicha Premium qulfi yo'q (faqat «faqat Premium» guruh — MEHMON) |
| NurPay bandi — son erkin, mavzudan/aralash | 72 | ✅ kontent: har mavzuda 27–30 savol (serialdan) |

## Kontent (API, Opus tekshiruvi)
| Qism | Qaror | Holat |
|---|---|---|
| NurPay serial: 15 mavzu × ~10 qism × 3 savol (≈ 450) | 74, 105 | ✅ 149 qism / 447 savol (Sonnet → Opus) |
| O'yinlar: har mavzuga, har o'yinga ~20 | 64, 75 | ✅ 15 mavzu × (Bo'ron 20, Juftlash 21 juft, Moslashtirish 10, Tasnif 20), ta'rif ≤ 60 |

Testlar (13.10 tun, toza nusxa): v33 328/0, darslik 42/0, fan33 46/0, fan.multi 18/0, v10 135/0, doska 51/0, api 65/0, dhnsem 19/0, scope 35/0, kirish 35/0. learn — 6 xato eski kodda ham bor (sanaga bog'liq, bu o'zgarishlarga aloqasiz).

API sarfi (13.10, Batch): kirish ≈ 1,73 mln, chiqish ≈ 1,19 mln token (serial + o'yinlar, Sonnet yozdi, Opus tekshirdi).
