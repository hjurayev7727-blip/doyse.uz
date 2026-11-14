# DOYSE v10 — joylashtirish (deploy): 1-bosqich (tuzatishlar) + 2-bosqich (Telegram) + 3-bosqich (shtab Mini App, 3 til) + 4-bosqich (freemium)

v9 papkasiga tegilmagan. Bazaga ikkita migratsiya kerak (yangi jadvallar, mavjud ma'lumotga tegmaydi): `migrate_v10.sql` (Telegram) va `migrate_v10b.sql` (premium, to'lovlar).

## Nima o'zgardi

**Server (`doyse-api` Worker)**
- Seminar natijasi, arxiv va liga endi serverda hisoblanadi (`src/results.mjs`). Shtab brauzeri yopilsa ham natija yo'qolmaydi.
- `ses.end` arxiv yozuvini o'zi yozadi. «Ligaga qo'shish» (`ses.liga`) serverda, bir marta, qo'lda tuzatish bilan.
- Yopilmay qolgan xona (6 soat harakatsiz) har soatda avtomatik yopiladi, arxivlanadi va ligaga qo'shiladi (`liga: "auto"`).
- `arch.orphans` / `arch.rescue` — xona yozuvi o'chib ketgan seminarni `log` jadvalidan tiklash.
- Davomatni qo'lda tuzatish (`arch.att`) — Excel jurnaliga tushadi.
- Ismlar (`src/names.mjs`): kirill -> lotin, bosh harf, tutuq belgilari (o‘ o' -> oʻ); o'xshash ism ogohlantirishi; shtabda birlashtirish / qayta nomlash (PIN saqlanadi). Eski yozilishdagi profillar PIN to'g'ri kiritilganda yangi kalitga o'zi ko'chadi.
- Guruhlar ro'yxati bazada (`groups` kaliti) — shtabdan qo'shiladi.
- Cron: har soat (yopilmay qolgan xonalar), 00:00 Toshkent (kunlik snapshot + hisobot), dushanba 09:00 (haftalik liga).

**Sayt (`site/`)**
- Shtab: Guruhlar bo'limida guruh qo'shish/olib tashlash va «👥 Talabalar ro'yxati» (belgilar, birlashtirish, nomini tuzatish). Arxivda davomat tugmalari va «Arxivga tushmagan seminarlar» bloki.
- Talaba: guruhlar serverdan olinadi; ism kiritilganda «bu sizmisiz?» so'raladi.
- Kesh versiyasi `v10` (telefonlar yangi kodni oladi).

**2-bosqich — Telegram (`src/tg.mjs`, `src/outbox.mjs`, `src/i18n.mjs`, `src/stok.mjs`)**
- Bot (3 tilda: o'zbek, rus, ingliz): til → telefon (faqat o'z raqami, kontakt tugmasi) → guruh → familiya-ism (kirill → lotin, o'xshash ism taklifi) → PIN (mavjud profil PIN bilan bo'lsa tekshiriladi; PIN xabari chatdan o'chiriladi). Bitta ism = bitta Telegram akkaunt.
- Menyu: «DOYSE ni ochish» (Mini App), «Natijam», «Sozlamalar» (4 xil xabarnomani yoqish/o'chirish), «Yordam»; /til, /sozlama.
- Talabaga: seminar boshlandi (Mini App tugmasi bilan), shaxsiy natija, yangi missiya ochildi, haftalik liga (dushanba 09:00).
- O'qituvchiga: seminar hisoboti (kim kelmadi bilan), kunlik holat + zaxira fayli (00:00), server xatosi (30 daqiqada ≤1), yopilmay qolgan xona. Buyruqlar: /holat, /zaxira.
- Guruh chati: bot chatga qo'shiladi, o'qituvchi `/bind 105` yozadi; shtabdan «Ligani yuborish» / «E'lon».
- Mini App: talaba sahifasi Telegram ichida ochilganda kirish avtomatik (initData serverda tekshiriladi), PIN so'ralmaydi, faqat jamoa tanlanadi. Sayt va PIN avvalgidek ishlaydi.
- «Bot majburiy» (shtab → Server → Telegram): yoqilsa seminarga faqat bot orqali qo'shiladi.
- Xabarlar navbati (Durable Object `TgOutbox`): bepul tarif limitlariga mos, 25 tadan, Telegram 429 ni kutadi, botni bloklaganlarni belgilaydi.

**3-bosqich — shtab Mini App va 3 til**
- Shtab Telegram ichida: o'qituvchi botda «🖥 SHTAB» tugmasi (va chat menyusi) bilan ochadi. Birinchi marta parol so'raladi, keyin shu Telegram akkauntdan parolsiz kiradi (`tg.alogin`). Shtab telefon ekraniga moslashtirildi.
- Talaba ilovasi o'zbek / rus / ingliz tilida: til tugmalari kirish ekranida va «Natijam → Profil» da; Telegramdan kelganda botdagi til olinadi.
- 570 savol, 60 dalil, syujet va interfeys rus va ingliz tiliga tarjima qilingan (`i18n/out/*.json`). Jonli seminarda har talaba savolni o'z tilida ko'radi; javob tekshiruvi tilga bog'liq emas.
- Shtab (o'qituvchi) interfeysi o'zbekcha qoldi.
- Tarjimani tekshirish: `i18n/DOYSE_tarjima_tekshiruv.xlsx` (sariq — manbada ehtimoliy xato). Tuzatishni `i18n/out/mXX.{ru,en}.json` da qiling, keyin:

```bash
PATH=~/.local/node/bin:$PATH node i18n/check.mjs && PATH=~/.local/node/bin:$PATH node i18n/build.mjs
```

**4-bosqich — freemium (`src/premium.mjs`, `src/md5.mjs`)**
- Talaba to'laydi. Premium: yakka mashqning barcha bosqichlari (BLITS dan keyingilar), «Xatolar jildi» va «📊 Shaxsiy tahlil» (qoidaga asoslangan: mavzular bo'yicha foiz, eng ko'p xato qilingan savollar, takrorga tayyorlar, tavsiyalar). Bepul: jonli seminar, dalillar, liga, «Natijam», BLITS bosqichi.
- **Har guruh standart holatda BEPUL** (shtab → Server → 💳 Premium → «Guruhlar»). Belgini olib tashlagan guruhdagina obuna talab qilinadi — hozirgi 103/104/105 talabalariga hech narsa o'zgarmaydi.
- Tarif shtabdan: narx (standart 19 000 so'm), muddat (30 kun), Stars narxi (100), sinov (3 kun, bir marta), qo'lda to'lov yo'riqnomasi.
- To'lov: saytda — Click, Payme, qo'lda (talaba «To'lov qildim» → o'qituvchiga Telegram xabar → shtabda «Tasdiqlash»); Telegram Mini App ichida — faqat Telegram Stars (Telegram qoidasi). Shtabdan «🎁 Talabaga kun qo'shish».

### Click / Payme ulash (merchant shartnomasidan keyin)
Shartnoma sizning nomingizga (YaTT yoki o'zini o'zi band qilgan). Kabinetda ko'rsatiladigan manzillar:
- Payme (Merchant API): `https://doyse.uz/api/pay/payme`, hisob maydoni `order_id`, summa tiyinda.
- Click (SHOP API): Prepare va Complete — ikkalasi ham `https://doyse.uz/api/pay/click`.

`wrangler.toml` `[vars]` ga: `PAYME_MERCHANT_ID`, `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`; maxfiy: `wrangler secret put PAYME_KEY`, `wrangler secret put CLICK_SECRET`. Avval Payme sinov kassasida tekshiring (`PAYME_TEST = "1"` — test.paycom.uz), keyin olib tashlang.
✅ Payme: sandbox (test.paycom.uz) barcha testlari 29.09.2026 da o'tdi, shu jumladan ChangePassword (yangi kalit kv `pm_key` da, joriy PAYME_KEY secretiga bog'langan). Jonli kalit o'rnatilgan, PAYME_TEST olib tashlangan.
⚠ Click protokoli lokal testlarda (to'liq sikl, imzo, bekor qilish) tekshirilgan, lekin haqiqiy kassalar bilan emas — ishga tushirishdan oldin ularning sinov muhitida (Payme «Песочница», Click test) albatta sinang.

### «Faqat premium» guruh (MEHMON)
Shtab → Server → 💳 Premium → Guruhlar → «🔒 faqat premium»: bu guruhda obunasiz talaba jonli seminarga ham qo'shilmaydi (sinov muddati obuna hisoblanadi). Hozir: MEHMON.

### Qisqa buyruqlar
`sh worker.sh` — server (Worker), `sh sayt.sh` — sayt (Pages).

## Telegram botni ulash (bir marta)

1. Telegramda @BotFather → `/newbot` → nom (masalan «DOYSE») va username (masalan `doyse_uz_bot`). Berilgan **tokenni hech kimga yubormang** (chatga ham).
2. `wrangler.toml` da `BOT_USERNAME = "doyse_uz_bot"` (@ siz) deb yozing.
3. Maxfiy qiymatlar (har biri so'raganda terminalga kiritiladi):

```bash
PATH=~/.local/node/bin:$PATH npx wrangler secret put BOT_TOKEN
```

```bash
openssl rand -hex 24
```

```bash
PATH=~/.local/node/bin:$PATH npx wrangler secret put TG_SECRET
```

(`TG_SECRET` ga `openssl` chiqargan satrni kiriting.)

4. Baza migratsiyasi (jonli D1, bir marta):

```bash
PATH=~/.local/node/bin:$PATH npx wrangler d1 execute doyse --remote --file migrate_v10.sql
```

```bash
PATH=~/.local/node/bin:$PATH npx wrangler d1 execute doyse --remote --file migrate_v10b.sql
```

5. Quyidagi «Joylashtirish» bo'limi. Keyin shtab → **Server → 📲 Telegram bot**:
   - «⚙ Webhookni o'rnatish» — webhook, buyruqlar va «DOYSE» menyu tugmasi;
   - «👨‍🏫 O'qituvchi sifatida ulash» — telefonda havolani/QR ni oching;
   - «✉ Sinov xabari» — sizga xabar kelishini tekshiring;
   - botni guruh chatlariga qo'shib, har birida `/bind <guruh>` yozing.
6. Talabalarga bot havolasini tarqating (`https://t.me/<username>`). Hammasi o'tgach — «Bot majburiy» ni yoqing.

## Joylashtirish

Oldin shtabda **Server → Zaxira** orqali to'liq zaxira faylini yuklab oling.

```bash
cd "/Users/sultan/CLAUDE AI/CSU O'QUV 2026/JINOYA HUQUQI/doyse_v10"
```

1) Worker:

```bash
PATH=~/.local/node/bin:$PATH npx wrangler deploy
```

2) Sayt: `doyse_site_v10.zip` ichidagi fayllarni v9 dagi kabi Cloudflare Pages loyihasiga yuklang (yoki `site/` papkasini).

3) Tekshirish: `https://doyse.uz/api?action=ping` → `"v":10`. Cron triggerlari: har soat, 00:00 va dushanba 09:00 (Toshkent).

## Deploydan keyin darhol

- Shtab → Arxiv: «Arxivga tushmagan seminarlar» blokida N3T2B (25.09, 103-guruh, M02) chiqsa — «tiklash» ni bosing. Agar xona yozuvi hali serverda bo'lsa, birinchi soatlik cron uni o'zi yopadi va ligaga «avtomatik» qo'shadi.
- Shtab → Guruhlar → har guruh «👥 Talabalar ro'yxati»: sariq qatorlarni (kirill, o'xshash ism) birlashtiring.

## Lokal test

```bash
PATH=~/.local/node/bin:$PATH npx wrangler dev --local --test-scheduled --port 8787
```

Birinchi marta: `npx wrangler d1 execute doyse --local --file schema.sql`. `.dev.vars` — faqat lokal test qiymatlari (soxta Telegram API: 127.0.0.1:9911), deployga kirmaydi.

Boshqa oynada: `sh test/reset.sh && node test/tg.test.mjs` (shuningdek `premium.test.mjs`, `i18n.test.mjs`, `api.test.mjs`, `v9.test.mjs`, `v10.test.mjs`). Parol: `testparol1`.

## v11 — talabani faol ushlab turish (2026-10-03)

**Joylash:** `sh deploy.sh` (server + sayt). Birinchi marta bazaga jadvallar: `sh v11.sh` (`migrate_v11.sql` + server + sayt). Keyin shtab → Server → Telegram → «⚙ Webhookni o‘rnatish» (bot `poll_answer` ni oladi, /quiz /detektiv /premium buyruqlari).

**Fayllar:** `src/engage.mjs` (faollik, streak, unvon, nishonlar, quiz-polllar, eslatmalar, qaytarish, referal, kuniga 3 xabar limiti), `src/center.mjs` (Mini App API: kunlik ish, statistika, reyting, imtihon, kartochka, sertifikat, musobaqa, duel), `src/detective.mjs`, `src/grow.mjs` (sinov tugashi, 9 900 taklif, botda chek bilan to‘lov), `src/leads.mjs` (shtab «Lidlar»). ⚠ `src/hub.mjs` — RoomHub (jonli seminar), boshqa fayl. UI: `site/center.js`, `site/leads.js`.

**Kontent:** `quiz/namuna20.json` + `quiz/bank_*.json` (317 quiz), `quiz/kartochka.json` (150), `quiz/detektiv.json` (10), `quiz/izoh_*.json` (570 batafsil izoh, Premium) → `node quiz/build.mjs` → `src/quiz_data.mjs`, `src/izoh_data.mjs`.

**Jadval (Toshkent):** har soat — sinov tugashi/Stars/ro‘yxat eslatmalari; 08:00 ertalabki quiz; 12:00 guruh chatida viktorina; 18:00 qaytarish (3/7 kun) + sesh/juma A+ Huquq; 20:00 streak eslatmasi; shanba 18:00 musobaqa e’loni; yakshanba 20:00–20:20 musobaqa, 21:00 natija va sovrin (30/14/7 kun); dushanba 09:00 liga + shaxsiy top-5. Xabarlar 08:00–22:00 oralig‘ida.

**Testlar:** `sh test/reset.sh && node test/engage.test.mjs` (shuningdek grow, premium, tg, api, v9, v10, i18n).

## v12.2 — savollar sifati va manba qatori (2026-10-04)
- Qoidalar: `quiz/QOIDALAR.md` + `quiz/MANBA.md` (stem tabiiy; manba savol tagida «📚 Manba: JK N-m. K-q.», `src/manba.mjs`).
- Quiz banki: `quiz/v2/manba_*.json` (440, `s` maydoni) — `bank_*.json` dan; olib tashlanganlar `quiz/v2/drop.json`.
- 570: manbalar `i18n/manba/mXX.json`; matn tuzatishlari `i18n/fix2` → `quiz/merge_fix2.py`, `i18n/fix3` → `python3 i18n/fix3/merge.py`.
- Qayta yig'ish: `node i18n/fix/apply.mjs && node i18n/check.mjs && node i18n/build.mjs && node quiz/build.mjs`, so'ng testlar (`sh test/reset.sh` HAR suite oldidan) va `sh deploy.sh`.

## 08.10 — Hamjamiyat guruhi (`src/hamjamiyat.mjs`)
«Sulton Juraev | Hamjamiyat · AI» (@huquq_klubi muhokama guruhi, `HAMJAMIYAT_CHAT_ID = "-1003651189754"` — `wrangler.toml` [vars]). Migratsiya kerak emas (mavjud `kv`, `cap`, `tg_user` jadvallari).
- Guruhdagi oddiy xabarlar `tgWanted()` da bazaga tegmasdan tashlanadi (kanal postlari, `sender_chat`, boshqa botlarga javoblar ham).
- Qo'shilish so'rovi: `tg_user` da bo'lsa — tasdiqlanadi. Botda `/start` — `approveChatJoinRequest` (so'rov bo'lmasa xato e'tiborsiz).
- `@doyse_uz_bot` yoki bot xabariga javob — qisqa javob: modda raqami bo'lsa (JK 97, 97-modda, 278-4-modda) sarlavha va parcha (`src/jk_data.mjs`, yig'ish: `node i18n/jk/titles.mjs`), aks holda botga yo'naltirish. Limit: 5/foydalanuvchi, 40/chat kuniga (`cap`, `day = 'hm:<sana>'`), oshsa — jim.
- Kunlik post: 13:00 Toshkent (soatlik cron, 13–16 oynasi), quiz bankidan sana bo'yicha bitta anonim quiz-poll; `kv ham_post_<sana>` — takrorlanmaydi. Qo'lda: admin `{"a":"ham.post"}`.
- Deploydan keyin: shtab → Server → Telegram → «⚙ Webhookni o'rnatish» (`allowed_updates` ga `chat_join_request` qo'shildi). Test: `node test/ham.test.mjs`.

