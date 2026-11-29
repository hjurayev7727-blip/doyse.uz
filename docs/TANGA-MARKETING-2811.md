# Tanga — marketing va raqobat asosi (egasi 20-poll, 28.11.2026)

Maqsad (egasi): «Tangaga hamma narsa qilish mumkin. Marketing shu tanga orqali bo'lsin: sotib olingan narsa boshqalarga ko'rinib, ajralib tursin, raqobat va marketing bo'lsin.»

Hozirgi asos (kodda): `v33.mjs` SHOP (7 buyum: guvohnoma foni 150, maslahat 200, 50/50 300, shlyapa 350, muzlatish 400, oltin ramka 1500, «Tungi sud» 2500), `y9.mjs` sovg'alar do'koni, mavsum poygasi, tanga sovg'asi (10%), `COIN_PACKS` Payme paketlari.

## Qarorlar

| # | Mavzu | Qaror |
|---|---|---|
| 1 | Premium | Tangaga ham olinadi |
| 2 | Yana tangaga | AI so'rovlari (limitdan keyin), Generator va o'z darsi, qo'shimcha urinishlar, A+ sertifikat imtihoni |
| 3 | Muvozanat | Bepulga sekin, pulga tez (faol talaba ~1 500/oy; qimmat bezak — 2–3 oy mehnat) |
| 4 | Paketlar | Bonusli paketlar (5 000 ga +10%, 12 000 ga +20%) **va** kichik kirish paketi 300 = 4 900 so'm |
| 5 | Ko'rinish | Reyting/liga, chat xabarlari, duel ekrani, profil va storylar — hammasida |
| 6 | Yangi bezaklar | Avatar ramkalari (jonli ham), rangli ism + unvon, Doysecha kiyimlari, guvohnoma va ilova mavzulari |
| 7 | Kamyoblik | 4 daraja: Oddiy · Noyob · Epik · Afsonaviy (afsonaviy — cheklangan soni) |
| 8 | Olish yo'li | Ko'pi tangaga; ba'zilari faqat yutuqqa (sotilmaydi — obro' belgisi) |
| 9 | Reytinglar | Eng boy talabalar, Kolleksionerlar, OTM/guruh jamoaviy, haftalik XP (qoladi) |
| 10, 13 | Duel stavkasi | **Chegarasiz, hamma tanga (sotib olingani ham)** — egasi xavfni o'z zimmasiga oldi (pastga qarang) |
| 11 | Mavsum poygasi | Topilgan + sarflangan + ishlatilgan — hammasi hisoblanadi |
| 12 | E'lon | Noyob va yuqori bezak — ilova ichida story + Telegram kanalda haftalik post |
| 14 | Referal | Ro'yxat bonusi (3 kun faol: taklif qilgan +200, yangi +100) **va** taklif qilingan xarididan 10% |
| 15 | Ulashish bonuslari | Natija story'si (kuniga 1), bezak ko'rgazmasi, guruhga duel chaqirig'i, @huquq_jurayev obunasi |
| 16 | Aksiyalar | Bayram to'plamlari (8-dekabr, Yangi yil, Navro'z), kunlik chegirma, birinchi xarid +50%, imtihon mavsumi |
| 17 | Premium narxi | 1 oy = **3 000 tanga** |
| 18 | Bozor | **To'liq bozor**: bezaklarni o'zaro tangaga sotish, platforma 10% |
| 19 | Ustoz | Faqat mukofot beradi (oylik chegara bilan), poygada qatnashmaydi |
| 20 | Tartib | **Bitta katta reliz** |

## Xavf (13-poll, egasi qarori bilan qabul qilingan)
Pulga sotiladigan va o'tkaziladigan tangani chegarasiz tikish qimorga yaqin: O'zbekiston qonunchiligi, Telegram Mini App va Payme qoidalari bo'yicha hisob yopilishi mumkin. Bozor (18) va stavka birga — tangani pulga aylantirish yo'li (firibgarlik, «tanga sotuvchilar») ochiladi. Qurishda kamida: shubhali o'tkazmalar jurnali, admin.doyse.uz da bloklash, yosh/oferta matni — egasi bilan alohida kelishiladi.

## Holat
Kod yozildi (pastdagi jadval), prodda emas. Mini App dizayni (`namuna-2811`) va xavfsizlik tuzatishlari (`xavfsizlik-2811`) alohida branchlarda, prodda emas.

