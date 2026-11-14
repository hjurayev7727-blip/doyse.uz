# XOH savollari — yozuvchi agent uchun yo‘riqnoma (09.10, docs/QARORLAR-FANLAR-v2.md)

Fan: «Xalqaro ommaviy huquq» (XOH), 2-kurs yuridik talabalar, o‘zbek tili (lotin). Har mavzu uchun 2 fayl:
- `quiz/xoh/xNN_q.json` — ROSA 20 ta savol: 14 ta `mc` (4 variant), 4 ta `tn` (To‘g‘ri/Noto‘g‘ri), 2 ta `kz` (kazus — qisqa amaliy vaziyat, 4 variant).
- `quiz/xoh/xNN_k.json` — ROSA 7 ta kartochka (atama → ta’rif).

Manba: `quiz/xoh/src/xNN.txt` (tekshirilgan darslik bobi + o‘quv dasturi tavsifi). FAQAT shu matndagi faktlar. Darslikda keltirilgan xalqaro shartnoma/konvensiya moddalari (BMT Nizomi, Vena konvensiyalari va h.k.) — faqat darslik matnida aytilgan bo‘lsa yoki siz aniq bilsangiz va modda raqamiga 100% ishonchingiz bo‘lsa. Ishonch yo‘q — modda raqamini yozmang, darslikka havola qiling. Darslikda yo‘q fakt — savol tuzmang.

## Format (DHN banki bilan bir xil)
mc / kz: {"t":"x05","k":"mc","q":"…?","o":["TO‘G‘RI JAVOB","chalg‘ituvchi","chalg‘ituvchi","chalg‘ituvchi"],"c":0,"e":"1–2 gapli izoh: nega to‘g‘ri","s":"Darslik, 6-bob, 6.3","l":2}
- To‘g‘ri javob DOIM o["0"] da, "c":0 (server aralashtiradi).
tn: {"t":"x05","k":"tn","q":"Tasdiq gap.","o":["To‘g‘ri","Noto‘g‘ri"],"c":0 yoki 1,"e":"…","s":"…","l":1}  — 4 tadan kamida 2 tasi "c":1 (noto‘g‘ri tasdiq).
karta: {"t":"x05","f":"Atama","b":"Ta’rif (1–2 gap, darslikdan)","s":"Darslik, 6-bob, 6.1"}
- "s" — manba qatori (ilovada «📚 Manba: …» bo‘lib chiqadi): "Darslik, N-bob, N.M" yoki qonun/konvensiya bo‘lsa "1969-yilgi Vena konvensiyasi, 19-modda". Bob raqami — darslikdagi haqiqiy bob/paragraf raqami (xNN.txt ichidagi «N.M.» sarlavhalaridan).
- "l": qiyinlik 1 (oson) / 2 / 3 (qiyin). Taxminan 5×1, 10×2, 5×3.

## Sifat qoidalari (MAJBURIY)
1. Savol matni tabiiy: «Darslikka ko‘ra…», «X-moddaga muvofiq…» bilan BOSHLAMANG — manba "s" da turadi.
2. Variantlar bir xil uzunlik va uslubda; to‘g‘ri javob eng uzun bo‘lib qolmasin. «Barchasi to‘g‘ri», «hech biri» — taqiqlangan.
3. Chalg‘ituvchilar ishonarli, lekin aniq noto‘g‘ri (o‘sha mavzudagi boshqa tushunchalar).
4. Har savol boshqa faktni tekshirsin (takror yo‘q). Mavzuning dastur tavsifidagi barcha asosiy institutlarni qamrang.
5. Kazus: real vaziyat (davlatlar A va B, tashkilot va h.k.), javob — huquqiy baho.
6. Faqat lotin yozuvi, o‘zbekcha apostroflar: o‘ g‘ (U+2018) va tutuq belgisi ’. Kirill harfi yo‘q. q ≤ 300 belgi, variant ≤ 110 belgi.
7. JSON fayl — massiv, UTF-8, to‘g‘ri JSON (tekshiring: node -e "JSON.parse(require('fs').readFileSync(f))").
