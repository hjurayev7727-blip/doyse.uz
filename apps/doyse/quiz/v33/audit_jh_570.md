# DOYSE JH — 570 seminar savoli auditi (v33)

Sana: 11.10.2026. Faqat hisobot: src/, site/, i18n/ va baza o‘zgartirilmadi. Manba — amaldagi JK (`i18n/jk/jk_uz.txt`, `python3 i18n/jk/art.py N uz`), QOIDALAR.md §1–2, §5 va QARORLAR-v33 13–16-bandlar.

## Natija

- Tekshirildi: **570** savol (15 modul × 38; tf 75, err 75, mc 164, multi 60, num 46, ev 30, sort 120).
- O‘zgartirish kerak: **34** ta (5,96%). Qolgan 536 tasi joriy holatida qoidalarga mos.
- Daraja: xato — **0**, muhokamali — **23**, uslub — **11**. Noto‘g‘ri kalit yoki noto‘g‘ri modda/qism tufayli talaba nohaq «xato» oladigan savol topilmadi.
- Muammo turlari: ochiq — 10, variant — 7, noaniq — 7, faktlar — 6, bahsli — 4, iqtibos — 4, izoh — 3, uslub — 3, eskirgan — 3.
- Modullar bo‘yicha: m01 — 2, m02 — 0, m03 — 0, m04 — 2, m05 — 2, m06 — 0, m07 — 6, m08 — 2, m09 — 2, m10 — 4, m11 — 3, m12 — 1, m13 — 2, m14 — 5, m15 — 3.
- Avvalgi tuzatish (quiz/DOYSE_570_tuzatishlar.xlsx, 173 o‘zgarish) joriy src/data.mjs da qo‘llangan; qayta takrorlanmadi.

Har tuzatish uchun to‘liq yamoq: `quiz/v33/audit_jh_570.json` (`fix` — faqat o‘zgaradigan uz maydonlar va IZ2).

## Tarjima (ru/en)

QOIDALAR §5 bo‘yicha t, o, iz, u, ttl o‘zgarsa, `i18n/out/mXX.ru.json` va `i18n/out/mXX.en.json` ham yangilanishi kerak (keyin `node i18n/build.mjs`). IZ2 faqat o‘zbekcha. Tarjima talab qiladigan **29** ta: m01d_3, m04b_0, m05a_9, m05b_3, m07a_4, m07b_7, m07c_5, m07c_6, m07d_3, m07z_0, m08a_5, m08c_5, m09c_5, m09c_6, m10a_6, m10d_6, m10z_1, m11b_2, m11d_0, m11d_1, m12d_4, m13b_4, m13c_7, m14a_2, m14a_5, m14b_1, m14z_0, m14z_3, m15b_2.

## Eng jiddiy 10 tasi (oldin → keyin)

### 1. m07a_4 (tf, muhokamali; bahsli, faktlar)

**Muammo:** JK o‘g‘rilik qachon tamom bo‘lishini belgilamaydi. Modulning o‘zi (m07b_0 ✗D, m07b_7) «mulk olinib, tasarruf etish imkoni paydo bo‘lganda tamom» deydi. 12 kartadagi pul birinchi to‘lqinda 04:57 gacha tushgan (m02e3) va Sh.A. 07:10 da uni «bemalol yechib olishi» mumkin edi — shu mezon bo‘yicha o‘g‘rilik allaqachon tamom bo‘lgan, tamom bo‘lgan jinoyatdan esa JK 26-m. bo‘yicha qaytish bo‘lmaydi (26-m. 1-q.: «oxiriga yetkazish mumkinligini anglagan holda to‘xtatsa»). Bundan tashqari m08 da Sh.A. yordamchi (28-m. 5-q.), yordamchining qaytishi esa 30-m. 5-q. bilan hal qilinadi. Natija doktrinaga bog‘liq; bitta javob JK dan chiqishi uchun stemga kazus sharti qo‘shilsin. Xuddi shu muammo m07a_9, m07b_2, m07c_1, m07c_6 da ham bor, lekin u yerda kalitga ta’sir qilmaydi.

