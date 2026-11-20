# Kirish qoidasi — doyse.uz (14.11.2026)

Egasining qarori (14.11, 3–5-poll):

1. **Mehmon hamma narsani ko'radi.** Fanlar, mavzular, kurslar, o'yinlar ro'yxati va tavsifi ochiq. Testni boshlash, o'yin o'ynash, video ko'rish, natija saqlash kabi **harakat** bosilganda kirish oynasi chiqadi. Hech qaysi sahifa bo'sh yoki yashirin emas.
2. **Premium/VIP qismi to'liq ko'rinadi**, burchagida «Premium» yoki «VIP» belgisi bor. Bosilsa — nima berishi va narxi yozilgan oyna, bitta «Sotib olish» tugmasi (mavjud to'lov oqimi).
3. **Tayyor bo'lmagan fan/kurs/o'yin** — «Tez kunda» karta va «Ochilganda xabar ber» tugmasi. «Kurslar tayyorlanmoqda» kabi bo'sh sahifa qolmaydi.

## Bitta yordamchi: `qoida.js`

Manba: `apps/web/dizayn/platforma-v6/qoida.js` (yig'ilmada oxirgi qatlam).

| Kim | Oddiy harakat | Premium elementi | VIP elementi |
|---|---|---|---|
| Mehmon | kirish oynasi | kirish oynasi | kirish oynasi |
| Bepul | bajariladi | tarif oynasi (Premium) | tarif oynasi (VIP) |
| Premium | bajariladi | bajariladi | tarif oynasi (VIP) |
| VIP | bajariladi | bajariladi | bajariladi |

- `qoida(u, t)` — sof qaror: `'kirish' | 'tarif' | 'ok'`. Test: `apps/api/test/qoida.unit.mjs`.
- `harakat(t, fn)` — kodda: `harakat('premium', () => …)`. Mehmon → `login(true)` (mavjud kirish oynasi); tarif yetmasa → `tarifM(t)`; aks holda `fn()`.
- `tarifM(t)` — mavjud `mdl()` oynasi; matn va narx `TR10()` dan (Narxlar sahifasi bilan bir manba). «Sotib olish»: Premium → `data-pmpr` (Payme, st10.js), VIP → `data-v7buy` (Payme yoki qo'lda, st7.js).
- HTML'da belgilash: `data-h` (oddiy harakat), `data-h="premium"`, `data-h="vip"`. Premium belgili kartalar (`.pl9`, «Premium» qulf-belgisi) va mashq tugmalari (`data-m1s`) avtomatik shu qoidadan o'tadi.
- Server: `web.fans` javobiga `vip` maydoni qo'shildi (`src/sayt.mjs`, `extPrem`) — saytga VIP holatini bilish uchun kerak edi. Sxema o'zgarmadi.

## Audit: sahifa → hozir (mehmon) → kerak / qilingan

Belgilar: ✅ qoidaga mos edi · 🔧 tuzatildi · 📭 kod to'g'ri, sinov bazasida ma'lumot yo'q · ⚠️ qasddan qoldirildi / keyingi ish.

### Asosiy sahifalar

| Sahifa (`#/…`) | Hozir (mehmon) | Kerak / qilingan |
|---|---|---|
| `#/` Bosh | Hero, raqamlar, bo'limlar, ochiq fanlar, o'yinlar; «Kirish» tugmasi | ✅ |
| `#/fanlar` | Hamma fanlar kurs bo'yicha; banki yo'q fan — «Tez kunda» + «Ochilganda xabar bering» | ✅ (bosilsa mehmonga kirish oynasi) |
| `#/doyse`, `#/darslar`, `#/dars` | Mavzular, doyselar ro'yxati ochiq | ✅ |
| `#/kashf`, `#/o/<id>` O'yinlar | Ro'yxat va o'yin ochiq; mehmonga 3 ta bepul o'yin, keyin kirish oynasi (oyin3core) | ✅ |
| `#/video`, `#/konspekt`, `#/kazus` | Ochiq | ✅ |
| `#/daraja` Daraja testi | Faqat `st:'open'` fanlar (banki bor fanlar) tugma bo'lib chiqardi; qolganlari umuman ko'rinmasdi | 🔧 Tayyor bo'lmagan fanlar ham chiqadi: «Tez kunda · ochilganda xabar bering» (`data-bell12`). 📭 Sinov bazasida faqat 2 fanning banki bor — shu sabab 2 ta fan «ochiq». |
| `#/akademiya`, `#/kurs`, `#/ekspert` Kurslar | Ro'yxat bo'lmasa: «Kurslar tayyorlanmoqda.» — bo'sh sahifa | 🔧 «Tez kunda» karta + «Fanlarga o'tamiz». 📭 Ro'yxat kv `ak_list` dan keladi (skript bilan yuklanadi) — sinov bazasida yo'q edi. Ro'yxat bor bo'lsa: tayyor kurs — «Kursni boshlash», tayyor emas — «Ochilganda xabar ber» (✅ allaqachon). |
| `#/akademiya/<kod>` Kurs | 1-modul bepul; qolgani VIP — «VIP bilan ochish» oynasi narx bilan | ✅ |
| `#/narx` Narxlar | Bepul / Premium / VIP, to'lov tugmalari | ✅ |
| `#/sertifikat` | Kartalar o'rnida «Bu bo'lim kirgandan keyin ishlaydi» yozuvi | 🔧 Mehmon kirgan, sertifikati yo'q foydalanuvchi kabi ko'radi: «Hali sertifikat yo'q» + «Kurslarga o'tamiz». Raqam bo'yicha tekshirish — ochiq (✅). |
| `#/sertifikat/<raqam>` | Ochiq tekshiruv | ✅ |
| `#/boshlash` So'rovnoma | «Avval kiring.» — bo'sh sahifa | 🔧 So'rovnoma ko'rinadi; oxirida saqlash — kirish oynasi |
| `#/s/<kod>` Sinfga havola | Ochiq; «Telegram bilan kirib qo'shilish» | ✅ |
| `#/sc/<id>` Sinf ko'rinishi | Faqat «Kirish» tugmasi — bo'sh sahifa | 🔧 Sarlavha, tavsif va «Sinfga qo'shilamiz» (kirish oynasi) |
| `#/ustozlar`, `#/u/<id>` | Ochiq | ✅ |
| `#/ustoz` Ustoz studiyasi | Namuna rejimi: hamma bo'lim ko'rinadi, harakatda kirish | ✅ |
| `#/talaba` Dosye stoli | Ko'rinadi; bitta kartada «natija jurnalga tushishi uchun kiring» + tugma | ✅ (harakat tugmasi) |
| `#/seminar`, `#/live`, `#/pult`, `#/sinf` | Seminar sahifasi ochiq; jonli xona — kod bilan | ✅ |
| `#/reyting` | Ochiq | ✅ |
| `#/profil` | «Kirish kerak» — profil shaxsiy | ⚠️ Qasddan: profil — foydalanuvchining o'z ma'lumoti; mehmonga ko'rsatadigan narsa yo'q. Yuqori panelda «Kirish» bor. |
| `#/admin`, `#/creator`, `#/yarat`, `#/my` | Faqat xodimlar uchun | ⚠️ Qoida doirasidan tashqari (xodim bo'limlari) |

### Mashq (mn1.js)

| Sahifa | Hozir | Kerak / qilingan |
|---|---|---|
| `#/mashq-aqlli`, `#/mashq-blits`, `#/mashq-diag` | Tavsif + «Bu bo'lim kirgandan keyin ishlaydi»; «Boshlaymiz» tugmasi mehmonga yashirin | 🔧 Mehmon ham «Boshlaymiz», «Xato kitobi», «Zaif mavzular» tugmalarini ko'radi; bosilsa — kirish oynasi (`data-m1s` → qoida.js). To'siq yozuvi yo'q. |
| `#/kartochka` (Kartochkalar) | Tavsif + to'siq yozuvi | 🔧 Tavsif + «Boshlaymiz» (kirish oynasi) |
| `#/imtihon` Fan imtihoni | Tavsif + to'siq yozuvi | 🔧 Tavsif + «Boshlaymiz» |

### Musobaqa va mukofot (mn3.js)

| Sahifa | Hozir | Kerak / qilingan |
|---|---|---|
| `#/duel`, `#/musobaqa`, `#/arena`, `#/nishonlar`, `#/taklif`, `#/dokon` | Tavsif + xususiyat kartalari (Premium belgili) + to'siq yozuvi; kartalar shu sahifaning o'ziga olib borardi (bosganda hech narsa bo'lmasdi) | 🔧 To'siq yozuvi o'rnida «Boshlaymiz»; kartalar bosilsa — kirish oynasi (`data-h`) |

### Bugun / Tergov (mn2.js), Talaba va Abituriyent bo'limlari (mn4.js)

| Sahifa | Hozir | Kerak / qilingan |
|---|---|---|
| `#/bugun`, `#/kunlik`, `#/detektiv`, `#/serial`, `#/lenta` | Xususiyatlar + to'siq yozuvi | 🔧 Xususiyatlar + «Boshlaymiz» |
| `#/vazifa`, `#/nazorat`, `#/soya`, `#/xabarlar`, `#/yordam`, `#/aplus-klub`, `#/savollar-bank` | Tavsif + to'siq yozuvi | 🔧 Tavsif + «Boshlaymiz» |

### A+ / Abituriyent

| Sahifa | Hozir | Kerak / qilingan |
|---|---|---|
| `#/abituriyent`, `#/aplus` | Hero + «Ichkarida» kartalari + to'siq yozuvi; kartalar o'z sahifasiga olib borardi | 🔧 Kartalar bosilsa — kirish oynasi; to'siq yozuvi o'rnida «Boshlaymiz» |
| `#/aplus/<bo'lim>` (mashq, takror, natija…) | «Avval kiring.» — bo'sh sahifa | 🔧 «Boshlaymiz» + 5 savolli test havolasi |
| `#/sim` (A+ variantlari bloki) | «A+ variantlari uchun kiring» | 🔧 Variant tavsifi + «Variantni boshlaymiz» |
| `#/aplus/dars` | «Dars bo'limi uchun Telegram bilan kiring» | 🔧 Tavsif + «Guruhga qo'shilamiz» |

### Premium/VIP belgilari

| Joy | Hozir | Kerak / qilingan |
|---|---|---|
| Premium belgili kartalar (`.pl9`, «🔑 Premium») — Abituriyent, Duel, Talaba va h.k. | Belgi bor; bosilsa Premiumsiz foydalanuvchi oddiy sahifaga o'tardi (to'lov tugmasi o'sha yerda) | 🔧 Bepul foydalanuvchi bosganda — tarif oynasi (nima beradi, narx, «Sotib olish»); mehmon — kirish oynasi |
| Ekspert kurslari (VIP) | «VIP bilan ochish» oynasi, narx bilan | ✅ |
| Ustoz chegarasi (2 sinf / 60 talaba) | VIP oynasi (`vip7`) | ✅ |

## Hisob

- Tekshirilgan: **66 ta route** (34 qator) + Premium/VIP belgilari.
- Tuzatilgan: **35 ta route** + Premium belgili kartalarning bosilishi (🔧).
- Faqat ma'lumot yo'qligidan bo'sh ko'ringan (kod emas): **2** — Daraja testi (sinov bazasida 2 fanning banki bor), Kurslar (kv `ak_list` yuklanmagan). Ikkalasida endi bo'sh sahifa o'rniga «Tez kunda» chiqadi.
- Qasddan qoldirilgan: Profil (shaxsiy), xodim bo'limlari.

## Keyin buzilmasligi uchun

- `apps/api/test/qoida.unit.mjs` (darvozada: `sh test/gate.sh`, CI: `GATE_UNIT=1`): qoida matritsasi; manbada «kirgandan keyin ishlaydi», «Kurslar tayyorlanmoqda.», «Avval kiring.» qaytmasligi; Sertifikat va Daraja holatlari.
- `apps/api/test/sayt.e2e.mjs`: `web.fans` — bepul (`prem=0, vip=0`), VIP (`prem=1, vip=1`), A+ Premium (`prem=1, vip=0`).
- Yangi pullik element qo'shilsa: `data-h="premium"` yoki `harakat('premium', fn)` — sahifada alohida `if(guest)` yozilmaydi.

## 20.11.2026 (egasi polli «Har bo'limdan 4 tasi ochiq») — 18.11 «mehmonga faqat Bosh» qoidasi yangilandi

Mehmon (sessiyasiz) endi **Bosh + 4 bo'limni** ko'radi; qolgan hamma manzil avvalgidek Bosh + kirish oynasi (kirgach eslab qolingan manzil ochiladi). Manba: `qoida.js` (`MEHMON_OCHIQ`), `build_site.py` (yuklovchi `ldr.*.js`).

| Bo'lim | Manzil | Mehmon nima qiladi | Kirish oynasi qayerda |
|---|---|---|---|
| Fanlar | `#/fanlar`, `#/fanlar/<fan>/<mavzu>` | jami 4 mavzuda mashq (brauzer xotirasi `dy_mm`) | 5-mavzuda mashq tugmasi |
| Sertifikat | `#/abituriyent`, `#/daraja` | 4 savolli daraja testi | natija oxirida «Telegram bilan kirish»; Premium/AI kartalarida (`data-h`) |
| Kurslar | `#/kurs`, `#/akademiya/…` | 1-modul (server qolganiga `lock` qaytaradi) | «VIP bilan ochish», baho, xabar tugmasi |
| Studiya | `#/ustoz` | ko'rish rejimi: tablar va javonlar ishlaydi | Yangi dars, AI tuzsin, Tezkor o'yin, Boshlash, kutubxona, telefonsiz vositalar |

- **Yuklash:** mehmon Boshi yengil `mehmon.*.js` (SEO/tezlik o'zgarmaydi). Mehmon bo'limga o'tganda sahifa bir marta qayta yuklanadi va yuklovchi manzilga qarab to'liq bundle'ni tanlaydi (to'g'ridan-to'g'ri havolada ham shunday).
- **Xavfsizlik:** mehmonga natija serverga yozilmaydi (`saveRes`/`resSave` sessiyasiz hech narsa yubormaydi); Premium/VIP kontent ochilmaydi; admin/ustoz amallari yo'q. Kuzatuv: doyse.uz da PostHog yo'q, shuning uchun mehmon harakatlari hech qayerda hisoblanmaydi.
- **18.11 bilan to'qnashuv:** `a647bfc` «mehmonga faqat Bosh» (qoida.js route + MEHMON_YOQ) bu yerda kengaytirildi, MEHMON_YOQ ro'yxati o'zgarmadi. 14.11 «mehmon hamma narsani ko'radi» qaytmadi — faqat shu 4 bo'lim. 19.11 «Studiya soxta namunasi olib tashlandi» (eb25d15) — endi soxta namuna emas, haqiqiy Studiya bo'sh holatda ko'rsatiladi.
