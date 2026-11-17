# A+ ni monorepodan chiqarish (15.11.2026)

A+ (`apps/aplus`, Next.js 16 + OpenNext, Cloudflare Worker `aplus`) endi DOYSE bilan bitta repodan chiqariladi: bitta kod, bitta deploy tartibi.

## Buyruqlar (o'z terminalingizda, `EKOTIZIM/doyse.uz` ichida)

```bash
sh scripts/deploy-aplus.sh sinov
```

```bash
sh scripts/deploy-aplus.sh prod
```

`QURUQ=1` qo'shilsa — tekshiruvlar, build va `wrangler deploy --dry-run` yuradi, hech narsa chiqarilmaydi.

Build Google Fonts'ni yuklaydi, shuning uchun Claude sandbox'ida emas, o'z terminalingizda yurgiziladi.

## Skript nimani tekshiradi

1. Faqat `main` branch, papka toza (commit qilinmagan fayl yo'q).
2. HEAD oxirgi A+ prodni (`aplus-prod` tegi) o'z ichiga oladi.
3. Prod faqat sinovdan keyin: `aplus-sinov` tegidan beri A+ kodi (`apps/aplus`, `packages`, lock fayl) o'zgarmagan bo'lishi shart. DOYSE commitlari A+ sinovini bekor qilmaydi.
4. Eski papka (`aplus-yagona`, `yagona-tizim`) da bizda yo'q commit yoki commit qilinmagan kod bo'lsa — to'xtaydi: avval `sh scripts/sinx-aplus.sh`.
5. Test darvozasi: `turbo run test --filter=@doyse/aplus` (vitest 80 fayl / 611 test, `next typegen`, `tsc`).
6. Sirlar: build'ga faqat ochiq `NEXT_PUBLIC_*` qiymatlar beriladi (`scripts/.env.aplus`, gitda yo'q; birinchi marta eski `.env.local` dan uch qator avtomatik olinadi). Build'dan keyin worker kodiga sir yozilgan bo'lsa — to'xtaydi.
7. Chiqarishdan oldin Cloudflare'da kerakli sirlar borligi tekshiriladi (faqat nomlari o'qiladi).
8. DOYSE teglaridan alohida teglar: `aplus-sinov`, `aplus-prod`.

## Eski yo'ldan muhim farq

Eski skript (`migratsiya/prod-deploy-kod.sh aplus`) `aplus-yagona/.env.local` ichidagi **barcha sirlarni** (bot tokeni, baza paroli, Payme, AI kaliti) worker kodiga yozib yuborgan — OpenNext `.env*` fayllarini bundle'ga qo'shadi. Yangi skript buni qilmaydi: sirlar faqat Cloudflare'da. 15.11 da tekshirildi: `aplus` workerida 15 ta sir bor (`.env.local` dagi hammasi va `YAGONA_ID`), ya'ni kod ishlashi uchun hech narsa yetishmaydi.

## Sinov muhiti

Alohida A+ sinov sayti yo'q. Eng yaqini — `aplus-preview` (wrangler.jsonc `env.preview`, 04.11 da yaratilgan):

- cron yo'q, bot/Payme/AI sirlari berilmagan — foydalanuvchiga xabar yubormaydi, to'lov olmaydi, AI tokeni sarflamaydi;
- **lekin baza — PROD** (`DATABASE_URL` bir xil). Sinovda ma'lumot yaratmang/o'zgartirmang, faqat sahifalarni ko'ring;
- bot tokeni yo'qligi sabab Telegram orqali kirish ishlamasligi mumkin.

15.11: alohida sinov bazasi ochildi — Supabase `aplus-sinov` + Worker `aplus-sinov` (`sh scripts/deploy-aplus.sh sinovbaza`), faqat admin-sinov paneli uchun (docs/ADMIN-SINOV.md). `aplus-preview` hali ham PROD bazasida.

## Qaytarish (15 daqiqa ichida)

```bash
cd apps/aplus && npx wrangler rollback --name aplus
```

## Eski yo'lni yopish (birinchi muvaffaqiyatli prod'dan keyin, egasi tasdiqlasa)

1. `migratsiya/prod-deploy-kod.sh` boshiga: `aplus` uchun `QAYTARISH=1` bo'lmasa to'xtash va yangi buyruqni ko'rsatish (`ilmiy` ochiq qoladi).
2. `migratsiya/preview-deploy.sh` dagi A+ qatorini olib tashlash (Ilmiy qoladi).
3. Shundan keyin asosiy manba — `apps/aplus`. `scripts/sinx-aplus.sh` faqat favqulodda (eski papkada qilingan ishni olib kelish) uchun qoladi; `apps/aplus` ga to'g'ridan-to'g'ri tahrir ruxsat bo'ladi, `sinx-aplus-patch.py` esa endi kerak bo'lmaydi.
4. 4-bandagi eski papka tekshiruvi ishlashda davom etadi: kimdir eski papkada commit qilsa, deploy to'xtaydi.

