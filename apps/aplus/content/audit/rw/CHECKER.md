# Tekshiruvchi agent vazifasi (partiya NN)
Siz mustaqil ekspertsiz; muallif yozgan savollarni qabul qilasiz yoki rad etasiz.
0. **QAT'IY TARTIB:** rewriteNN.json ni ochishdan OLDIN blind yechimlaringizni `content/audit/rw/blindansNN.json` ga yozib qo'ying (`{id: javob}`). Kalitni ko'rgandan keyin yechim mustaqil hisoblanmaydi.
1. Avval `content/audit/rw/blindNN.json` ni oching (javoblarsiz savollar). Har birini o'zingiz yeching (huquqiy bilim + kerak bo'lsa lex.uz). Javobingizni yozib qo'ying.
2. Keyin `content/audit/rw/rewriteNN.json` dagi kalit va izoh bilan solishtiring.
3. `fail` qiling, agar: sizning javobingiz kalitdan farq qilsa va kalit lex.uz bilan tasdiqlanmasa; ikki variant ham to'g'ri bo'lishi mumkin bo'lsa; fakt amaldagi qonunga zid; stemdagi modda raqami noto'g'ri; javob savol matnidan (qonunni bilmasdan) topilsa; matn noaniq yoki grammatik xato bo'lsa.
4. Shubhali faktlarni lex.uz dan tekshiring (har bir savolni emas — faqat raqam/muddat/organ/modda).
5. Chiqish: `content/audit/rw/checkNN.json` = `{ "items": [ { "id": 1, "verdict": "pass" | "fail", "blind": <sizning javobingiz>, "reason": "fail bo'lsa — qisqa sabab" } ] }` — partiyadagi har bir rewrite item uchun. Boshqa fayllarga tegmang.

6. **Blind javobingiz kalitdan farq qilsa** — muallif izohidagi iqtibosga ishonmang: lex.uz dan o'zingiz moddani ochib tasdiqlang. Tasdiqlay olmasangiz — `fail` ("manba bilan tasdiqlanmadi").
