# DOYSE xavfsizlik auditi — 28.11.2026 («vibe code security», 18 band)

Ofis kartasi: **DOY-0030**. Audit faqat o'qish bilan bajarildi: kod o'zgartirilmadi, commit va deploy qilinmadi, masofaviy bazaga so'rov yuborilmadi.

Qamrov: `apps/api` (Cloudflare Worker), `apps/telegram` (m6 Mini App), `apps/web` (sayt), `apps/admin`, `apps/aplus` (A+, Next.js + Supabase/D1). Asosiy topilmalar qo'lda qayta tekshirildi (`fayl:qator` havolalari 28.11 holatidagi `main` bo'yicha).

## Qisqa xulosa

**Kritik teshik topilmadi.** Asosiy mudofaa to'g'ri qurilgan: initData HMAC, Cloudflare Access orqali admin, `.bind()` bilan SQL, 86 jadvalning hammasida RLS, kodda va git tarixida haqiqiy sir yo'q.

Tuzatishga arziydigan 8 ta xavf (muhimligi bo'yicha):

| # | Xavf | Jiddiylik | Joy |
|---|------|-----------|-----|
| 1 | Ustoz/admin parol xeshi zaif (300× SHA-256) | yuqori | `apps/api/src/auth.mjs:14-18` |
| 2 | Mini App va sayt `/*` CSP da `script-src 'unsafe-inline'` | o'rta | `apps/telegram/src/_headers:3`, `apps/web/site/_headers:2,66` |
| 3 | Sayt sessiyasi 1 yil, token JS xotirasida (XSS bo'lsa o'g'irlanadi) | o'rta | `apps/api/src/sayt.mjs:155,170` |
| 4 | `od.cmd`/`od.sv` auth siz, limit siz D1 ga yozadi (ochiq dars pulti) | o'rta | `apps/api/src/od.mjs:25,63` |
| 5 | Login yo'llari limiti faqat bitta izolyat xotirasida (`rateOk`) | o'rta | `apps/api/src/index.mjs:267-270` |
| 6 | A+ da to'liq CSP va HSTS yo'q | o'rta | `apps/aplus/next.config.ts:15-21` |
| 7 | `sj_giper_aplus` RPC `anon` ga ochiq — Telegram ID bo'yicha a'zolik/to'lovni bilish mumkin | past–o'rta | `apps/aplus/supabase/migrations/20261124000130_giper_aplus_check.sql:28` |
| 8 | `shr.put` rasmni magic-byte siz qabul qiladi, `nosniff` siz beradi | past–o'rta | `apps/api/src/share.mjs:24-26,72-75` |

Qolganlari past darajada (constant-time solishtirish, `E()` siz bir nechta server matni va h.k.) — har band ichida ko'rsatilgan.

---

## 18 band

### 1. API kalitlar kodda yoki klientda — **yaxshi**
- Tracked fayllarda `sk-ant-`, `sk-`, `AIza`, `bot…:AA…`, `ghp_`, private key, `service_role` JWT naqshlari topilmadi.
- Maxfiy kalitlar `wrangler secret put` orqali (`apps/api/wrangler.toml:47,59,65,68,75` izohlari).
- `apps/api/wrangler.toml:74` `HUB_ANON_KEY = "sb_publishable_…"` — ochiq (publishable) kalit, RLS bor ekan maqbul.
- Klient bundle'larida (`apps/telegram/dist`, `apps/web/site`, `apps/aplus/.open-next/assets`) faqat Supabase publishable kaliti (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
- `apps/aplus/wrangler.jsonc:26` `TELEGRAM_BOT_TOKEN: "0:sinov-soxta-token"` — soxta, faqat sinov muhiti.
- Tavsiya: amal yo'q.

### 2. `.env` git'da yoki dist'da — **yaxshi**
- `.gitignore`: `.dev.vars`, `.env*`, `scripts/sinov.env`, `apps/api/.wrangler.sinov.toml`.
- Git tarixida (450 commit) hech qachon qo'shilgan env fayl: faqat `apps/admin/.env.example` (sirsiz, dev bayroqlari va Telegram ID).
- `apps/telegram` deployi `.env`, `.dev.vars`, `*.sql` ni bloklaydi (`deploy-mini.sh:33`).
- Past: `apps/web/site` to'liq yuklanadi (`deploy-doyse.sh:69`), `.assetsignore` yo'q. Hozir `.env`/`.md`/`.bak` yo'q, lekin kelajakda tasodifan tushishi mumkin. Tavsiya: `.assetsignore` qo'shish.

### 3. Admin yo'llari yashirin/himoyalangan — **yaxshi**
- Admin faqat «yashirin manzil»ga tayanmaydi.
- `/api` dagi `ADMIN[a]` amallari uchun `authOf(tok)` majburiy (`apps/api/src/index.mjs:294-310`); to'liq admin tokeni faqat `SAYT_ADMINS` dagi Telegram ID ga beriladi (`auth.mjs:84-89`); parol bilan admin prodda o'chiq (`auth.mjs:151-153`).
- admin.doyse.uz: Cloudflare Access JWT (RS256, `iss`, `aud`, `exp`) tekshiriladi (`packages/api/src/admin-access.ts:25-36`, `apps/api/src/admingw.mjs:263-278`), `apps/admin` ham `jose` bilan qayta tekshiradi (`apps/admin/src/lib/auth.ts:62-72`), har chaqiruvdan oldin `requireAdmin()` (`apps/admin/src/lib/doyse.ts:22`).
- Ustoz huquqlari — ruxsat ro'yxati, standart holatda taqiq (`scope.mjs`).
- Past: `apps/web/site/robots.txt` faqat `/shtab` ni yopadi; `panel.html`, `od/pult.html` indekslanishi mumkin. Tavsiya: `robots.txt` ga qo'shish.

### 4. Login: Telegram initData HMAC, muddat — **yaxshi** (past kamchiliklar)
- HMAC to'g'ri: `hmac(hmac('WebAppData', token), dcs)`, `hash` chiqarib tashlanadi, kalitlar tartiblanadi, vaqtga chidamli `same()` (`apps/api/src/tg.mjs:1500-1525`).
- `auth_date` muddati 24 soat (`tg.mjs:1520`).
- `initDataUnsafe` faqat UI uchun (`apps/telegram/src/m6.js:520`), serverda ishonilmaydi. Dev yo'llari faqat `DEV_ROLES=1` + localhost `APP_URL` da; prodda `APP_URL = "https://doyse.uz"` (`wrangler.toml:50`).
- Google: RS256, `iss`, `aud`, `exp`, `email_verified` (`google.mjs:51`).
- Past: kelajakdagi `auth_date` cheklanmagan (A+ da `t - now <= 60` bor). 24 soat Mini App uchun biroz uzun — 1–6 soat yetarli.
- Past: Login Widget imzosi `===` bilan (`apps/api/src/sayt.mjs:288` `return sig === String(d.hash)`). Tavsiya: `safeEq`.
- **O'rta — sessiya muddati:** sayt tokeni 1 yil, har kirishda uzayadi (`sayt.mjs:155,170`); tokenlar cookie emas, JS xotirasida. CSRF xavfi yo'q, lekin XSS bo'lsa token o'g'irlanadi. Tavsiya: 30–90 kun yoki HttpOnly+Secure+SameSite cookie. Talaba tokeni 30 kun (`stok.mjs:5`), admin/ustoz 12 soat (`auth.mjs:7`) — maqbul.

### 5. Foydalanuvchi faqat o'z ma'lumotiga (IDOR) — **yaxshi** (namunaviy tekshiruv)
- Foydalanuvchi tokendan olinadi (`whoAuth`, `who`, `checkInitData`), mijoz yuborgan `pk`/`tg` ga ishonilmaydi (`premium.mjs:82-91`).
- Egalik tekshiruvi: `pay.check` `o.pk !== w.pk` (`premium.mjs:994`); `web.ug.save/del` `g.tg !== s.tg` (`sayt3.mjs:735,784`); `web.yng.k` (`yengil.mjs:60-62`); `web.cls.kick` `mine()` (`sinf.mjs:247`); `mem.team/kick/move` `m.gr !== g` (`a31.mjs:430,440,494`).
- Past: anonim seminar (`room.*`, `live.*`) ishtirokchi `sid`/`pid` bilan aniqlanadi — `sid` sizsa, boshqa talabaga «chiqib ketdi» belgisi qo'yilishi mumkin (dizayn bo'yicha).
- Noma'lum: ~480 amalning hammasi qatorma-qator ko'rilmadi.

### 6. Formalar validatsiyasi — **yaxshi** (past kamchiliklar)
- Umumiy tana chegarasi `MAX_BODY = 30000` (admin 2 MB), `Content-Length` oldindan tekshiriladi, JSON obyekt ekani tekshiriladi (`apps/api/src/index.mjs:193,510,518`).
- `str(v,max)` uzunlikni kesib, boshqaruv belgilarini tozalaydi (`util.mjs:74`, 47 joyda).
- Ariza: ism ≤60, `telClean`, ish ≤120, taklif ≤500 (`ariza.mjs:27-34`).
- Past: `ariza.mjs:42` matn Telegram HTML xabariga escape siz qo'shiladi (`<`/`&` xabarni buzadi). Tavsiya: `escHtml`.
- Past: `results.mjs:162` `n: b.name` uzunligi cheklanmagan. Tavsiya: `str(b.name,40)`.
- Funksional (xavfsizlik emas): avatar 300 KB ga ruxsat, lekin `m6.av.set` katta tana istisnolarida yo'q (`index.mjs:521-528`) — 30 KB dan katta rasm `big` bilan rad etiladi.

### 7. XSS (`innerHTML` + `E()`) — **yaxshi** (o'rta: mo'rt shartnoma)
- `E()` beshala belgini escape qiladi (`apps/telegram/src/m6.js:70`); saytda `esc()` (`apps/web/site/data.js:374`).
- Mini App src da 64 ta sink, saytda 379 ta. Ism, guruh, jamoa, chat, AI javoblari, reyting — `E()`/`esc()` dan o'tadi (masalan `m6y.js:148`, `m6xona.js:165`).
- O'rta: `m6.js:217` `today()` — `o.t`, `o.s`, `o.btn` xom HTML; escape chaqiruvchining zimmasida (hozir hammasi `E()` ishlatadi). Tavsiya: `today()` ichida `E()`.
- Past: `m6.js:593` `x.t` (tarif nomi), `m6y.js:159` `q.t` (quest matni), `talaba.html:1254` `ME.team` — server matni `E()` siz. Tavsiya: `E()` qo'shish.
- Worker HTML qaytarmaydi: `reply()` faqat `application/json` + `nosniff` (`index.mjs:197-201`). Next.js da `dangerouslySetInnerHTML` faqat statik kontent uchun.
- Eslatma: m6 fayllari hozir boshqa sessiyada (`namuna-2811`) o'zgaryapti — tuzatish o'sha ish tugagach yoki o'sha branchda qilinadi.

### 8. Rate limit — **qisman** (o'rta)
- Bor (D1 atomik hisoblagich, barcha izolyatlar uchun umumiy — `sayt4.mjs:45`): AI ustoz (IP bo'yicha kuniga 12, 4 s da 1, oylik `AI_BUDGET_USD` — `sayt4.mjs:433-440`), AI o'yin (`sayt4.mjs:545`), y8 AI (`y8.mjs:115-120`), kazus/dars AI (`kazus.mjs:60`, `dars.mjs:479`), sertifikat AI (`sert.mjs:63`), A+ AI (`consume_ai_quota`, kuniga 30), ariza (kuniga 3), avatar (soatiga 10), to'lov/chek/trial (`index.mjs:274`), sayt kirishi (`sayt.mjs:295`), xabar (`y9.mjs:243`).
- Parol login: 1 IP dan 5 xato → 15 daqiqa blok, hamma IP dan soatiga 30 xato → global blok (`auth.mjs:118-139`) — yaxshi.
- **O'rta:** `web.login.*`, `tg.alogin`, `web.tok` limiti faqat `rateOk` (izolyat xotirasi) bilan (`index.mjs:267-270`, `util.mjs:117`). Tavsiya: D1 `rl()` ga o'tkazish.
- **O'rta:** `od.cmd`/`od.sv` — limit yo'q (9-band).
- Past: `cerr` (`tg.mjs:1650`) faqat `rateOk`; AI kvotasi «o'qi-keyin-yoz» (atomik emas), 4 s atomik limit yopadi.
- Cloudflare Rate Limiting binding yo'q; WAF qoidalari tekshirilmadi (noma'lum).

### 9. Endpointlar autentifikatsiyasi — **qisman** (o'rta)
- ~287 ochiq amal, ~194 admin amali, ~20 xom HTTP yo'l. 46 ochiq amalda auth chaqiruvi yo'q — ko'pchiligi ataylab (katalog, sertifikat tekshiruvi, login boshlash, seminar kodi).
- **O'rta:** `od.cmd` va `od.sv` (`apps/api/src/od.mjs:25,63`) istalgan 16–40 belgili kalit bilan `od_*`/`odv_*` qatorlarini yaratadi (12 KB gacha, limit siz, o'chirilmaydi) — D1 ni to'ldirish mumkin. Kalitni bilgan har kim ochiq dars ekranini boshqara oladi (`apps/web/site/od/pult.html`). Kod izohida `shortcut:` deb belgilangan. Tavsiya: ustoz tokeni + D1 limit + eski qatorlarni tozalash.
- Past: `dk.new` (`doska.mjs:104`) 4 raqamli kod, `ipSlow` bor.

