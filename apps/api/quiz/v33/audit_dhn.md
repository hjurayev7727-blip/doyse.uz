# DHN banki auditi (v33) — hisobot

Sana: 11.10.2026 · Faqat hisobot: `src/`, `site/` va baza o‘zgartirilmagan, deploy qilinmagan.
To‘liq ro‘yxat (tuzatilgan obyektlar bilan): `quiz/v33/audit_dhn.json`.

## Qanday tekshirildi
- 450 ta savol (`DQ`: mc 315, tn 90, kz 45) va 150 ta kartochka (`DK`) — jami 600 element, 15 mavzu bo‘yicha 5 ta to‘plamda.
- Har bir element DHN darsligi (2-tahrir, tegishli bob matni) bilan, Konstitutsiyaga oid joylar esa 2023-yilgi Konstitutsiya matni (lex.uz, 6445145) bilan solishtirildi.
- Qo‘shimcha mexanik tekshiruv: apostrof va imlo (o‘, g‘, ’), kirill harflari, variant uzunliklari, mavzular orasidagi takrorlar (o‘xshashlik tahlili).
- Mezonlar: `quiz/QOIDALAR.md` 2–4-bo‘limlar, `docs/QARORLAR-v33.md` 13–16-bandlar.

## Natija
| | Savol | Kartochka | Jami |
|---|---|---|---|
| Tekshirildi | 450 | 150 | 600 |
| O‘zgartirish kerak | 29 | 3 | **32** |
| — xato | 1 | 0 | 1 |
| — muhokamali | 13 | 1 | 14 |
| — uslub | 15 | 2 | 17 |
| O‘chirish | 0 | 0 | 0 |

Muammo turlari (bitta elementda bir nechta bo‘lishi mumkin): bahsli 10, noaniq 9, kop_javob 6, konst 5, ochiq_javob 4, fakt 3, uzunlik 2, takror 2, imlo 1, format 1.

Mavzular bo‘yicha: d01 — 4, d02 — 1, d03 — 3, d04 — 0, d05 — 4, d06 — 1, d07 — 1, d08 — 0, d09 — 4, d10 — 3, d11 — 3, d12 — 2, d13 — 1, d14 — 3, d15 — 2.

Umumiy baho: bank sifatli. Kalit (`c`) xatosi topilmadi. Mexanik imlo tekshiruvi toza. Konstitutsiyaga havolalar (7, 14, 15, 17, 18, 20, 21, 56, 64, 89, 98, 99, 106, 118, 120, 124, 125, 127, 132, 133-moddalar) 2023-yilgi raqamlashga mos keladi. Asosiy muammo — bitta muallif fikriga tayangan yoki bahsli doktrinaga tayangan savollar. Ular tushunchaga qaratib qayta yozildi.

## Ochiq qolgan bahsli joylar (QARORLAR-DHN.md) — yechimi
- **d05 q19 (idx 139), Yevropa Ittifoqi.** Savol «sui generis yoki konfederatsiya» bahsidan olib tashlandi. Endi YeIni klassik konfederatsiyadan farqlovchi faktik belgilar so‘raladi.
- **d07 q19 (idx 198), XIII bob = 69–75-moddalar.** Konstitutsiya matni bo‘yicha to‘g‘ri, o‘zgartirish kerak emas.
- **d15 q29 (idx 448) va kartochka 149, fiksiya yoki prezumpsiya.** Bahsli misol olib tashlandi. Savol ta’riflar farqiga qayta yozildi.
- **d14, referendum va veto.** Veto (408) va kuchga kirish (409) Konstitutsiyaga mos. Referendum keysi (396) aniqlashtirildi: referendum qarorining oliy kuchi Konstitutsiyada emas, «Referendum to‘g‘risida»gi Qonunda belgilangan.

## Eng jiddiy 10 ta holat (oldin → keyin)

1. **idx 317 (d11, xato, fakt).** Kreber va Klakxon «madaniyat»ning nechta ta’rifini qayd etgan? Kalit «257 ta» edi, ularning 1952-yilgi asarida esa 164 ta ta’rif bor.
   → Raqam-trivia olib tashlandi: «X.T. Odilqoriyev huquqiy madaniyatni nimaning mahsuli deb biladi?» — «Huquqiy ong va huquqiy tarbiyaning».
2. **idx 146 (d05, muhokamali, konst).** Bosh vazir nomzodi uch marta rad etilsa: «Qonunchilik palatasi tarqatib yuboriladi» varianti ham himoyalanadi, chunki 118-moddaga ko‘ra Prezident palatani tarqatishga haqli.
   → Distraktorlar almashtirildi: Senat tasdiqlaydi / referendum / Konstitutsiyaviy sud.
