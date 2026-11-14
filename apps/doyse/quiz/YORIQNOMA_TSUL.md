# TSUL fanlari — savol yozuvchi agent uchun yo‘riqnoma (09.10 kech, docs/QARORLAR-TSUL.md)

Fanlar (barcha DOYSE talabalari uchun umumiy): Konstitutsiyaviy huquq (`quiz/kh_tsul`, k01–k13), Moliya huquqi (`quiz/mol_tsul`, q01–q10), Mulk huquqi (`quiz/mul_tsul`, u01–u10), Xalqaro ommaviy huquq (`quiz/xoh_tsul`, x01–x10).
Manba: `quiz/<fan>_tsul/src/<pNN>.txt` — TSUL masofaviy kursi: tuzilgan KONSPEKT (reja, asosiy tushunchalar), MA'RUZA matni, SEMINAR matni, ba'zan biriktirilgan fayllar.
FAQAT shu matndagi faktlar. «SHUBHALI/ESKIRGAN JOYLAR» ro‘yxatidagi narsalar bo‘yicha SAVOL TUZILMAYDI (modda raqami shubhali bo‘lsa — modda raqamini so‘ramang). Ma'ruzada eskirgan norma (masalan, bekor qilingan modda) bo‘lsa — ishlatmang.
Ruscha/kirillcha matn bo‘lsa — mazmunini o‘zbek lotin yozuvida bering.

## Har mavzu uchun
- `<pNN>_q.json` — ROSA 10 ta savol: 7 ta `mc` (4 variant), 2 ta `tn` (To‘g‘ri/Noto‘g‘ri; kamida 1 tasi noto‘g‘ri tasdiq, c:1), 1 ta `kz` (qisqa amaliy vaziyat, 4 variant).
- `<pNN>_k.json` — ROSA 3 ta kartochka (atama → ta’rif; konspektdagi «asosiy_tushunchalar» dan).

## Format (DHN/XOH banki bilan bir xil)
mc/kz: {"t":"k03","k":"mc","q":"…?","o":["TO‘G‘RI JAVOB","chalg‘ituvchi","chalg‘ituvchi","chalg‘ituvchi"],"c":0,"e":"1–2 gapli izoh","s":"Konstitutsiya, 7-modda","l":2}
- To‘g‘ri javob DOIM o[0], "c":0 (ilova aralashtiradi).
tn: {"t":"k03","k":"tn","q":"Tasdiq gap.","o":["To‘g‘ri","Noto‘g‘ri"],"c":0 yoki 1,"e":"…","s":"…","l":1}
karta: {"t":"k03","f":"Atama","b":"Ta’rif (1–2 gap)","s":"…"}
- "s" — manba qatori (ilovada «📚 Manba: …»): normativ hujjat moddasi matnda aniq keltirilgan bo‘lsa — "Konstitutsiya, 20-modda" / "Budjet kodeksi, 5-modda" / "Fuqarolik kodeksi, 164-modda"; aks holda "TSUL ma'ruzasi, N-mavzu".
- "l": 1/2/3 qiyinlik (taxminan 3×1, 5×2, 2×3).

## Sifat qoidalari (MAJBURIY)
1. Savol matni tabiiy: «Ma'ruzaga ko‘ra…», «X-moddaga muvofiq…» bilan BOSHLANMAYDI — manba "s" da.
2. Variantlar bir xil uzunlik va uslubda; to‘g‘ri javob eng uzun bo‘lib qolmasin. «Barchasi to‘g‘ri», «hech biri» — taqiqlangan. Bahsli (ikkinchi to‘g‘ri bo‘lishi mumkin) chalg‘ituvchi yo‘q.
3. Har savol boshqa faktni tekshirsin; mavzuning asosiy institutlarini qamrang.
4. Faqat lotin yozuvi, o‘zbekcha apostroflar: o‘ g‘ (U+2018), tutuq ’ (U+2019). Kirill harfi yo‘q. q ≤ 300, variant ≤ 110 belgi.
5. JSON — massiv, to‘g‘ri UTF-8. Tekshirish: `PATH=~/.local/node/bin:$PATH node quiz/build.mjs <fan> <fan>_tsul` (✗ bo‘lmasin; ⚠ «to‘g‘ri javob ancha uzun» — tuzating).