### 10. CORS — **yaxshi**
- Aniq ro'yxat: doyse.uz, www, dosye.pages.dev, admin, mini; origin faqat ro'yxatda bo'lsa qaytariladi, `Vary: Origin`, `Allow-Credentials` yo'q (`apps/api/src/index.mjs:184-209`). WebSocket ham origin tekshiradi (`:327`).
- Past: `/api/img/` `Access-Control-Allow-Origin: *` (`share.mjs:75`) — ochiq rasm uchun maqbul.
- Past: `EXTRA_ORIGIN` env (`index.mjs:346`) — prodda bo'sh ekanini tasdiqlash kerak.

### 11. Xavfsizlik headerlari / CSP — **qisman** (o'rta)
- Mini App `apps/telegram/src/_headers`: CSP, `frame-ancestors` (telegram.org, t.me, admin), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS bor. X-Frame-Options yo'q — to'g'ri (Telegram freymi).
- **O'rta:** Mini App `script-src 'self' 'unsafe-inline'` (`_headers:3`) — inline `onclick`/`<script>` lar sabab. Shu bilan bitta `E()` siz joy to'liq XSS ga aylanadi. Tavsiya: saytdagi 17.11 usuli — handlerlarni `data-act` ga ko'chirib, `'unsafe-inline'` ni olib tashlash.
- Sayt `apps/web/site/_headers`: `/`, `/panel`, `/shtab`, `/doska` da `'unsafe-inline'` yo'q (yaxshi), lekin umumiy `/*` (`:2`, `talaba.html` va boshqalar) va `/od/*` (`:66`) da bor. HSTS da `preload` yo'q (past).
- **O'rta:** A+ `apps/aplus/next.config.ts:15-21` — faqat `frame-ancestors`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; `script-src`/`default-src` va HSTS yo'q. `/_next/static` ga qo'llanishi noma'lum.
- Past: admin `apps/admin/next.config.ts:11-15` — `X-Frame-Options DENY`, `no-referrer`, `noindex`, `nosniff` bor; CSP va HSTS yo'q (Cloudflare Access orqasida).
- Tavsiya: prod headerlarini `curl -I` bilan tasdiqlash (jonli tekshirilmadi).

