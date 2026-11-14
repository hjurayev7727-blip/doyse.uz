# Talaba va Ustoz bo'limlari — Studicata uslubi (16-poll, 11.11.2026)

Qatlam: `dizayn/platforma-v6/st8.js` + `st8.css` (build oxirida), sayt v84. Mantiq oldingi qatlamlarniki — faqat ko'rinish va joylashuv.

## Qarorlar
| # | Savol | Qaror |
|---|---|---|
| 1 | Talaba kirishi | `#/talaba` — dashboard: kod qatori, XP/streak, Avtopilot, davom ettirish, fanlar, mashqlar, kazuslar |
| 2 | Fan sahifasi | `#/doyse/<mavzu>`: chapda mundarija (telefonda yig'iladi), o'ngda mavzu (Mashq · Video · Notes · Kazus) |
| 3 | Rang | Monoxrom shisha + sariq; fan rangi faqat nuqtada |
| 4 | Animatsiya | Kartalar pastdan 16 px, 60 ms oraliq, skrollda |
| 5 | Mashq kartalari | Rasm shisha ramkada |
| 6 | Ustoz kodi | Talaba dashboard tepasida |
| 7 | Gamifikatsiya | Yorqin, hozirgidek |
| 8 | Navigatsiya | Pill tablar: Umumiy · Fanlar · Mashqlar · Kazuslar · Video · Seminar |
| 9 | Ustoz kirishi | `#/ustoz` — Seminar boshlash, Sinflarim, Vositalar |
| 10 | Sinf kartasi | Talaba soni, faol vazifa, o'rtacha ball + Seminar · Vazifa · Jurnal · Havola · QR |
| 11 | Universitet guruhlari | O'sha ro'yxatda, «Universitet guruhi» belgisi; tugmalar eski `#/sinf` tablariga |
| 12 | Vositalar | Pastda: Konstruktor, Mashqlarim, Metodikalar, Fanlar va mashqlar |
| 13 | Seminar boshlash | Oyna: sinf (yoki universitet guruhi, yoki sinfsiz) → viktorina → doska |
| 14 | Tema | Shisha kun va tun temasida |
| 15 | Animatsiya qamrovi | Butun sayt (`route()` dan keyin `rv8`, `.rv2` sahifalar o'z tizimida) |
| 16 | Tartib | Ikkalasi birga, lokal namuna → egasi tasdig'i → prod |

## Server
- `web.ust.me` — har ochiq sinfga `t` (faol vazifa) va `avg` (o'rtacha ball); hisob og'ir, `clss_<id>` da 30 daqiqa saqlanadi, vazifa qo'shilsa/o'chirilsa tozalanadi.
- `web.ust.on` — eski universitet ustozi (tg_user r='t'|'w') ariza o'rniga ochiq sinflarni darhol yoqadi.
- `web.vip.buy` — kutilayotgan buyurtma limitdan oldin tekshiriladi (takror bosish limitni yemaydi).

## Ma'lum cheklovlar
- O'rtacha ball 30 daqiqagacha eskirgan bo'lishi mumkin (talaba natijasi keshni tozalamaydi).
- `#/sinf` (universitet guruhlari ichki sahifasi) hali eski uslubda — faqat Ustoz sarlavhasi berildi.
- Talaba `#/dars` dagi «Talaba ko'zi bilan» tugmasi olib tashlandi: ustoz vositalari endi Ustoz dashboardda.
