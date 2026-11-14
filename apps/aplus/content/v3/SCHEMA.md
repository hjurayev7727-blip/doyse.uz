# A+ Huquq v3 — sinov variantlari savollari (agentlar uchun format)

Har bir fayl: `content/v3/<soha>/vNN.json` (NN = 01..10), mazmuni:

```json
{
  "domain": "d1",
  "variant": 1,
  "closed": [
    {
      "type": "single",                  // 1–32 uchun: har doim "single" (A–D, 4 variant)
      "difficulty": 2,                   // 1 = oson, 2 = o'rta, 3 = qiyin
      "stem": "Savol matni (kazus / hisob-kitob / 'qaysilari TO'G'RI?' ...)",
      "statements": ["1) ...", "2) ...", "3) ...", "4) ..."],   // ixtiyoriy: raqamlangan fikrlar
      "options": ["1, 3", "2, 4", "1, 3, 4", "1, 4"],            // aniq 4 ta
      "answer": {"index": 3},            // 0..3
      "explanation": "Nega to'g'ri + nega boshqalari xato + moddalar (2–4 gap, JAVOBLAR.pdf uslubida)",
      "source": "Saylov kodeksi, 96¹-modda · 01.09.2026 holatiga ko'ra",
      "document_number": 25,             // 52 ta ro'yxatdan; darslik bo'lsa null
      "topic": "Mandatlarni taqsimlash"
    },
    {
      "type": "multi",                   // FAQAT bitta savol (33/34/35-o'rin): 6 variant A–F, 2–3 to'g'ri javob
      "difficulty": 3,
      "stem": "Quyidagilardan qaysilari ...? (barcha to'g'ri javoblarni belgilang)",
      "options": ["...", "...", "...", "...", "...", "..."],
      "answer": {"indexes": [0, 3, 4]},
      "explanation": "...", "source": "...", "document_number": 1, "topic": "..."
    }
  ],
  "written": [
    {
      "document_number": 25,
      "topic": "...",
      "a": {"stem": "36a savol matni", "kind": "number", "accepted": ["15"], "show": "15 kun", "explanation": "...", "source": "..."},
      "b": {"stem": "36b savol matni", "kind": "text", "accepted": ["markaziy saylov komissiyasi", "msk"], "show": "Markaziy saylov komissiyasi", "explanation": "...", "source": "..."}
    }
  ]
}
```

`kind`: "number" (son: muddat, yosh, foiz, mandat, BHM karrasi), "article" (modda raqami), "text" (1–4 so'zli atama/organ nomi; accepted ichida kichik harfda sinonimlar, qisqartmalar).
