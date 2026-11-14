# Mini App — mini.doyse.uz (15.11)

Telegram Mini App sayt bilan bir xil yorug' ranglarda, alohida manzilda: **https://mini.doyse.uz**.
Kod: `apps/telegram` (yig'ilgani — `apps/telegram/dist`). Sayt (`dosye` loyihasi) bunga tegmaydi.

## Qanday ishlaydi

- Sahifalar — alohida Cloudflare Pages loyihasi **`doyse-mini`**.
- Ma'lumot (`/api`) — o'sha server (doyse-api). `mini.doyse.uz/api*` manzili serverga ulangan va server bu domenni qabul qiladi (allaqachon prodda).
- Ilova serverni o'z domeni orqali chaqiradi (`/api`), boshqa manzil yozilmagan.
- Bot tugmalari hozircha **eski manzilda** (`doyse.uz/talaba`). Yangi ilovani avval faqat siz `/mini_sinov` buyrug'i bilan ochasiz. «Ma'qul» deganingizdan keyin hammaga bitta qator bilan o'tkaziladi.

## 1. Bir martalik: Cloudflare'da loyiha va domen

**1-qadam — loyiha.** Terminalda (papka: `EKOTIZIM/doyse.uz`):

```
npx wrangler pages project create doyse-mini --production-branch main
```

Panel orqali qilsangiz: dash.cloudflare.com → **Workers & Pages** → **Create** → **Pages** → **Upload assets** → nom: `doyse-mini` → **Create project**. Fayl so'rasa, `apps/telegram/dist` papkasini tashlang (keyingi chiqarishlar baribir skript bilan).

**2-qadam — birinchi chiqarish** (2-bo'lim, «sinov» va «prod»). Domen ulanishi uchun loyihada kamida bitta prod chiqarish bo'lishi kerak.

**3-qadam — domen.** dash.cloudflare.com → **Workers & Pages** → **doyse-mini** → **Custom domains** → **Set up a custom domain** → `mini.doyse.uz` → **Continue** → **Activate domain**.
DNS yozuvi (`mini` → `doyse-mini.pages.dev`) o'zi qo'shiladi, chunki doyse.uz shu akkauntda. 1–5 daqiqada «Active» bo'ladi.

**Tekshirish:** brauzerda https://mini.doyse.uz ochiladi (Telegram'siz — kirish taklifi chiqadi, bu normal) va https://mini.doyse.uz/api?action=ping manzili `{"ok":1,…}` qaytaradi (server ulangan).

## 2. Chiqarish (har safar)

Avval sinov, keyin prod — sayt bilan bir xil tartib. Faqat `main`, toza papka.

```
sh scripts/deploy-mini.sh sinov
```

→ `https://sinov.doyse-mini.pages.dev`. Bu yerda faqat **ko'rinish** tekshiriladi (ranglar, sahifalar). Ma'lumot yuklanmaydi — bu normal: `pages.dev` manzilida server yo'q.

```
sh scripts/deploy-mini.sh prod
```

→ `https://mini.doyse.uz`. Prod faqat sinovga chiqqan commit bo'lsa ishlaydi. Bot tugmalari o'zgarmaydi.

Faqat tekshirish (hech narsa chiqmaydi): `QURUQ=1 sh scripts/deploy-mini.sh sinov`.

## 3. Faqat o'zingiz sinab ko'rish (`/mini_sinov`)

Bu buyruq server kodida. Avval server odatdagidek chiqariladi: `sh scripts/deploy-doyse.sh sinov` → `sh scripts/deploy-doyse.sh prod`.

Keyin Telegram'da **@doyse_uz_bot** ga `/mini_sinov` yozing. Bot «📱 mini.doyse.uz» tugmasini yuboradi — bosing, ilova yangi manzilda ochiladi.

- Tugma faqat admin akkauntga (SAYT_ADMINS) chiqadi. Boshqa odam yozsa, bot bu buyruqni bilmagandek javob beradi.
- Hech kimga xabar yuborilmaydi, boshqalarning tugmasi o'zgarmaydi.

Nimani bosib ko'rish kerak: Bosh sahifa, test yechish, javob, natija, Premium oynasi, duel/xona havolasi (`?room=`), jonli seminar (WebSocket), ranglar (Telegram qorong'i rejimida ham yorug').

## 4. Hammaga o'tkazish («ma'qul» deganingizdan keyin)

**a) Server — bitta qator.** `apps/api/wrangler.toml`, `[vars]` bo'limida `APP_URL` qatoridan keyin:

```
MINI_URL = "https://mini.doyse.uz"
```

Keyin `sh scripts/deploy-doyse.sh sinov` → `prod`. Shundan so'ng botning barcha «ilovani ochish» tugmalari (menyu, eslatmalar, musobaqa, Premium, vazifa…) mini.doyse.uz ni ochadi. Sinov boti eski manzilda qoladi (sinov sozlamasi bu qatorni olib tashlaydi).

**b) Menyu tugmasi.** Shtab → **⚙ Webhookni o'rnatish** ni bir marta bosing — umumiy «DOYSE» menyu tugmasi yangi manzilga o'tadi. Ayrim chatlarga oldin alohida qo'yilgan tugmalar eski manzilda qolishi mumkin; eski manzil ishlashda davom etadi, xavfi yo'q.

**c) BotFather** (`t.me/doyse_uz_bot?startapp=…` havolalari uchun): @BotFather → `/mybots` → **@doyse_uz_bot** → **Bot Settings** → **Configure Mini App** → **Edit Mini App URL** → `https://mini.doyse.uz`.

**Orqaga qaytarish:** `MINI_URL` qatorini o'chirib, server qayta chiqariladi; BotFather'da URL `https://doyse.uz/talaba` ga qaytariladi.

## Eslatmalar

- `doyse.uz/talaba` o'chirilmaydi: kompyuterdan kirganlar va eski havolalar u yerda ishlayveradi.
- Seminar QR kodi va xonaga kirish havolasi (brauzer uchun) hozircha doyse.uz da qoladi — «kompyuterda sayt» qarori.
- To'lovdan keyin qaytish manzili (`/talaba?paid=`) ham doyse.uz da qoladi.
