# JH «Darslik» banki — qarorlar (8-poll, 13.10.2026)

Manba: Rustambayev M.X., Nurmuhammedova G.B. «Jinoyat huquqi. Umumiy va maxsus qism» (2026, 672 bet, JK 11.08.2026 gacha o'zgarishlar bilan).
Matn: I–XVII bob — tahrirlangan .docx (`/Users/sultan/CLAUDE AI/Jinoyat huquqi - N bob (tahrirlangan).docx`), XVIII–XXX — OCR (`skaner_OCR_xom_matn_672_bet.txt`).

| # | Savol | Qaror |
|---|---|---|
| 1 | Qamrov | Umumiy + Maxsus qism, I–XXX bob |
| 2 | Hajm | har bobga 20 savol (~600) |
| 3 | Joylashuv | JH ichida alohida «Darslik» bo'limi; eski m01–m15 ga tegilmaydi |
| 4 | Doktrina | darslikdagi nazariy savollar ham bo'lishi mumkin (manba: JK moddasi yoki «Darslik, N-bob») |
| 5 | Nazorat savollari | kartochka (old — savol, orqa — darslik bo'yicha qisqa javob) + test asosi |
| 6 | Model | API: Sonnet 5.5 yozadi, Opus 5.5 tekshiradi (Batch API, −50%) |
| 7 | Joriy etish | 20 ta namuna → tasdiq → lokal test → prod |
| 8 | Qo'shimcha | eski 340 savol bilan mazmunan dublikatlar olib tashlanadi; ru tarjima, kazus, e'lon — YO'Q |

Sifat: quiz/QOIDALAR.md (javob savolda ko'rinmasin, 4 teng variant, o[0] to'g'ri) + quiz/MANBA.md (manba savol tagida).

## 2-bosqich: format (8-poll, 13.10.2026) — foydalanuvchi namunasi
```
1. Jazo tizimining xususiyatlari qatorida qaysi biri yo'q?
(Manba: Rustambayev M.X., Nurmuhammedova G.B. "Jinoyat huquqi" - 2026. XIV BOB. Jazo tizimi.
A) … B) … C) … D) …
```
| # | Savol | Qaror |
|---|---|---|
| 9 | Manba tarkibi | bob + bob nomi + paragraf (§) + bet |
| 10 | JK asosli savol | darslik + JK birga: «…; JK 43-m. 2-q.» |
| 11 | Natija | DOYSE ilovasi + chop etishga tayyor .docx to'plam |
| 12 | Bog'liqlik | HAR savol darslik matnidagi aniq joyga tayanadi; darslikda yo'q fakt — yo'q |
| 13 | Kalit | .docx da har bob oxirida kalit jadvali; izohlar to'plam oxirida ilova |
| 14 | Inkor | oddiy harf «yo'q» (QOIDALAR dagi KATTA harf qoidasidan istisno) |
| 15 | Harflar | .docx da A/B/C/D har bobda teng taqsimlanadi; ilovada aralashtiriladi |
| 16 | Hajm | har bobga 30 ta (~900) — 1-bosqichdagi 20 o'rniga |

## 3-bosqich: «Umumiy qism 1–10 hozir» (8-poll, 13.10.2026)
| # | Savol | Qaror |
|---|---|---|
| 17 | Qamrov | DOYSE m01–m10 mavzulari: m01←I, m02←II, m03←III+IV, m04←V+VI, m05←VII, m06←VIII, m07←IX, m08←X, m09←XII, m10←XI |
| 18 | Navbat | avval ilova (Word keyin) |
| 19 | Paragraf | raqam va nomi: «… 2-§. Jarima. 212-bet; JK 44-m.» |
| 20 | Bob nomi | to'liq rasmiy nom, «XIV BOB.» |
| 21 | IV bob | m03 ga |
| 22 | Ilovada | har m01–m10 mavzusida «📘 Darslik testi» tugmasi; savol → manba → A) B) C) D); eski mashqlar o'zgarmaydi |
| 23 | Hajm | har bobga 30 (m03, m04 — 60 tadan), jami 360 |
| 24 | Kartochka | ha, mavzu kartochkalariga manba bilan |
Bosma bet = skan BET − 2 (OCR sahifa oxiridagi raqamlar bo'yicha, 547 ta mos).

## Holat 13.10 (lokal, prodga tegilmagan)
- Bank: src/darslik_data.mjs — 344 savol (m01 28, m02 26, m03 58, m04 60, m05 30, m06 26, m07 29, m08 29, m09 29, m10 29) + 115 kartochka.
- Quvur: quiz/darslik/ — extract.py → run.mjs gen (Sonnet 5.5, batch) → run.mjs ver (Opus 5.5, batch: ok 219 / fix 125 / drop 16) → fixlen.mjs (28 ta uzun kalit tenglashtirildi) → final.py → consist.mjs (3-tekshiruv: kalit↔izoh, 7 tuzatildi) → final.py.
- Bet: OCR iqtibosidan (sahifa pastidagi bosma raqam); § — OCR sarlavhalari (docx bilan 12/12 mos). 6 ta element iqtibosi topilmadi → § boshidagi bet.
- Kod: src/modes.mjs 'dars.start' (bepul kuniga 1, Premium cheksiz — boshqa Tayyorlov rejimlari kabi), site/modes.js k='t' (A) B) C) D)), talaba.html openSheet tugmasi, src/center.mjs kartochkalar CARDS+DK. Test: test/darslik.test.mjs 25 ✓; v21 63 ✓, v30 51 ✓. learn.test 6 ✗ — HEAD da ham bor (bot eslatmalari), bu ishga aloqasi yo'q.
- Ko'rib chiqish sahifasi: dizayn/darslik/m01-m10.html. Deploy — faqat aniq buyruq bilan.
