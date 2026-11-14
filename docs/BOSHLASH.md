# doyse.uz — boshlash yo'riqnomasi

Bu repo DOYSE va A+ loyihalarining umumiy uyi. Hozir 1-bosqich: DOYSE kodi nusxalangan, prod hali **eski repodan** chiqariladi.

## Nima qayerda

| Papka | Nima | Holat |
|---|---|---|
| `apps/api/` | DOYSE serveri: Worker (`src/`), baza sxemasi, testlar (`test/`), skriptlar | Eski repodan nusxa; `.manba-commit` da qaysi commitdan |
| `apps/web/` | doyse.uz sayti: `site/` (chiqadigan fayllar), manba `dizayn/platforma-v6/` | Eski repodan nusxa |
| `apps/telegram/` | Mini App (`mini.doyse.uz`) | Hali yo'q — hozir `apps/web/site/talaba.html` |
| `apps/admin/` | Admin (`admin.doyse.uz`) | Hali yo'q — hozir sayt ichida (`#/admin`, `shtab.html`) |
| `apps/aplus/` | A+ (Next.js 16, OpenNext, Cloudflare), paket `@doyse/aplus`; DOYSE kanali (`src/app/api/doyse`) amallar va so'rov shaklini `@doyse/api` dan oladi | `aplus-yagona` (`yagona-tizim`) dan nusxa, `.manba-commit` da qaysi commitdan; `sh scripts/sinx-aplus.sh` bilan yangilanadi. Prod hali eski papkadan chiqadi |
| `packages/api/` | Umumiy zod sxemalar va TS turlar: DOYSE ↔ A+ kanali; `@doyse/api/actions` — zod'siz yengil qism (Worker uchun) | Ishlaydi |
| `packages/ui/` | `tokens.css` — ranglar va shriftlarning yagona manbasi; sayt build shu yerdan o'qiydi | Ishlaydi |
| `packages/config/` | Umumiy `tsconfig` | Tayyor |

## Ishga tushirish

```bash
npm ci
npx turbo run build test
```

`build` saytni yig'adi (`python3 dizayn/platforma-v6/build_site.py`), `test` serversiz testlarni yurgizadi; A+ uchun — `vitest` testlari, `next typegen` va `tsc --noEmit`. A+ ning `next build` i turbo'ga kirmaydi (Google Fonts tarmog'i kerak): qo'lda `npm run build:next -w @doyse/aplus`. To'liq darvoza (e2e bilan, lokal port kerak): `npm run test:gate -w @doyse/server`.

**Lokal test fayli.** To'liq darvoza `apps/api/.dev.vars` ga tayanadi (faqat lokal sinov qiymatlari, gitga kirmaydi). Yangi nusxada u bo'lmasa, Payme testlaridan 2 tasi yolg'on yiqiladi — eski repodan ko'chiring: `cp "…/DOYSE/AKTIV/_doyse_prod19/.dev.vars" apps/api/`.

## Qoidalar

1. **Yig'ilgan fayllar gitga kirmaydi.** `site/platforma.js`, `platforma.css`, `index.html`, `doysecha.js`, `oyin3core.js`, `oyin3.css`, `platforma.js.map`, `site/fan/` — `.gitignore` da. Ularni qo'lda tahrir qilmang: manba `dizayn/platforma-v6/*.js`, keyin build.
2. **Kalitlar gitga kirmaydi.** `.dev.vars`, `.env*` — faqat lokal va Cloudflare secrets. Kodga token yozmang.
3. **Prodga faqat egasi chiqaradi.** Dasturchi branch ochadi, taklif (pull request) yuboradi; avtomatik tekshiruv va egasining tasdig'idan keyin qo'shiladi.
4. **Deploy: `scripts/deploy-doyse.sh sinov|prod`** — tartibi `docs/SINOV-MUHITI.md` da. Prod hali eski repodan chiqariladi; `apps/api/deploy.sh` bu yerda ishlatilmaydi.
5. Ma'lumot shakli o'zgarsa — avval `packages/api`, keyin ilovalar.
6. DOYSE ichki qoidalari: `DOYSE/CLAUDE.md` (API narxi, lokal test, kod uslubi).

## Eski repo bilan aloqa

Prod hali eski repodan (`DOYSE/AKTIV/_doyse_prod19`) chiqariladi. `sh scripts/sinx-doyse.sh` oxirgi kodni olib keladi va monorepo tuzilmasiga keltiradi (`scripts/sinx-patch.py`):

- `site/` va `dizayn/` → `apps/web`, qolgani → `apps/api`;
- `tokens.css` → `packages/ui`; build shu yerdan o'qiydi;
- server va testlar saytdagi umumiy fayllarni (`score.js` va b.) `../../web/site/` orqali oladi;
- SEO sahifalar generatori `apps/api` da ishlaydi va `apps/web/site/fan/` ga yozadi;
- A+ amallari ro'yxati `@doyse/api/actions` dan; `GATE_UNIT=1` — faqat serversiz testlar.

Manba kodi o'zgarib, biror joy topilmasa — skript to'xtaydi (jim o'tmaydi). `apps/api` va `apps/web` ichidagi fayllarni qo'lda tahrir qilmang: keyingi sinxronlash ustidan yozadi. O'zgarish eski repoda yoki `sinx-patch.py` da qilinadi — prod yangi repoga o'tguncha.

**A+.** `sh scripts/sinx-aplus.sh [ref]` (standart `yagona-tizim`) `aplus-yagona` ning gitdagi fayllarini tarixsiz olib keladi: `.env*`, `.next`, `.open-next`, `node_modules`, `graphify-out`, eski lock, `.claude`, `.github` kirmaydi; kalit skaneri (bot tokeni, `sb_secret_`, `sk-ant-`, JWT, private key) topsa — to'xtaydi. Monorepo o'zgarishlari `scripts/sinx-aplus-patch.py` da (paket nomi, `@doyse/api` ulanishi, `build` → `build:next`), monorepoda yozilgan yangi fayllar `scripts/aplus-ustiga/` da — `apps/aplus` ni qo'lda tahrir qilmang.

To'liq reja: `EKOTIZIM/docs/MONOREPO-ARXITEKTURA.md`.

## Ma'lum nomuvofiqlik (14.11 da `packages/api` yozishda topildi)

DOYSE A+ ga 39 ta amal uzatadi, lekin A+ ning prod tarmog'i (`yagona-tizim`) ulardan 8 tasiga ishlov bermaydi: `diag.start`, `mock.random`, `contest.seen`, `ai.explain`, `ai.regrade`, `report`, `premium.payme`, `promo`. Ularning kodi faqat qo'shilmagan `doyse-tuzat5` tarmog'ida (`aplus-tuzat5` papkasi). 14.11 da jonli doyse.uz'da tasdiqlandi: `promo`, `ai.regrade`, `ai.explain`, `contest.seen`, `report` — `{err:"action"}` (taqqoslash uchun `groups.open` ishlaydi); qolgan uchtasi (`diag.start`, `mock.random`, `premium.payme`) yozuv yaratgani uchun sinalmadi. Tuzatish: `doyse-tuzat5` ni `yagona-tizim` ga qo'shish — `route.ts` da bitta konflikt bor. 4-bosqichda A+ route'i `APLUS_ACTIONS` ning hammasiga ishlov berishini tekshiradigan test qo'shiladi.

**Holat (14.11 kech):** `yagona-tizim` da tuzatilgan (`de88c8f`). Test qo'shildi: `apps/aplus/tests/doyse-actions.test.ts` — ro'yxatdagi har amal uchun route `{err:"action"}` qaytarmasligini tekshiradi.
