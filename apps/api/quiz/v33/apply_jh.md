# JH savol tuzatishlari — 2-tekshiruv va qo‘llash (v33)

Sana: 11.10.2026. Asos: docs/QARORLAR-v33.md 13–16-bandlar, quiz/QOIDALAR.md. Har bir taklif `i18n/jk/jk_uz.txt` (`art.py`) bilan alohida solishtirildi.
Qo‘llash: `node quiz/v33/apply_jh.mjs` (ma’lumot: `quiz/v33/apply_jh_patch.json`), keyin `node i18n/check.mjs` (30/30 ✓) va `node i18n/build.mjs`.
Masofaviy D1 va deployga tegilmadi. `site/` fayllari o‘zgarmadi (savol matnlari serverda), shuning uchun `?v=` oshirilmadi.

## Natija

| To‘plam | Taklif | Qabul | O‘zgartirib qabul | Rad |
|---|---|---|---|---|
| QZ/kartalar (audit_jh_qz) | 20 | 20 | 0 | 0 |
| 570 seminar (audit_jh_570) | 34 | 31 | 3 | 0 |
| 2-tekshiruvdagi yangi tuzatishlar | — | 10 savol + 2 dalil | — | — |

Jami o‘zgargan: 20 QZ/karta, 44 seminar savoli, 2 dalil (m11e2, m13e4). Tarjima (ru/en) — o‘zgargan har bir t/o/iz/ttl uchun yozildi. Faqat m14b_1, m14z_0 (o‘zbekcha izohdagi ruscha «UDO» olib tashlandi; ru «УДО» — rus tilida odatiy qisqartma, en «parole» to‘g‘ri) va m02b_7 (uz variantiga «bilan» qo‘shildi, ma’no o‘zgarmagan) ru/en ga tegilmadi.

## QZ va kartalar (src/quiz_data.mjs) — 20 ta, hammasi qabul

Eski generator (`quiz/build.mjs` → quiz_data.mjs) repoda yo‘q — hozirgi `quiz/build.mjs` boshqa fanlar uchun. Shuning uchun `src/quiz_data.mjs` to‘g‘ridan-to‘g‘ri tahrirlandi (id lar saqlandi). Manba nusxalari: `quiz/kartochka.json` (10 karta) va `quiz/v2/bank_*.json` (q6nbd0x, q1mmja3b) ham yangilandi; qolgan 8 QZ savolning v2 dagi matni allaqachon eskirgan (quiz_data.mjs keyinroq tahrirlangan), u yerda topilmadi.

- q6nbd0x — «ekspertiza aqli raso deb topdi» (javob ochiq) → «anglagan, ammo to‘liq darajada emas» (18¹-m. 1-q.) ✓
- q1mmja3b — «og‘irroq jazo nazarda tutilgan 3-qismi» (33-m. 2-q. ni aytib qo‘yadi) → sanksiyalar raqam bilan ✓
- q1phwxua — «yengil shikast» noaniq → «sog‘lig‘i 10 kunga yomonlashdi» (126¹-m. 3-q.; 17-m. ro‘yxatlarida yo‘q → 16 yosh) ✓
- q15f2v3t — «yirik miqdor» → «ko‘p miqdor» (169-m. 3-q. «v», 5–8 yil) ✓
- q14ttezq — harakatsizlik ta’rifi savolda → oddiy vaziyat (ukol qilinmadi) ✓
- qb2g4mf — «Jazoning yarmi» → «Yarmi» (79-m. 1–2-q.) ✓
- q1w5qrji — «ifodalanMAYDI» → «IFODALANMAYDI» ✓; qexoaj5 — a 25→26 ✓; q1hrbqzf — a 56→55 ✓; q18hny6p — izohga 228-m. ✓
- Kartalar: k9512jv (34-m.: «topilishi mumkin»), k1vilyjb (19-m., 2026 tahriri: mastlik norasolikka asos emas), k1vfq6k7 (58-m. 2-q. «a», «b» to‘liq), keyjqyr (45¹-m. 4-q.: pensiya yoshidagilar, doimiy yashamaydiganlar), k1pefcty (11-m. 3-q.), k1p1xisf (13-m. 1-q.), k1h57tvy (28-m. 5-q.), k2ihgcl (31-m.), k1mwx57n (41-m. 4-q.), k1sjkvpp (85-m. 1-q. — 86-m. istisnosi) ✓

Uzunlik (q ≤ 250, variant ≤ 90, e ≤ 190), 4 xil variant, `o[0]` to‘g‘ri — skript tekshirdi.

## 570 seminar savoli — audit tuzatishlari (34)

Qabul (o‘zgarishsiz, + ru/en): m01d_3, m01z_3 (IZ2: 278⁸-m.), m04a_9 (IZ2), m04b_0 (variantlardan muddatlar olib tashlandi), m05a_9 (err: xato bo‘lak «yengilroq», c 2→1, [[ ]] soni 4), m05b_3, m07a_4, m07b_7, m07c_5, m07c_6, m07d_3, m07z_0 (kazus sharti: naqd yechish — tamom bo‘lish payti), m08a_5, m08c_5, m09c_5, m09c_6, m10a_6, m10a_9, m10d_6, m10z_1, m11b_2, m11d_0 (57-m.), m13b_4 («Faraz:»), m13c_7, m14a_2 (73-m. 4-q. «g» — xavfli retsidivist faqat pora), m14a_5, m14b_1, m14z_0, m14z_3, m15a_9, m15b_2, m15d_6.

