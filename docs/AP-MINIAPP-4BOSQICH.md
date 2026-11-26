# 4-bosqich: A+ ekranlari Mini App'ga — reja (26.11.2026, DOY-0027)

Maqsad: telefonda bitta ilova — DOYSE Mini App. A+ ning alohida sayti (Next.js, huquq.doyse.uz) yopiladi. Baza 26.11 dan bitta (1-bosqich). Premium, hamyon, nishonlar va ommaviy xabar ham bitta (3-bosqich).

## Hozirgi holat (o'lchov 26.11)

A+ da oxirgi 14 kunda 158 kishi faol bo'lgan. Ular nima qilgani (urinishlar soni / odamlar soni):

| A+ ekrani | 14 kunda | Mini App'da bormi |
|---|---|---|
| Kunlik test | 495 / 245 | Sertifikat testi bor, lekin boshqa bankdan |
| Mashq | 438 / 133 | Blits, Aqlli mashq bor (26.11) |
| Aqlli mashq | 178 / 70 | Bor (26.11) |
| Takrorlash (oraliqli) | 143 / 58 | Yo'q, faqat «Xatolar ustida ishlash» |
| Uy vazifasi (guruh) | 98 / 16 | Yo'q |
| Sinov imtihoni (sertifikat formati, baho) | 73 / 42 | Yo'q (oddiy rasmiy test bor) |
| Diagnostika | 60 / 57 | Bor (26.11) |
| Musobaqa (haftalik) | 56 / 46 | Yo'q |
| Duel | 3 / 1 | Bor (DOYSE dueli) |

Guruhlar: 5 guruh, 24 a'zo; kurs rejasida 391 dars, 255 uy vazifasi. Mini App A+ dan guruh darslarining bir qismini ko'prik orqali allaqachon oladi (`dars.home`, `dars.join`, `dars.payme`).

**Muhim:** savol banki ikkita.
- A+ bankida (`questions`) 4 606 ta chop etilgan savol bor.
- DOYSE sertifikat bankida (`sert_savol`) 526 ta.

Mini App'dagi yangi sertifikat mashqlari (blits, duel, diagnostika, aqlli) hozir kichik bankdan foydalanadi.

## Bosqichlar

### 4.0 Bitta savol banki — egasining qarori kerak
Tavsiya: A+ bankini (4 606) asosiy qilib olish. Mini App'ning sertifikat rejimi savollarni shu bankdan oladi. `sert_savol` dagi 526 ta savol A+ bankiga qo'shiladi, takrorlari olib tashlanadi. Baza bitta bo'lgani uchun savollarni ko'chirish shart emas, faqat o'qiladigan joy o'zgaradi.

### 4.1 Kunlik test va Takrorlash (eng ko'p ishlatiladi)
- Kunlik test (245 kishi) Mini App'ning Bosh ekranida bo'ladi, sertifikat rejimida. Seriya, XP va tanga umumiy qoida bilan ishlaydi.
- Takrorlash: A+ dagi oraliqli takrorlash (`review_queue`) Mini App'ga «Takrorlash» bo'lib keladi. Hozirgi «Xatolar ustida ishlash» shu bilan almashtiriladi.
- Bu davrda A+ saytidagi kunlik test ochiq qoladi. Ikkalasi bitta jadvalga yozadi.

### 4.2 Sinov imtihoni va Musobaqa
- Sinov imtihoni: rasmiy format, vaqt, baho (A+, B…) va natija tahlili. A+ dagi tayyor mantiq (`mock.start/save/finish`) ishlatiladi, ekran Mini App'da chiziladi.
- Haftalik musobaqa: Mini App'dagi musobaqa va poyga bilan bitta reyting.

### 4.3 Guruh: darslar va uy vazifasi
- Guruh a'zosi Mini App'da o'z guruhini, bugungi darsni, o'qish materialini va uy vazifasini ko'radi.
- Kurs rejasi, guruh quizlari va A+ guruhiga kirish (to'lov bilan) shu yerda bo'ladi.

### 4.4 Ustoz paneli va A+ admin
- A+ ustoz ekranlari (guruh, vazifa, natija) va A+ admin admin.doyse.uz ga o'tadi (24.11 qarori).
- admin.doyse.uz da A+ ning ko'p amallari allaqachon bor. Qolganlari ro'yxat bo'yicha qo'shiladi.

### 4.5 Premium sahifasi
- A+ ning Premium/tarif sahifasi Mini App'ning Premium ekraniga birlashadi.
- Ikki Payme kassasi qoladi (26.11 qarori). Har tarif o'z kassasi orqali to'lanadi.

### 4.6 Bot va cronlar
- A+ botining barcha tugmalari Mini App'ni ochadi (`startapp`).
- A+ cronlari (ertalabki/kechki eslatma, kurs, natija, kanal, har daqiqalik tick) DOYSE Worker'ga ko'chadi, alohida A+ ilovasi kerak bo'lmasligi uchun.
- Bot xabarlarining kunlik me'yori allaqachon umumiy.

### 4.7 A+ saytini yopish
- huquq.doyse.uz: telefondan kirganni Mini App'ga, kompyuterdan kirganni doyse.uz ga yo'naltiradi.
- Ikki hafta saytning eski sahifalari faqat o'qish uchun ochiq turadi, keyin Next.js ilovasi o'chiriladi.
- Bot webhook va Payme manzili ko'chirilganidan keyingina yopiladi.

## Tartib va hajm (taxminan)

| Bosqich | Hajm | Shartlar |
|---|---|---|
| 4.0 Savol banki | 1 kun | egasi qarori |
| 4.1 Kunlik + Takrorlash | 2–3 kun | 4.0 |
| 4.2 Imtihon + Musobaqa | 2–3 kun | 4.0 |
| 4.3 Guruh | 3–4 kun | — |
| 4.4 Ustoz va admin | 2–3 kun | — |
| 4.5 Premium | 1 kun | — |
| 4.6 Bot va cronlar | 2 kun | 4.1–4.5 |
| 4.7 Yopish | 1 kun + 2 hafta kuzatuv | hammasi |

Har bosqich alohida reliz: Mini App'da yangi ekran chiqadi, A+ dagi eski ekran ishlayveradi. Faqat 4.7 da A+ yopiladi.

## Xavflar

- **Talabalar odati.** 245 kishi har kuni A+ saytida test ishlaydi. Yangi joy haqida e'lon kerak: avval Hamjamiyatda, keyin guruhlarda (texnik emas, «yangi imkoniyat» ohangida).
- **Ustozlar.** Guruh va vazifa ekranlari ko'chayotganda ustozlarga oldindan ko'rsatish kerak.
- **Bank.** Ikki bankni birlashtirishda bir xil savollar takrorlanmasligi kerak. Javob kaliti farq qilsa, qaysi biri to'g'ri ekanini yurist ko'radi.
- **Eski havolalar.** Kanal va guruhlardagi eski huquq.doyse.uz havolalari yo'naltirish orqali ishlayveradi.

## Egasidan kerak
1. 4.0: A+ bankini asosiy qilish (tavsiya) yoki boshqa yo'l.
2. Boshlash tartibi: tavsiya 4.0 → 4.1 → 4.2 → 4.3 → 4.4 → 4.5 → 4.6 → 4.7.
3. Talabalarga e'lon matnini tasdiqlash (4.1 relizidan oldin).
4. 03.12: eski `aplus` bazasini o'chirish (1-bosqich qaytish yo'li).
