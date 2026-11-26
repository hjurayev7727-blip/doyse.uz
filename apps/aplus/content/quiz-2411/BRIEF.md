# 24.11 — 21:00 jonli quiz banki: №36–52 (APL-0009, 4-poll 24.11)

Manba: Supabase `aplushuquq` (project_id `gjvuedxwmwhxehtddvdg`) — `questions` jadvali, `documents.number` bo'yicha,
`type='single'`, `status='published'`, 4 variantli. Bu savollar lex.uz bo'yicha tekshirilgan va kunlik testda ishlatiladi.
Vazifa — ularni jonli quiz (Telegram poll) formatiga moslash, yangi norma O'YLAB TOPMASLIK.

So'rov namunasi (faqat o'qish):
```sql
select q.id, q.difficulty, q.stem, q.payload, q.answer, q.explanation
from questions q join documents d on d.id=q.document_id
where d.number = 43 and q.type::text='single' and q.status::text='published' order by q.difficulty desc, q.id;
```
`payload.options` — variantlar, `payload.statements` — raqamli bayonlar (savol matniga qo'shiladi), `answer.index` — to'g'ri javob.

Har hujjatga **20 savol**: avval difficulty 3, yetmasa 2. Kazus va raqamli bayonlar ustun; «qaysi yil qabul qilingan» ko'pi bilan 1.

Moslash qoidalari:
- `question` ≤ 272 belgi (statements ichida). Uzun manba havolasini qisqa qiling: `(“… to‘g‘risida”gi Qonunning 4-moddasi)` → `(Prezident kafolatlari qonuni, 4-m.)`.
  Kazus shartini qisqartirish mumkin, lekin javobni aniqlaydigan raqam/shart/istisno qolishi SHART.
- Variantlar ≤ 95 belgi, eng uzun/eng qisqa ≤ 1,6; to'g'ri javob yagona eng uzun bo'lmasin; 4 variant har xil.
- Variantlar tartibini o'zgartirsangiz `correct` ni mos yangilang. To'g'ri javob o'rinlari 0/1/2/3 taxminan teng.
- `explanation` ≤ 190 belgi: modda raqami + asosiy norma (DB izohidan qisqartirib).
- Lotin o'zbek yozuvi, kirill harf yo'q; tutuq belgisi ‘ (bazadagidek).
- Ma'nosini o'zgartirmang; DB dagi to'g'ri javob — haqiqat. Shubhali savolni tashlang.

Chiqish: `content/quiz-2411/<raqam>.json` — massiv:
`[{"docs":[43],"question":"…","options":["…","…","…","…"],"correct":2,"explanation":"…","darslik":false,"src_id":123}]`
So'ng `node content/quiz-2411/check.mjs content/quiz-2411/<raqam>.json` — «XATO YO'Q» bo'lguncha tuzating.
Bankka QO'SHMANG va hech narsa yuklamang — egasi avval ko'rib chiqadi.
