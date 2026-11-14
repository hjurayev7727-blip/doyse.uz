# JK tekshiruvi natijasi: i18n/fix/mXX.json

{ "mission": "m13", "items": [
  { "id": "m13a_1", "verdict": "ok" | "fixed" | "doubt",
    "basis": "JK 64-m. 1-q. «b»: «to'rt yil — uncha og'ir bo'lmagan jinoyat» (lex.uz, amaldagi tahrir)",
    "why": "qisqa izoh (o'zbekcha): nima noto'g'ri edi / nega to'g'ri",
    "uz": { "t": "...", "o": [...], "c": 1, "iz": "..." },     // faqat O'ZGARGAN maydonlar (fixed da)
    "ru": { ... }, "en": { ... }                                // o'sha maydonlarning tarjimasi (c yo'q)
  } ],
  "ev": [ { "id": "m03e1", "verdict": ..., "basis": ..., "why": ..., "uz": { "matn": "..." }, "ru": {...}, "en": {...} } ]
}

- ok — manba JK ga mos, o'zgarish yo'q.
- fixed — aniq xato (JK matni bilan isbotlanadi): tuzatilgan maydonlar uz + ru + en da. Javob kaliti (c) o'zgarsa, t/o/iz ham shunga mos bo'lsin.
  Savol turi qoidalari (GUIDE.md) saqlanadi: variantlar soni, err [[ ]] bo'laklar soni, raqamlar uz/ru/en da bir xil.
- doubt — JK matni bir ma'noli emas yoki pedagogik tanlov: hech narsa o'zgartirilmaydi, "why" da o'qituvchiga savol yoziladi.
