# @doyse/admin — admin.doyse.uz

DOYSE shtabi va A+ admini bitta ish panelida (Next.js 16, Cloudflare Workers + OpenNext). 8-poll (15.11) qarorlari bo'yicha.
Amallar ro'yxati, xavf darajalari, matnlar qayerda turishi: [docs/ADMIN-INVENTAR.md](../../../docs/ADMIN-INVENTAR.md). Skrinshotlar (soxta ma'lumot): [skrinshot/](skrinshot/).

## Ekranlar (v2, 15.11 kechki 8-poll — dizayn: [dizayn/namuna-v2](../dizayn/namuna-v2/index.html), «A · keng»)
| Yo'l | Nima |
|---|---|
| `/` | Bosh sahifa: 4 ta asosiy raqam (DOYSE / A+ bo'lingan, kechagiga nisbatan), 14 kunlik tushum grafigi, «Javob kutmoqda» — cheklar, guruhga kirish so'rovlari, shikoyatlar, ustoz arizalari, Akademiya so'rovlari joyida tugmalar bilan |
| `/odam?q=` | Qidiruv (ism, @username, Telegram ID; DOYSE + A+ birga). Bitta odam topilsa — darhol kartasi |
| `/odam/<tg>` | Yagona karta: DOYSE va A+ holati, to'lovlar, 14 kunlik faollik, jurnal; tugmalar: Premium ber/qisqartir/ol, guruhga qo'sh, guruhni almashtir, xabar yoz, bloklash |
| `/tolovlar?holat=` | Tablar (kutilmoqda / tasdiqlangan / rad / qaytarilgan), chek rasmi, tekshiruv belgilari (summa, rasm yo'q, takror, oldin rad, soxta chek tarixi), tasdiq/rad; oy tushumi, tariflar (A+ yoq/o'chir), promo-kodlar, ustozlar ulushi |
| `/guruhlar?t=` | Guruhlar va ustozlar: DOYSE guruhlari (bepul/faqat Premium, a'zolar va jamoalar, kirish/o'tish so'rovlari, taklif havolasi, sig'im, masofaviy, ism belgilari, obunalar), A+ guruhlari (a'zo qo'shish/ko'chirish/chiqarish, muddat uzaytirish, guruhga xabar, nusxa, arxiv), ustozlar (arizalar, seminar ustozlari, sayt ustozlari — blok/VIP, ulushlar, A+ xodimlari) |
| `/kontent?t=` | Fanlar (ochish/sinov/yopish, nom, ochiq mavzular), savollar muharriri (qidiruv, yangi/tahrir/yashirish/aslga qaytarish), shikoyatlar (DOYSE, A+, o'yin katalogi), yangiliklar va qoralamalar, o'yinlar/katalog/video navbati, A+ musobaqalar va e'lonlar |
| `/xabarlar?t=` | DOYSE ommaviy xabar (auditoriya soni → o'zimga sinov → yuborish, tarix), guruh chatiga post, DHN jadvali/tadbir/«qaytish» taklifi, A+ ommaviy xabar (qoralama, namuna, reja, partiya, o'chirish), lidlar va yordam suhbatlari, bot matnlari |
| `/statistika?t=` | Bugun paneli va ustozlarga kunlik hisobot, faollik/faol emaslar/fan natijalari, server holati va xatolar, sayt statistikasi, A+ ko'rsatkichlari va jurnali, manbalar va hamkorlar, liga qayta hisobi va arxiv, zaxira (snapshot, tiklash) |
| `/matnlar?t=` | Sozlamalar va matnlar: DOYSE tarifi, Payme tayyorligi, A+ tariflari, to'lov usullari, imtihon sanasi, promo-kodlar, bot/webhook holati, fan nomlari, bot matnlari |
| `/matnlar/bot` | DOYSE bot matnlari (uz/ru/en) |
| `/jurnal` | Panel jurnali: filtr (tomon, amal/odam, sana), sahifalash, odam kartasiga havola |
| `/b/<bo'lim>`, `/amal/<side>/<amal>` | «Boshqa amallar» zaxirasi: hamma 291 amal umumiy formada (asosiy yo'l emas) |

Qaysi amal qaysi ekranda: [docs/ADMIN-EKRANLAR.md](../../../docs/ADMIN-EKRANLAR.md) (yasaladi: `node apps/admin/scripts/ekranlar.mjs`; test ekrandagi amal nomlarini ro'yxat bilan solishtiradi).
Seminar, doska, pult va vazifalar — ustozlarning dars vositasi (8-poll №7): panelga ekran qilinmagan, `doyse.uz/panel` da va zaxira formada.

Har tugma mavjud amalni chaqiradi: kerakli maydonlar (kunlar, sabab, guruh, matn) tasdiq oynasida so'raladi, «hozir / keyin» ko'rsatiladi, xavfli amalda «tushundim» belgisi majburiy, natija jurnalga yoziladi. Yangi o'qishlar: DOYSE `adm.home`, `adm.queue`, `adm.groups` (+ `adm.user` kengaydi), A+ `r.daily`, `r.receipt`.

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
