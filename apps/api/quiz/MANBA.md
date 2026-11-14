# Manba qatori — o‘qituvchi qarori (2026-10-04, QOIDALAR.md ni to‘ldiradi)

O‘qituvchi: «Hamma asos savolda bo‘lsin demadim. Savol pastida savol qayerdan olinganini yozib qo‘ysang bo‘ldi.»

## 1. Savol matni (stem) — tabiiy va qisqa
- Savol matnida **huquqiy asos yozilmaydi**: «JK 58-m. 2-q. «b» bandiga ko‘ra…», «(25-m. 2-q.)», «33-m. 2-q. bo‘yicha», qonun shartlarini sanab berish, «kazus sharti: … deb faraz qiling» kabi tushuntirishlar — olib tashlanadi.
- Faqat **faktlar** qoladi (kim, nima qildi, qachon, yoshi, summa) va savolning o‘zi. Javob yagona bo‘lishi uchun zarur fakt bo‘lsa — tabiiy ifodada qoladi («A. 20 yoshda»), qonun tilida emas.
- Savolni modda raqamisiz tushunib bo‘lmasa (masalan «Qaysi moddada…?» turidagi savol) — u o‘zgarmaydi.
- Javob savolda ko‘rinmasin (QOIDALAR §2) — o‘z kuchida.
- Variantlar, kalit, izoh (e/iz) — o‘zgartirilmaydi (faqat stem soddalashtiriladi va manba qo‘shiladi).

## 2. Manba (`s` maydoni)
- Format: `"58:2"` = JK 58-m. 2-q.; `"17"` = faqat modda; `"84¹:1"`; ikki manba `"25:3;58:2"` (ko‘pi bilan 2).
- Ko‘rinishi: «📚 Manba: JK 58-m. 2-q.» (ru «УК ст. 58 ч. 2», en «CC Art. 58(2)») — savol tagida avtomatik.
- Manba = javobni hal qiluvchi norma (amaldagi JK, `python3 i18n/jk/art.py N uz`).
- **Manba javobni ochmasin.** Agar manba to‘g‘ri variantni ajratib ko‘rsatsa (to‘g‘ri variantda yoki faqat unga mos keladigan modda/qism; «Qaysi moddada / nechanchi qismida?» savollari; variantlardagi modda raqamlari) — qismsiz modda yetarlimi tekshiring; u ham ochsa — `s: ""` (manba ko‘rsatilmaydi).