3. **idx 139 (d05, muhokamali).** «Darslikka ko‘ra YeIni qanday tavsiflash asosliroq?» — «Klassik konfederatsiya» varianti ham himoyalanadi.
   → «YeIni klassik konfederatsiyadan qaysi belgilar farqlaydi?» — «Yagona valyuta, bevosita amal qiluvchi normalar va umumiy sud».
4. **idx 448 (d15, muhokamali).** «Bedarak yo‘qolganni vafot etgan deb e’lon qilish — prezumpsiya» (kalit: Noto‘g‘ri). Ko‘p darsliklar buni prezumpsiya deb biladi, kalit bahsli.
   → «Aksi isbotlanmaguncha to‘g‘ri deb hisoblanadigan, qonun tan olgan taxmin huquqiy fiksiya deyiladi» — Noto‘g‘ri.
5. **idx 396 (d14, muhokamali, konst).** Referendum qarorini oddiy qonun bilan o‘zgartirish keysi. Konstitutsiyaga oid masala bo‘lsa, 154-modda konstitutsiyaviy qonun yo‘lini ham beradi.
   → Shartga «(Konstitutsiyaga oid bo‘lmagan) masala» qo‘shildi.
6. **idx 416 (d14, muhokamali).** Qonunosti hujjati bilan joriy etilgan yig‘im: to‘g‘ri javob «yig‘im kuchga kirgan sanadan olinadi» deb, yig‘imni bilvosita qonuniy ko‘rsatgan edi. Holbuki yig‘imlar qonun bilan belgilanadi.
   → To‘g‘ri javob: «Noqonuniy: hujjat orqaga qaytish kuchiga ega emas».
7. **idx 381 (d13, muhokamali).** «Odilqoriyev farmonni qanday akt deb ataydi?» — «Konstitutsiyaviy darajadagi akt». Bu darslikning o‘zi bahsli deb ko‘rsatgan muallif fikri.
   → «O‘RQ-682 iyerarxiyasida Prezident farmoni qonunga nisbatan qanday o‘rin egallaydi?» — «Qonundan keyin turadi va unga muvofiq bo‘ladi».
8. **idx 359 (d12, muhokamali).** Zararni qoplash «huquqni tiklash» sanksiyasi deb berilgan. Darslikning 12.2-jadvali esa zararni undirishni javobgarlik choralari qatoriga qo‘yadi.
   → Keys o‘zgartirildi: o‘zboshimchalik bilan qurilgan devorni buzish va uchastkani qaytarish — «Huquqni tiklash».
9. **idx 176 (d06, muhokamali).** Kelzen konstitutsiyaviy sudni qanday atagan? «Konstitutsiya qo‘riqchisi» distraktori ham himoyalanadi (Kelzenning 1931-yilgi asari).
   → Distraktor «Sudyalar hukumati» bilan almashtirildi.
10. **idx 206 (d07, muhokamali).** «Fuqarolar birlashmasi uchun qonunda taqiqlanmagan hamma narsa ruxsat etilgan» degan gap bahsli, chunki NNT maxsus huquq layoqatiga ega.
    → Gap «davlat organi va mansabdor shaxs / fuqarolar» juftligiga aniqlashtirildi (To‘g‘ri).

## Mavzular orasidagi takrorlar
- **226 (d08) va 275 (d10)** deyarli bir xil savol edi: qonun analogiyasi bo‘lmaganda vijdonlilik, oqilonalik va adolatlilik talablari. 275-savol usul nomiga («Huquq analogiyasi») ko‘chirildi.
- Quyidagi juftliklar har biri 2 martadan — chegarada, o‘zgartirilmadi:
  - 84 (d03, tn) va 121 (d05) — davlat tipi va davlat shakli;
  - 176 (d06) va 387 (d13) — «salbiy qonun chiqaruvchi»;
  - 171 (d06) va 409 (d14) — qonunning kuchga kirishi;
  - 323 (d11) va 400 (d14) — «qonunni bilmaslik…».
- Ichki takror: 272/291/297 (d10, doktrinal prinsip). 291-savol boshqa faktga o‘tkazildi.

## Darslik matniga tavsiyalar (savoldan tashqari)
- **11.6:** Kreber va Klakxon — 257 emas, 164 ta ta’rif.
- **14.1:** referendum qarorining oliy kuchi «Konstitutsiyaga ko‘ra» emas, «Referendum to‘g‘risida»gi Qonunga ko‘ra.
- **15.6:** bedarak yo‘qolganni vafot etgan deb e’lon qilish fiksiyaga misol sifatida bahsli. Boshqa misol tanlash yoki izoh berish tavsiya etiladi.

## Keyingi qadam
Ro‘yxatni egasi ko‘rib chiqib tasdiqlaydi. Tasdiqdan keyin `quiz/dhn/dNN_q.json` va `dNN_k.json` fayllariga kiritiladi, `node quiz/dhn/build.mjs` va `node test/dhn.test.mjs` ishga tushiriladi.