- Oldin: «Sh.A. 07:10 da bankomat oldida kamera ham, qo‘riqchi ham yo‘qligini ko‘rgan, ammo 12 ta kartadan pul yechmay ketgan va 08:30 da kartalarni bankka topshirgan — bu jinoyat sodir etishdan ixtiyoriy qaytish.» — kalit: A) To‘g‘ri
- Keyin: «Kazus sharti: 12 kartadagi pul hali yechilmagan va uni naqd yechish o‘g‘rilikni oxiriga yetkazuvchi harakat deb hisoblanadi. Sh.A. 07:10 da bankomat oldida kamera ham, qo‘riqchi ham yo‘qligini ko‘rgan, ammo 12 ta kartadan pul yechmay ketgan va 08:30 da kartalarni bankka topshirgan — bu jinoyat sodir etishdan ixtiyoriy qaytish.» — kalit: A) To‘g‘ri

### 2. m07d_3 (sort, muhokamali; bahsli)

**Muammo:** Xuddi m07a_4 dagi muammo: shartsiz holda 12 kartadagi pul 04:57 da tushgan va tasarruf imkoni bo‘lgan — modulning o‘z mezoni bo‘yicha «Tamom bo‘lgan jinoyat» (C) ham himoya qilinadi. Stemga kazus sharti qo‘shilsin.

- Oldin: «Sh.A. 07:10 da kamera va qo‘riqchi yo‘q bo‘lsa-da, 12 kartadan pul yechmay, kartalarni bankka topshirgan» — kalit: D) Ixtiyoriy qaytish
- Keyin: «Kazus sharti: kartadagi pulni yechish o‘g‘rilikni oxiriga yetkazuvchi harakat. Sh.A. 07:10 da kamera va qo‘riqchi yo‘q bo‘lsa-da, 12 kartadan pul yechmay, kartalarni bankka topshirgan» — kalit: D) Ixtiyoriy qaytish

### 3. m07z_0 (mc, muhokamali; bahsli)

**Muammo:** Shartsiz holda pul kartaga 04:57 da tushgan, tasarruf imkoni bor — modul mezoni bo‘yicha o‘g‘rilik tamom; u holda A (suiqasd) emas, tamom bo‘lgan jinoyat to‘g‘ri bo‘lardi (bunday variant yo‘q). Kalit kazus shartiga tayanishi kerak.

- Oldin: «Faraz qiling: Sh.A. 07:10 da bankomatga birinchi kartani qo‘yib, PIN-kodni tergan. Shu payt qo‘riqchi kelib, zal yopilayotganini aytib, uni bankomat oldidan chiqarib yuborgan; pul yechilmagan. O‘sha kuni 07:40 da Sh.A. kartalar bilan ushlangan. Sh.A. ning 12 karta bo‘yicha qilmishi qanday baholanadi?» — kalit: A) Suiqasd: yechish boshlangan, qo‘riqchi — unga bog‘liq bo‘lmagan holat
- Keyin: «Faraz qiling (kazus sharti: kartadagi pulni naqd yechish o‘g‘rilikni oxiriga yetkazuvchi harakat): Sh.A. 07:10 da bankomatga birinchi kartani qo‘yib, PIN-kodni tergan. Shu payt qo‘riqchi kelib, zal yopilayotganini aytib, uni bankomat oldidan chiqarib yuborgan; pul yechilmagan. O‘sha kuni 07:40 da Sh.A. kartalar bilan ushlangan. Sh.A. ning 12 karta bo‘yicha qilmishi qanday baholanadi?» — kalit: A) Suiqasd: yechish boshlangan, qo‘riqchi — unga bog‘liq bo‘lmagan holat

### 4. m11d_0 (sort, muhokamali; noaniq)