## Bajarildi (28.11, branch `tanga-2811`, prodda EMAS)

| Qaror | Commit | Nima |
|---|---|---|
| Himoya (egasi: «hammasi serverda baholansin») | 36420ce | `act.add` tanga bermaydi (XP/seriya qoladi); Blits serverda baholanadi |
| 5–8 bezaklar | a937986, 641760a | 4 daraja, cheklangan afsonaviylar, yutuq bezaklari; liga/chat/duel/profilda ko'rinadi; «Afsonalar» |
| 1, 4, 16 | aefd283 | Premium 3 000 tanga; paketlar 300/1 000/5 500/14 400; 1-xarid +50% |
| 2 | 7baef3f | limitdan keyin tanga bilan yana bir marta (AI 30, mavzu testi 60, Blits/Diagnostika 60) |
| 9, 11 | ee1682e | poyga = topilgan + sarflangan; Boylar, Kolleksionerlar |
| 14, 15, 16 | b21cdf0 | referal +200/+100 va xariddan 10%; story +10 (kuniga 1); kanal +50; duel havolasi +20; kunlik −30%, bayram to'plamlari, imtihon mavsumi |
| 12 | e6c8b01 | kanalga haftalik «Haftaning afsonalari» |
| 10, 13 | 24527ae, 8956eb0 | chegarasiz duel stavkasi (garov, g'olib 2× −10%), jurnal, bloklash |
| 18, 19 | 4f633e2, 8956eb0, 733c06b | bozor (sotuvchiga 90%), ustoz mukofoti (backend), admin: jurnal va blok |

Ochiq: saytdagi (kompyuter) o'yinlar hozir tanga bermaydi — ular ham serverda baholanishi kerak; ustoz mukofoti uchun ustoz panelida tugma; A+ rasmiy sinovi hozir bepul va cheklovsiz — tangaga ochadigan narsa yo'q.

## 28.11 kechqurun — tanga qoidasi o'zgardi (egasi 4-poll)
- Tanga 28.11 dan hisoblanadi: har kun akkaunt bo'yicha ⌊to'g'ri javob / 10⌋, kuniga ≤ 30 (`apps/api/src/hamyon.mjs` COIN_RULE). XP/unvon o'zgarmadi.
- Eski qoldiq, bonus va sarflar nolga tushirildi (`scripts/tanga-qayta-2811.sql`); bezaklar egasida qoldi.
- Do'kon narxlari ÷10, tanga paketlari ÷10 (so'm o'zgarmadi), AI o'yin 30 tanga, stavkalar 5–500. Bonuslar (kirish, seriya, duel) o'zgarmadi.

## 29.11 — coin sekinlashtirildi (egasi 12-poll, DOY-0037, branch `coin-2911`)

Sabab: bir kunda 600 dan ortiq bepul coin yig'ish mumkin edi, Premium esa 300 coin turardi.

| # | Qaror |
|---|---|
| 1–2 | Umrbod topilgani 1000 dan keyin har mukofotning yarmi, 2000 (sof) dan keyin choragi |
| 3 | Kuniga ko'pi bilan 100 bepul coin: mashq ≤ 30 + bonuslar ≤ 70 (`hamyon.mjs` EARN) |
| 4–5 | Premium 1500 coin; do'konning qolgan narxlari, jokerlar, qo'shimcha urinish, AI o'yin — ×2 |
| 6 | A+ coini ham shu kunlik tavanga kiradi |
| 7 | Duel havolasi 10 coin, kuniga 5 kishi; do'st taklifi 100 coin, oyiga 10 do'st |
| 8 | Kunlik topshiriq va serial bonusi — akkauntga kuniga bir marta (fan boshiga emas) |
| 9–10 | Poyga va Mavsum yo'li — faqat topilgan coin (sarf, o'tkazma, qaytarish sanalmaydi) |
| 11 | Mavjud balans va xaridlar tegilmaydi; bazaga qo'lda yozish yo'q |
| 12 | Branchda turadi, egasi tasdig'idan keyin prod |

Hamyon: `coin = netOf(cok − o0 + lb + eb) − lb + b − s`. `eb` — bonusdan topilgani, `lb` — eski qoidadagi `b`,
`b` — xarid, o'tkazma, qaytarish. Tavandan oshgan bonus navbatga (`q`) o'tadi va keyingi kunlarda tavan ichida
beriladi (egasi 29.11): yangi mukofot kelganda yoki ilova ochilganda.
