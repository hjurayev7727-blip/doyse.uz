# A+ Huquq — Ads lid voronkasi (10.10.2026, 16-poll)

Maqsad: bitta tizimda **jalb → isitish → sotuv**. Reklama Premium'ni to'g'ridan sotmaydi — odamni bepul diagnostikaga olib keladi, 10 kunlik bot ketma-ketligi uni Premium (49k) va Dars guruhiga (149k/299k) olib boradi.

Asos (10.10, Supabase): ads1/ads1t — 336 /start, 1 to'lov; hamkor post (milliysert) — 320 /start, 302 000 so'm; daromadning ~70% Dars guruhlari; to'lov ro'yxatdan **1–10 kun** keyin keladi. Demak muammo jalbda emas, **isitish yo'qligida**: hozir 4–5-kundan keyin lidga hech kim yozmaydi.

## 1. Voronka sxemasi

```
Telegram Ads (ads2,3,5,7)  ┐
Hamkor kanal (h_<kanal>)  ┼─► startapp=src_… ─► Mini App: DIAGNOSTIKA (12 savol, 7 daq)
Eski baza (ads1/ads1t)    ┘                          │
                                                     ▼
                                   Natija + shaxsiy reja + 3 kun Premium (avtomatik)
                                                     │
                 10 kunlik bot isitish (kuniga ≤1 xabar, 08–22, to'laganlar chiqadi)
   1-kun reja → 2-kun isbot → 4-kun Premium −20% 48 soat → 6-kun Dars guruhi + 7 kun kafolat
   → 8-kun haqiqiy bo'sh o'rinlar → 10-kun «nima xalaqit beryapti?» → issiq lid /admin/lidlar
```

Mavjud eslatmalar bilan birga ishlaydi: diagnostika eslatmasi (+24 soat), sinov tugashi (−30% 24 soat), limit (−20%), to'lov eslatmalari (1 soat/24 soat). Isitish ular bilan **20 soat oraliq** saqlaydi va bitta chegirma slotini buzmaydi.

## 2. Telegram Ads — sozlash (egasi kabinetda yoqadi)

**Budjet: 50 TON/hafta** → 1-hafta: 4 matn × ~8 TON (A/B, 3 kun) = 32 TON; 4-kundan yutgan 1–2 matnga qolgan ~18 TON.
**Nishon:** kanallar bo'yicha — huquq/abituriyent/ta'lim kanallari (KANALLAR.md 1–2-bo'lim + TGStat «Law», «Education»), til — o'zbek. Raqobatchi ustoz kanallariga ham qo'yish mumkin (Ads ruxsat beradi).
**CPM:** 0,3–0,6 TON dan boshlang; 3 kunda /start bo'lmasa — CPM emas, matnni almashtiring.

Format: **faqat matn** (10.10 qarori: rasmsiz), emoji va tire yo'q, ≤160 belgi. Havola alohida maydonda: `t.me/aplushuquq_bot?startapp=src_<kod>`. Tugma: «Botni ochish».

| Kod | Ilgak | Matn | Belgi |
|---|---|---|---|
| `ads2` | ball | Sertifikatda huquqdan qancha ball olasiz? Imtihondan oldin bilib oling: 7 daqiqalik bepul test natijani 75 ballik shkalada aytadi. | 130 |
| `ads3` | raqam | A+ dagi 328 ta sinov imtihonidan atigi 11 tasida 45+ ball chiqdi. Siz shu 11 taning qatoridamisiz? Bepul tekshiring, 7 daqiqa. | 126 |
| `ads5` | reja | Imtihon 23-dekabrda. Har kuni nimani o'qishni bilmasangiz, kunlar bekorga ketadi. 12 ta savol yeching, A+ sizga kunlik reja tuzadi. | 131 |
| `ads7` | guruh | MAGIC guruhida 23 ta joy qoldi. Har kuni yangi dars, 21:00 da jonli quiz, vazifalaringizni ustoz nazorat qiladi. Oyiga 149 000 so'm. | 132 |

A/B tartibi: 1–3-kun ads2, ads3, ads5 (har biri ~10 TON) va ads7 (~5 TON, Dars); 4-kundan budjet /start narxi eng arzon 2 tasiga. ads7 dagi joy soni kamaysa, matnni yangilang (`dars_free_seats`).

Barcha havolalar **diagnostikani** ochadi (kod: `startAppPath`, `src_ads*` / `src_h_*` → `/api/diag`). Diagnostika tugagach sinov Premium avtomatik yoqiladi.

## 3. Hamkor kanallar (egasi kelishadi)

Kod: `src_h_<kanal>` — masalan `src_h_milliysert2`, `src_h_yurisprudensiya`. Matn (rasmsiz, Sulton nomidan):

> Huquqdan milliy sertifikat topshirmoqchimisiz?
>
> Imtihonda 45 ta savol bo'ladi: 35 ta test va 10 ta yozma. Kitobni yaxshi bilganlar ham ko'pincha yozma qismda ball yo'qotadi, chunki savol moddani boshqacha so'raydi.
>
> Shu formatda A+ da bepul diagnostika tayyorladim: 12 ta savol, 7 daqiqa. Oxirida qaysi mavzuda ball yo'qotayotganingizni ko'rasiz va imtihongacha kunlik reja olasiz.
>
> Bizda 328 ta sinov imtihoni topshirildi, 45 balldan oshgani 11 ta. O'zingizni dekabrgacha emas, bugun tekshirib ko'ring.
>
> {havola}
Navbat: 1) milliysert — takror (isbotlangan: 320 start, 302 000 so'm); 2) @Yurisprudensiya_ikkinchi (~17 800 ko'rish); 3) @Yuridik_talim (~5 400). Har postdan keyin xarajatni `/admin/manbalar` ga kiriting.

