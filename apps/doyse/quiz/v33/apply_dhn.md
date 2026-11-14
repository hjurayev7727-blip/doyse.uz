# DHN tuzatishlari — 2-tekshiruv va kiritish (v33)

Sana: 11.10.2026 · Asos: `quiz/v33/audit_dhn.json` (32 ta: 29 savol, 3 kartochka) · Mezonlar: `quiz/QOIDALAR.md` 2–4-bo‘limlar, `docs/QARORLAR-v33.md` 13–16-bandlar.
Deploy qilinmadi, masofaviy D1 ga tegilmadi.

## Qanday tekshirildi
- Har bir tuzatish DHN darsligining 2-tahriri (`TAYYOR MATERIALLAR/DAVLAT VA HUQUQ NAZARIYASI/DARSLIK/… 2-tahrir (mualliflik nusxasi).docx`) bilan solishtirildi.
- Konstitutsiyaga oid joylar 2023-yilgi Konstitutsiya matni (lex.uz 6445145, `konst_uz_cyr.txt`) bilan tekshirildi: 9, 63, 98, 106, 118, 154-moddalar.
- Kreber va Klakxon: «Culture: A Critical Review of Concepts and Definitions» (Peabody Museum Papers, 47-jild, 1-son, 1952). Asarning II qismida 164 ta ta’rif bor. Bu raqam manbalarda standart sifatida keltiriladi. Monografiyada jami 300 ga yaqin «ta’rif» va iqtibos bor, shu bois 257 raqami hech qaysi hisobga mos kelmaydi. Yangi savolda raqam umuman ishlatilmagan.
- «Referendum to‘g‘risida»gi Qonunda referendum qarori oliy yuridik kuchga ega ekani va faqat referendum yo‘li bilan o‘zgartirilishi belgilangan. Konstitutsiyaning 9-moddasida bunday norma yo‘q.

## Natija
| | Soni |
|---|---|
| Qabul qilindi (o‘zgarishsiz) | 27 |
| Qabul qilindi, yaxshilandi | 5 |
| Rad etildi | 0 |
| **Kiritildi** | **32** (29 savol, 3 kartochka) |

Build: `node quiz/dhn/build.mjs` → 450 savol (mc 315, tn 90, kz 45), 150 kartochka. Xato yo‘q. Ogohlantirishlar faqat oldindan bor bo‘lgan 4 ta: d03#15, d05#16, d13#27, d15#26. Kiritilgan savollarda q ≤ 250, variant ≤ 90, e ≤ 190.
Testlar (lokal wrangler, alohida D1 holati): dhn 78/0, arena 69/0, dhnsem 19/0.

**Diqqat:** savol `id` si matndan hisoblanadi. Shu sabab savol matni o‘zgargan 14 ta savolda id ham o‘zgardi: 4, 21, 72, 139, 206, 260, 275, 291, 317, 359, 381, 396, 406, 448. Bu id larga bog‘langan eski xatolar jildi va natijalar yangi savolga o‘tmaydi.

## Yaxshilangan 5 ta (auditor varianti → 2-tekshiruvdagi variant)
1. **idx 21 (d01, tn).** Auditor varianti: «Istiqbolni ilmiy bashorat qilish — prognozlash funksiyasi» (To‘g‘ri). Bunda atama savol matnining o‘zidan topiladi.
   → «Qonunlar oqibatlarini oldindan baholash fanning evristik funksiyasi ko‘rinishidir» — **Noto‘g‘ri**: darslikdagi 1.2-jadvalga ko‘ra bu prognozlash funksiyasi. Qiyinlik 1 dan 2 ga ko‘tarildi.