---
## v21 (08.10.2026) — A+ darajasiga ko'tarish (24-poll, docs/QARORLAR-v21.md)
**Migratsiya yo'q** (hammasi kv da). Joylash: `sh deploy.sh`. Testlar: `node test/v21.test.mjs` (63) + eski 13 ta to'plam.
- Ro'yxat ilova ichida: `tg.reg` (guruh + ism, o'xshash ism/PIN tekshiruvi, telefon — to'lovda `requestContact` yoki botga kontakt). Havola `?startapp=g_101` guruhni o'zi tanlaydi.
- Rejimlar (`src/modes.mjs`, `site/modes.js`): Diagnostika, Aqlli mashq, Blits (10×30 s), Variantlar V1–V10 (`var.start` → imtihon mexanizmi). Bepul — har rejim kuniga 1 (`fu_<kun>_<pk>`); birinchi limitda 24 soat −20% (`of_<pk>` k='lim', bir marta `lo_<pk>`).
- To'lov: Mini App'da karta + chek yuklash (`pay.receipt` → Telegram file_id → ustozlarga ✅/❌), Payme (env PAYME_LIVE bo'lsa), Stars (STARS_ON bo'lsa) — kichik havola. Chekdan keyin 24 soat vaqtinchalik Premium (`tp_<pk>`; rad etilsa o'chadi, `tpx_<pk>` — qayta berilmaydi).
- Muddat: −3/−1/0 kun eslatma + 3 kun grace (faqat to'langan obuna; to'liq refund — src='refund') + muddatidan oldin uzaytirsa +3 kun (`orderPaid`).
- Havolalar: hammasi `t.me/doyse_uz_bot?startapp=…` (r_, g_, hub_, duel_, ref_, dip_, pay). Ilovada startapp → URL parametrlari (talaba.html boshidagi shim). ⚠ BotFather'da Main Mini App yoqilgan bo'lishi kerak (URL https://doyse.uz/talaba).
- Bosh sahifa: «Keyingi qadam», Premium nishoni/≤3 kun «Uzaytirish», grace, chek tekshirilmoqda, limit ≥70% kartasi. Telegram sarlavha #F1EBFF. Test/imtihon/seminar paytida yopishdan himoya.
- Shtab (`src/shtab21.mjs`, `site/shtab21.js`): 📣 Xabar (o'zimga sinov → N kishiga, takrorsiz `bc_<hash>`), 🛠 Shikoyatlar (`q.report`), 📜 Amallar (`al_*`, faqat muhim amallar), telefonda pastki menyu.

## DHN Arena (09.10) — 2-fan «Davlat va huquq nazariyasi»
Yangi fayllar: src/dhn.mjs, src/dhn_data.mjs, site/dhn.js (talaba.html ga ulandi), quiz/dhn/*, test/dhn.test.mjs, docs/QARORLAR-DHN.md.
O'zgargan: src/index.mjs (PUBLIC_DHN), site/talaba.html (<script src="dhn.js?v=1">). D1 migratsiya KERAK EMAS (faqat kv).
Bank yangilansa: `node quiz/dhn/build.mjs` → worker deploy.
Deploy: `sh worker.sh` va `sh sayt.sh`. Keyin: botda startapp `hub_dhn` havolasi DHN Blits bilan ochiladi.
