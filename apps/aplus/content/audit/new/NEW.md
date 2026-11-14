# Yangi savollar yozish (kurs rejasi, 2026-10-06)

Kirish: hujjat raqami (documents.number), kerakli soni: T ta test, W ta yozma.
Standart: `content/audit/REWRITE.md` (uslub, manba qavsi OXIRIDA, javob savolda bo'lmasin, chalg'ituvchilar shu qonundan, kirill yo'q, o‘ g‘ U+2018) va `content/audit/INSTRUCTIONS.md` (formatlar).
Mavjud savollar ro'yxati: `content/audit/new/existing_<N>.json` — ULARNI TAKRORLAMANG (boshqa moddalar/faktlar, qonunni maksimal qamrang: har moddadan kamida bitta, keyin muhimlariga ikkinchisi).
Faktlar faqat lex.uz amaldagi matnidan (WebSearch `site:lex.uz ...` / WebFetch). Qonun matnini bir marta yuklab, hammasiga ishlating.

Testlar (type single/fill_blank/case/matching/ordering): turlar ~40/25/20/15, qiyinlik o'rta-qiyin (d2: 40%, d3: 60%).
Yozma (type open, payload {"kind":"text"}): qisqa aniq javob (organ, muddat, son, atama, 1–6 so'z); `answer.show` — namunaviy javob, `answer.accepted` — 5–15 ta qabul qilinadigan yozilish varianti (kichik harf, ‘ va ' bilan ikkala variant, qo'shimchali/qo'shimchasiz); stem oxirida "(Qisqa javob yozing.)" va manba qavsi.

Chiqish: `content/audit/new/new_<N>.json`:
{ "doc": N, "items": [ { "key": "N-001", "new": { "type", "stem", "context"?, "payload", "answer", "explanation", "source_note", "difficulty" }, "evidence": "lex.uz/docs/... N-modda: «iqtibos»" } ] }
explanation: modda iqtibosi + nega to'g'ri + har noto'g'ri variant nega xato (3–6 gap). source_note: "Hujjat nomi, N-modda · 01.10.2026 holatiga".
Bazaga va boshqa fayllarga tegmang.
