# 21 fanni to'ldirish (19.11.2026, egasi qarori) — yozuvchi agent uchun yo'riqnoma

Maqsad: 15.11 da minimal bank bilan ochilgan 21 fanning har birini **10 mavzu, ~100 savol** darajasiga yetkazish.

## Har bir fan uchun
1. **5 ta yangi mavzu** qo'shing: `topics.json` ga ID ketma-ketligi bo'yicha (masalan `a06`…`a10`; prefiks harfi o'sha fandagi mavjud ID lardan). Mavzular — shu fanning TDYU o'quv dasturi / darsligidagi navbatdagi asosiy mavzular (mavjud 5 ta bilan takrorlanmasin, mantiqiy ketma-ket).
2. Har yangi mavzuga `<id>_q.json` — **10 ta savol** (7 ta `mc` + 3 ta `tn`).
3. Mavjud 5 mavzuning har biriga **4 ta savol** qo'shing (3 `mc` + 1 `tn`) — mavjud fayl oxiriga, mavjud savollarni o'zgartirmang.
   Jami: har fanga +70 savol.

## Format (mavjud fayllar bilan bir xil — avval `quiz/<fan>/` dagi fayllarni o'qing)
`{"t":"a06","k":"mc","q":"...","o":["TO'G'RI","...","...","..."],"c":0,"e":"izoh","s":"manba","l":2}`
- `mc`: 4 variant, to'g'ri javob doim `o[0]`, `c:0`. Variantlar deyarli teng uzunlikda, bir toifadan.
- `tn` (to'g'ri/noto'g'ri): `o` yozilmaydi yoki `["To‘g‘ri","Noto‘g‘ri"]`; `c` 0 = to'g'ri, 1 = noto'g'ri. Taxminan teng aralash.
- `e` — qisqa izoh (≤190 belgi), qaysi modda/qism va nega yaqin variant noto'g'ri.
- `s` — manba: aniq qonun/kodeks nomi va modda (masalan «Ma’muriy tartib-taomillar to‘g‘risida»gi Qonun 4-m.). Ma'ruza/darslik manba bo'lmaydi; normasi yo'q tarix/nazariya savolida `s` bo'sh bo'lishi mumkin.
- `l` — qiyinlik 1/2/3 (20% / 50% / 30%).
- O'zbek lotin yozuvi: o‘, g‘ (‘) va tutuq ’. Kirill harfi yo'q.

## Sifat (majburiy, `quiz/QOIDALAR.md` ni o'qing)
- Faqat **amaldagi** qonun matni (lex.uz). Modda raqamini lex.uz da tekshiring (WebFetch). 2024–2026 tahrirlar — izohda belgilang.
- Yagona to'g'ri javob; javob savol matnida ko'rinmasin; «hammasi to'g'ri» kabi variant yo'q.
- Savol turlari: qisqa vaziyat ~40%, raqam/muddat ~25%, «qaysi biri EMAS» ~20%, «qaysi moddada» ~15%.
- Bir fanda takroriy savol yo'q (mavjud 30 ta bilan ham).

## Tekshiruv va chegaralar
- Har fanni tugatgach: `node quiz/build.mjs <fan>` (apps/api papkasidan, PATH="$HOME/.local/node/bin:$PATH") — xato bo'lsa tuzating; ogohlantirishlarni kamaytiring.
- **Faqat o'z fanlaringiz papkasi** (`quiz/<fan>/`) va `src/<fan>_data.mjs` o'zgaradi. Boshqa faylga tegmang, commit qilmang, git buyrug'i ishlatmang.
- Yakunda hisobot: har fan — qo'shilgan mavzular nomlari, savollar soni, manbasiz savollar soni, ishonchingiz past savollar ro'yxati (ID va sabab).
