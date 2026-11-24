# Telefon yo'naltirish: doyse.uz → Mini App (25.11.2026, DOY-0022, 2-qadam)

Reja: `EKOTIZIM/docs/TELEFON-BITTA-ILOVA-2511.md`. Telefonda bitta ilova — DOYSE Mini App (`apps/telegram`, `mini.doyse.uz`). Kompyuter va planshetda sayt qoladi.

## Qaror: yuklovchida `mini.doyse.uz` ga `location.replace`

Ikki yo'l ko'rildi:

1. **Mini App'ni doyse.uz ichida berish** (masalan `doyse.uz/m/`). Afzalligi: `localStorage` umumiy, sessiyani uzatish kerak emas. Kamchiligi: `apps/telegram` build'i fayllarni `apps/web/site` dan oladi, sayt build'i esa Mini App `dist` ini olishi kerak bo'ladi — bu aylanma bog'liqlik. Ikki Pages loyihasida bitta ilovaning ikki nusxasi paydo bo'ladi. Shu sababli rad etildi.
2. **Redirect** — tanlandi. Sayt yuklovchisi (`ldr.*.js`, manba `dizayn/platforma-v6/ldr.js`) bundle'dan oldin ishlaydi. Shartlar bajarilsa, sahifa `https://mini.doyse.uz/` ga `location.replace` bilan o'tadi (tarixda doyse.uz qolmaydi, «Orqaga» tsikl bermaydi).

## Qachon yo'naltiriladi (hammasi bajarilishi kerak)

| Shart | Nima uchun |
|---|---|
| Xost `doyse.uz` yoki `www.doyse.uz` | sinov, `pages.dev`, localhost o'zgarmaydi |
| Telefon: `min(screen.width, screen.height) < 768` va `(pointer: coarse)` | planshet (≥768) va tor oynali kompyuter (sichqoncha) saytda qoladi; telefon yotiq holatda ham telefon |
| `?site=1` yo'q va `localStorage.dy_site !== '1'` | «Kompyuter ko'rinishi» tanlangan |
| Telegram belgisi yo'q: hash'da `tgWebAppData`, `?tgi=`, `sessionStorage.tg_init` | Telegram ichidan ochilgan sahifa (A+ bot `?go=milliy` va h.k.) avvalgidek saytda qoladi — tsikl yo'q |
| User-Agent bot emas (`bot`, `crawl`, `spider`, `slurp`, `lighthouse`, `headless`, `preview`, `facebookexternalhit`, `whatsapp`, `telegram`) | qidiruv va havola ko'rinishi (preview) saytni ko'radi |
| Hash `#/ustoz…` emas | ustoz studiyasi — talaba ilovasi emas |

SEO sahifalari (`site/fan/**`, statik) yuklovchini ishlatmaydi — ular o'zgarmaydi.

`?site=1` — `dy_site=1` ni yozadi va saytni ochadi (eslab qolinadi). `?site=0` — tanlovni o'chiradi va telefonda darhol Mini App'ga o'tadi.

Saytga qaytgan telefon foydalanuvchisi uchun sayt Profili → Hisob ro'yxatida **«Telefon ko'rinishi»** (`/?site=0`) chiqadi (`st10.js`, `tlfKor10`). Shart: `dy_site=1`, telefon (yuklovchidagi bilan bir xil o'lchov) va Telegram ichida emas (`tg_init` yo'q — u yerda yo'naltirish ishlamaydi, havola befoyda bo'lardi).

## Manzillar mosligi

| doyse.uz | mini.doyse.uz |
|---|---|
| `#/milliy…` yoki `?go=milliy` | `?rejim=sert` («Milliy sertifikat» rejimi) |
| boshqa `#/bo'lim` yoki `?go=…` | `?rejim=fan` («Yuridik fanlar» rejimi) |
| `/` (hash'siz) | `/` — rejimni Mini App o'zi tanlaydi (oxirgi tanlov) |

Mini App hash-marshrut ishlatmaydi, shuning uchun saytdagi ichki yo'l (`#/fanlar/…`) uzatilmaydi — faqat rejim.

## Sessiya: `#dyw=<token>`

`localStorage` domenga bog'liq: `doyse.uz` dagi `dy_web` `mini.doyse.uz` da ko'rinmaydi. Kirgan talaba qayta kirmasligi uchun yuklovchi tokenni **fragment** orqali uzatadi: `https://mini.doyse.uz/?rejim=fan#dyw=<32 belgili token>`.

- Fragment serverga yuborilmaydi va `Referer` ga tushmaydi.
- Faqat `^[a-z0-9]{32}$` ko'rinishidagi token uzatiladi (Mini App `webTok` bilan bir xil format).
- Mini App uni bir marta o'qib, o'z `dy_web` iga yozadi va `history.replaceState` bilan manzildan o'chiradi.
- Token yangi emas — xuddi shu brauzerdagi o'sha token. Chiqish har domenda alohida bo'ladi (Mini App'dan chiqish saytdagi `dy_web` ni o'chirmaydi).

## Mini App bilan kelishuv (`apps/telegram` — boshqa sessiya)

Bu branch `apps/telegram` ga tegmaydi. Mini App quyidagilarni qabul qilishi kerak:

1. `?rejim=sert|fan` — shu rejimda ochiladi.
2. `#dyw=<token>` — Telegram'dan tashqarida (hash'da `tgWebAppData` yo'q) token `^[a-z0-9]{32}$` bo'lsa `webTok(token)`, keyin `history.replaceState(null, '', location.pathname + location.search)`. Ilova initData'ni o'qishdan **oldin** ishlashi kerak.
3. Profil (faqat brauzerda, Telegram ichida emas): «Kompyuter ko'rinishi» havolasi → `https://doyse.uz/?site=1`.

Holat (25.11): uchala band `claude/mini-rejimlar-455c96` da bajarilgan (rejimlar c7c6342, kelishuv 89582b4). Ikkala branch **bitta relizda** chiqishi kerak: Mini App'siz chiqsa, kirgan talaba Mini App'da qayta kiradi (bot tasdig'i).

## Tekshiruv

`node test/ldr-telefon.mjs` — yuklovchini Node `vm` da ishlatadi: telefon, planshet, kompyuter, bot, Telegram (`tgWebAppData`, `tg_init`), `?site=1/0`, `#/milliy`, `?go=milliy`, `#/ustoz`, sinov xosti, token formati. Brauzer paneli `tgWebAppData` ni olib tashlagani uchun test Node'da.
