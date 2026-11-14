# admin.doyse.uz, mini.doyse.uz, xato xabarlari va kunlik zaxira (14.11)

Bu hujjat uch ishni tushuntiradi: admin sahifasining alohida manzili, server xatosi haqida Telegram xabari va bazaning kunlik zaxirasi. Kod tayyor; Cloudflare panelidagi qadamlarni egasi bajaradi (pastda).

## 1. admin.doyse.uz

**Nima o'zgardi (kodda):**

- `admin.doyse.uz` — o'sha sayt (Pages loyihasi `dosye`), faqat boshqa manzil. Bu manzil ochilganda sahifa o'zi admin bo'limiga (`#/admin`) o'tadi (`apps/web/dizayn/platforma-v6/admin.js` birinchi qatori).
- `doyse.uz/admin` — admin bo'limiga qisqa havola (`apps/web/site/_redirects`).
- Server `https://admin.doyse.uz` va `https://mini.doyse.uz` dan kelgan so'rovlarni qabul qiladi (`apps/api/src/index.mjs`, `ORIGINS`).
- Server manzillari (route) endi `apps/api/wrangler.toml` da yozilgan: `doyse.uz/api*`, `www.doyse.uz/api*`, `admin.doyse.uz/api*`, `mini.doyse.uz/api*`.
- Eski Shtab sahifasi (`/shtab`) avvaldan `/panel` ga o'tadi — u ham `admin.doyse.uz/panel` da ochiladi.

**Nega `_redirects` bilan emas:** Cloudflare Pages `_redirects` fayli faqat yo'lni (`/admin`) ko'radi, domenni ajrata olmaydi. `admin.doyse.uz/` → `/#/admin` yo'naltirish qoidasi esa cheksiz aylanadi: `#` qismi serverga bormaydi, brauzer yana `/` ni so'raydi. Shuning uchun o'tish sahifaning o'zida, bitta qatorda.

**Kirish:** admin bo'limiga kirish o'zgarmaydi — Telegram bot orqali (QR yoki havola, botda tasdiqlash). Bu istalgan domenda ishlaydi. Google bilan kirish `admin.doyse.uz` da ishlamaydi (Google loyihasida faqat `doyse.uz` va `www.doyse.uz` ruxsat etilgan) — kerak bo'lsa, Google Cloud «DOYSE» → OAuth Client → Authorized JavaScript origins ga `https://admin.doyse.uz` qo'shiladi. `admin.doyse.uz` da birinchi marta qayta kirish kerak bo'ladi (sessiya har domenda alohida saqlanadi).

### Egasi Cloudflare panelida bajaradigan qadamlar

Tartib muhim: 1 → 2 → 3, keyin deploy, keyin 4.

1. **Mavjud server manzillarini solishtirish (deploydan OLDIN, majburiy).**
   Workers & Pages → `doyse-api` → Settings → Domains & Routes. U yerdagi ro'yxatni `apps/api/wrangler.toml` dagi `routes` bilan solishtiring. Endi deploy paneldagi ro'yxatni fayldagisi bilan **almashtiradi**: panelda bor, faylda yo'q route deploydan keyin o'chadi. Farq bo'lsa — dasturchiga ayting (faylga qo'shiladi). `workers.dev` qatori yoqiq bo'lsa, faylda `workers_dev = true` qoladi; o'chiq bo'lsa — `false` ga almashtiriladi.
2. **admin.doyse.uz ni saytga ulash.**
   Workers & Pages → `dosye` (Pages) → Custom domains → Set up a custom domain → `admin.doyse.uz` → Activate. DNS yozuvi (CNAME `admin` → `dosye.pages.dev`) avtomatik qo'shiladi. Holat **Active** bo'lguncha kuting.
   Muhim: Access qulfini (3-qadam) domen Active bo'lgandan **keyin** qo'ying — aks holda Cloudflare domenni tasdiqlay olmaydi va «Verifying» da qolib ketadi.
3. **Access qulfi.**
   Zero Trust → Access → Applications → Add an application → Self-hosted. Nomi: `admin`. Domen: `admin.doyse.uz` (yo'l bo'sh — butun domen). Policy: mavjud «Faqat egasi» (sinov ilovasidagi bilan bir xil). Saqlang.
   Tekshirish: yangi (inkognito) oynada `https://admin.doyse.uz` — avval Cloudflare Access kirish sahifasi chiqishi kerak.
4. **Deploy** (`sh scripts/deploy-doyse.sh sinov`, keyin `prod`). Shundan keyin `https://admin.doyse.uz` → Access → admin bo'limi; `https://admin.doyse.uz/api?action=ping` → `{"ok":1,...}` (Access orqali).
5. **mini.doyse.uz** (Mini App uchun, alohida sessiya tayyorlaydi): server tomoni tayyor (`ORIGINS` va route). Saytning o'zi qayerda turishi (Pages loyihasi, DNS) — Mini App ishida hal qilinadi. DNS yozuvi bo'lmaguncha `mini.doyse.uz/api*` route'i ishlamaydi, lekin zarari yo'q.

