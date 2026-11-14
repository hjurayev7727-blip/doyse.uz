# TG guruh ↔ Dars: bir xil status, oson kirish (24-poll, 2026-10-07 kech)

Asos: 1-kun ma'lumoti (TG ~18, platforma guruhi 9, 21:00 quiz 4 kishi, kunlik test 3/9, vazifa 1/9) + 3 ekspert tahlili (UX, metodist, Telegram).
Asosiy topilma: TG a'zosi Dars tugmasini bossa to'lov sahifasiga (DarsOffer) tushadi; yozma javob botda — ilova progressiga kirmaydi; quiz natijasi ilova reytingida yo'q.

| # | Savol | Qaror |
|---|---|---|
| 1 | TG a'zosi ilovaga birinchi kirishi | Avto-ulash: bot TG guruhda ko'rgan (tg_group_members / getChatMember) — darhol ilova guruhiga, «Qo'shilish» bosilmaydi |
| 2 | Post tugmasi | Faqat startapp — 1 bosishda Mini App, bot chati orqali emas |
| 3 | Hisob bog'lash | Eski a'zolar avtomatik; yangilari guruhga kirish so'rovi (chat_join_request) → bot /start dan keyin tasdiqlaydi |
| 4 | Ilovada bor, TG da yo'q | Jonli quiz qadamida «Guruhga qo'shilish» tugmasi + shaxsiy 1 martalik havola |
| 5 | Yuklama | Maksimal qoladi (o'zgarmaydi) |
| 6 | Test oqimlari | Uchalasi qoladi: kunlik test, vazifa testi, jonli quiz |
| 7 | Yozma | Kuniga 10 ta (20 emas) |
| 8 | O'qish | Avval «Kalit raqamlar» kartasi ilovada, PDF ixtiyoriy; test boshlansa «o'qildi» avtomatik |
| 9 | Jonli quiz hajmi | 30 savol qoladi |
| 10 | Kechikkan/qatnashmagan | Quizdan keyin «Ilovada yechish» tugmasi (1 bosish) |
| 11 | Quiz natijasi | Guruhda top-10 + «N kishi qatnashdi»; har kimga o'z natijasi va xatolari shaxsan (avvalgi «to'liq ro'yxat» o'rniga) |
| 12 | Quiz paytida suhbat | Faqat havola/reklama o'chiriladi, emoji va gaplar qoladi |
| 13 | 20:00 | Guruhda son («7/18 bajardi») + bajarganlar maqtovi; ismlar faqat shaxsan (avvalgi ism-ism o'rniga) |
| 14 | Postlar | Ko'p post: 06:00, materiallar, 20:00, 20:55 «5 daqiqa qoldi», natija |
| 15 | Rag'bat | Hammasi: streak (+haftalik muzlatish, nishonlar), juma top-3 + Hafta yulduzi, shaxsiy o'sish %, jamoaviy musobaqa (3–4 jamoa) |
| 16 | Qarz | 24 soat ichida 80%, keyin 50% |
| 17 | Yozma topshirish | Faqat ilovada; bot faqat tugma yuboradi |
| 18 | Xatolar | Izoh + manba, shaxsiy «Xatolar to'plami» (2–3 kundan keyin qaytadi), har testda 20–30% takrorlash (1/3/7 kun) |
| 19 | Yangi a'zo | 0-kun tanishtiruv (3 ekran + mini-test), o'tgan kunlar qarz emas |
| 20 | Dars kartasida status | Jonli quiz natijasi ilova reytingi/kartasiga; ulanmagan TG a'zolari reytingda «mehmon»; streak va o'rin |
| 21 | A'zolarga so'rovnoma hozir | Yuborilmaydi |
| 22 | Doimiy fikr | Juma reytingidan keyin 3 ta anonim poll |
| 23 | Tartib | Dev namuna + skrinshot → tasdiq → deploy → guruhga qo'llanma |
| 24 | Sinov | Claude sinov hisobda butun yo'lni bosib chiqadi + egasi telefonda |

Eslatma: №1, 3 uchun handler.ts da new_chat_members / chat_join_request ishlanishi kerak (hozir yo'q). Muddat matnlari (post «bugun 23:59» vs reja «ertasi 23:59», sotuv sahifasi «21:00–23:00 onlayn dars») bir xil qilinishi kerak.

Namuna tasdig'i (07.10): `/dev/dars-v3` tasdiqlandi, faqat «Kalit raqamlar» olib tashlanadi (O'qish qadami — PDF). Ilovada yechilgan o'tkazib yuborilgan quiz: davomat + ball yarmi.

## Rollar: Ustoz va Talaba (10-poll, 2026-10-07 kech)

| # | Savol | Qaror |
|---|---|---|
| 1 | Rollar | Faqat Ustoz va Talaba (admin — hammasidan yuqori) |
| 2 | Ustoz Dars tabida | Boshqaruv paneli + «Talaba ko'zi bilan» rejimi |
| 3 | Nazoratchi | Alohida rol yo'q — ustozning o'zi nazoratchi |
| 4 | Ustoz test ishlasa | Ishlay oladi, lekin hech qayerga hisoblanmaydi (reyting, davomat, 20:00, jamoa, top-10) |
| 6 | Panel «Bugun» | Kim bajardi/kim yo'q (test/vazifa/quiz), TG ↔ ilova holati (+1 bosishda havola), yozma javoblar navbati, eng ko'p xato qilingan 5 savol |
| 7 | Bir bosishli amallar | Eslatma yuborish, quiz boshlash/to'xtatish, muddat uzaytirish, guruhga e'lon (bot TG ga joylaydi) |
| 8 | Talaba boshqalarni | Faqat reyting ballari + top-10; boshqalarning qarzi/xatosi ko'rinmaydi |
| 9 | Yuklama (so'rovnoma: 5/6 — kuniga ≈1 soat) | Maksimal qoladi |
| 10 | Panel joyi | Dars tabida; tepada «Talaba ko'zi bilan» almashtirgich |