O‘zgartirib qabul:
- **m11b_2** — izohdagi «pensionerlar» → «pensiya yoshidagilar» (45¹-m. 4-q. matni), «doimiy yashamaydiganlar» qo‘shildi. Stemga «23 yoshli erkak, O‘zbekiston fuqarosi» (m14b_0 da 23 yosh) qabul qilindi.
- **m11d_1** — stemdagi «AT o‘rniga» → «axloq tuzatish ishlari o‘rniga» (qisqartma talabaga tushunarsiz).
- **m12d_4** — «169-m. 4-q. «v» bo‘yicha malakalangan» → «… «v» bandi bo‘yicha ham malakalangan»: syujetda P.O. qilmishi 169-m. 4-q. «a» bilan baholangan (m03e1); «ham» bilan ikkala belgi izchil, kalit o‘zgarmaydi. IZ2 ham shunga moslandi.

Rad etilgan taklif yo‘q. Tekshirilgan huquqiy asoslar: 5, 11, 13, 15, 17 (2026 tahriri), 19, 21, 23, 25–26, 28, 31–34, 43, 45¹, 47, 49, 55–58, 64, 67, 73–74, 79, 81–82, 85, 93–94, 126¹, 167 («g», 2026), 168, 169, 228, 241, 243, 278¹, 278⁴, 278⁸-moddalar.

## Egasi qarorlari

**(a) P.O. syujeti** — 14-modul (25.09.2026 da 12 yil) saqlandi; 13-moduldagi «iyuldan beri anglay olmaydi» faraziy qilindi (uz/ru/en):
- m13e4 — tur «O‘quv sharti», sarlavha «P.O. ruhiy holati (kazus sharti)», matn: «KAZUS SHARTI (faraziy): agar P.O. 2026 yil iyulida, hukm chiqarilguniga qadar … anglay olmay qolganida — 13-seminar kazuslari shu farazdan kelib chiqadi … 14-seminarda P.O. ga 25.09.2026 da hukm chiqarilgan (m14e1) — u yerda bu faraz qo‘llanmaydi.»
- Savollar: m13a_3 («Agar P.O. … anglay olmay qolganida, [[75-m.]] ga ko‘ra …», [[ ]] soni va c=0 saqlandi), m13a_4, m13b_3, m13c_6, m13d_3, m13z_1 (+ IZ2 m13a_4, m13b_3, m13d_3), m13b_4 («Faraz:»). m13c_2, m14a_8, m14b_5 allaqachon shartli — o‘zgarmadi. Kalitlar o‘zgarmadi.

**(b) m11e2** — «Sh.A. — O‘zbekiston fuqarosi, ishsiz, nogironligi yo‘q, harbiy xizmatchi emas» (oldin: «1-guruh nogironi emas»), uz/ru/en.

## 2-tekshiruv: m02, m03, m06 (114 savol) va 3 ta ev

- m02, m03, m06 to‘liq qayta ko‘rildi (har savol, variant, izoh, IZ2 — 11–13, 14–18¹, 19, 81–82, 93–94, 104, 241, 243, 278⁴-m. bilan). Kalit yoki modda xatosi, ochiq javob, bahsli savol topilmadi. Bitta uslubiy tuzatish: **m02b_7** B variantida «bilan» yo‘q edi (boshqa uch variant «… qonun bilan») — grammatik nomuvofiqlik tuzatildi.
- Ev (variantlardan faqat to‘g‘risi joriy modul dalili edi) — distraktorlar shu modul dalillari bilan almashtirildi, kalit joyi saqlandi, iz/IZ2 + ru/en yangilandi:
  - **m10c_6**: m02e3, m04e1, m04e4 → m10e1, m04e4, m10e4 (kalit m10e3, D)
  - **m13c_4**: m05e4, m11e2 → m13e1, m13e3 (m03e2 qoldi; kalit m13e2, C)
  - **m14c_3**: m08e2, m07e3 → m14e3, m14e1 (m10e4 qoldi; kalit m14e2, B)

## Testlar (wrangler dev --local --port 8803)

Mahalliy D1 bo‘sh edi — `schema.sql` mahalliy qo‘llandi (DEPLOY.md, birinchi ishga tushirish). 9911 dagi soxta Telegram boshqa agentlar bilan to‘qnashmasligi uchun server `--var TG_API:http://127.0.0.1:9914`, testlar vaqtinchalik nusxada 9911→9914.

- 0 xato: api 65, games 170, g31 15, kirish 35, v9 72, v30b 7, teacher 65, i18n 25, v21 63, v22 48, v30 50, retain 64, fan 5, premium 106, sem33 95.
- Avvaldan bor xatolar (o‘zgarishlarsiz holatda ham aynan shular — git stash bilan solishtirildi): v10 2 (cron: xona yopildi/liga), engage 2 (top-5/top-10 cron), tg 2 (kunlik hisobot, haftalik liga), learn 10 (sana/cron eslatmalari). v33 2 (cron, `--test-scheduled` kerak) — boshqa agentning yangi to‘plami, savollarga aloqasi yo‘q.
