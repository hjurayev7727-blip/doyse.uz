# DOYSE — Doska (proyektor) ekrani (09.10.2026 kech, 8 savol)
Holat: o'qituvchi O'Z NOUTBUKINI HDMI bilan interaktiv panelga (panelniy doska) ulaydi. Telegram Web Mini App'ni to'liq ekranga kengaytirmaydi → doska Telegram'siz.

| # | Savol | Qaror |
|---|---|---|
| 1 | Kompyuterda nima | Oddiy brauzer (Chrome) — doyse.uz/doska; Telegram shart emas. Xavfsizlik: doska faqat KO'RSATADI (boshqaruv yo'q), parol/akkaunt kompyuterga yozilmaydi, to'g'ri javob faqat ochilish lahzasida, ruxsat telefondan bekor qilinadi |
| 2 | Seminar qanday chiqadi | Doimiy «Doska» sahifasi — telefonda seminar ochilsa doskada O'ZI paydo bo'ladi |
| 3 | Bog'lash | Bir martalik 4 raqamli juftlash kodi (Profil → «Doskani ulash») |
| 4 | Boshqaruv | Telefon (asosiy) |
| 5 | Ruxsat muddati | Semestr oxirigacha; «Doskani uzish» istalgan payt |
| 6 | Ismlar | To'liq ism (lobbi, TOP-5) |
| 7 | Ko'p doska | Har ustoz o'z doskalarini ulaydi; doska faqat o'z ustozining seminarini ko'rsatadi |
| 8 | Qo'shimcha | ⛶ katta «To'liq ekran» tugmasi, tovush, internet uzilsa avtomatik qayta ulanish, seminar yo'q paytda ekran saqlovchi (haftalik TOP-10, keyingi seminar vaqti) |

Darsdagi tartib: noutbuk → HDMI → Chrome: doyse.uz/doska (bir marta ulangan) → ⛶ → telefonda Seminar → Lobbini ochish → doskada QR o'zi chiqadi → telefondan boshqarish.

## Joriy qilindi (09.10 kech, worker 36d8124d, sayt b63cb1be)
- **doyse.uz/doska** (site/doska.html): juftlash kodi → kutish ekrani (soat, haftalik TOP-10) → seminar ochilsa o'zi chiqadi (iframe `shtab?dk=XONA`, site/shtab_dk.js — tugmalar yashirin).
- **Kalit**: `tk_` {e: semestr oxiri, t: egasi|'*', dk:1}. Faqat `DK_A` (src/doska.mjs): seminar amallari; pul/odamlar/xabar/sozlamalar → `role`, arxiv bo'sh. Ustoz doskasi — faqat o'z guruhlari.
- **Pult** (panel → Seminar → xona): `dk.state` (1,5 s) va `dk.cmd` (go/pz/t15/lock/qr/end/home) → RoomHub `/rc` → faqat doska ulanishlariga. «go» telefonda ko'ringan holat bilan mos kelsagina bajariladi.
- Yakundan keyin doska WebSocket'i yopiladi — «🏠 Doskani bo'shatish» `dk.live.home` orqali yetadi; aks holda 15 daqiqadan keyin o'zi kutish ekraniga qaytadi.
- Xavfsizlik: CSP `frame-src 'self'` (faqat o'z sahifamiz iframe'da). Parol/admin paroli o'zgarsa doska kalitlari ham bekor bo'ladi.
- Yuklama sinovi (vaqtinchalik server, o'chirildi): 30 telefon, 390/390 javob, 0 xato; pult→doska p50 0,13 s, p95 0,35 s; savol telefonga p50 0,21 s.