**Muammo:** 243-m. sanksiyasida faqat 5–10 yil OMQ bor; intizomiy qism 49-m. 2-q. bo‘yicha faqat 3 yilgacha OMQ o‘rniga qo‘llanadi. Demak taklif sanksiya doirasidan ham tashqarida — «C) sanksiya yoki 51-m. doirasidan tashqari» toifasi ham himoyalanadi. Stemga 57-m. qo‘llanganini kiritib (intizomiy qism OMQ dan yengilroq tur, 43-m. tartibi), sanksiya to‘sig‘ini olib tashlash kerak — shunda yagona to‘siq subyekt (43-m. 3-q., 49-m. 1-q.). m11d_4 dagi usul bilan bir xil.

- Oldin: «F.T. (zaxiradagi leytenant, harbiy xizmatchi emas) — 1 yil intizomiy qismga jo‘natish» — kalit: B) Mumkin emas: faqat harbiy xizmatchilarga
- Keyin: «F.T. (zaxiradagi leytenant, harbiy xizmatchi emas) — sud 57-m. ni qo‘llab, 243-m. dagi OMQ o‘rniga yengilroq tur sifatida 1 yil intizomiy qismga jo‘natish» — kalit: B) Mumkin emas: faqat harbiy xizmatchilarga

### 5. m11d_1 (sort, muhokamali; noaniq)

**Muammo:** Xizmat bo‘yicha cheklash 278¹-m. 2-q. sanksiyasida yo‘q — IZ2 ning o‘zi buni tan oladi, demak «C) sanksiya ... doirasidan tashqari» ham himoyalanadi. JK 47-m. 2-q. ijtimoiy xavfi katta bo‘lmagan jinoyat uchun AT o‘rniga xizmat bo‘yicha cheklashni qo‘llashga ruxsat beradi — stemda shunga tayanilsa, sanksiya to‘sig‘i yo‘qoladi va yagona to‘siq subyekt (47-m. 1-q., 43-m. 3-q.) qoladi.

- Oldin: «D.R. (bosh buxgalter, homilador emas) — 1 yil xizmat bo‘yicha cheklash» — kalit: B) Mumkin emas: faqat harbiy xizmatchilarga
- Keyin: «D.R. (bosh buxgalter, harbiy xizmatchi emas) — sud 47-m. 2-q. ga tayanib, AT o‘rniga 1 yil xizmat bo‘yicha cheklash» — kalit: B) Mumkin emas: faqat harbiy xizmatchilarga

### 6. m12d_4 (sort, muhokamali; noaniq, iqtibos)

**Muammo:** JK 56-m. oxirgi qismi «Ushbu holatlar» — ya’ni 56-m. 1-q. ro‘yxatidagi holatlar — tarkib belgisi bo‘lsa hisobga olinmasligini aytadi. «Juda ko‘p miqdor» 56-m. 1-q. ro‘yxatida umuman yo‘q (IZ2 ham tan oladi), shuning uchun matnga ko‘ra aniqroq asos 56-m. 3-q. — «D) Og‘irlashtiruvchi deb topish mumkin emas» toifasi ham himoyalanadi. Ro‘yxatda BOR va ayni paytda tarkib belgisi bo‘lgan holatni olish kerak: uyushgan guruh (56-m. 1-q. «m») — 169-m. 4-q. «v» belgisi.

- Oldin: «P.O. o‘g‘rilikni juda ko‘p miqdorda sodir etgan, qilmish 169-m. 4-q. «a» bo‘yicha malakalangan» — kalit: C) Hisobga olinmaydi: tarkibning zaruriy belgisi
- Keyin: «Prokuror: P.O. o‘g‘rilikni uyushgan guruh tarkibida sodir etgan (56-m. «m»), qilmish esa 169-m. 4-q. «v» bo‘yicha malakalangan» — kalit: C) Hisobga olinmaydi: tarkibning zaruriy belgisi

### 7. m10d_6 (sort, muhokamali; noaniq)

**Muammo:** R.X. ning disklarga suiqasdi 2022 yilgi hukmga nisbatan xavfli retsidiv (34-m. 2-q.; m10d_3 da aynan shu kalit). Stemda ikki qilmish birga berilgan, lekin nimaning nimaga nisbati so‘ralayotgani aytilmagan — «Retsidiv (34-m.)» toifasi ham himoyalanadigan javob bo‘lib qoladi. Stem ikki YANGI qilmishning o‘zaro nisbatini so‘rashi kerak (33-m. 1-q. — majmui).

