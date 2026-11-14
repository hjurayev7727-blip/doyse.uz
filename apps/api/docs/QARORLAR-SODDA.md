# DOYSE — maksimal soddalashtirish (09.10.2026 kech, 12 savol)
O'qituvchi: «shtab bilan adminning farqi nima? maksimal soddalashtiraylik». QARORLAR-ROLLAR-v2.md dagi shtab qismini ALMASHTIRADI.

| # | Savol | Qaror |
|---|---|---|
| 1 | Shtab + panel | **Bitta panel** — telefonda ham kompyuterda ham bir xil (keng ekranda kengroq). Eski shtab yo'qoladi |
| 2 | Admin bo'limlari | **Bugun · Seminar · Odamlar · Profil** (cheklar — Bugun'da vazifa) |
| 3 | Ustoz bo'limlari | **Bugun · Seminar · Guruhim · Profil** |
| 4–6 | Qoladiganlar | Liga, Lidlar, Amallar jurnali, Server/zaxira, O'quv, Faollik, Ommaviy xabar. **Olib tashlanadi:** «Talaba ko'zi» rejimi |
| 7 | Proyektor | Seminar → «🖥 Proyektor» → alohida havola (doyse.uz/p/KOD): faqat savol, QR, natija; boshqaruv panelda/telefonda |
| 8 | Bot (xodim) | Faqat «DOYSE»; klaviatura yo'q; muhim xabarlar (chek, hisobot) ichida tugma bilan |
| 9 | Talaba sifatida tekshirish | Profil → Rol → 🎓 Talaba (oddiy talaba ilovasi) |
| 10 | Joylashuv | Seminar: Liga, Arxiv · Odamlar: Lidlar, Faollik, Xabar, Jurnal · Profil: Rol, Fanlar, O'quv, Amallar, Server/zaxira |
| 11 | Ranglar | Admin to'q ko'k + oltin, Ustoz zumrad |
| 12 | Ustoz «Bugun» | Faqat 2 narsa: katta «▶ Seminar ochish» + «diqqat» ro'yxati (so'rovlar, faol emaslar) |

## Joriy qilindi (09.10 kech)
- site/panel.html — bitta panel: Admin (to'q ko'k+oltin) Bugun·Seminar·Odamlar·Profil; Ustoz (zumrad) Bugun·Seminar·Guruhim·Profil; keng ekranda chap menyu + 2 ustun. Rol, doskalar — Profil'da. «Talaba ko'zi» → Profil → Rol → 🎓 Talaba.
- Seminar telefondan ochiladi (fan → guruh → mavzu → «▶ Lobbini ochish») va 📱 pult bilan boshqariladi. Eski shtab zaxira sifatida qoldi (pultdagi «shu qurilmada keng ekran», Liga/Arxiv/Jurnal/Faollik/Server havolalari).
- Bot: xodimga klaviatura yo'q — bir martalik `setChatMenuButton` «DOYSE» → panel (kv mb2_<tg>), xabarlarda «📲 DOYSE» tugmasi.
