# @doyse/admin — admin.doyse.uz

DOYSE shtabi va A+ admini bitta ish panelida (Next.js 16, Cloudflare Workers + OpenNext). 8-poll (15.11) qarorlari bo'yicha.
Amallar ro'yxati, xavf darajalari, matnlar qayerda turishi: [docs/ADMIN-INVENTAR.md](../../../docs/ADMIN-INVENTAR.md). Skrinshotlar (soxta ma'lumot): [skrinshot/](skrinshot/).

## Ekranlar
| Yo'l | Nima |
|---|---|
| `/` | Ko'rsatkichlar: DOYSE va A+ foydalanuvchilar, faol Premium, shu oy to'lovlari, faol guruhlar |
| `/foydalanuvchi` | Telegram ID yoki ism bo'yicha qidiruv; `/foydalanuvchi/<tg>` — ikki tomondagi holati |
| `/tolovlar` | Cheklar navbati (DOYSE + A+): har qatorda Tasdiqlash / Rad etish |
| `/b/odamlar`, `/b/kontent`, `/b/xabar`, `/b/nazorat` | 4 bo'lim: DOYSE 192 + A+ 90 amal, qidiruv va filtr (ko'rish / o'zgartirish / xavfli) |
| `/amal/<doyse|aplus>/<amal>` | Har bir amal: forma → tasdiq oynasi → natija (jadval) |
| `/matnlar` | Fan nomlari, tarif, A+ bot matnlari — «hozir / keyin» bilan |
| `/matnlar/bot` | DOYSE bot matnlari (uz/ru/en): tahrir, «asl holiga qaytarish»; o'rinbosar va HTML tekshiriladi |
| `/jurnal` | Panel orqali qilingan har o'zgartirish: kim (email + Telegram ID), qachon, nima, oldin/keyin, qabul qiluvchilar soni |

## Qanday ishlaydi
- Kirish: Cloudflare Access → `Cf-Access-Jwt-Assertion`. Admin ilova, DOYSE Worker va A+ — uchalasi JWT ni o'zi tekshiradi; email `ADMIN_EMAILS` orqali Telegram ID ga, u `SAYT_ADMINS` da bo'lishi shart. A+ da qo'shimcha: `profiles.role = admin`.
- DOYSE: Service Binding `DOYSE` → `POST /api/admin/call` (`apps/api/src/admingw.mjs`) → mavjud 188 amal + yangi `adm.*`. Har yozuv amali jurnalga (kv `aj_*`), eski jurnal (`al_*`) ham.
- A+: Service Binding `APLUS` → `POST /api/admin/<amal>` (`apps/aplus/src/app/api/admin`) → A+ ning mavjud server-action'lari egasi nomidan (huquq, `admin_log`, bot xabarlari o'zgarishsiz). Natija umumiy jurnalga ham yoziladi.
- Admin ilovasida maxfiy kalit yo'q (Supabase kaliti ham).
- Amallar ro'yxati: `packages/api/src/admin-registry.ts` — `node apps/admin/scripts/registry.mjs` yasaydi (inventar + handler kodidan).

## Lokal
```bash
npm install --cache "$TMPDIR/npmcache"
ADMIN_DEV=1 ADMIN_MOCK=1 SAYT_ADMINS=1912830573 npx next dev apps/admin -p 3030
```
`ADMIN_DEV=1` — faqat `next dev` + localhost. `ADMIN_MOCK=1` — soxta ma'lumot. Lokal Worker bilan: `DOYSE_API_URL=http://127.0.0.1:8787` (Worker `DEV_ROLES=1`, `APP_URL` localhost).

## Sinovga chiqarish — [docs/ADMIN-SINOV.md](../../../docs/ADMIN-SINOV.md) (`scripts/deploy-admin.sh sinov|prod`)

## Reliz kuni (egasi)
1. doyse-api va aplus Worker'lariga vars: `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD_ADMIN` (Access «admin» ilovasining AUD tegi), `ADMIN_EMAILS="email=1912830573"` (+ aplus'ga `SAYT_ADMINS`). Bo'lmasa ikkalasi ham hammaga «auth» qaytaradi (yopiq).
2. doyse-admin: `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD_ADMIN`, `ADMIN_EMAILS`, `SAYT_ADMINS` (`wrangler.jsonc`); `cd apps/admin && npx opennextjs-cloudflare build && npx wrangler deploy`.
3. admin.doyse.uz domenini Pages `dosye` dan `doyse-admin` Worker'iga o'tkazish. `admin.doyse.uz/api*` yo'li doyse-api da qoladi — admin ilovasi `/api` ishlatmaydi.

## Reliz oldidan sinov muhitida tekshirish (lokalda sinab bo'lmagan)
- [ ] Cloudflare Access: haqiqiy `Cf-Access-Jwt-Assertion` admin ilovada, doyse-api va aplus da qabul qilinadi; boshqa email bilan — «Ruxsat yo'q» / `auth`.
- [ ] Service Binding'lar: `DOYSE → doyse-api`, `APLUS → aplus` (admin Worker'idan so'rov internetga chiqmaydi).
- [ ] A+ yozuv amallari haqiqiy (sinov) Supabase bilan: kamida `grantPremium`, `approvePayment`, `rejectPayment`, `saveBotTexts`, `messageGroup` (sinov guruhida) — natija, `admin_log` va umumiy jurnal (`/jurnal`).
- [ ] A+ o'qishlari (`r.*`): `admin_stats()` service role bilan ishlaydi (ichida admin tekshiruvi bo'lsa — ruxsat kerak).
- [ ] DOYSE bot matni: `/matnlar/bot` da bitta matnni o'zgartirib, botda ko'rinishi (≤ 1 daqiqa) va «asl holiga qaytarish».
- [ ] Worker hajmi (gzip) < 3 MB: `apps/api` — 15.11 da 2.76 MB.

Lokalda sinalgan: DOYSE gateway prod D1 nusxasida (ko'rsatkichlar, qidiruv, karta, `plan.set`, fan nomi, jurnal, kirishsiz rad); admin ekranlari soxta ma'lumot bilan.
