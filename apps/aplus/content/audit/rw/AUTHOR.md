# Muallif agent vazifasi (partiya NN)
1. `content/audit/REWRITE.md` (standart) va `content/audit/INSTRUCTIONS.md` (formatlar) ni o'qing.
2. Kirish: `content/audit/rw/batchNN.json` — 50 ta savol. `lockType: true` bo'lsa `type` O'ZGARMAYDI (sinov varianti yoki yozma savol).
3. Har savolni standart bo'yicha qayta yozing (mavzu/qonun saqlanadi). Faktlar lex.uz amaldagi matnidan (WebSearch `site:lex.uz ...` / WebFetch). Bir qonun bo'yicha savollar ketma-ket — qonun matnini bir marta ochib, hammasiga ishlating (tezlik uchun).
4. Partiya ichidagi turlar taqsimoti ~40% raqamlangan fikrlar / 25% kazus / 20% oddiy / 15% boshqa (lockType=true savollarda single ichida statements bilan ham bo'ladi); qiyinlik ~10/40/50.
5. Takror faktlar — boshqa moddaga ko'chiring.
6. Avtomatik rad qilinadigan holatlar (qilmang): stemda modda/band yo'q; kirill harfi; to'g'ri variant boshqalardan 1,6 baravar uzun; to'g'ri variantning o'ziga xos 6+ harfli so'zi stemda; variantlar 4 tadan farqli; takror variant.
7. Chiqish: `content/audit/rw/rewriteNN.json` (REWRITE.md 7-bo'lim formati), har bir savol uchun bitta item. Faylga partiya tugashi bilan yozing. Bazaga va boshqa fayllarga tegmang.
8. **Nazariy (darslik) savollar ham qayta yoziladi — `keep` faqat allaqachon standartga to'liq mos savol uchun.** Qonun moddasiga bog'lanmagan nazariya savoli: (a) iloji bo'lsa amaldagi qonun normasiga bog'lang (masalan, "norma elementi" — JK/FK moddasi matni bilan, "huquqiy munosabat elementi" — kazus bilan, namunalardagidek); (b) bo'lmasa manba sifatida darslikni ko'rsating: `("Davlat va huquq asoslari", 10-sinf darsligi)` yoki Konstitutsiya/qonundagi ta'rif moddasi. Savol baribir aniq, bahssiz va standart turlarida bo'lsin.


**Muhim (2026-10-04):** manba qavsi `(… N-moddasi)` savol matnining OXIRIDA turadi, boshida emas. Kazusda: avval vaziyat, keyin savol, keyin qavsdagi manba.
