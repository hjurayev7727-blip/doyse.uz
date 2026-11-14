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

Taklif (qilinmagan, egasi qarori kerak): xavfsiz sinov uchun alohida baza — Supabase branch yoki prod nusxasi — va `aplus-preview` ning `DATABASE_URL`/`SUPABASE_SECRET_KEY` sirlarini o'sha bazaga yo'naltirish. DOYSE'dagi `sinov.doyse.uz` kabi.

## Qaytarish (15 daqiqa ichida)

```bash
cd apps/aplus && npx wrangler rollback --name aplus
```

## Eski yo'lni yopish (birinchi muvaffaqiyatli prod'dan keyin, egasi tasdiqlasa)

1. `migratsiya/prod-deploy-kod.sh` boshiga: `aplus` uchun `QAYTARISH=1` bo'lmasa to'xtash va yangi buyruqni ko'rsatish (`ilmiy` ochiq qoladi).
2. `migratsiya/preview-deploy.sh` dagi A+ qatorini olib tashlash (Ilmiy qoladi).
3. Shundan keyin asosiy manba — `apps/aplus`. `scripts/sinx-aplus.sh` faqat favqulodda (eski papkada qilingan ishni olib kelish) uchun qoladi; `apps/aplus` ga to'g'ridan-to'g'ri tahrir ruxsat bo'ladi, `sinx-aplus-patch.py` esa endi kerak bo'lmaydi.
4. 4-bandagi eski papka tekshiruvi ishlashda davom etadi: kimdir eski papkada commit qilsa, deploy to'xtaydi.
