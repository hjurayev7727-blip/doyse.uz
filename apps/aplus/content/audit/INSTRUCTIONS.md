# Savollar sifati auditi (A+ Huquq) — tekshiruvchi uchun yo'riqnoma

Platforma: O'zbekistonda huquqdan **milliy sertifikat** imtihoniga tayyorlov. Savollar kanallarda, musobaqalarda va sinov variantlarida ko'rinadi — bitta xato savol obro'ga zarar. Vazifa: har bir savolni **amaldagi qonun matni (lex.uz)** bo'yicha tekshirish va kerak bo'lsa **tuzatish**.

## Kirish
`content/audit/batchN.json` → `{ questions: [...] }` (batch0 da yana `polls` — kanal uchun Telegram quiz postlari: `text` = savol, `poll.options`, `poll.correct` (0-indeks), `poll.explanation`).

Savol maydonlari: `id, type, doc (qonun nomi), stem, context, payload, answer, explanation, source_note`.

Turlar va payload/answer formati (O'ZGARTIRMANG, faqat qiymatlarni tuzating):
- `single`: payload `{options: [4 ta], statements?: [...]}`, answer `{index: 0..3}`
- `multi`: payload `{options: [6 ta]}`, answer `{indexes: [...]}`
- `fill_blank`: payload `{options: [...]}`, answer `{index}` — stem'da `___`
- `matching`: payload `{left: [...], right: [...]}`, answer `{map: [chap i → o'ng indeks]}`
- `ordering`: payload `{items: [...]}`, answer `{order: [...]}`
- `case`: payload `{options}` yoki boshqa — mavjud tuzilmani saqlang
- `open`: payload `{kind: "number"|"text"|"article"}`, answer `{show, accepted: [...]}`

## Nimani tekshirish
1. **Huquqiy to'g'rilik** — to'g'ri javob amaldagi tahrirga mosmi (2023 Konstitutsiya, yangi Mehnat kodeksi 2023, JK/JPK/MJtK, Saylov kodeksi va h.k. so'nggi o'zgarishlari). Modda raqami, muddat, yosh, foiz, organ nomi.
2. **Yagona to'g'ri javob** — boshqa variant ham to'g'ri bo'lib qolmasin; "qaysilari TO'G'RI" turida kombinatsiya aniq bo'lsin.
3. **Aniqlik** — savol nimani so'rayotgani tushunarli (qaysi hujjat/organ/markaz ekani aniq; "Markaz direktori" emas, "Inson huquqlari bo'yicha Milliy markaz direktori"). Kontekstsiz "bu mumkinmi?" kabi savollar — kazus qo'shing yoki qayta yozing.
4. **Til va imlo** — lotin yozuvi; kirill harflari aralashmasin (masalan "o'rinbosarига"), takror so'zlar, imlo xatolari, o‘/g‘ belgilarini aralashtirmang (matndagi uslubga moslang).
5. **Izoh** — to'g'ri javob nega to'g'ri, modda raqami bilan; eskirgan modda bo'lsa yangilang. `source_note` bo'sh bo'lsa — "Hujjat nomi, N-modda" qo'shing.
6. **Variantlar** — takrorlanmasin, bir xil grammatik shaklda, to'g'ri javob doim eng uzuni bo'lib qolmasin.

## Manba
- Har bir shubhali faktni **lex.uz** dan tekshiring (WebSearch: `site:lex.uz <hujjat nomi> <modda>` yoki WebFetch `https://lex.uz/docs/<id>`). Lex.uz ochilmasa — boshqa rasmiy manba (gov.uz, norma.uz, president.uz) yoki ishonchli sharh; buni `evidence` da yozing.
- O'zingiz ishonchingiz komil bo'lmagan joyda **o'zgartirmang** — `verdict: "doubt"` bilan qoldiring.
- Hamma savolni lex.uz bilan solishtirish shart emas: avval barchasini o'qib chiqing, keyin faqat raqam/muddat/organ/modda kabi tekshiriladigan faktlarni va shubhalilarni manbadan tekshiring. Aniq to'g'ri va oddiy savollarga vaqt sarflamang.

## Chiqish
`content/audit/resultN.json` (N = batch raqami) — FAQAT muammo topilgan savollar:
```json
{
  "batch": N,
  "checked": <tekshirilgan savollar soni>,
  "items": [
    {
      "id": 1492,
      "verdict": "fix",                // fix | remove | doubt
      "severity": "high",             // high = javob/fakt xato; medium = noaniq / ikki javob; low = imlo, izoh
      "issue": "Qisqa: nima xato",
      "changes": { "stem": "...", "payload": {...}, "answer": {...}, "explanation": "...", "source_note": "..." },
      "evidence": "lex.uz/docs/... 25-modda: '...' (qisqa iqtibos)"
    }
  ],
  "polls": [ { "id": 17, "verdict": "fix", "issue": "...", "changes": { "text": "...", "poll": {"options": [...], "correct": 1, "explanation": "..."} }, "evidence": "..." } ]
}
```
- `changes` ichida faqat o'zgargan maydonlar; `payload`/`answer` berilsa — TO'LIQ obyekt (mavjud formatda).
- `remove` — savolni tuzatib bo'lmaydi (masalan, qonun bekor qilingan). `doubt` — tekshirib bo'lmadi, inson ko'rishi kerak (changes bo'sh bo'lishi mumkin).
- Variantlar sonini o'zgartirmang (single — 4 ta). Javob indeksi variantlar tartibiga mos bo'lsin.
- Bazaga yozmang, faqat JSON fayl. Oxirida qisqa hisobot: nechta tekshirildi, nechta fix/remove/doubt, eng jiddiy 3 tasi.
