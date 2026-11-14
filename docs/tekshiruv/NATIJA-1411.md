# 5 rol tekshiruvi — 14.11.2026 (kirish qoidasi birlashgandan keyin)

Muhit: lokal nusxa (`launch.json`: `doyse-uz-tekshiruv`), prod zaxirasi 14.11 22:24 + sinov foydalanuvchilari (`scripts/tekshiruv-tayyor.sh`). Kod: `main` (kirish qoidasi `6e4a54f` birlashgan).

Sahifalar (menyu manzillari): Bosh `#/`, Sertifikat `#/abituriyent`, Fanlar `#/talaba`, Daraja testi `#/daraja`, Kurslar `#/ekspert`, Studiya `#/ustoz`, Narx `#/narx`.

| Rol | Hamma sahifa ochiladi | «Bunday sahifa yo'q» | «Kirgandan keyin ishlaydi» to'sig'i | Premium elementni bosish |
|---|---|---|---|---|
| Mehmon | ✅ 7/7 | yo'q | yo'q | ✅ kirish oynasi (Telegram + Google) |
| Bepul | ✅ 7/7 | yo'q | yo'q | ⚠️ Premium belgili element topilmadi |
| Premium | ✅ 7/7 | yo'q | yo'q | — (ochiq) |
| VIP | ✅ 7/7 | yo'q | yo'q | — (ochiq) |
| Ustoz | ✅ 7/7 | yo'q | yo'q | — (Studiya to'liq) |

## Topilmalar

1. **Mehmon — qoida bajarildi.** Daraja testida barcha fanlar (bank bor — ochiq, qolgani «Tez kunda»), Fanlar katalogi rasmlar bilan, Kurslar to'liq, Sertifikat sahifasida to'siq o'rniga «Boshlaymiz» va «5 savolli testni sinab ko'ramiz». Premium karta («10 ta variant») bosilsa — kirish oynasi.
2. **Bepul foydalanuvchi — qoida 4 to'liq bajarilmagan.** Kirgandan keyin Sertifikat sahifasi boshqa ko'rinishga o'tadi (yo'l xaritasi, «Variantlar», «AI tushuntirish»), lekin Premium talab qiladigan qismlarda Premium belgisi va tarif oynasi yo'q. Fanlar va Kurslarda ham Premium belgilari topilmadi. Tuzatish kerak.
3. **Yangi foydalanuvchiga har sahifada «Bugun — 3 qadam» tanishtiruv oynasi chiqadi** (birinchi kirishda). Bir marta yopilsa — qaytmaydi (tekshirilmagan); kuzatish kerak.
4. **Avvalgi «mehmonga fanlar Tez kunda» — kod emas, edge kesh** (`/api?action=stats`, 1 soat). Admin fan ochganda kesh tozalanmaydi — alohida tuzatish.
5. **Ustoz rolidagi bo'sh Studiya — sinov ma'lumoti xatosi edi** (ustoz kartochkasi `ust_<tg>` yo'q edi). Haqiqiy shakl bilan Studiya to'liq ochiladi. Prod nusxasida `r='t'` li haqiqiy foydalanuvchi yo'q.

## Sinalmagan

- Telefon o'lchami (375 px) — faqat kompyuter.
- To'lov oqimining o'zi («Sotib olish» → Payme) — faqat oyna chiqishi.
- Telegram Mini App (`apps/telegram`) — alohida.
