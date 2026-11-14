# huquq-ekotizim — boshlash yo'riqnomasi

Bu repo DOYSE va A+ loyihalarining umumiy uyi. Hozir 1-bosqich: DOYSE kodi nusxalangan, prod hali **eski repodan** chiqariladi.

## Nima qayerda

| Papka | Nima | Holat |
|---|---|---|
| `apps/doyse/` | DOYSE: Worker API (`src/`), sayt (`site/`, manba `dizayn/platforma-v6/`), testlar (`test/`) | Nusxa, `.manba-commit` da qaysi commitdan olingani yozilgan |
| `apps/aplus/` | A+ (Next.js, OpenNext, Cloudflare) | 4-bosqichda kiradi. Manba: `aplus-yagona`, branch `yagona-tizim` (prod shu) |
| `packages/api/` | Umumiy zod sxemalar va TS turlar: DOYSE ↔ A+ kanali (`/api/doyse`) amallari, so'rov va `home` javobi; `TelegramId`, `Rol`, `Tarif` | Ishlaydi. `@huquq/api/actions` — zod'siz yengil qism (Worker uchun) |
| `packages/ui/` | Ranglar va shriftlar (tokenlar) | Keyin |
| `packages/config/` | Umumiy `tsconfig` | Tayyor |

## Ishga tushirish

```bash
npm ci
npx turbo run build test
```

`build` saytni yig'adi (`python3 dizayn/platforma-v6/build_site.py`), `test` serversiz testlarni yurgizadi. To'liq darvoza (e2e bilan, lokal port kerak): `npm run test:gate -w @huquq/doyse`.

**Lokal test fayli.** To'liq darvoza `apps/doyse/.dev.vars` ga tayanadi (faqat lokal sinov qiymatlari, gitga kirmaydi). Yangi nusxada u bo'lmasa, Payme testlaridan 2 tasi yolg'on yiqiladi — eski repodan ko'chiring: `cp "…/DOYSE/AKTIV/_doyse_prod19/.dev.vars" apps/doyse/`.

## Qoidalar

1. **Yig'ilgan fayllar gitga kirmaydi.** `site/platforma.js`, `platforma.css`, `index.html`, `doysecha.js`, `oyin3core.js`, `oyin3.css`, `platforma.js.map`, `site/fan/` — `.gitignore` da. Ularni qo'lda tahrir qilmang: manba `dizayn/platforma-v6/*.js`, keyin build.
2. **Kalitlar gitga kirmaydi.** `.dev.vars`, `.env*` — faqat lokal va Cloudflare secrets. Kodga token yozmang.
3. **Prodga faqat egasi chiqaradi.** Dasturchi branch ochadi, taklif (pull request) yuboradi; avtomatik tekshiruv va egasining tasdig'idan keyin qo'shiladi.
4. **Deploy: `scripts/deploy-doyse.sh sinov|prod`** — tartibi `docs/SINOV-MUHITI.md` da. Prod hali eski repodan chiqariladi; `apps/doyse/deploy.sh` bu yerda ishlatilmaydi.
5. Ma'lumot shakli o'zgarsa — avval `packages/api`, keyin ilovalar.
6. DOYSE ichki qoidalari: `DOYSE/CLAUDE.md` (API narxi, lokal test, kod uslubi).

## Eski repodan farqlar (nusxada o'zgartirilgan 4 joy)

- `dizayn/platforma-v6/build_site.py`: esbuild repo ildizidagi `node_modules` dan ham topiladi.
- `test/gate.sh`: `GATE_UNIT=1` bo'lsa faqat serversiz testlar yuradi (CI uchun).
- `package.json`: nom `@huquq/doyse`, `build`/`test` skriptlari, `@anthropic-ai/sdk` 0.133.0 bog'liqlik sifatida yozildi (eski repoda e'lon qilinmagan edi).

- `src/sayt.mjs`: `APLUS_ACTIONS` va uzatiladigan maydonlar ro'yxati endi `@huquq/api/actions` dan olinadi (xatti-harakat o'zgarmagan).

Bu to'rt o'zgarishni `scripts/sinx-doyse.sh` avtomatik qayta qo'yadi: eski repodan oxirgi kodni olib keladi (`sh scripts/sinx-doyse.sh`). Manba kodi o'zgarib, joy topilmasa — to'xtaydi; A+ amallari ro'yxati manbada o'zgargan bo'lsa ham to'xtaydi (avval `packages/api` yangilanadi).

To'liq reja: `EKOTIZIM/docs/MONOREPO-ARXITEKTURA.md`.

## Ma'lum nomuvofiqlik (14.11 da `packages/api` yozishda topildi)

DOYSE A+ ga 39 ta amal uzatadi, lekin A+ ning prod tarmog'i (`yagona-tizim`) ulardan 8 tasiga ishlov bermaydi: `diag.start`, `mock.random`, `contest.seen`, `ai.explain`, `ai.regrade`, `report`, `premium.payme`, `promo`. Ularning kodi faqat qo'shilmagan `doyse-tuzat5` tarmog'ida (`aplus-tuzat5` papkasi). 14.11 da jonli doyse.uz'da tasdiqlandi: `promo`, `ai.regrade`, `ai.explain`, `contest.seen`, `report` — `{err:"action"}` (taqqoslash uchun `groups.open` ishlaydi); qolgan uchtasi (`diag.start`, `mock.random`, `premium.payme`) yozuv yaratgani uchun sinalmadi. Tuzatish: `doyse-tuzat5` ni `yagona-tizim` ga qo'shish — `route.ts` da bitta konflikt bor. 4-bosqichda A+ route'i `APLUS_ACTIONS` ning hammasiga ishlov berishini tekshiradigan test qo'shiladi.