### 12. Debug rejimi / console log prodda — **yaxshi**
- Mini App `m6*.js` da `console.log/debug` 0 ta; esbuild minify (`apps/telegram/build.mjs:43-50`).
- eruda/vconsole, `?debug=1`, `DEBUG` bayrog'i, Telegram WebApp soxta stubi prodda yo'q.
- Source map: `telegram/dist`, `web/site`, `.open-next/assets` da `.map` va `sourceMappingURL` yo'q; `build_site.py:216` map'larni deploydan tashqariga (`apps/web/.map`) yozadi.
- Past: `index.html:325`, `talaba.html:496` `toast` fallback'ida `console.log`.

### 13. Bog'liqliklar (npm audit) — **yaxshi**
- `npm audit` (28.11): 0 critical, 0 high, **10 moderate**. Hammasi build/lint vaqtidagi zanjir: `glob` (GHSA-3g3m-2fjr-6pw4), `minimatch` (GHSA-g3hv-75wg-m249) → `@opennextjs/cloudflare`, `eslint-config-next`, `typescript-eslint`. Prod runtime'ga tushmaydi; `fixAvailable: false`.
- Versiyalar yangi: `next 16.4.5`, `react 19.2.8`, `wrangler ^4.157`, `@supabase/supabase-js ^2.117`.
- Tavsiya: upstream yangilanishini kutish; oyiga bir marta `npm audit`.

