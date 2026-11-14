# 16–20.11 jonli quiz (21:00) — muallif topshirig'i

Asosiy standart: ../quiz-2210/SPEC.md va ../quiz-2829/BRIEF.md. Farqlari (04.11 polli) — ular ustun:

- **30 savol**, hammasi qiyin (aniq raqam/muddat/organ/istisno/shartni bilmagan adashadi). Har savolga 45 soniya beriladi — kazus o'qib, o'ylab yechiladigan bo'lsin.
- Tur: **18 kazus**, **8 raqamli bayon** (savolda 1)…4), variantlar raqam kombinatsiyalari, to'g'ri javob 2–3 raqam, «1, 2, 3, 4» ko'pi bilan 1 marta), **4 aniq fakt**.
- Manba: **21 qonun**, **9 darslik** (darslik = shu kungi o'qish PDF'idagi darslik sahifalari; matn shu papkadagi .txt faylda). Darslik savolida "darslik": true.
- Qonun normasi: kun PDF'idagi qonun matni + **lex.uz dagi amaldagi tahrir** (WebFetch/WebSearch site:lex.uz). Iqtibos ("quote") lex.uz dan aynan; lex.uz bilan farq qilsa — lex.uz ustun; topa olmasang, o'sha normani tashla.
- Yuzaki «qaysi yilda qabul qilingan / necha moddadan iborat» kabi savollar ko'pi bilan 1 ta. Savollar normaning mazmuni, shartlari, istisnolari, organlar vakolati chegarasi, muddatlar oqibati haqida bo'lsin.
- Distraktorlar shu hujjatning BOSHQA normalaridan; uzunlik nisbati ≤ 1,4; to'g'ri javob yagona eng uzun emas; correct o'rinlari: 0,1,2,3 tartibida aylansin (8/8/7/7).
- Bitta hujjat: 30 savolning hammasi shu hujjat PDF'idan (21 qonun + 9 shu PDF'dagi darslik betlaridan). Qonunning PDF'da berilgan barcha boblaridan teng taqsimla, bir moddaga 2 tadan ortiq savol bo'lmasin.

Chiqish: `<nom>.json` (SPEC maydonlari + "docs":[raqamlar]). So'ng `node check.mjs <nom>.json` — "XATO YO'Q" bo'lguncha tuzat.

## 04.11 dan saboqlar (qat'iy)
- Faqat shu .txt (kun PDF'i) va lex.uz da MAZMUNAN BIR XIL normalar. PDF'da yo'q yoki lex.uz dan farq qiladigan norma — savol YO'Q (talaba PDF'ni o'qigan). Modda raqami farq qilsa, raqamni yozma.
- Distraktorlarda «faqat», mutlaq ibora, absurd raqam, raqam/sana naqshi (masalan to'g'ri javob chegaradan bir oz past), yagona «ortiqcha cheklov qo'shgan» variant bo'lmasin.
- Har savolda yagona to'g'ri javob; ikkinchi variant ham himoya qilinishi mumkin bo'lsa — qayta yoz.
