# DOYSE v33 — C3: sinfxona doskasi (hisobot)

Fayllar: `site/doska.html` (qobiq), `site/doska.js`, `site/doska.css`, `site/doska.webmanifest` (yangi). Server o'zgarmagan — faqat S2 endpointlari ishlatiladi.
Skrinshotlar (1920×1080, headless Chrome, lokal to'liq oqim): `dizayn/v33/c3/*.png`.

## Ishlatilgan API (S2, docs/API-v33-S2.md)
| Bosqich | Chaqiruv |
|---|---|
| Ulash (katta QR) | `dk.qr {dev}` → QR(`q`) mijozda chiziladi (`lib/qrcode.min.js` modeli → SVG); 10 daqiqada yangilanadi |
| Kalitni olish | `dk.poll {dev}` har 2,5 s → `{tok, exp, name, v:1}` → `localStorage` (`dyD_tok`, `dyD_nm`) — doska eslab qolinadi |
| Kutish / kuzatish | `dk.live {tok, top}` (4 s; xonada — 5–10 s) → `cur` ga o'zi ulanadi; `home` — kutish ekraniga; `top` — haftalik TOP-10 (10 daqiqada) |
| Jonli holat | WS `/api/ws?role=t&room=` → `{id:1,a:'auth',tok}` → `{t:'bd',d}` (to'liq holat), `{t:'ba',q,n,of}` (javoblar soni); 25 s da `{a:'bd'}` yurak urishi, 70 s jim — qayta ulanish |
| Zaxira | WS uzilsa: oxirgi holat ekranda + «⟳ Qayta ulanmoqda…»; eksponensial qayta ulanish (1→30 s); shu orada `dk.view {tok,room}` har 2,5 s |
| Uzish | `logout {tok}` + kalit o'chiriladi → ulash ekrani |
| Eski yo'l | «Kod bilan ulash» → `dk.new` (4 raqam). Eski (seminar yurituvchi) kalit bilan doska avvalgidek `shtab?dk=` iframe'ni ochadi |

## Ekranlar (`d.ph` va bayroqlar bo'yicha)
Ulash · Kutish (soat, TOP-10 / yangiliklar navbatma-navbat, siljish — ekran kuymasin) · Lobbi (talaba QR `x.url`, xona kodi, soni, jamoalar) ·
Savol (katta matn, 4 rangli variant ▲◆●■, aylana taymer, «N/M javob berdi», jamoalar poygasi) · Javob (to'g'ri yashil, qolganlari xira, izoh + «📚 Manba») ·
O'yinlar: Tasnif (kartochka + toifalar A–D), Juftlash (1–4 ↔ A–D; javobda juftlar), Duel (raund, «A VS B»), Verdikt, ☄️ Yomg'ir (ta'rif + 4 atama, tushayotgan chiziqlar), Xatoni top (bo'laklar harf bilan; javobda xato bo'lak qizil), raqam, dalil ·
Bosqich yakuni (MVP toj, TOP-5, poyga, keyingi bosqich, duel chempioni, konfetti) · SOYA ovozi · Reyting (`x.rk`) · Katta QR (`x.qr`) · Pauza qatlami · Seminar yakuni (podium, TOP-5, bosqich MVPlari, konfetti).

## Boshqa talablar
- Faqat ko'rsatadi: sozlama burchagi (⛶ to'liq ekran, 🔊 shu doskada ovozni o'chirish, «Uzish»), sichqoncha qimirlaganda 3 s ko'rinadi.
- Ekran o'chmaydi: `navigator.wakeLock.request('screen')`, `visibilitychange` va har daqiqada qayta olish; bo'lmasa — canvas `captureStream` → yashirin ovozsiz video (CSP: `srcObject`, tashqi manzil yo'q).
- Ovoz: WebAudio (fayl yo'q) — taymer tugashi, javob ochilishi, g'olib fanfarasi; fon musiqasi (Am–F–C–G, 96 bpm) lobbi/savol/bosqich yakunida. Pult bayroqlari `x.snd`/`x.mus` ga bo'ysunadi; brauzer ovozni bloklasa — «Ovoz uchun ekranga bir marta bosing».
- PWA: `doska.webmanifest` (`id`/`start_url` `/doska`, `scope` `/doska`, `display_override: fullscreen`, ikonkalar 192/512 + apple-touch-icon, `theme-color`). Chrome `Page.getInstallabilityErrors` — bo'sh (o'rnatsa bo'ladi). Umumiy `sw.js?v=10` ro'yxatga olinadi (oflaynda sahifa keshdan).
- Telegram: `window.Telegram.WebApp` bo'lsa (yoki URL'da `tgWebApp…`) — `ready()`, `expand()`, `requestFullscreen()`, `disableVerticalSwipes()`; boshqa joyda — hech narsa.

## Sinov
- `PORT=8808 sh test/run.sh doska sem33` — doska 51/51, sem33 95/95.
- Lokal to'liq oqim (headless Chrome 1920×1080): QR bilan ulash → kutish → JH 103 seminari (a·T·J·D·z, 8 talaba) → har ekran; sahifani qayta yuklash → o'zi xonaga qaytdi; WS bloklandi → `dk.view` zaxirasi ishladi → WS qaytdi; DHN ☄️ yomg'ir; eski 4 raqamli kod → iframe yo'li.

## Server uchun eslatma (S2 ga)
- Javob ochilganda **har variant foizi** doska holatida yo'q (`x` da faqat `ans/act`). Mijoz `x.dist` ([% , …], variantlar tartibida) kelsa chizadi — hozircha foizsiz.
- Lobbida jamoalar bo'yicha qo'shilganlar soni yo'q (faqat `n` va `teams`) — doska faqat jamoa nomlarini ko'rsatadi.
