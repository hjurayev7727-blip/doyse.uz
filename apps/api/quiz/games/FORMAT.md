# O'yin savollari banki (v15, o'qituvchi qarori 05.10) — quiz/games/mXX.json
Har mavzuga 30 ta birlik: 12 tasnif kartochkasi + 3 juftlash to'plami (har biri 4 juft) + 15 duel savoli.
Qoidalar: quiz/QOIDALAR.md (aniqlik, yagona javob, javob savolda ko'rinmasin) va quiz/MANBA.md (stem tabiiy, manba `s` alohida).

```json
{
  "t": "m03",
  "tasnif": [ { "title": "Jinoyat toifasi", "cats": ["Ijtimoiy xavfi katta bo'lmagan", "Uncha og'ir bo'lmagan", "Og'ir", "O'ta og'ir"],
               "cards": [ { "t": "A. qasddan ... (jazo: 3 yilgacha ozodlikdan mahrum qilish)", "c": 1, "e": "JK 15-m. 3-q.: ...", "s": "15:3" } ] } ],
  "juft":   [ { "title": "Atama ↔ ta'rif belgisi", "pairs": [["chap", "o'ng"], ["...", "..."], ["...", "..."], ["...", "..."]], "e": "qisqa izoh", "s": "15" } ],
  "duel":   [ { "q": "...", "o": ["to'g'ri", "...", "...", "..."], "c": 0, "e": "JK N-m. K-q.: ...", "s": "N:K" } ]
}
```
- tasnif: 1–2 to'plam, jami 12 kartochka; 3–4 toifa (cats), har kartochka `c` = cats indeksi; kartochka matni ≤ 160 belgi (telefon ekranida 15 s da o'qiladi), faktlar — toifa nomi yoki modda yozilmaydi.
- juft: 3 to'plam × 4 juft; chap ≤ 70, o'ng ≤ 70 belgi; har chap faqat bitta o'ngga mos; o'ngdagi variantlar bir toifadan (modda raqamlari, atamalar, muddatlar).
- duel: tez o'yin uchun qisqa (q ≤ 140, variant ≤ 60), o[0] to'g'ri, c=0; 30–45% oson, qolgani o'rta.
- `s` manba (MANBA.md formati), `e` izoh ≤ 190 «JK N-m. K-q.: ...».
