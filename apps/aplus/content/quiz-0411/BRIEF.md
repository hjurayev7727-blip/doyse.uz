# 04.11 jonli quiz (21:00) — muallif topshirig'i

Asosiy standart: ../quiz-2210/SPEC.md va ../quiz-2829/BRIEF.md. Farqlari (04.11 polli) — ular ustun:

- **20 savol**, hammasi qiyin (aniq raqam/muddat/organ/istisno/shartni bilmagan adashadi). Har savolga 45 soniya beriladi — kazus o'qib, o'ylab yechiladigan bo'lsin.
- Tur: **12 kazus**, **5 raqamli bayon** (savolda 1)…4), variantlar raqam kombinatsiyalari, to'g'ri javob 2–3 raqam, «1, 2, 3, 4» ko'pi bilan 1 marta), **3 aniq fakt**.
- Manba: **14 qonun**, **6 darslik** (darslik = shu kungi o'qish PDF'idagi darslik sahifalari; matn shu papkadagi .txt faylda). Darslik savolida "darslik": true.
- Qonun normasi: kun PDF'idagi qonun matni + **lex.uz dagi amaldagi tahrir** (WebFetch/WebSearch site:lex.uz). Iqtibos ("quote") lex.uz dan aynan; lex.uz bilan farq qilsa — lex.uz ustun; topa olmasang, o'sha normani tashla.
- Yuzaki «qaysi yilda qabul qilingan / necha moddadan iborat» kabi savollar ko'pi bilan 1 ta. Savollar normaning mazmuni, shartlari, istisnolari, organlar vakolati chegarasi, muddatlar oqibati haqida bo'lsin.
- Distraktorlar shu hujjatning BOSHQA normalaridan; uzunlik nisbati ≤ 1,4; to'g'ri javob yagona eng uzun emas; correct o'rinlari: 0,1,2,3 tartibida aylansin (5/5/5/5).
- Har hujjatdan teng: ikki hujjat bo'lsa 7+7.

Chiqish: `<nom>.json` (SPEC maydonlari + "docs":[raqamlar]). So'ng `node check.mjs <nom>.json` — "XATO YO'Q" bo'lguncha tuzat.