2. **idx 275 (d10).** Auditor varianti savol matnida «qonun analogiyasi» deydi, javob esa «Huquq analogiyasi». Bunda bir xil o‘zak ishora beradi (QOIDALAR 2).
   → Savol matnidan «analogiya» so‘zi olib tashlandi: «Ishga taalluqli norma ham, o‘xshash munosabatni tartibga soluvchi norma ham topilmasa…». Variantlar: Huquq analogiyasi / Qonun analogiyasi / Kengaytiruvchi sharh / Subsidiar qo‘llash.
3. **idx 288 (d10).** Izoh qabul qilindi. Manba «Ma’ruza M10» o‘rniga «Darslik, 28-bob, 28.2» yozildi, chunki fakt shu bo‘limda, format ham shuni talab qiladi.
4. **idx 406 (d14, tn).** Izoh 98-modda matniga aniqroq moslandi: takliflar «qonunchilik tashabbusi tartibida» kiritiladi, tashabbus subyektlari esa qonun loyihasini kiritadi.
5. **idx 416 (d14).** To‘g‘ri javob qabul qilindi: «Noqonuniy: hujjat orqaga qaytish kuchiga ega emas». Lekin «Noqonuniy» so‘zi faqat to‘g‘ri variantda qolgan edi. Shu sabab bitta distraktor o‘zgartirildi: «Qonuniy, agar yig‘im miqdori kichik bo‘lsa» o‘rniga «Noqonuniy, faqat yig‘im miqdori haddan oshgani uchun».

## O‘zgarishsiz qabul qilingan 27 ta (qisqa: oldin → keyin)
- **K44 (d05).** «prezidentni parlament saylaydi» → «parlament yoki maxsus kengash saylaydi». Darslik 5.3 bilan solishtirildi.
- **K109 (d11).** «Darajalari: shaxs, guruh, jamiyat» → «Subyektlari: shaxs, guruh, jamiyat; saviyasi: odatdagi, kasbiy, nazariy». Darslik 11.6, Saydullayev tasnifi.
- **K149 (d15).** Fiksiya misoli (bedarak yo‘qolgan) olib tashlandi, ta’rif aniqlashtirildi.
- **4 (d01).** «Saydullayev qaysi tavsifni qo‘shadi» → «Fan nima sababdan siyosiy fan ham?» Javob: «Siyosatni davlat yaratadi…». Darslik 1.1.
- **10 (d01).** Variantlardagi «guruhi» so‘zi olib tashlandi, shakllar tenglashtirildi.
- **14 (d01).** «Qoraqalpog‘iston va Xorazm viloyatida» → «Xorazm va Navoiy viloyatlarida».
- **41 (d02).** Izohdagi «ma’ruzada to‘rtinchi bosqich» olib tashlandi, matn darslik 2.4 ga moslandi.
- **72 (d03).** Islomov ro‘yxati o‘rniga yangi savol: «Davlatni boshqa tashkilotlardan ajratuvchi asosiy belgi». Javob: suveren ommaviy hokimiyat.
- **87 (d03).** «Davlat emas» faqat to‘g‘ri variantda edi. Endi bunday variant ikkita: to‘g‘ri asos va noto‘g‘ri asos («hududi kichik»).
- **88 (d03).** Manba «Ma’ruza M03» → «Darslik, 3-bob, 3.3».
- **139 (d05).** «YeI qanday tavsiflanadi» → «YeIni klassik konfederatsiyadan qaysi belgilar farqlaydi». Javob: yagona valyuta, bevosita normalar, umumiy sud. Darslik 5.4.
- **145 (d05).** Izoh: «saylanishi mumkin emas» → «Prezident bo‘lishi mumkin emas» (106-modda).
- **146 (d05).** Distraktor «Qonunchilik palatasi tarqatib yuboriladi» olib tashlandi. Izohga tarqatish huquqi qo‘shildi (118-modda).
- **176 (d06).** Distraktor «Konstitutsiya qo‘riqchisi» → «Sudyalar hukumati».
- **206 (d07, tn).** Gap «davlat organi va mansabdor shaxs / fuqarolar» juftligiga o‘zgartirildi. Manba: Darslik 23.2.
- **250 (d09).** «Legistik (lex) tip» → «Legistik tip»: lotincha ishora olib tashlandi.
- **258 (d09).** Distraktorlar «qonun» toifasiga keltirildi: Muvaqqat qonun / Konstitutsiyaviy qonun / Qonunosti hujjat.
- **260 (d09).** Savol matni «darslikka ko‘ra, 56-moddada nazarda tutilgan» deb aniqlashtirildi.
- **268 (d09).** Distraktorlar: Muvaqqat qonun / Favqulodda qonun / Qonunosti hujjat.
- **291 (d10, tn).** Doktrinal prinsip takrori o‘rniga yangi gap: «JK dagi prinsiplar doktrinal prinsipga misol» — Noto‘g‘ri, chunki bular prinsip-norma.
- **317 (d11).** Kreber/Klakxon «257 ta» → «Odilqoriyev huquqiy madaniyatni nimaning mahsuli deb biladi?» Javob: huquqiy ong va huquqiy tarbiyaning. Darslik 11.6 da tasdiqlandi.
- **320 (d11).** Izohdagi «rasmiy nigilizm» → «mansabdorlik nigilizmi».
- **358 (d12).** «Narx oshgani bois…» distraktori va izohdagi narx haqidagi gap olib tashlandi.
- **359 (d12).** Keys almashtirildi: endi o‘zboshimchalik bilan qurilgan devor buziladi. Javob: «Huquqni tiklash».
- **381 (d13).** Muallifning bahsli fikri o‘rniga O‘RQ-682 iyerarxiyasi so‘raladi: farmon qonundan keyin turadi. Darslik 13.4.
- **396 (d14).** Savol matniga «(Konstitutsiyaga oid bo‘lmagan)» qo‘shildi, chunki 154-modda konstitutsiyaviy qonun yo‘lini ham beradi. Izohdagi manba: «Referendum to‘g‘risida»gi Qonun.
- **448 (d15, tn).** Bahsli misol o‘rniga ta’riflar farqi so‘raladi: prezumpsiya ta’rifi «fiksiya» deb berilgan, kalit Noto‘g‘ri.

