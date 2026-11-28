# Rollar va rejimlar: Talaba · Ustoz · Admin (20-poll, 2026-10-08)

Muammo (tahlil): 4 ta ustoz yuzasi (/app/ustoz v1, Dars ichidagi TeacherPanel, /admin/guruhlar, /admin/guruhlar/[id]/nazorat),
telefon/kompyuter/bot tugmalari har xil joyga olib boradi, admin va talaba ko'rinishi deyarli bir xil, ko'p rolli egasi uchun
Dars faqat ustoz paneli, admin talabaga xos reklama ko'radi, o'z guruhiga qo'shilish xatosi.

| # | Savol | Qaror |
|---|---|---|
| 1 | Almashtirgich | Faqat kompyuterdagi chap panelda «Talaba · Ustoz · Admin». Mini App sarlavhasida almashtirgich va «… rejimi» belgisi yo'q (28.11: ustoz va admin aralashib ketardi) |
| 2 | Ajratish | Har rejim o'z rangi: Talaba — navy, Ustoz — yashil-firuza, Admin — oltin (sarlavha chizig'i, faol tab, belgi) |
| 3 | Ustoz tablari | Bugun · Guruh · Natija · Vazifa · Profil |
| 4 | Admin tablari | Hozirgi 5 tab (Bugun · Pul · Odamlar · Kontent · Yana); ustoz admin panelga kirmaydi |
| 5 | Ustoz «Bugun» | Mavzu, kim bajardi/bajarmadi ism-ism, jonli quiz boshqaruvi, ogohlantirishlar (qarz, to'lov muddati, so'rovlar) |
| 6 | Ustoz «Guruh» | A'zolar (to'lov muddati, faollik), Telegram ↔ ilova sinxron, taklif havolalari, so'rovlar (ko'rish) |
| 7 | Ustoz «Natija» | Hafta jurnali, reyting, quiz davomati, zaif mavzular, Excel |
| 8 | Ustoz «Vazifa» | Kurs rejasi kunlari, qo'shimcha topshiriq, PDF/material yuklash, yozma javoblarni tekshirish |
| 9 | Guruh ochish | Faqat admin |
| 10 | Chekni tasdiqlash | Faqat admin (ustoz so'rovni ko'radi, tasdiqlamaydi) |
| 11 | A'zoni chiqarish | Ustoz ham, admin ham |
| 12 | Ko'rinish | Ustoz faqat o'z guruhlarini ko'radi |
| 13 | Boshlang'ich rejim | Har doim asosiy rol: admin → ustoz → talaba; oxirgi rejim eslab qolinmaydi (28.11) |
| 14 | Reklama | Ustoz/Admin rejimida talaba takliflari (diagnostika, Premium, sinov) yashiriladi |
| 15 | Ikki rol | Ustoz guruh a'zosi bo'lsa — talaba Dars'i Talaba rejimida |
| 16 | Talaba ko'zi | Ustoz rejimida «Talaba ko'zi» tugmasi (faqat ko'rish) |
| 17 | Eskilar | /app/ustoz va admin «Guruh nazorati» o'chiriladi, havolalar yangi joyga yo'naltiriladi |
| 18 | Admin guruhlar | Admin uchun qoladi (ochish, ustoz biriktirish, narx, arxiv); guruhga bosilsa — o'sha guruhning Ustoz ko'rinishi |
| 19 | Bot tugmalari | Tegishli rejim ekraniga (qarz/quiz/so'rov → Ustoz; chek/to'lov → Admin «Pul»), rejim avtomatik almashadi |
| 20 | Sayt | Kompyuter va telefon bir xil tuzilish (yon menyu / pastki tablar) |

Tartib: namuna (dev) → egasi tasdig'i → deploy.
