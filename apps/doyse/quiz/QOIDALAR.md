# DOYSE savollari — sifat qoidalari (o‘qituvchi tasdiqlagan, 2026-10-04)

Maqsad: savol **aniq, asosli, bahsga o‘rin qoldirmaydigan**, lekin **javob savolning o‘zida ko‘rinmaydigan** bo‘lsin.

## 1. Manba va aniqlik (majburiy)
- Faqat **amaldagi JK matni** (lex.uz, i18n/jk; `python3 i18n/jk/art.py N uz|ru`). Darslik/doktrina fikri, sud amaliyoti — asos emas.
- **Yagona to‘g‘ri javob.** Har noto‘g‘ri variant aniq modda/qism bilan rad etiladi. «Qisman to‘g‘ri», «ko‘p hollarda», «asosan» kabi variantlar yo‘q.
- Mutlaq so‘zlar («har doim», «hech qachon», «faqat», «barcha») — faqat qonun matnida shunday bo‘lsa.
- 2024–2026 yillarda o‘zgargan normalar: izohda «(2025-yil tahriri)» kabi belgi.
- Repealed (o‘z kuchini yo‘qotgan) qism/bandlar ishlatilmaydi.

## 2. Javob savolda ko‘rinmasin (taqiqlanadi)
- **Atama so‘zi savolda**: savolda «…ixtiyoriy ravishda to‘xtatsa» — javob «Ixtiyoriy qaytish» (bir xil o‘zak). Sinonim/tavsif bilan yozing yoki boshqa savol turi tanlang.
- **Ta’rifni so‘zma-so‘z keltirish** va «bu nima?» deb so‘rash.
- **Variant ko‘rinishidan bilinishi**: to‘g‘ri javob eng uzun, eng aniq, yagona grammatik mos yoki yagona «qonunga o‘xshash» bo‘lmasin. **To‘rt variant deyarli teng uzunlikda**, bir xil grammatik shaklda, bir toifadan (qo‘shni moddalar, o‘xshash atamalar, yaqin raqamlar).
- **Boshqa savoldan bilinishi**: bir savol matni boshqasining javobini aytmasin.
- «Hammasi to‘g‘ri», «hech biri», «A va B» kabi variantlar yo‘q.

## 3. Savol turlari va ulushi (quiz banki)
- **Qisqa vaziyat (1–2 gap) — ~40%**: qoidani qo‘llash. Ishtirokchilar bosh harflar bilan (A., B., S.), neytral; vaziyat faktlari javobni aytmasin.
- **Raqamlar va chegaralar — ~25%**: muddat, yosh, foiz, ulush, BHM; variantlar yaqin qiymatli (masalan 3/5/8/10 yil).
- **«Qaysi biri EMAS / YO‘Q» — ~20%**: inkor KATTA harf bilan.
- **«Qaysi moddada?» — ~15%**: qo‘shni modda raqamlari bilan; savolda modda nomini so‘zma-so‘z keltirmang.
- Qiyinlik: **20% oson / 50% o‘rta / 30% qiyin** (`lvl`: 1/2/3).
- Bir fakt **ko‘pi bilan 2 ta** savolda, turli burchakdan.

## 4. Format (quiz banki JSON)
`{"t":"m05","q":"...","o":["to‘g‘ri","...","...","..."],"c":0,"e":"...","a":"21","lvl":2,"k":"vaz|raq|emas|modda"}`
- To‘g‘ri javob doim `o[0]` (bot aralashtiradi). Uzunliklar: q ≤ 250, har variant ≤ 90 (≈ teng), e ≤ 190.
- `e` (izoh): **«JK N-m. K-q. «band»: qoidaning qisqa mazmuni»**, kerak bo‘lsa nega yaqin variant noto‘g‘ri. Yangi tahrir belgisi.
- O‘zbek lotin yozuvi, ‘ (o‘, g‘) va ’ (tutuq belgisi); rasmiy JK atamalari (Cyrillic → Latin).

## 5. Asosiy 570 savol (seminar syujeti) — «tekshirib tuzatish»
- Syujet (NurPay ishi, R.X., P.O., Sh.A. …) va savol turi (tf/mc/multi/err/num/sort/ev) **saqlanadi**; variantlar soni, err dagi [[…]] bo‘laklar soni o‘zgarmaydi (i18n/GUIDE.md).
- Tuzatiladi: ochiq javob (2-bo‘lim), noaniqlik, bahsli/doktrinaga tayangan joylar, eskirgan norma, noto‘g‘ri kalit, izoh xatolari.
- O‘zgargan har maydon **uz + ru + en** da (raqamlar uchala tilda bir xil).