## Rad etilganlar
Yo‘q.

## Darslik matni bo‘yicha tuzatishlar (egasi uchun, savollarga kirmaydi)
- **11.6.** Kreber va Klakxon ta’riflari soni «257 ta» deb berilgan. To‘g‘risi: 1952-yilgi «Culture: A Critical Review of Concepts and Definitions» asarida **164 ta** ta’rif bor. Yozilishi mumkin bo‘lgan matn: «…1952-yilda uning 164 ta ta’rifini to‘plab tahlil qilgan».
- **14.1.** «Konstitutsiyaga ko‘ra … referendumda qabul qilingan qarorlar oliy yuridik kuchga ega va faqat referendum yo‘li bilan bekor qilinadi» degan jumlada xato bor. 2023-yilgi Konstitutsiyaning 9-moddasida faqat referendumga qo‘yish va tartibni qonun belgilashi aytilgan. Qarorning oliy kuchi va faqat referendum yo‘li bilan bekor qilinishi «Referendum to‘g‘risida»gi Qonunda belgilangan. Jumlani shu qonunga havola bilan berish kerak. Konstitutsiyaga oid masalalarda 154-modda konstitutsiyaviy qonun yo‘lini ham nazarda tutishini qo‘shish tavsiya etiladi.
- **15.6.** Fiksiyaga misol sifatida «bedarak yo‘qolgan shaxsni vafot etgan deb e’lon qilish» keltirilgan. Bu misol bahsli: ko‘p manbalarda u prezumpsiya deb qaraladi, chunki shaxs qaytib kelsa, qaror bekor qilinadi. Uni yo boshqa misol bilan almashtirish, yo bahsni izohda ko‘rsatish tavsiya etiladi.