## 2. Xato → egasiga Telegram

Serverda hech qayerda ushlanmagan xato bo'lsa (sayt/ilova so'rovi, to'lov so'rovi, jadval bo'yicha vazifa), egasiga bot orqali qisqa xabar keladi:

```
⚠️ DOYSE server xatosi
Qayerda: fetch | cron
Amal: web.home  (yoki /api/pay/payme, yoki cron jadvali)
Xato: <xato matni>
```

- Egasi — `SAYT_ADMINS` dagi **birinchi** Telegram ID.
- Bir xil xato (joy + amal + matn) **1 soatda 1 marta**. Belgi bazadagi `kv` jadvalida (`xt_...` qatorlari, 1 kundan keyin o'zi o'chadi).
- Xabarda so'rov tanasi, ism yo'q; xato matnidagi email, uzun raqamlar (telefon, karta, ID) va uzun kalitlar `[email]`, `[raqam]`, `[kalit]` ga almashtiriladi.
- `MUTE="1"` yoki `BOT_TOKEN` yo'q bo'lsa — jim. Sinov serverida ikkalasi ham shunday, demak sinovdan xabar kelmaydi. **Sinovga hech qachon `BOT_TOKEN` berilmaydi.**
- Kod: `apps/api/src/xato.mjs`, test: `apps/api/test/xato.unit.mjs` (test darvozasiga kiritilgan).

Eslatma: eski «xatolar» ogohlantirishi (`tgErr`, 30 daqiqada bir marta, hamma ustoz/adminlarga) o'zgarmadi. Demak egasiga ba'zan ikki xabar kelishi mumkin. Eskisini o'chirish yoki faqat egasiga qoldirish — alohida qaror.

## 3. Kunlik zaxira

**Tanlov: Mac'dagi launchd + `wrangler d1 export`** (`scripts/zaxira-d1.sh`, jadval: `scripts/uz.doyse.zaxira.plist`).

Ko'rib chiqilgan variantlar:

| Variant | Afzalligi | Kamchiligi |
|---|---|---|
| D1 Time Travel (o'rnatilgan) | Hech narsa qilish shart emas, istalgan daqiqaga qaytarish | Faqat 30 kun (pullik Workers tarifi) yoki 7 kun (bepul tarif); fayl qo'lda bo'lmaydi; Cloudflare akkauntining o'zi bilan bog'liq |
| GitHub Actions + `wrangler d1 export` + artefakt | Mac o'chiq bo'lsa ham ishlaydi | Repo GitHub'da va Cloudflare tokeni GitHub sirlarida bo'lishi kerak; talabalar ma'lumoti GitHub serverlarida saqlanadi; artefakt muddati cheklangan |
| Worker + Workflows → R2 | To'liq bulutda | Yangi Workflow, R2 ombori va API kaliti server ichida — eng ko'p sozlash |
| **launchd (Mac) — tanlandi** | Deploy skripti ishlatadigan buyruq va token allaqachon Mac'da; fayl to'g'ridan-to'g'ri `EKOTIZIM/ZAXIRA/` ga tushadi; ma'lumot uchinchi tomonga chiqmaydi | Mac yoqiq bo'lishi kerak (uxlab qolsa — uyg'onganda yuradi; o'chiq kunlar o'tib ketadi — bu kunlarni Time Travel qoplaydi) |

Manbalar: Cloudflare hujjatlari — D1 Limits va Time Travel sahifalari (Time Travel: 30 kun Workers Paid, 7 kun Free).

**Nima qiladi:** har kuni 04:30 da (eksport paytida baza bir necha soniya javob bermaydi) prod `doyse` bazasini `EKOTIZIM/ZAXIRA/doyse-d1-kunlik-YYYY-MM-DD.sql.gz` ga saqlaydi; fayl bo'sh yoki buzuq bo'lsa saqlamaydi va Mac'da bildirishnoma chiqaradi. 30 kundan eski **faqat shu nomdagi** fayllarni o'chiradi (deploy oldidan olinadigan zaxiralarga tegmaydi). Jurnal: `EKOTIZIM/ZAXIRA/zaxira-d1.log`.

**O'rnatish (bir marta, Terminalda):**

```bash
cp "/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/doyse.uz/scripts/uz.doyse.zaxira.plist" ~/Library/LaunchAgents/
```

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/uz.doyse.zaxira.plist
```

Darhol bir marta sinash:

```bash
launchctl kickstart gui/$(id -u)/uz.doyse.zaxira
```

So'ng `EKOTIZIM/ZAXIRA/` da bugungi `doyse-d1-kunlik-...sql.gz` paydo bo'lganini va `zaxira-d1.log` dagi ✅ qatorini tekshiring. Plist asosiy nusxadagi skriptni chaqiradi — bu branch `main` ga qo'shilgandan keyin o'rnating. To'xtatish: `launchctl bootout gui/$(id -u)/uz.doyse.zaxira`.

Kerak: `~/.config/doyse/cf_token` (deploy ishlatadigan token, D1 o'qish ruxsati bilan).