## 4. 10 kunlik isitish (avtomatik, `src/lib/ads-nurture-text.ts`)

| Kun | Bosqich | Mazmun | Tugma |
|---|---|---|---|
| 1 | reja | Diagnostika qilmagan — diagnostikaga; qilgan — «bugungi 20 daqiqa» Aqlli mashq | Diagnostika / Mashq |
| 2 | isbot | Haqiqiy raqam: «N ta sinov imtihonidan faqat M tasida 45+» (bazadan jonli) | Sinov imtihoni |
| 4 | premium48 | Shaxsiy **ADS20: −20%, 48 soat**, 7 kun kafolat, Payme. Sinovdagi yoki boshqa chegirmasi borga — yuborilmaydi | Premium −20% |
| 6 | dars | Dars guruhi: 06:00 dars, vazifa, 21:00 jonli quiz, ustoz nazorati, 7 kun kafolat | Guruhlar |
| 8 | joy | **Haqiqiy** bo'sh o'rinlar (`dars_free_seats`), 149 000/oy yoki 299 000 imtihongacha. Joy yo'q bo'lsa — yuborilmaydi | Guruhga yozilish |
| 10 | savol | «Nima xalaqit beryapti?» → Yordam → AI xulosa + harorat → **siz tasdiqlab javob berasiz** (/admin/lidlar) | Javob yozish |

Qoidalar: 08–22; kuniga 1 xabar; 2 kundan ortiq kechikkan bosqich tashlab ketiladi; to'lagan yoki Dars a'zosi — ketma-ketlikdan chiqadi.
Eski baza: ads1/ads1t kogortasi (hozir **187 kishi**, to'lamagan, bot yoqiq) uchun 0-kun = **11.10** — 12.10 dan xabar oladi.

## 5. Shoshirish va kafolat — faqat haqiqiy

- Premium: ADS20, 48 soat (bazada muddat bilan, tugashiga 3 soat qolganda mavjud eslatma ishlaydi).
- Dars: guruhdagi **haqiqiy bo'sh o'rinlar** (MAGIC 23, SUPER 9, LEADER 25 — 10.10).
  ⚠️ «8-noyabrda narx 149→299 oshadi» — **noto'g'ri**: 149 000 = 1 oy, 299 000 = imtihongacha (ikkita tarif). Bu shoshirish sifatida ishlatilmaydi.
- **7 kunlik kafolat:** `/shartlar` yangilandi — birinchi to'lovdan 7 kun ichida bot orqali so'rov → to'liq qaytarish (bir marta). Deploydan oldin shu matnni tasdiqlang.

## 6. Ijtimoiy isbot (faqat haqiqiy)

758 talaba · 3 709 savol (manbasi bilan) · 328 sinov imtihoni · Payme rasmiy hamkori · Ustoz Sulton Juraev.
«Diagnostika 38 → sinov 61 ball» kabi talaba natijalari **hozir yo'q**: 76 kishi 2+ sinov topshirgan, o'rtacha o'sish ≈ 0. Natija hikoyalari uchun Dars guruhlaridan ruxsat bilan 2–3 ta haqiqiy misol yig'ish kerak — to'qib chiqarilmaydi.

## 7. Hisobot va to'xtatish qoidasi

- `/admin/manbalar`: xarajat kiritish formasi + «Xarajat» va «1 to'lov narxi» ustunlari (99 000 dan qimmat yoki to'lov yo'q — qizil).
- Kunlik 20:00 bot hisobotiga qator: «📣 Ads + hamkor (7 kun): start → ro'yxat → to'lov · 1 to'lov narxi».
- Qoida: matn 3 kunda ≥ 30 start bermasa — almashtiriladi; manba 14 kunda 1 to'lov 99 000 dan qimmat — to'xtatiladi (to'lov 10 kungacha kelgani uchun 14 kun kutiladi).

## 8. KPI (2 hafta)

| Ko'rsatkich | Hozir | Maqsad |
|---|---|---|
| Ads+hamkor /start / hafta | 0 | 400 |
| /start → diagnostika tugatgan | ~23% | 50% |
| Lid → to'lov (14 kun) | 0,3% | 3% |
| 1 to'lov narxi | — | ≤ 99 000 |
| Eski baza (187) → to'lov | 0 | 8–10 |

## 9. Ishga tushirish tartibi

1. Siz: `/shartlar` 7 kunlik kafolat matnini va isitish matnlarini tasdiqlaysiz.
2. Claude: migratsiya 102 + kod deploy (tasdiqdan keyin).
3. Siz: Telegram Ads kabinetida 4 ta e'lon (matn + rasm + havola), 50 TON; hamkor kanal bilan kelishuv.
4. 12.10 dan: eski baza isitishi o'zi boshlanadi; har kuni 20:00 hisobot.
5. Dushanba 13.10 va 20.10: A/B natija → budjet yutgan matnga.
