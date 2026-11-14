# DOYSE — yangi fanlar + kodni bo'lish + keshdan ochish (09.10.2026 kech, 20 savol)

| # | Savol | Qaror |
|---|---|---|
| 1 | Ochilish tartibi | XOH → KH → FH (har biri tayyor bo'lgach, namuna bilan) |
| 2 | Mehnat huquqi | «Tez kunda» qoladi |
| 3 | Manba | Darslik + qonun hujjatlari; manba qatori savol tagida |
| 4 | FH manbai | Fuqarolik kodeksi + qo'llanma (FH-1 umumiy qism dasturi) |
| 5 | Hajm | 15 mavzu × 20 = 300 savol (14 mc, 4 T/N, 2 kazus) |
| 6 | Tekshiruv | 2 agent: yozuvchi + manbaga solishtiruvchi; ziddiyatli savol o'chiriladi |
| 7 | Guruh nomi | XOH-1, KH-1, FH-1 |
| 8 | Yozilish | Seminar QR (avto) + «＋ Qo'shilish» |
| 9 | Rejimlar | Blits, mavzu mashqi + Xatolar, kartochkalar, jonli seminar (doska) |
| 10 | Rang | XOH 🌐 moviy-firuza, KH 🇺🇿 binafsha, FH 📜 ko'k |
| 11 | Kartochka | mavzuga 7 (~100) |
| 12 | Manba qatori | «📚 Manba: Konstitutsiya 12-modda» / «Darslik, 3-bob, 3.2» |
| 13 | Kod bo'lish | Talabaga faqat o'z fanining kodi (JH: detektiv/dalil; boshqalar: umumiy fan kodi) |
| 14 | Kesh | Bosh sahifa keshdan darhol |
| 15 | Yangilanish | Jimgina almashadi |
| 16 | Oflayn | Keshdagini ko'rsatib, «Internet yo'q» ogohlantirish |
| 17 | Ustoz | Hozircha admin |
| 18 | E'lon | Faqat ruxsat bilan |
| 19 | Premium | Bitta obuna — hamma fan |
| 20 | Ish tartibi | Avval kod + kesh (sinov → deploy), keyin fanlar navbat bilan |

Manbalar: XOH — Xalqaro_ommaviy_huquq_darslik_v2 (tekshirilgan, 15 bob) + 15 ta amaliy mavzu (o'quv dasturi A1–A15);
KH — ~/Downloads/Konstitutsiyaviy_huquq_darslik_2026.pdf + dastur; FH — Fuqarolik kodeksi + Q1 qo'llanma (ajratma) + FH-1 dasturi.

## Bajarildi (09.10 kech, worker abb92e74, sayt 0bc8468d)
- src/arena.mjs — umumiy arena dvigateli (DHN, XOH, KH, FH): mavzu kodi d/x/k/f+NN, seminar id dh_/xo_/kh_/fh_, haftalik TOP har fanda alohida (dhw_/xow_/…), o'tilgan mavzular har fanda (dhn_open/xoh_open/…).
- quiz/build.mjs <fan> — umumiy yig'uvchi; quiz/xoh/ — 300 savol + 105 kartochka (5 yozuvchi + 3 tekshiruvchi agent), src/xoh_data.mjs.
- Fan ochilishi faqat admin: Panel → Profil → «📘 Fanlar» → Ochish (fan.open → kv fanlar; guruh XOH avtomatik). PRODDA XOH HALI YOPIQ — namuna tasdig'i kutilmoqda.
- Kod bo'lish: dhn.js (arena) faqat arena talabasiga (AR_LAZY); fan arenaga o'zgarsa — qayta yuklash. Kesh: bosh sahifa darhol (FAST), dhn.home keshi dhh_<gr>.
- test/arena.test.mjs 28. Keyingi: KH (Downloads/Konstitutsiyaviy_huquq_darslik_2026.pdf), keyin FH (FK + qo'llanma).
