# Sinov muhiti va deploy (3-bosqich)

Holat (14.11 kech): **sinov muhiti ishlayapti** — `https://sinov.doyse.uz` (Cloudflare Access qulfi ostida: ilova `sinov`, qoida «Faqat egasi», Zero Trust Free). Baza `doyse-sinov`, ombor `doyse-video-sinov`, server `doyse-api-sinov`. **Prod hali eski repodan chiqariladi.**

## Deploy tartibi (yangi)

```
sh scripts/deploy-doyse.sh sinov   →  sinov.doyse.uz   →  egasi bosib ko'radi
sh scripts/deploy-doyse.sh prod    →  doyse.uz
```

`prod` faqat aynan shu commit sinovga chiqarilgan bo'lsa ishlaydi. Har ikkala buyruq oldin saytni qayta yig'adi va to'liq test darvozasini yurgizadi. `prod` oldidan baza zaxirasi `EKOTIZIM/ZAXIRA/` ga olinadi. Hech narsa chiqarmasdan tekshirish: `QURUQ=1 sh scripts/deploy-doyse.sh sinov`.

## Sinov muhiti proddan nimasi bilan farq qiladi

`scripts/sinov-config.py` prod sozlamasidan (`apps/api/wrangler.toml`) sinov sozlamasini har safar qayta yasaydi:

| Narsa | Prod | Sinov |
|---|---|---|
| Server | `doyse-api` | `doyse-api-sinov` |
| Baza | `doyse` | `doyse-sinov` — har sinov chiqarishda prodning to'liq nusxasi (`scripts/sinov-malumot.sh`, 14.11 polli) |
| Video ombori | `doyse-video` | `doyse-video-sinov` |
| Jadval bo'yicha vazifalar (cron) | 5 ta | yo'q |
| Bot xabarlari | yuboradi | jim (`MUTE=1`, bot kaliti berilmaydi) |
| To'lov | haqiqiy | sinov rejimi, kalitlar berilmaydi |
| A+ va umumiy profil bazasi | ulangan | ulanmagan |
| Ruxsat etilgan manzil | `doyse.uz`, `www.doyse.uz`, `admin.doyse.uz`, `mini.doyse.uz` (docs/ADMIN-DOMEN.md) | qo'shimcha `sinov.doyse.uz` (`EXTRA_ORIGIN`) |
| Server manzillari (route), workers.dev | 4 ta `.../api*`, workers.dev yoqiq | faqat `sinov.doyse.uz/api*`, workers.dev o'chiq (Access chetlab o'tilmasin) |
| Xato → Telegram | egasiga, 1 soatda 1 marta | jim (`MUTE`, kalit yo'q) |

**Sinov serveriga hech qachon bot kaliti (`BOT_TOKEN`) berilmaydi.** Server ishga tushganda bir martalik e'lon vazifalarini bajaradi; sinov bazasi bo'sh bo'lgani uchun ular «hali yuborilmagan» deb hisoblanadi — kalit bo'lsa, guruhlarga eski e'lonlar qayta ketardi.

Oqibati: sinov saytida Telegram orqali kirish ishlamaydi (bot kaliti yo'q). Google orqali kirish uchun Google konsolida `https://sinov.doyse.uz` manzilini ruxsat etilganlar ro'yxatiga qo'shish kerak. A+ bo'limi sinovda «o'chirilgan» ko'rinadi.

## Bir martalik sozlash (egasi bajaradi)

Hammasi `apps/api` papkasidan, Cloudflare tokeni bilan.

1. Repo'ni git'ga aylantirish (1-bosqichdan qolgan):
   ```bash
   cd "/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/doyse.uz" && git init -b main && git add -A && git commit -q -m "Monorepo: skelet, DOYSE nusxasi, packages/api, deploy skriptlari" && git log --oneline -1
   ```
2. Sinov bazasi — chiqqan `database_id` ni `scripts/sinov.env` ga yozing (`scripts/sinov.env.namuna` dan nusxa):
   ```bash
   npx wrangler d1 create doyse-sinov
   ```
3. Bazaga jadvallar:
   ```bash
   for f in schema.sql migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql; do npx wrangler d1 execute doyse-sinov --remote --file "$f"; done
   ```
4. Video ombori:
   ```bash
   npx wrangler r2 bucket create doyse-video-sinov
   ```
5. Cloudflare panelida (buyruq bilan bo'lmaydi):
   - Pages → `dosye` loyihasi → Custom domains → `sinov.doyse.uz` ni `sinov` tarmog'iga ulash.
   - Zero Trust → Access → `sinov.doyse.uz` uchun qoida: faqat egasining pochtasi.
6. Birinchi sinov deployi:
   ```bash
   sh scripts/deploy-doyse.sh sinov
   ```

## Prodni yangi repoga o'tkazish kuni (hakatondan keyin)

1. Eski repoda yangi ish to'xtatiladi.
2. `sh scripts/sinx-doyse.sh` — oxirgi kodni olib keladi; farq ko'rib chiqiladi, commit.
3. `sh scripts/deploy-doyse.sh sinov` → bosib ko'rish → `sh scripts/deploy-doyse.sh prod`.
4. doyse.uz'da versiya va asosiy yo'llar tekshiriladi. 15 daqiqada tuzalmaydigan xato bo'lsa — eski repodan `sh deploy.sh` bilan qaytariladi.
5. Hammasi joyida bo'lsa, eski repodagi `deploy.sh` o'chiriladi (`sayt.sh` kabi) — ikki joydan deploy bo'lmasin.

## Hali qilinmagan (shu bosqich qarorlaridan)

- Kunlik avtomatik baza zaxirasi (hozir faqat prod deploy oldidan).
- Xato chiqqanda Telegram'ga avtomatik xabar.
- Kalitlarning ortiqcha nusxalarini yig'ishtirish (o'chirish — egasi tasdig'i bilan).
- GitHub'da yopiq repo yaratish va `origin` ulash.

## Sinov ma'lumoti (14.11)

`sh scripts/deploy-doyse.sh sinov` har safar sinov bazasini prodning to'liq nusxasi bilan almashtiradi (`scripts/sinov-malumot.sh`; o'tkazib yuborish: `MALUMOTSIZ=1`).

- Manba: `EKOTIZIM/ZAXIRA` dagi 24 soatdan yangi zaxira; yo'q bo'lsa — prod eksporti (bir necha soniya prod bazasi javob bermaydi).
- Himoya: maqsad bazasi `sinov.env` dagi ID ga mos va prod ID dan farqli bo'lmasa, Cloudflare'ga buyruq yuborilmasdan to'xtaydi (soxta `wrangler` bilan sinalgan).
- Nusxada talabalar ma'lumoti ham bor — shuning uchun sinov faqat Access qulfi ortida, bot kaliti va cron yo'q, `MUTE=1`. Video (R2) ko'chirilmaydi.