### 14. Keraksiz fayllar dist'da — **qisman** (past)
- `apps/telegram/dist` — faqat kerakli fayllar. `apps/aplus/public` — toza. `apps/admin/public` yo'q.
- `apps/web/site` to'liq yuklanadi: `od/pult.html` (9-band), `metodika.json`, `slides/index.json`, `r.html`, `diploma.html` ommaga ochiq — shaxsiy ma'lumot ko'rinmadi. Tavsiya: `.assetsignore` va keraksizlarni chiqarish.

### 15. Ma'lumotlar bazasi ruxsatlari va SQL injection — **yaxshi** (past–o'rta)
- SQL: ~40 template literal ko'rildi — barchasida qiymatlar `.bind()` bilan, interpolatsiya faqat ichki konstantalar yoki `?` placeholderlar (`mem.mjs:139`, `center.mjs:803`, `room.mjs:717`). A+ D1 builder identifikatorlarni `qi()` bilan qo'shtirnoqlaydi (`apps/aplus/src/lib/d1/client.ts:292-322`).
- Past (mo'rt naqsh): `v33.mjs:204` `wAtomic` `json_set` ifodasini string bilan yig'adi, `shop.equip` `'${id}'` qo'yadi (`v33.mjs:856`) — `id` oq ro'yxatdan tekshirilgan. Tavsiya: bind.
- Supabase: 86 jadvalning hammasida RLS, `anon`/`authenticated` dan `revoke all` (`20260929000001_init.sql:382-385`); `using (true)` faqat katalog jadvallarida. `service_role` faqat `server-only` fayllarda (`apps/aplus/src/lib/supabase/server.ts:1`, `env.ts:34`).
- **Past–o'rta:** `sj_giper_aplus(bigint)` `security definer`, `anon` ga ochiq (`20261124000130_giper_aplus_check.sql:28`) — istalgan Telegram ID bo'yicha A+ guruh a'zoligi va to'lov holati (`ok`/`review`/`no`) bilinadi. Tavsiya: faqat `service_role`.
- D1 da ixtiyoriy SQL konsoli yo'q; `bk.import` kalitlari regex bilan tekshiriladi (`ops.mjs:290`).

### 16. Parollar hashlanishi — **xavf** (yuqori)
- `apps/api/src/auth.mjs:14-18`: `hashPw` — 16 hex tuz + **300 marta SHA-256**. Baza sizsa, oflayn buzish arzon (GPU sekundiga milliardlab SHA-256).
- Solishtirish `===` (`auth.mjs:33,195`) — constant-time emas (xesh solishtirilgani uchun amaliy xavf kichik).
- Past: ustoz login sikli har ustoz uchun 300 xesh hisoblaydi (`auth.mjs:248-252`) — CPU DoS vektori.
- Yaxshi: prodda admin faqat Telegram orqali (`tgonly`); tokenlar xeshlab saqlanadi; A+ da `timingSafeEqual` (`apps/aplus/src/lib/secure-compare.ts:8`).
- Tavsiya: WebCrypto PBKDF2-SHA256 (≥100 000 iteratsiya), keyingi muvaffaqiyatli kirishda qayta xeshlash; `safeEq` bilan solishtirish.

### 17. Fayl yuklash (avatar R2) — **yaxshi** (past–o'rta)
- Avatar (`apps/api/src/avatar.mjs:47-53`): magic-byte (`fileKind`: jpg/png/webp), ≤300 KB, tasodifiy 16 belgili R2 kaliti, GET yo'li regex bilan, qat'iy `Content-Type` + `nosniff`, SVG yo'q, soatiga 10 ta.
- Taqdimot (`taqdim.mjs:181-197`): magic-byte (pdf/png/jpg/webp), PDF ≤20 MB, rasm ≤3 MB, kalit `<tg>/<rnd12>.<ext>`, `nosniff`.
- Chek (`premium.mjs:961-973`): prefiks + magic-byte, 2 KB–1,4 MB.
- **Past–o'rta:** `shr.put` (`share.mjs:24-26`) turni faqat mijoz yozgan `data:image/(jpeg|png)` prefiksidan oladi, magic-byte yo'q; `/api/img/` `nosniff` siz, `Allow-Origin: *`, 7 kun kesh bilan beradi (`share.mjs:72-75`). SVG o'tmaydi, shuning uchun XSS xavfi past. Tavsiya: `fileKind` + `nosniff`.
- Past: `ugImg` (`sayt3.mjs:810,1343`) o'qishda ham oq ro'yxat qo'yish.

### 18. Git tarixida sirlar — **yaxshi**
- 450 commit `git log -p -G` bilan skan qilindi (Anthropic, Google, Telegram bot, GitHub, private key, JWT, `*_SECRET/TOKEN = "…"` naqshlari).
- Topilganlari: `service_role` GRANT qatorlari (sir emas) va `apps/api/test/*.test.mjs` dagi test qiymatlari (`SECRET`, `CLICK_SECRET`) — soxta.
- gitleaks/trufflehog o'rnatilmagan; skan regex bilan qilindi.
- Tavsiya: GitHub repo private ekanini tasdiqlash; ixtiyoriy — `gitleaks` ni pre-commit hookga qo'shish.

---

## Qo'shimcha past topilmalar (webhook va ko'priklar)
- Telegram webhook secret `!==` bilan (`apps/api/src/tg.mjs:210`). Tavsiya: `safeEq`.
- Click: `sign_time` eskirgani tekshirilmaydi (`premium.mjs:1326-1343`); takrorni `status === 'paid'` qisman to'sadi. Payme — `safeEq` bilan, yaxshi.
- A+ ko'prigi: HMAC ±5 daqiqa bor, lekin eski yo'l `return safeEq(b.sec, k)` qolgan (`apbridge.mjs:26`) — kalitni tanada qabul qiladi. A+ yangilangan bo'lsa o'chirish.
- DOYSE cron'lari HTTP orqali ochiq emas (`scheduled()`); A+ cron va bot webhook `Bearer` + `secretEquals` bilan.

## Tekshirilmagan
- Prod javob headerlari jonli `curl -I` bilan olinmadi; Cloudflare WAF qoidalari.
- ~480 API amalining hammasi qatorma-qator (IDOR uchun namunaviy ko'rik).
- Saytdagi 379 ta HTML sinkining hammasi bittalab.
- WebSocket hub (`hub.mjs`) xabar avtorizatsiyasi; A+ har bir server action'ning zod sxemasi.
- Prodda haqiqatda qo'llangan Supabase migratsiyalari (Supabase advisors ishga tushirilmadi).

## Egasi qarorlari (28.11, 4 poll) va bajarilgani

Tuzatishlar `xavfsizlik-2811` branchida (worktree `.claude/worktrees/xavfsizlik-2811`). `main` ga birlashtirilmagan, deploy qilinmagan, Supabase migratsiyasi qo'llanmagan.

| Poll | Egasi tanlovi | Holat |
|------|---------------|-------|
| 1. Parol xeshi | PBKDF2 ga o'tkazish | ✅ `auth.mjs`: PBKDF2-SHA256 100 000 iteratsiya (`p2$` prefiksi), `safeEq` bilan solishtirish; eski xesh to'g'ri kirishda o'zi yangilanadi (admin `pw.g` o'zgarmaydi — `tg.alogin` buzilmaydi). Test: `test/xavf2811.unit.mjs` (7 tekshiruv), gate'ga qo'shildi. |
| 2. Limit/auth | od.* ustoz tokeni + limit; login limiti D1 ga; share rasm tekshiruvi | ✅ `index.mjs` `RL_IP`: `od.cmd` 900, `od.sv` 300, `od.st` 600 / 10 daq; `web.login.*`, `tg.alogin`, `web.tok`, `web.admtok` — 60 / 10 daq, IP bo'yicha D1 da. ✅ `ops.mjs` kvTtl: `od_`/`odv_`/`ods_` 30 kundan keyin o'chadi. ✅ `share.mjs`: `fileKind` imzo tekshiruvi + `nosniff`. ⏳ **Ustoz tokeni pultga — qilinmadi**: pult telefonda login'siz ochiladi (QR dagi kalit), token talab qilinsa pult UX'i (ustoz telefonda kirishi) o'zgaradi — alohida qaror kerak. |
| 3. CSP | Dizayn ishidan keyin | ⏳ Mini App va sayt `'unsafe-inline'` — `namuna-2811` tugagach. ✅ A+ (`apps/aplus/next.config.ts`): HSTS (`max-age=31536000; includeSubDomains`) va CSP ga `object-src 'none'; base-uri 'self'`. To'liq `script-src` (nonce) — Mini App CSP ishi bilan birga. |
| 4. Gigiena | Sessiya 90 kun; sj_giper_aplus; safeEq + E() + escHtml; .assetsignore + robots | ✅ `sayt.mjs`: sessiya 90 kun (faol foydalanuvchida har kuni uzayadi; 1 yillik eski sessiyalar ham 90 kunga tushadi) — 18.11 dagi «1 yil» qarori o'rniga. ✅ `safeEq`: Login Widget (`sayt.mjs`), Telegram webhook (`tg.mjs`). ✅ Migratsiya fayli `20261128000150_giper_aplus_revoke_anon.sql` — **qo'llashdan oldin** `SULTONJURAEV.UZ/sayt/api/_giper.js` dagi `BOT_DB_KEY` maxfiy (`sb_secret_…`) kalit ekanini tasdiqlash kerak; publishable bo'lsa GIPER boti hammani «review» ga yuboradi. ✅ `robots.txt`: `/panel`, `/od/pult.html`, `/doska` yopildi. ✅ `.assetsignore` o'rniga (Pages uni o'qimaydi): `scripts/deploy-doyse.sh` `apps/web/site` da `.env*`, `.md`, `.bak`, `.sql`, `.map`, `.pem`, `.key` bo'lsa deployni to'xtatadi. ⏳ `E()` (`m6.js:217,593`, `m6y.js:159`) — m6 dizayn ishidan keyin. |

Tekshiruv natijasida bekor qilingan topilmalar:
- `ariza.mjs:42` (escHtml yo'q) — **yolg'on**: `notifyTeachers` → `t()` barcha qiymatlarni o'zi escape qiladi (`i18n.mjs:420`).
- `talaba.html:1254` `ME.team` — **xavfsiz**: `v3ShareSheet` `sub` ni canvas'ga chizadi, HTML ga emas.
- `metodika.json`, `r.html` — kerakli fayllar (`games.js`, `_redirects` ishlatadi), o'chirilmadi.

Testlar (serversiz gate, `GATE_UNIT=1`): barchasi o'tdi, faqat `o3mini.unit.mjs` worktree'da yig'ilgan `apps/web/site/oyin3core.js` yo'qligi sababli yiqildi (gitignore'dagi build fayli, o'zgarishga aloqasi yo'q). `audit.unit.mjs` sessiya muddati tekshiruvi 90 kunga yangilandi. Worker e2e testlari (`sayt.e2e` va h.k.) sandbox port ochishga ruxsat bermagani uchun yurgizilmadi — sinov saytida tekshirish kerak, ayniqsa login limiti (60/10 daq) bir NAT ortidagi sinf uchun.

## Tuzatish tartibi (taklif)
Tuzatish faqat egasi poll orqali tanlagandan keyin, `main` dan alohida branchda; prodga chiqarish faqat egasi «chiqar» deganda.
1. Parol xeshi → PBKDF2 (1-band jadvali #1).
2. `od.*` auth + limit, login limitlari D1 ga (#4, #5).
3. CSP `'unsafe-inline'` ni Mini App va sayt `/*` dan olib tashlash (#2) — m6 dizayn ishi tugagach.
4. Sessiya muddati qisqartirish (#3), A+ CSP/HSTS (#6), `sj_giper_aplus` (#7), `shr.put` (#8).
5. Past topilmalar bitta «gigiena» commit'ida (`safeEq`, `E()`, `escHtml`, `.assetsignore`, `robots.txt`).
