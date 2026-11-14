# Boshqa fanlar uchun JH uslubidagi o'yin savollari — qarorlar (10-poll, 19.10.2026)

| # | Savol | Qaror |
|---|---|---|
| 1 | Qaysi fanlar | XOH, KH, FH (navbatdagi ochiladiganlar) |
| 2 | O'yin turlari | GAMES (tasnif+juftlash+duel), OYIN (boron+juftlash+moslashtirish+tasnif), Quiz/Blits, Detektiv/syujet — hammasi |
| 3 | Hajm | JH ning yarmi (har mavzu) |
| 4 | Manba | TSUL matni (quiz/*_tsul/src) + kodeks/normativ; manba qatori savol tagida (MANBA_TSUL.md) |
| 5 | FH manbasi | Fuqarolik kodeksi (TSUL matni yo'q), quiz/fh 15 mavzu |
| 6 | Model | Opus yozadi + Opus tekshiradi (2 bosqich, API) |
| 7 | Syujet | Har fanga bitta syujet (NurPay kabi: qahramonlar, har bob = mavzu) |
| 8 | Tartib | Avval XOH x01 namunasi → tasdiq → qolgan mavzu va fanlar |
| 9 | Qiyinlik | 30/40/30 (oson/o'rta/qiyin) |
| 10 | Natija | Lokal JSON + namuna HTML; kodga ulash va deploy faqat aniq buyruq bilan |

## Hajm (har mavzu, JH ning yarmi)
- GAMES: tasnif 1×6 karta, juft 2×4, duel 8
- OYIN: boron 10, juft 4×3, mos 5, tasnif 1×10 karta
- Quiz: 15 (mc/tn/kz, l 1/2/3 = 30/40/30%)
- Syujet: 1 bob × 15 savol

Ish papkasi: quiz/fanoyin/ (gen.mjs, gen/, ver/, namuna/).

## 19.10 — kodga ulandi (lokal, deploy YO'Q)
- `quiz/fanoyin/build.mjs` → `src/fanoyin_data.mjs` (FO: xoh/kh/fh). Q: quiz+duel+bo'ron → arena banki (Blits, mavzu mashqi, diagnostika, seminar, Tikish/Veto); K: moslashtirish → kartochkalar.
- `src/arena.mjs`: Q/K ga FO qo'shiladi. `src/games.mjs`: XOH/KH/FH ga 3 yangi Premium o'yin — 🗂 Tasnif (tasnif), 🔗 Juftlash (pair, src juft), 🕵 Syujet (kadr, bob → 3 qadamli ishlar). Mijoz kodi o'zgarmadi.
- Hajm: XOH Q 328/K 50, KH Q 423/K 65, FH Q 493/K 75. Worker: 9,2 MB / gzip 1,85 MB.
- Testlar: games 224/224, arena 69/69, dhn 78, dhnsem 19, fan 5, fan.multi 18, fan33 46, oyin33 9, premium 106, api 65, retain 64 — o'tdi. engage/learn/g31 xatolari FO={} bilan ham bor (sanaga bog'liq, eski).
- Lokal test: sandbox portni bloklaydi → worker preview «doyse-head-worker» (8807), testlar `bash test/_fanoyin_run.sh <test…>` ilova terminalida.
