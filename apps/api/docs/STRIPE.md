# Stripe obunasi — sozlash (12.12.2026, Sultan S1–S11)

Kod: `apps/api/src/stripe.mjs`, sayt: `apps/sayt/src/pages/shaxsiy.js` (Kabinet > To'lovlar va tarif > «Kartadan avtomatik obuna»).
Stripe Payme/Click/Stars **yonida** ishlaydi. Kalit qo'yilmaguncha blok ko'rinmaydi (`stripe.holat` → `on: 0`).

## 1. Test kalitlarini olish (Stripe kabineti, Sandbox)
1. dashboard.stripe.com → yuqorida **Sandbox** (test) rejimi yoqilgan bo'lsin.
2. **Developers → API keys** → *Secret key* (`sk_test_…`) → **Reveal** → nusxa oling. Chatga yozmang.

## 2. Webhook (Stripe → Doyse)
1. **Developers → Webhooks → Add destination** (yoki *Add endpoint*).
2. URL: `https://doyse.uz/api/pay/stripe`
3. Hodisalar: `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`,
   `customer.subscription.updated`, `customer.subscription.deleted`.
4. Saqlang → **Signing secret** (`whsec_…`) → **Reveal** → nusxa oling.

## 3. Cloudflare'ga kiritish (faqat secrets)
Cloudflare → **Workers & Pages → doyse-api → Settings → Variables and Secrets → Add**:
- Type **Secret**, nom `STRIPE_SECRET_KEY`, qiymat `sk_test_…`
- Type **Secret**, nom `STRIPE_WEBHOOK_SECRET`, qiymat `whsec_…`
→ **Deploy**. (Terminal bilan: `npx wrangler secret put STRIPE_SECRET_KEY` — qiymatni terminal so'raydi.)

## 4. Sinov
Test karta: `4242 4242 4242 4242`, istalgan kelajak sana, istalgan CVC.
Rad etiladigan karta: `4000 0000 0000 0341` (yangilanish to'lovi o'tmasligini sinash uchun).

## 5. Jonli rejim (keyin)
Stripe akkauntini **Activate payments** bilan faollashtirish kerak — Stripe qo'llaydigan davlatdagi firma va bank hisobi bilan
(O'zbekiston ro'yxatda yo'q: stripe.com/global). So'ng 1–3 qadamlar **live** kalitlar (`sk_live_…`, yangi `whsec_…`) bilan takrorlanadi.

## Qoidalar (polllar)
- Tariflar: Premium va VIP; oylik / 3 oylik / yillik (S3). Narx so'mda (S4): Premium 19 990 / 49 900 / 99 000 (admin plan narxlari),
  VIP 49 990 / 129 900 / 449 900 (`plan.vip_q_price`, `plan.vip_y_price` bilan o'zgaradi).
- Birinchi obunada 7 kun bepul, karta bilan; bitta Telegram akkauntga bir marta (S9).
- Bekor qilish — Profilda, to'langan muddat oxirigacha ishlaydi (S7). Yangilanish to'lovi o'tmasa — obuna darhol to'xtaydi, imtiyoz kunlari yo'q (S8).
- Mini appda ham bor: Checkout tashqi brauzerda ochiladi (S6). Eslatma: Telegram raqamli tovarlar uchun Stars talab qiladi.
