# Savollarni qayta yozish standarti (A+ Huquq, 2026-10-04 kelishuvi)

Maqsad: har bir savol **asosli, aniq va e'tiroz bildirib bo'lmaydigan** bo'lsin, lekin **javob savolning o'zida bo'lmasin**. Uslub namunasi: J. Sa'dullayev (Laward / BLS / MS) to'plamlari va `HUQUQSHUNOSLIK KURSI/09_DARS_MATERIALLARI/MILLIY_SERTIFIKAT_TEST_11-sinf/Milliy_sertifikat_test_11-sinf_TALABA.pdf`. **Faqat uslub** — savollarni ko'chirmang, parafraz ham qilmang (mualliflik huquqi).

## 1. Savol matni (stem)
- Har savolda manba qavs ichida **savol matnidan keyin (oxirida)**, boshida emas — namunalardagidek: `("Normativ-huquqiy hujjatlar to‘g‘risida"gi O‘zbekiston Respublikasi Qonunining 49-moddasi)`. Faqat modda (qism emas). Kodekslar: `(O‘zbekiston Respublikasi Mehnat kodeksining 173-moddasi)`.
- Savol so'ragan narsa bir ma'noli: qaysi organ, qaysi hujjat, qaysi holat — to'liq nom bilan.
- Qonun **amaldagi tahriri** (lex.uz, 01.10.2026 holatiga). Faqat qonun matnida aniq yozilgan faktga tayaning; talqin talab qiladigan savol — qayta yozing.
- Imlo: lotin, `o‘ g‘` (U+2018), kirill harfi yo'q.

## 2. Turlar (taqsimot: ~40/25/20/15)
1. **Raqamlangan fikrlar (~40%)** — `type: single`, `payload.statements` = 4–5 ta fikr ("1) …"), `payload.options` = 4 ta kombinatsiya ("1, 3, 4"), javob 2–3 raqam. Savol: "…qaysilari TO‘G‘RI / XATO?", "…vakolatlarini aniqlang".
2. **Kazus (~25%)** — o'zbekcha ismlar (Aziz, Malika, "Baraka" MChJ), aniq sana/summa/yosh; javob hisob yoki huquqiy oqibat. Kazusda qonun aytmagan holat bo'lmasin.
3. **Oddiy A–D (~20%)** — 4 variant, bir xil grammatik shaklda.
4. **Boshqa (~15%)** — "Nuqtalar o‘rniga…" (fill_blank), atama–ta'rif jadvali (matching yoki "MOS BO‘LMAGAN juftliklar" statements bilan), norma elementi (gipoteza/dispozitsiya/sanksiya).
- Mavjud savol turi o'zgartirilishi mumkin (masalan, oddiy → raqamlangan fikrlar), lekin `type`/`payload`/`answer` formati `INSTRUCTIONS.md` dagidek bo'lsin. `open` savollar `open` bo'lib qoladi (yozma qism).

## 3. Qiyinlik: 10% oson / 40% o'rta / 50% qiyin (`difficulty` 1/2/3)

## 4. Variantlar va "javob sizib chiqmasin" qoidalari
- Chalg'ituvchilar **shu qonunning boshqa normalaridan**: qo'shni moddadagi muddat, boshqa organ, boshqa foiz — ishonarli, lekin aniq xato.
- To'g'ri javobning o'ziga xos so'zi stemda takrorlanmasin (kalit so'z).
- To'g'ri javob eng uzun / eng batafsil variant bo'lmasin (uzunliklar ±30%).
- Barcha variantlar stemga grammatik bir xil mos (qo'shimchadan javob bilinmasin).
- "Barcha javoblar to'g'ri", "hech biri" variantlari yo'q.
- Raqamlangan fikrlarda har bir fikr qonun matniga solishtirib tekshiriladi; xato fikrlar bitta so'z/raqam bilan buzilgan bo'lsin (masalan, organ yoki muddat almashtirilgan), absurd emas.

## 5. Izoh (`explanation`)
- Qonundan qisqa iqtibos (1–2 gap, «…»), keyin nega to'g'ri va **har bir noto'g'ri variant/fikr nega xato** (qisqa). 3–6 gap.
- `source_note`: "Hujjat nomi, N-modda · 01.10.2026 holatiga".

## 6. Takror
- Bir faktni so'raydigan savollardan biri qoladi, qolganlari **shu qonunning boshqa moddasiga** qayta yoziladi.

## 7. Chiqish formati (`rewriteN.json`)
```json
{ "batch": N, "items": [ { "id": 123, "action": "rewrite" | "keep", "reason": "nega", "new": { "type": "single", "stem": "...", "payload": {...}, "answer": {...}, "explanation": "...", "source_note": "...", "difficulty": 3 }, "evidence": "lex.uz/docs/... N-modda: «iqtibos»" } ] }
```
`keep` — savol allaqachon standartga mos (faqat manba qavsi qo'shilsa ham — bu `rewrite`).


**Muhim (2026-10-04):** manba qavsi `(… N-moddasi)` savol matnining OXIRIDA turadi, boshida emas. Kazusda: avval vaziyat, keyin savol, keyin qavsdagi manba.
