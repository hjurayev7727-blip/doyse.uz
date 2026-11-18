# doyse.uz — taste-skill auditi (18.11.2026)

**Rejim:** faqat tekshiruv va hisobot (AUDIT). Kod o‘zgartirilmadi, commit, `build_site.py` va deploy qilinmadi.
**Tekshirilgan holat:** `a647bfc` (sinovga ketgan optimizatsiya 1-qismi), allaqachon yig‘ilgan `apps/web/site`.
**Vosita:** taste-skill 2.5 — `copy-lint.mjs`, `consistency.mjs`, `assets/layout/check.mjs`, `shoot.mjs`, `perf.mjs`; har biri headless Chrome’da, `--root apps/web/site`, kengliklar 1440, 1024, 768, 390.
**Sahifa turi:** service (huquqiy ta’lim platformasi), asosiy amal — «Telegram bilan kirish».

> **Muhim:** egasining qarori bilan hozir dizayn piksel-piksel o‘zgarmaydi. Quyidagi barcha tavsiyalar keyingi yangi dizayn ishi uchun material. Bir nechta topilma egasining avvalgi qarorlariga zid (masalan, «hero tugmasiz»), ular alohida belgilangan: bunday joyda qaror egasida qoladi.

## Dalillar qayerda

Hamma natija repo ichidagi `.taste-skill/audit-1811/` papkasida (git’da kuzatilmaydi, commit qilinmagan):

| Sahifa | Papka | Ichida |
|---|---|---|
| Mehmon Boshi | `.taste-skill/audit-1811/index/` | `copy-lint.txt`, `consistency.txt`, `check.txt`, `perf.txt`, `shots/1440.png`…`390.png`, `shots/tiles/` (har ekran alohida), `crops/` (har topilmaning kesik rasmi) |
| Fan sahifasi | `.taste-skill/audit-1811/fan_jh/` | xuddi shunday |
| Mavzu sahifasi | `.taste-skill/audit-1811/fan_jh_m01/` | xuddi shunday |

Qayta ishga tushirish: `bash .taste-skill/audit-1811/run.sh` (repo ildizidan, sandbox’dan tashqarida — Terminal panelida).

**Eslatma:** `consistency.mjs` crop rasmlarini sahifa yoniga, ya’ni `apps/web/site/.taste-skill/`, `apps/web/site/fan/.taste-skill/` va `apps/web/site/fan/jh/.taste-skill/` ichiga yozib qo‘ydi. Bu deploy papkasi bo‘lgani uchun uchala papka darhol `.taste-skill/audit-1811/*/crops/` ga ko‘chirildi, `apps/web/site` toza qoldi (`git status` faqat `.taste-skill/` ni ko‘rsatadi). `.taste-skill/` ni `.gitignore` ga qo‘shish kerak bo‘lishi mumkin — bu qaror relizchi sessiyaniki.

---

## 1. Mehmon Boshi — `apps/web/site/index.html` (wow17.js, Shadow DOM)

### 1.1. Vositalar natijasi

| Tekshiruv | Natija |
|---|---|
| copy-lint | 0 FAIL, 0 WARN — **lekin faqat 12 so‘z o‘qildi**: matn JS orqali Shadow DOM ichida chiziladi, statik HTML’da deyarli matn yo‘q |
| consistency | **74 FAIL, 15 WARN** (1440: 49/9 · 1024: 4/2 · 768: 10/1 · 390: 11/2; 320 da chetdan chiqish 0) |
| check.mjs (layout) | **ishlamadi** — skript ichki xato bilan to‘xtadi (`r.sections is not iterable`), sahifada u kutgan `main > section` tuzilmasi yo‘q |
| perf | 3 FAIL, 8 WARN (pastda) |
| Skrinshotlar | 1440 (4712 px, 6 ekran), 1024 (6 ekran), 768 (5 ekran), 390 (5 ekran) |

