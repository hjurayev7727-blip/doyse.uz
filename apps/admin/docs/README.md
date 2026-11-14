# @doyse/admin — admin.doyse.uz

DOYSE shtabi va A+ admini bitta ilovada (Next.js 16, Cloudflare Workers + OpenNext). Hozir — 1-bosqich: faqat o'qish.
Funksiyalar ro'yxati va ko'chirish tartibi: [docs/ADMIN-INVENTAR.md](../../../docs/ADMIN-INVENTAR.md). Skrinshotlar (mock ma'lumot): [skrinshot/](skrinshot/).

## Ekranlar
| Yo'l | Nima |
|---|---|
| `/` | Umumiy ko'rsatkichlar: DOYSE va A+ foydalanuvchilar, faol Premium, shu oy to'lovlari, faol guruhlar |
| `/foydalanuvchi?q=` | Qidiruv: Telegram ID (raqam) yoki ism / @username — ikki tomonda birga |
| `/foydalanuvchi/<tg>` | Bitta odamning DOYSE va A+ dagi holati yonma-yon (tarif, Premium muddati, guruhlar, oxirgi to'lovlar) |

## Lokal ishga tushirish
```bash
npm install --cache "$TMPDIR/npmcache"
ADMIN_DEV=1 ADMIN_MOCK=1 SAYT_ADMINS=1912830573 npx next dev apps/admin -p 3030
```
`ADMIN_DEV=1` — kirishsiz ochiladi, lekin faqat `next dev` va `localhost` so'rovida (production build'da va boshqa hostda ishlamaydi).
`ADMIN_MOCK=1` — soxta ma'lumot. Haqiqiy ma'lumot uchun `.env.example` dagi o'zgaruvchilarni `apps/admin/.env.local` ga yozing.

## Kirish (production)
1. Cloudflare Zero Trust → Access → Application: `admin.doyse.uz`, siyosat — faqat egasining emaili.
2. `CF_ACCESS_TEAM_DOMAIN` (masalan `doyse.cloudflareaccess.com`) va `CF_ACCESS_AUD` (ilovaning AUD tegi) — `wrangler.jsonc` `vars`.
3. `ADMIN_EMAILS="email=TelegramID"` va `SAYT_ADMINS` (Worker'dagi bilan bir xil). Ikkalasida ham bo'lmasa — «Ruxsat yo'q».
4. Ilova `Cf-Access-Jwt-Assertion` imzosini Access kalitlari bilan tekshiradi (Access o'chib qolsa ham ochilib ketmaydi).

## Deploy (hali qilinmagan)
```bash
cd apps/admin && npx opennextjs-cloudflare build && npx wrangler deploy
```
Oldin: `wrangler secret put SUPABASE_SECRET_KEY`, `wrangler secret put DOYSE_ADMIN_KEY`; domen `admin.doyse.uz` ni Worker'ga ulash; Worker'da `/api/admin/*` (docs/ADMIN-INVENTAR.md) tayyor bo'lishi.