- Oldin: «R.X.: disklarga suiqasd va shu tunda T.R. ga ehtiyotsizlik orqasida o‘rtacha og‘ir shikast (111-m. 1-q.)» — kalit: B) Jinoyatlar majmui (33-m.)
- Keyin: «R.X.: 03.02.2026 tunda sodir etilgan ikki yangi qilmishning o‘zaro nisbati — disklarga suiqasd va T.R. ga ehtiyotsizlik orqasida o‘rtacha og‘ir shikast (111-m. 1-q.)» — kalit: B) Jinoyatlar majmui (33-m.)

### 8. m14a_2 (tf, muhokamali; noaniq, iqtibos)

**Muammo:** Stemdagi asos («retsidivistlardan u faqat o‘ta xavfli retsidivistni sanaydi») 73-m. 4-q. ga to‘liq mos emas. 4-q. «g» bandi (2026-yil tahriri) ham «takroran yoki xavfli retsidivist tomonidan yoxud juda ko‘p miqdorda pora olish»ni sanaydi. Diqqatli talaba shu sababli «Noto‘g‘ri»ni tanlashi mumkin. Asosni «b» band va o‘g‘rilikning 4-q. da yo‘qligi bilan aniqlashtirish kerak.

- Oldin: «R.X. o‘g‘rilik uchun xavfli retsidiv bilan 4 yilga hukm qilingan. 73-m. 4-q. uni muddatidan ilgari shartli ozod qilishdan chiqarmaydi, chunki retsidivistlardan u faqat o‘ta xavfli retsidivistni sanaydi.» — kalit: A) To‘g‘ri
- Keyin: «R.X. o‘g‘rilik (169-m. 3-q.) uchun xavfli retsidiv bilan 4 yilga hukm qilingan. 73-m. 4-q. uni muddatidan ilgari shartli ozod qilishdan chiqarmaydi: «b» bandi faqat o‘ta xavfli retsidivistni sanaydi, o‘g‘rilik esa 4-q. ning boshqa bandlarida yo‘q.» — kalit: A) To‘g‘ri

### 9. m13b_4 (mc, muhokamali; faktlar)

**Muammo:** Savol faraz deb belgilanmagan, P.O. 67-m. bo‘yicha ozod qilingan va 01.10.2026 da majburlov qo‘llangan deydi. m14e1 esa P.O. ga 25.09.2026 da 12 yil OMQ tayinlanganini ko‘rsatadi (m13c_6 ham shu hukmga tayanadi). m13e4 ga ko‘ra P.O. iyuldan beri o‘z harakatlarining ahamiyatini anglay olmaydi. JK 67-m. 1-q. bo‘yicha bunday shaxs «javobgarlikdan ozod qilinadi», shuning uchun 25.09.2026 dagi hukm syujetga zid. Minimal tuzatish: bu stemni «Faraz:» bilan boshlash. Egasi qaror qilishi kerak: m13e4 ni «kazus sharti/faraz» deb belgilash yoki m14e1 dagi P.O. hukmini izohlash.

- Oldin: «P.O. qilmishi — 169-m. 4-q. (o‘ta og‘ir), 03.02.2026. U hukmgacha ruhiy kasallikka chalinib, 67-m. bo‘yicha ozod qilindi; sud 01.10.2026 da unga tibbiy yo‘sindagi majburlov chorasini qo‘lladi. Qaysi sanagacha tuzalsa, u javobgarlikka tortiladi?» — kalit: C) 01.10.2040 gacha — 14 yil majburlov qo‘llangan kundan
- Keyin: «Faraz: P.O. qilmishi — 169-m. 4-q. (o‘ta og‘ir), 03.02.2026. U hukmgacha ruhiy kasallikka chalinib, 67-m. bo‘yicha ozod qilindi; sud 01.10.2026 da unga tibbiy yo‘sindagi majburlov chorasini qo‘lladi. Qaysi sanagacha tuzalsa, u javobgarlikka tortiladi?» — kalit: C) 01.10.2040 gacha — 14 yil majburlov qo‘llangan kundan

