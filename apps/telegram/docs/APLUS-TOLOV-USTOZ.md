# A+ to'lovi va ustoz vositalari — qayerga ko'chadi (25.11.2026, DOY-0022, 5-qadam)

Reja: `EKOTIZIM/docs/TELEFON-BITTA-ILOVA-2511.md`. Talaba to'lov va guruh ishi uchun eski A+ ilovasini (`apps/aplus`) ochmasligi kerak. Ustoz va admin A+ «Ustoz rejimi»ni ochmasligi kerak.

**Asosiy xulosa:** pul mantig'i A+ da qoladi. Narx, chek tekshiruvi (bayt imzosi, sha256 takror, soxta chek bloki), Payme buyurtmasi va a'zolik muddati — A+ serveri va Supabase SQL funksiyalari. DOYSE faqat ko'rinish beradi va so'rovni ko'prik orqali uzatadi. Yangi API amali ham, D1 jadvali ham qo'shilmadi.

## Jadval

| A+ imkoniyati | Qayerga | Qaysi API | Xavf |
|---|---|---|---|
| Guruhga yozilish: guruh, tarif (chegirma, Premium qoldig'i), ism, telefon | Mini App «Milliy sertifikat» → Dars | `web.aplus` → `dars.home` (`join` bloki) — bor | Past: faqat o'qish |
| Chek rasmi → kutilmoqda | Mini App → Dars | `web.aplus` → `dars.join` (chek ≤ 2 MB, `index.mjs` ruxsati bor) | O'rta: tekshiruv A+ da (`submitGroupRequest`, `create_group_request`) |
| Guruh uchun Payme | Mini App → Dars | `web.aplus` → `dars.payme` (narx serverda, `create_payme_group_order`) | O'rta: to'lovdan keyin Payme A+ saytiga qaytaradi (pastda, egasi uchun) |
| A+ kursi (Premium) obunasi | Mini App → mavjud DOYSE to'lov oynasi | DOYSE `pay.new` (Payme), «bitta Premium» — DOYSE Premium A+ ni ham ochadi | Past: mavjud oqim |
| To'lov holati: kutilmoqda / rad etildi / qachongacha to'langan | Mini App → Dars | `dars.home` (`join.status`, `student.group.paid_until`) | Past |
| A'zoni uzaytirish (muddati tugayapti) | Mini App → Dars | `dars.payme` / `dars.join` a'zo uchun ishlaydi, lekin `dars.home` a'zoga tariflarni bermaydi | **Egasi:** A+ da 1 qatorli o'zgarish kerak (pastda) |
| Chekni tasdiqlash / rad etish | admin.doyse.uz → Pul | A+ `/api/admin` (`r.payments`, `r.receipt`, tasdiq amallari) — bor | Past: mavjud |
| To'lovni qaytarish | admin.doyse.uz → Pul | A+ `refundPayment` — bor | Past: mavjud |
| Guruhlar ro'yxati, a'zolar, qo'shish / ko'chirish / chiqarish, uzaytirish, guruhga xabar | admin.doyse.uz → Guruhlar → A+ | A+ `r.groups`, `r.group`, `addMember`, `moveMember`, `removeMember`, `extendMember`, `messageGroup` — bor | Past: mavjud |
| To'lov qarzdorlari (muddati o'tgan, 3 kun qolgan) | admin.doyse.uz → Guruhlar → A+ guruh | `r.group` (`paid_until`) — yangi ko'rinish, yangi so'rov yo'q | Past |
| Davomat (oxirgi faollik, 3+ kun faolsiz) | admin.doyse.uz → Guruhlar → A+ guruh | `r.group` (`last_day`, `done`, `avg`) — yangi ko'rinish | Past |
| Vazifa qarzdorlari (`group_debts`) | A+ da qoladi | admin API da o'qish yo'q | Egasi: keyin `r.debts` o'qishi |
| Jonli quiz (21:00, Telegram guruhda) | A+ da qoladi (cron o'zi boshlaydi) | `quizStartNow` admin ro'yxatida yo'q | Egasi: keyin, GIPER tugagach |
| Ustozning o'z guruhi (o'qish) | sayt `#/aplus/dars/ustoz` (bor) | `dars.teacher` — bor | — |

## Egasi hal qiladi (kalitlar, sozlamalar)

1. **A'zoni uzaytirish.** `apps/aplus/src/app/api/doyse/dars.ts`, `dars.home` ning talaba javobiga `renew` maydoni (`renewalForm(uid, group.group_id, name)` — `app/app/dars/page.tsx` dagi bilan bir xil). Mini App bu maydonni kutadi: maydon kelsa — uzaytirish formasi chiqadi, kelmasa — «muddat» va «adminga yozing» chiqadi. GIPER (22.12 gacha) davomida A+ ni deploy qilmaslik uchun bu o'zgarish qilinmadi.
2. **Payme qaytish manzili.** `dars.payme` to'lovdan keyin `aplus…/app/dars?payme=…` ga qaytaradi (eski A+ sahifasi). DOYSE ga qaytishi uchun `premium.payme` dagi kabi `back` (`https://doyse.uz/…`) qabul qilinishi kerak. Mini App hozir to'lov oynasini alohida ochadi va qaytganda (`visibilitychange`) holatni qayta o'qiydi.
3. **Sinovda yozuv yo'q.** `APLUS_RO=1` da `dars.join` va `dars.payme` bloklanadi (`ro`). Mini App buni «Sinov rejimi» deb ko'rsatadi. Prod sozlamasi o'zgarmaydi.
4. **Payme merchant.** Guruh to'lovi A+ ning Payme kassasiga tushadi (A+ kaliti). DOYSE Payme kassasi faqat DOYSE Premium uchun. Sozlamalar o'zgartirilmadi.

## Tekshiruv

- Mini App mock: `apps/telegram/docs/mock.js` (`web.aplus` → `dars.home`, `dars.join`, `dars.payme`).
- Admin: `apps/admin/src/lib/qarz.test.ts`.
