# 5 rol tekshiruvi — 14.11.2026 (kirish qoidasi birlashgandan keyin)

Muhit: lokal nusxa (`launch.json`: `doyse-uz-tekshiruv`), prod zaxirasi 14.11 22:24 + sinov foydalanuvchilari (`scripts/tekshiruv-tayyor.sh`). Kod: `main` (kirish qoidasi `6e4a54f` birlashgan).

Sahifalar (menyu manzillari): Bosh `#/`, Sertifikat `#/abituriyent`, Fanlar `#/talaba`, Daraja testi `#/daraja`, Kurslar `#/ekspert`, Studiya `#/ustoz`, Narx `#/narx`.

| Rol | Hamma sahifa ochiladi | «Bunday sahifa yo'q» | «Kirgandan keyin ishlaydi» to'sig'i | Premium elementni bosish |
|---|---|---|---|---|
| Mehmon | ✅ 7/7 | yo'q | yo'q | ✅ kirish oynasi (Telegram + Google) |
| Bepul | ✅ 7/7 | yo'q | yo'q | ✅ «2-variant · Premium» → tarif oynasi (narx, «Sotib olish») — tuzatishdan keyin |
| Premium | ✅ 7/7 | yo'q | yo'q | ✅ ikkala variant ochiq |
| VIP | ✅ 7/7 | yo'q | yo'q | ✅ ikkala variant ochiq |
| Ustoz | ✅ 7/7 | yo'q | yo'q | — (Studiya to'liq) |

## Topilmalar

1. **Mehmon — qoida bajarildi.** Daraja testida barcha fanlar (bank bor — ochiq, qolgani «Tez kunda»), Fanlar katalogi rasmlar bilan, Kurslar to'liq, Sertifikat sahifasida to'siq o'rniga «Boshlaymiz» va «5 savolli testni sinab ko'ramiz». Premium karta («10 ta variant») bosilsa — kirish oynasi.
2. **Bepul foydalanuvchi — tuzatildi (v233).** Avvalgi «belgi umuman yo'q» bahosi noto'g'ri edi: Premium variantlar qulf belgisi bilan bor edi, lekin uch xil uslubda va o'z oynasi bilan. Endi: qulflangan variantda «Premium» yozuvi; bosilganda — umumiy tarif oynasi (`qoida.js`: `[data-aplock]` ham shu qoidada); server «premium» desa — toast o'rniga shu oyna. Fanlar va Kurslarda bepulga yopiq element yo'q (kurslar alohida sotiladi — «Tez kunda»/narx kartasi bilan).
3. **Tanishtiruv oynasi** («Bugun — 3 qadam») — yangi foydalanuvchiga bir marta; oxirigacha o'tilgach qayta chiqmaydi (tekshirildi).
4. **Avvalgi «mehmonga fanlar Tez kunda» — kod emas, edge kesh** (`/api?action=stats`, 1 soat). Admin fan ochganda kesh tozalanmaydi — alohida tuzatish.
5. **Ustoz rolidagi bo'sh Studiya — sinov ma'lumoti xatosi edi** (ustoz kartochkasi `ust_<tg>` yo'q edi). Haqiqiy shakl bilan Studiya to'liq ochiladi. Prod nusxasida `r='t'` li haqiqiy foydalanuvchi yo'q.

## Sinalmagan

- Telefon o'lchami (375 px) — faqat kompyuter.
- To'lov oqimining o'zi («Sotib olish» → Payme) — faqat oyna chiqishi.
- Telegram Mini App (`apps/telegram`) — alohida.

## Sinov ma'lumoti haqida eslatma

Premium rolini A+ obunasi (`apr_`) bilan yaratish lokalda noto'g'ri natija beradi — soxta A+ serveri bu obunani bilmaydi. Premium sinov foydalanuvchisi DOYSE obunasi (`sub` jadvali) bilan yaratiladi (`scripts/tekshiruv-tayyor.sh`).