**Soxta FAIL’lar haqida.** `consistency.mjs` ochiq Shadow DOM ichiga kirmaydi: butun Bosh unga bitta bo‘sh `div#w17` bo‘lib ko‘rinadi. Shuning uchun quyidagilar **haqiqiy muammo emas**, vosita ko‘rmaganidan:
- `empty-area`, `no-visual`, `hero-screen`, `section-height`, `one-section` (div#w17 = «4640 px bo‘sh joy»);
- `copy-headline` / `heading-scale` «h1 yo‘q» — h1 bor, faqat soya ichida;
- `links` 28 ta — `#/…` havolalari SPA marshrutlari, sahifada «yo‘q» deb hisoblangan;
- perf `broken requests` 3 ta — mahalliy serverda `/api` yo‘q (prodda bor).

Shu sababli Bosh uchun asosiy baho skrinshotlarni ko‘z bilan o‘qishga tayanadi.

### 1.2. Haqiqiy FAIL/WARN ro‘yxati

| Id | Nima | Qayerda |
|---|---|---|
| cta | Hero ichida tugma yo‘q; asosiy amal faqat navdagi kichik «Kirish» va eng pastdagi «Telegram bilan kirish» | wow17.js, hero bo‘limi (**egasining qarori: «hero tugmasiz»**, 17.11) |
| copy-fact | Birinchi ekranda bitta ham qattiq fakt yo‘q (raqam, narx, fanlar soni) — «29 fan» faqat 3-ekranda | wow17.js, hero osti matni |
| one-section / hero-fill (ko‘z bilan) | 1440 va 768 da keyingi bo‘lim sarlavhasi «Milliy sertifikatga kunlik reja bilan» birinchi ekranga kirib qoladi; har bob sarlavhasi oldingi ekran tagida turadi | wow17.js, `.story` sahnasi |
| empty-area (ko‘z bilan) | «Kurslar» va «Ustoz» boblarida tugma ostida ~350 px bo‘sh joy (sticky chap karta qolib, o‘ng ustun tugaydi) | tiles `desktop-sec-01-d/e.jpg` |
| container-edges | Nav ichi chapdan 194 px, o‘ngdan 182 px; kontent 120 px chetda — logo h1 bilan, «Kirish» kontent o‘ng cheti bilan bir chiziqda emas | `header.tb.lg-s` (platforma CSS) |
| scroll-reveal | Yuqori header ko‘ringanda IntersectionObserver bilan `opacity` 0,3 s da paydo bo‘ladi | `header.tb.lg-s` |
| loop-pause | Bosh 8 s dan keyin ham harakatlanadi (576×448 px), pauza tugmasi yo‘q | wow17.js — `setInterval(deal…)`, matn yozish taymeri |
| reduced-motion | «Kamroq harakat» yoqilganda ham 1,5 s dan keyin harakat davom etadi | wow17.js |
| focus-ring | `#vw:focus` / `main#vw:focus-visible` outline’ni o‘chiradi, o‘rniga hech narsa qo‘ymaydi | `platforma.ef848c91a2.css` |
| focus-visible | Nav havolalarida fokus o‘zgarishi 1,74:1 (kerak 3:1) | `nav.nav8 > a.rb4` |
| text-contrast | Cookie oynasidagi «Batafsil» havolasi #f5c451 rangda #fbf8f0 ustida — 1,53:1 (kerak 4,5:1), 390 da | `div.ck4 > p > a` |
| tap-size (WARN) | 390 va 320 da «Kirish» tugmasi 57×32 px (kerak 44 px) | `div#tbr > button.pill` |
| skip-link (WARN) | Birinchi Tab — «Asosiy qismga o‘tish», lekin vosita uni skip-link deb tanimadi (href/target tekshirilsin) | `a.skip11` |
| nav-family (WARN) | Skroll paytida nav shakli o‘zgaradi (cookie oynasi nav sifatida o‘qildi) | `div.ck4` |
| hover (WARN) | Cookie oynasidagi «Batafsil» hover’da javob bermaydi | `div.ck4 > p > a` |
| moment-none (WARN) | Skill qoidasi: har sahifada bitta «moment» bo‘lishi kerak (sticky story uni qisman bajaradi, vosita tanimadi) | butun sahifa |
| perf: CSS | 390 da `platforma.ef848c91a2.css` ochilgan holda 670 KiB (FAIL chegarasi), 1440 da uzatish 134 KiB | `platforma.*.css` |
| perf: JS | 537 KiB parse qilinadi (5 fayl) | mehmon bundle + boshqalar |
| perf: shrift | 3 oila (Dg17, Ds17, Dh17), 267 KiB | `fonts/` |

Yaxshi tomonlari: LCP 92–112 ms (nisbiy), layout shift 0,000, long task yo‘q, rasm 413 KiB / 18 fayl, eng katta rasm 44 KiB, hamma rasmda width+height bor, 320 da hech narsa ekrandan chiqmaydi.

### 1.3. Skrinshotlar

- 1440, birinchi ekran: `.taste-skill/audit-1811/index/shots/top1440.jpg`
- 768, birinchi ekran: `.taste-skill/audit-1811/index/shots/top768.jpg`
- Har ekran (1440): `.taste-skill/audit-1811/index/shots/tiles/desktop-sec-01-a.jpg` … `-f.jpg`
- Telefon (390): `.taste-skill/audit-1811/index/shots/tiles/mobile-sec-01-a.jpg` … `-c.jpg`
- To‘liq sahifa: `.taste-skill/audit-1811/index/shots/1440.png`, `1024.png`, `768.png`, `390.png`

Ko‘z bilan o‘qilgani:
- **1440:** sarlavha kuchli, 4 ta Doysecha qahramoni rol tanlashni aniq ko‘rsatadi. Lekin cookie oynasi birinchi ekranning pastki markazini, aynan keyingi bo‘lim sarlavhasi ustini yopadi. Nav bloki va kontent turli chetlarda.
- **Story (2–5-ekranlar):** chapdagi «Shaxsiy varaqa» kartasi joyida qoladi, o‘ng ustun almashadi. G‘oya yaxshi, lekin har bobda o‘ng ustun tugmadan keyin bo‘sh qoladi va keyingi bob sarlavhasi shu bo‘shliq tagida chiqadi — ekran bitta fikrni to‘liq ko‘rsatmaydi.
- **Yopilish bo‘limi:** «Bugungi doyse ochiq» + «Telegram bilan kirish» — asosiy amal shu yerda, lekin cookie oynasi uni ham qisman yopadi.
- **390:** birinchi ekranda sarlavha, 4 qahramon va «Sertifikat» bobining boshi bor; pastda cookie oynasi va pastki menyu birga ekranning ~25 % ini yopadi, «Milliy sertifikatga kunlik reja bilan» sarlavhasi ular ostida qoladi.

### 1.4. Eng muhim 10 muammo (ta’siri bo‘yicha)

| # | Muammo | Nima qilish kerak | Fayl |
|---|---|---|---|
| 1 | Birinchi ekranda asosiy amal yo‘q (navdagi kichik «Kirish»dan boshqa) | Hero ichiga bitta katta «Telegram bilan kirish» tugmasi. **Egasining «hero tugmasiz» qaroriga zid — qaror egasida** | `apps/web/dizayn/platforma-v6/wow17.js` |
| 2 | Cookie oynasi birinchi ekranning markazini yopadi (1440 va 390) | Oynani kichik chiziq qilib pastki burchakka tushirish yoki birinchi skrollgacha kechiktirish; 390 da pastki menyu ustiga qo‘ymaslik | cookie moduli (`div.ck4`), `platforma.*.css` |
| 3 | Birinchi ekranda qattiq fakt yo‘q | Sarlavha osti qatoriga bitta raqam: «29 fan · 15+ mavzu · bepul boshlash» kabi (brend sarlavhasiga tegmasdan) | wow17.js, hero osti matni |
| 4 | Story boblari ekranga sig‘maydi: keyingi sarlavha oldingi ekran tagida, o‘ng ustunda ~350 px bo‘shliq | Har bobni bitta ekran balandligiga tenglash, sarlavhani bob tepasiga qo‘yish, kontent ostidagi bo‘shliqni yo‘qotish | wow17.js, `.story` |
| 5 | «Kamroq harakat» rejimi hurmat qilinmaydi va 5 s dan uzun harakatda pauza yo‘q | `prefers-reduced-motion` da `setInterval`larni to‘xtatish, oxirgi kadrni ko‘rsatish; uzun sikl uchun pauza | wow17.js |
| 6 | Klaviatura fokusi ko‘rinmaydi (`#vw:focus` outline’ni o‘chiradi, nav fokusi 1,74:1) | Aniq `:focus-visible` halqasi (sariq/qora, 2 px, ≥3:1) | `platforma.*.css` manbasi |
| 7 | Nav va kontent turli chetlarda (194/182 px va 120 px) | Nav ichini kontent bilan bir `.wrap` ga solish | platforma header CSS |
| 8 | Header IntersectionObserver bilan «paydo bo‘ladi» | Headerni darhol ko‘rsatish; animatsiya faqat bir martalik hero kirishida | platforma JS (header) |
| 9 | Kontrast: «Batafsil» 1,53:1; «Kirish» telefonda 32 px balandlik | Havolani to‘q rangga; tugmani ≥44 px | cookie moduli, `div#tbr` |
| 10 | Vazn: CSS 670 KiB (ochilgan), JS 537 KiB, 3 shrift oilasi 267 KiB | Bosh uchun kerakli CSS’ni ajratish (tozalash 2-qismi rejasida bor), shriftlarni 2 oilaga tushirish | `platforma.*.css`, `fonts/` |

### 1.5. Tekshirib bo‘lmagan narsalar

- **Shadow DOM ichi**: copy-lint ham, consistency ham ichkariga kirmadi — matn ovozi, sarlavha shkalasi, karta oilasi, tugma uslubi, havolalar, rasmlar alt matni vositada tekshirilmadi (ko‘z bilan qisman ko‘rildi).
- **Layout (check.mjs)** ichki xato bilan to‘xtadi — chet chiziqlari, sparse/neighbour tekshiruvlari yo‘q.
- **Jonli API ma’lumotlari** (`oyinlar`, `stats`) mahalliy serverda 404 — prodda bu bloklar boshqacha ko‘rinishi mumkin.
- 820 kenglik va `gate.mjs` ishlatilmadi (vazifa 4 kenglikni so‘radi, gate — qurish rejimi uchun).
- Kirgan foydalanuvchi ko‘rinishi tekshirilmadi (faqat mehmon).

---

## 2. Google (SEO) sahifalari — `fan/jh.html` va `fan/jh/m01.html`

Ikkalasi `apps/api/scripts/seo_sahifalar.mjs` dan yasalgan, bir xil nav/footer va `sayt.css`.

### 2.1. Vositalar natijasi

| Tekshiruv | `fan/jh.html` | `fan/jh/m01.html` |
|---|---|---|
| copy-lint | 0 FAIL, 1 WARN (145 so‘z) | 0 FAIL, 1 WARN (807 so‘z) |
| consistency | **82 FAIL, 26 WARN** (1440: 29/12 · 1024: 7/2 · 768: 29/2 · 390: 17/6) | **128 FAIL, 34 WARN** (1440: 42/14 · 1024: 10/3 · 768: 38/3 · 390: 37/9 · 320: 1) |
| check.mjs | ishlamadi (o‘sha ichki xato) | ishlamadi |
| perf | 0 FAIL, 1 WARN | 0 FAIL, 2 WARN |

FAIL soni ko‘p, lekin ularning katta qismi bir xil sababning har kenglikda takrorlanishi (`section-height`, `container-edges`, `one-section`). Bir qismi sahifa turiga mos emas: skill har bo‘limni «bitta ekran» va «har bo‘limda rasm» deb talab qiladi, SEO maqola sahifasi uchun bu qattiq — `section-height`, `hero-screen`, `no-visual`, `text-only`, `moment-none` ni yangi dizaynda ehtiyotkorlik bilan tortish kerak.

### 2.2. FAIL/WARN ro‘yxati (takrorlarsiz)

| Id | Nima | Qayerda |
|---|---|---|
| **rang mos emas** (ko‘z bilan, manbadan tasdiqlandi) | Sahifa ichidagi uslub qorong‘i fonga yozilgan: kartalar, ro‘yxat qatorlari, savol bloklari va ro‘yxatdan o‘tish devori chegarasi `rgba(255,255,255,.12–.18)`, lekin `sayt.css` foni och `#FAF7F0`. Natija: hech bir karta ko‘rinmaydi, hamma narsa fon ustida «suzib» turadi. `theme-color` ham `#041512` (qorong‘i) | `seo_sahifalar.mjs` 20–28-qatorlar (`<style>` va meta) |
| overlap-text / collide / cut-text | Ro‘yxatdan o‘tish devori (`.devor`, `margin:-40px`) yopiq ro‘yxat ustiga tushadi; 390 va 320 da «Jinoyat huquqi metodikasi» qatori «Davomi ro‘yxatdan o‘tganlar uchun» bilan ustma-ust | m01, `.yopiq` + `.devor` |
| hole | 1024 da bo‘lim ichida 595×340 px bo‘sh teshik | m01, `section.sec` |
| one-heading | Bitta bo‘limda 3 ta h2 («Asosiy tushunchalar», «Namuna savollar»…) | m01 |
| nav | 1024 va 768 da nav bloki 301–727 px, kontent 72–952 px, logo va «Ochish» undan tashqarida; 1440 da nav 160–1280, kontent 280–1160 | ikkalasi, `header.nav` |
| container-edges / row-lines | Nav, kontent, footer turli chetlarda; jh’da raqamlar 1–9 va 10–15 da sarlavha boshi siljiydi | ikkalasi; jh `ol.tl` |
| cta | jh: hero’da tugma yo‘q, yagona tugma «Bepul daraja testi» ro‘yxatning eng tagida | jh, `section.ph` |
| hero-fill / one-section | Keyingi bo‘lim birinchi ekranda 343 px dan boshlanadi | ikkalasi |
| copy-headline | h1 «Jinoyat huquqi» nima taklif qilinayotganini aytmaydi (SEO uchun mavzu nomi to‘g‘ri — buni xato emas, tanlov deb hisoblash mumkin) | ikkalasi, `h1` |
| no-visual / text-only | Birorta rasm, ikonka yoki Doysecha yo‘q — Bosh bilan uslub uzilib qoladi | ikkalasi |
| focus-visible | Nav havolalari fokusi 1,71–1,84:1 (kerak 3:1) | ikkalasi, `header.nav` |
| copy-buttons / copy-actions (WARN) | Bir amal uchun 4 xil nom: «Ochish», «Mashqni boshlash», «Ro‘yxatdan o‘tib davom etish», «Bepul daraja testi»; asosiy amal «Telegram bilan kirish» umuman yo‘q | ikkalasi |
| overlap-text (WARN) | m01 hero’dagi ikki tugma orasida bo‘shliq yo‘q («Mashqni boshlash» | «Telegram ilovasi» tegib turadi) | m01, `.ctas` |
| tap-size (WARN) | 390 da logo, «Ochish», «Mashqni boshlash», «Javob», devor tugmasi, footer havolalari 44 px dan past | ikkalasi |
| links (WARN) | Nav havolalari (`/ustozlar`, `/talabalar`, `/fanlar`, `/savollar`) mahalliy serverda ochilmadi — `_redirects` orqali ishlaydi, prodda tekshirish kerak | ikkalasi |
| skip-link (WARN) | Skip link yo‘q, birinchi Tab — logo | ikkalasi |
| share-meta (WARN) | Ijtimoiy teglar to‘liq emas (`twitter:card` yo‘q) | ikkalasi |
| section-gaps (WARN) | Bo‘limlar orasidagi bo‘shliqlar har xil | ikkalasi |
| hover (WARN) | Breadcrumb havolalari hover’da javob bermaydi | ikkalasi, `p.bc a` |
| copy-stat-strip (WARN) | jh: 15 qatorda bir xil «20 savol» — ma’lumot bermaydigan takror | jh, `ol.tl small` |
| copy-em-dash (WARN) | m01: matnda 22 ta uzun tire (chegara 2) | m01, savol javoblari |
| perf (WARN) | `favicon.svg` pastda lazy emas (ahamiyatsiz) | ikkalasi |

Yaxshi tomonlari: perf deyarli toza (FAIL yo‘q), sahifalar yengil, layout shift yo‘q, 320 da chetdan chiqmaydi (m01 dagi collide’dan tashqari), JSON-LD va breadcrumb bor, matn SEO uchun foydali.

### 2.3. Skrinshotlar

- `fan/jh.html`: `.taste-skill/audit-1811/fan_jh/shots/v1440.jpg`, `v390.jpg`; to‘liq: `1440.png`, `1024.png`, `768.png`, `390.png`; ekranlar: `shots/tiles/`
- `fan/jh/m01.html`: `.taste-skill/audit-1811/fan_jh_m01/shots/v1440.jpg`, `v390.jpg`; to‘liq va ekranlar xuddi shunday
- Har topilma kesigi: `.taste-skill/audit-1811/fan_jh/crops/`, `.taste-skill/audit-1811/fan_jh_m01/crops/` (masalan `390-13-collide.jpg`, `1024-12-hole.jpg`)

Ko‘z bilan o‘qilgani:
- **jh, 1440:** toza, o‘qiladigan ro‘yxat, lekin bo‘sh va brendsiz: kartalar ko‘rinmaydi, faqat matn qatorlari. «20 savol» o‘ngda yolg‘iz turadi. Asosiy tugma eng pastda.
- **jh, 390:** uzun mavzu nomlarida «20 savol» ikki qatorga bo‘linib, raqam va sarlavha bilan bir chiziqda turmaydi.
- **m01, 1440:** matn ustuni o‘ng tomonda katta bo‘sh maydon qoldiradi (kontent kengligining ~60 %); savol bloklari ramkasiz bo‘lgani uchun qayerda savol tugab, yopiq tushunchalar boshlanishi bilinmaydi. Devor matni markazda, qolgan hamma narsa chapda — tekislash aralash.
- **m01, 390:** devor so‘nayotgan qatorning ustiga tushadi, ikki matn qatlami bir joyda.

### 2.4. Eng muhim 10 muammo (ta’siri bo‘yicha)

| # | Muammo | Nima qilish kerak | Fayl |
|---|---|---|---|
| 1 | Qorong‘i fon uchun yozilgan chegaralar och fonda ko‘rinmaydi — sahifada birorta karta yo‘qdek | `rgba(255,255,255,…)` o‘rniga `sayt.css` tokenlari (`var(--line)`, `var(--card)`); `theme-color` ni `#F6F5F2`/`#FAF7F0` ga moslash | `apps/api/scripts/seo_sahifalar.mjs` (uslub bloki va meta) |
| 2 | Ro‘yxatdan o‘tish devori matn ustiga tushadi (390/320 da ikki qator ustma-ust) | Devorni manfiy margin’siz, ko‘rinadigan fonli kartaga aylantirish; so‘nish faqat `.yopiq` ichida | `seo_sahifalar.mjs`, `.yopiq` / `.devor` |
| 3 | Asosiy amal nomi 4 xil, «Telegram bilan kirish» yo‘q | Bitta amal, bitta nom (Bosh bilan bir xil): «Telegram bilan kirish»; ikkinchi amal — «Mashqni boshlash» | `seo_sahifalar.mjs` (nav `pill`, `.ctas`, `.devor`), jh tugmasi |
| 4 | jh’da tugma faqat sahifa tagida | Hero’ga (h1 ostiga) bitta asosiy tugma | `seo_sahifalar.mjs`, fan sahifasi shabloni |
| 5 | Nav, kontent va footer turli chetlarda; 768–1024 da nav bloki kontent bilan uyg‘un emas | Nav ichini kontent bilan bir `.w` kengligiga; o‘rta kenglikda nav menyusini yashirish yoki ixchamlash | `apps/web/site/sayt.css` (`header.nav`) |
| 6 | Rasm/brend belgisi umuman yo‘q — Boshdagi Doysecha uslubi bilan uzilish | Har fanga bitta kichik 3D banner yoki Doysecha (17.11 «sahifa rasmlari» qaroriga mos) | `seo_sahifalar.mjs`, `sayt/` rasmlari |
| 7 | m01: bitta bo‘limda 3 ta h2, yopiq qism savollardan keyin sarlavhasiz davom etadi | Har blokni (`Asosiy tushunchalar`, `Namuna savollar`, yopiq qism) o‘z bo‘limiga ajratish | `seo_sahifalar.mjs`, mavzu shabloni |
| 8 | Klaviatura: skip link yo‘q, nav fokusi 1,7–1,8:1 | Skip link va aniq `:focus-visible` halqasi | `sayt.css`, `seo_sahifalar.mjs` (header) |
| 9 | Telefonda bosish nishonlari 44 px dan kichik («Javob», footer havolalari, logo, «Ochish») | `min-height:44px` va kattaroq padding | `sayt.css`, `.qz summary` |
| 10 | Mayda matn sifati: m01 hero tugmalari tegib turadi; jh’da 15 marta «20 savol»; m01 da 22 uzun tire | `.ctas` ga `gap`; «20 savol»ni sarlavhaga bir marta ko‘chirish («15 mavzu · har birida 20 savol»); tirelarni vergul/ikki nuqtaga | `seo_sahifalar.mjs` |

### 2.5. Tekshirib bo‘lmagan narsalar

- **Layout (check.mjs)** ishlamadi — chet va sparse tekshiruvlari yo‘q.
- Nav havolalari (`/ustozlar`, `/fanlar`…) mahalliy serverda `_redirects` ishlamagani uchun tekshirilmadi.
- Faqat ikki namuna (`jh.html`, `jh/m01.html`) tekshirildi; qolgan fan va mavzu sahifalari bir shablondan bo‘lgani uchun xuddi shu natijani berishi kutiladi, lekin uzun nomli fanlar (mobil qatorlar) alohida ko‘rilmadi.
- Google tomonidan qanday ko‘rinishi (Rich Results, `isAccessibleForFree:false` paywall belgisi) bu vositada tekshirilmaydi.

---

## 3. Umumiy jadval

| Ko‘rsatkich | Mehmon Boshi (`index.html`) | Fan (`fan/jh.html`) | Mavzu (`fan/jh/m01.html`) |
|---|---|---|---|
| consistency: FAIL / WARN | 74 / 15 (ko‘pi Shadow DOM sababli soxta) | 82 / 26 | 128 / 34 |
| shundan haqiqiy, takrorsiz FAIL (taxminiy) | ~12 | ~10 | ~14 |
| copy-lint: FAIL / WARN | 0 / 0 (faqat 12 so‘z o‘qildi) | 0 / 1 | 0 / 1 |
| check.mjs (layout) | ishlamadi | ishlamadi | ishlamadi |
| perf | FAIL (CSS 670 KiB; 3 ta /api — mahalliy) | WARN | WARN |
| LCP / layout shift | 92–112 ms / 0,000 | yengil / 0,000 | yengil / 0,000 |
| 320 da chetdan chiqish | yo‘q | yo‘q | yo‘q (lekin collide bor) |
| Ko‘z bahosi (10 ballik, figma.com/x.ai darajasiga nisbatan) | **6/10** — o‘ziga xos, brendli, lekin ekran ritmi, cookie oynasi va asosiy amal bo‘shashgan | **4/10** — o‘qiladi, lekin karta ko‘rinmaydi, brendsiz, tugma pastda | **4/10** — mazmun boy, lekin devor ustma-ust tushadi, kartalar ko‘rinmaydi |

**Xulosa.** Bosh vizual jihatdan kuchli, muammolari asosan ritm (bob = ekran), cookie oynasi, fokus va harakat qoidalarida. SEO sahifalarining eng katta va eng arzon tuzatiladigan muammosi bitta: `seo_sahifalar.mjs` dagi uslub qorong‘i fon uchun yozilgan, sahifa esa och — shu bitta joy tuzatilsa kartalar, devor va savollar ko‘rinadigan bo‘ladi. Ikkala tur uchun umumiy: asosiy amalning nomi bitta bo‘lishi («Telegram bilan kirish»), nav va kontent bir chetda turishi, klaviatura fokusi ko‘rinishi.