## Domen: huquq.doyse.uz (16.11, egasi qarori)

Kodda: `apps/aplus/wrangler.jsonc` — Custom Domain `huquq.doyse.uz`, `workers_dev: true` (aniq; routes bo'lsa wrangler uni o'chirib yuboradi), preview/sinov domenni meros olmaydi (`routes: []`). `apps/aplus/cf-redirect.ts` — eski `aplus.hjurayev7727.workers.dev` ga GET/HEAD → 301 `huquq.doyse.uz` (yo'l va so'rov saqlanadi); `/api/*` (Telegram webhook, DOYSE uzatgan Payme, `/api/doyse` ko'prigi, cron) va `/auth/*` eski hostda ham ishlaydi. Prod build `NEXT_PUBLIC_SITE_URL=https://huquq.doyse.uz` bilan (bot tugmalari, Payme qaytish, OG). Prod deploy domen ochilmasa to'xtaydi.

Tartib (qadamlar ketma-ket, har biri oldingisidan keyin):

1. **Cloudflare → Workers & Pages → `aplus` → Settings → Domains & Routes → Add → Custom domain → `huquq.doyse.uz`.** Tekshirish: `https://huquq.doyse.uz/app` hozirgi A+ ni ochadi. (DNS yozuvini Cloudflare o'zi yaratadi; shu nomda eski DNS yozuvi bo'lsa avval o'chiriladi.)
2. **Supabase (A+ prod loyihasi) → Authentication → URL Configuration:** Site URL = `https://huquq.doyse.uz`; Redirect URLs ga qo'shing: `https://huquq.doyse.uz/**` (eski workers.dev qatorini hozircha qoldiring). Google bilan kirish shunga bog'liq.
3. `sh scripts/deploy-aplus.sh sinov`, bosib ko'ring, keyin `sh scripts/deploy-aplus.sh prod`.
4. **BotFather (@aplushuquq_bot):** `/mybots` → bot → Bot Settings → *Configure Mini App* → URL `https://huquq.doyse.uz/tg`; *Menu Button* → URL `https://huquq.doyse.uz/tg`; `/setdomain` → `huquq.doyse.uz` (saytdagi Telegram Login vidjeti uchun). Eski URL lar 301 bilan ishlayveradi, lekin manzil qatorida taxallus ko'rinmasligi uchun almashtiring.
5. Webhook eski hostda qoladi (POST /api/bot yo'naltirilmaydi, foydalanuvchiga ko'rinmaydi). Ko'chirish ixtiyoriy va faqat 6-qadamdan keyin.
6. Bir-ikki kun ishlagach (to'lov va DOYSE saytidagi A+ bo'limi `huquq.doyse.uz/api/doyse` orqali tekshirilgach): `apps/api/wrangler.toml` dagi `APLUS_PAYME_URL` va `APLUS_URL` ni `https://huquq.doyse.uz…` ga almashtirib API ni chiqaring. Shungacha almashtirmang — domen ishlamasa A+ to'lovlari uziladi. **Bajarildi 17.11** (ikkala host `/api/doyse` va `/api/pay/payme` da bir xil javob berdi).

Eslatma: sessiya cookie'lari hostga bog'langan — eski manzilda kirgan veb foydalanuvchilar yangi manzilda bir marta qayta kiradi (Mini App initData bilan o'zi kiradi).

## Ortiqcha ochiq nusxalar (16.11)

- **`dosye.pages.dev` → `doyse.uz`, `doyse-mini.pages.dev` → `mini.doyse.uz`** — Cloudflare Bulk Redirects (Pages uchun rasmiy usul; kodga, sinovga va Workers so'rov limitiga ta'sir qilmaydi). Cloudflare → Account → Rules → Bulk Redirects → Create list `pages-dev` → 2 qator: Source `dosye.pages.dev` → Target `https://doyse.uz`; Source `doyse-mini.pages.dev` → Target `https://mini.doyse.uz`; har birida 301, *Preserve query string* ✓, *Subpath matching* ✓, *Preserve path suffix* ✓, **Include subdomains ✗** (shunda `sinov.dosye.pages.dev`, `sinov.doyse-mini.pages.dev` va hash-li preview URLlar tegilmaydi). Keyin Create Bulk Redirect Rule → shu listni tanlab Deploy. Tekshirish: `curl -sI https://dosye.pages.dev/x?a=1` → `301 location: https://doyse.uz/x?a=1`; `curl -sI https://sinov.dosye.pages.dev/` → 200.
- **`aplus-preview.hjurayev7727.workers.dev`** — Cloudflare → Workers & Pages → `aplus-preview` → Settings → Domains & Routes → workers.dev → *Enable Cloudflare Access* (yoki Zero Trust → Access → Applications → Self-hosted, domen `aplus-preview.hjurayev7727.workers.dev`, policy: Allow, Emails = egasi email). Shundan keyin sinov faqat brauzerda email kodi bilan ochiladi; Telegram ichida preview ochilmaydi.