### 10. m01z_3 (mc, muhokamali; izoh, faktlar)

**Muammo:** Prokuror yordamchisining «JK da aniq modda topmadik» degan asosi amaldagi JK ga to‘g‘ri kelmaydi: JK 278⁸-m. (kripto-aktivlar aylanmasi sohasidagi qonunchilikni buzish) «kripto-aktivlarni qonunga xilof ravishda olish, o‘tkazish yoki ayirboshlash»ni, «shunday harakatlar uchun ma’muriy jazo qo‘llanilganidan keyin» sodir etilgan bo‘lsa, jinoyat deb belgilaydi. Kalit (D) to‘g‘ri, lekin IZ2 faqat 243-m. ni ko‘rsatib, talabada «kripto uchun modda yo‘q» degan noto‘g‘ri tasavvur qoldiradi.

- Oldin: «Prokuror yordamchisi F.T. ning pulni kriptovalyutaga aylantirishi uchun «JK da aniq modda topmadik — o‘xshash firibgarlik moddasi bilan ayblaymiz» dedi; jamoatchilik esa tezroq ayblov talab qilmoqda. JK ga ko‘ra to‘g‘ri yondashuv qaysi?» — kalit: D) Qilmish JK moddasida nazarda tutilgan bo‘lsagina, aynan o‘sha modda bilan baholanadi
- Keyin: savol o‘zgarmaydi; faqat izoh(lar) tuzatiladi.

## Egasi hal qilishi kerak bo‘lgan masalalar

1. **m13b_4 / m14e1 syujet ziddiyati.** m13e4 ga ko‘ra P.O. 2026-yil iyulidan o‘z harakatlarini anglay olmaydi (JK 67-m. 1-q. — javobgarlikdan ozod qilinadi), m14e1 esa unga 25.09.2026 da 12 yil OMQ tayinlaydi. Yamoqda m13b_4 stemiga «Faraz:» qo‘shildi; qaysi fakt farazga aylanishini (m13e4 yoki m14e1) siz tanlaysiz.
2. **m11b_2.** Stemga Sh.A. ning yoshi (23, m12c_1 dan), jinsi (m08e1 dan) va «O‘zbekiston fuqarosi» qo‘shildi; fuqarolik hech bir dalilda yo‘q — tasdiqlang. m11e2 dalili ham «nogironligi yo‘q» deb aniqlashtirilishi kerak (dalil matni CASE_EV da; bu yamoq formatidan tashqarida).
3. **m07 o‘g‘rilikning tamom bo‘lish payti.** JK tamom bo‘lish paytini belgilamaydi; m07a_4, m07d_3, m07z_0 da stemga «pulni naqd yechish — tamom bo‘lish payti» sharti qo‘shildi. Shu taxmin m07a_9, m07b_2, m07c_1, m07c_6 da ham bor (kalitni o‘zgartirmaydi).
4. **m01z_3.** Prokuror yordamchisining «kripto-almashuv uchun JK da aniq modda yo‘q» degan dalili amaldagi JK ga mos emas: 278⁸-m. (kripto-aktivlar aylanmasi sohasidagi qonunchilikni buzish) mavjud. Syujetdagi m01d_0 ham shu asosga tayanadi.

## Tekshirilmagan / qoldiq xavf

- Shu ev-naqsh (variantlardan faqat to‘g‘risi joriy modul dalili — javob shakldan topiladi) yana 3 savolda bor, yamoq berilmagan: **m10c_6, m13c_4, m14c_3**. m07c_5, m07c_6, m08c_5, m09c_5, m09c_6 tuzatildi.
- m02, m03, m06 modullarida birorta ham muammo topilmadi — bu ikkinchi agent bilan qayta tekshirilmagan (QARORLAR-v33 13-band «2 agent» talab qiladi).
- Boshqa modul dalillariga tayangan ev savollarda dalil matni har doim to‘liq solishtirilmagan.
