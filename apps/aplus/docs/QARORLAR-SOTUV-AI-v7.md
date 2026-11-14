# A+ v7 — AI sotuvchi va xizmat platformasi (44-poll, 13.10.2026)

Tartib: **namuna HTML → tasdiq → prod** (22). Prod, baza va guruhga faqat aniq buyruq bilan.

## Muammo (2)
Sekinlik/qotish, xato tugmalar, foydalanuvchi yo'nalishsiz, kontent sifati — hammasi.

## 1. Bosh sahifa (1, 13, 25, 28, 37)
- Birinchi taassurot: shaxsiy salom + «imtihongacha N kun».
- Imtihon sanasi — admin umumiy sana qo'yadi (sozlamalar).
- Asosiy tugma: AI tanlagan bugungi mashq (zaif mavzudan 15–20 savol, 1 bosish).
- Uslub: v5 brend — #002C86 / #00EAFC / #F6C163 / #001633.
- Odatiy rejim yorug' (iliq oq #F7F5F0 fon, navy faqat «imtihongacha» kartasi va urg'ular); Telegram tungi mavzuda — qorong'i (13.10: «ko'k fon ko'zni charchatadi» e'tirozi).

## 2. AI tahlil va reja (3, 5, 6, 9, 21, 29, 30)
- Haftalik chuqur tahlil, yakshanba 20:00: bot DM qisqa xulosa + Mini App'da karta.
- Ichida: 3 zaif + 2 kuchli mavzu sababi bilan; keyingi hafta kunma-kun reja; bashorat ball + maqsadgacha masofa.
- Model: Sonnet 5.5.
- Bepul: 1-zaif mavzu ochiq, qolgani xira + «Premium bilan ochish».
- Tayyorlik foizi va bashorat ball — natijalar va haftalik tahlilda (bosh sahifada emas).

## 3. AI sotuvchi (3, 4, 7, 8, 19, 23, 26, 27, 31)
- Rejim: qoralama → inson tasdig'i (Jarvis qoidasi).
- Kanallar: bot DM, ilova paywall, sovigan lidlarga faol xabar, operator paneli.
- Ohang: A+ ustoz ovozi — g'amxo'r + qat'iy, bosimsiz.
- Ma'lumot: talaba natijalari/faolligi, bazadagi haqiqiy o'rinlar/narxlar, muvaffaqiyat hikoyalari, faol promo (uydirma yo'q).
- E'tirozlar: «Qimmat», «Keyinroq», «Bepul yetadi», «Ishonmayman».
- Qaytarish: 1/3/7 kun kirmaganlar. 1-kun shablon avtomatik; 3/7-kun AI matn + tasdiq.
- Operator paneli: har lid kartasida 1 tayyor javob + «Yubor»/«Tahrir» (/admin/lidlar).

## 4. Paywall (20, 32)
- Shaxsiy natija + AI taklif + to'lov tugmasi.
- Da'vo raqami faqat haqiqiy Premium foydalanuvchilar o'rtachasidan; ma'lumot kam bo'lsa raqam ko'rsatilmaydi.

## 5. To'lov (12, 33)
- Faqat Payme; oqimni mukammal qilish.
- Avto-hal: Payme «performed», Premium yoqilmagan → avtomatik yoqish + talabaga va adminga xabar.

## 6. Xizmat ko'rsatish (14, 34, 35)
- AI 24/7 birinchi javob (mavjud support.ts kuchaytiriladi), murakkabda operator.
- Har murojaatdan keyin ⭐ baho; javob vaqti va baho kunlik dashboard (09:00) xabarida.
- FAQ: Yordam sahifasi boshida qidiruv bilan → topilmasa AI → operator.

## 7. Kontent sifati (16, 17, 38, 39, 40, 41)
- Shikoyat qilingan savol: AI manba bilan solishtiradi → xulosa + tuzatish taklifi → admin 1 tugma.
- Tasdiqlansa shikoyatchiga +1 kun Premium.
- To'liq audit 3500+ savol: Batch API, 1–2 kun; natija faqat ro'yxat, avtomatik o'zgartirish yo'q.
- Muvaffaqiyat hikoyalari: imtihondan 3 kun keyin botda so'rov — «Ha, ism bilan / anonim / yo'q»; admin tasdig'idan keyin AI bazasiga.

## 8. Analitika va tezlik (10, 11, 15, 36, 44)
- PostHog: kalit PostHog MCP'dan olinadi; voronka start → diagnostika → limit → to'lov o'lchanadi (teshik hali noma'lum).
- Monitoring: Vercel Speed Insights + loglar, Sentry, PostHog session replay.
- Tezlik: o'lchab, eng og'ir 5 sahifani tuzatish.

## 9. AI byudjet (18, 42)
- $50/oy; ai_usage dan kunlik hisob. 80% da sizga xabar + bepul foydalanuvchida AI to'xtaydi (Premium/sotuv/support davom etadi).

## 10. KPI (24) — 2 haftadan keyin
Start→to'lov 0,6% → 2%; 7-kun retention; support javob < 2 daq; DAU.

## Birinchi namuna (43)
Bosh sahifa + paywall + haftalik tahlil — bitta HTML: `dizayn/v7-namuna/index.html`.

---

## v7b tuzatish (8-poll, 13.10 kech) — YUQORIDAGI DIZAYN QARORLARINI BEKOR QILADI
Foydalanuvchi: hozirgi v6g «O'yin» ilovasi namunadan ancha premium va qiziqarli. **Dizayn o'zgarmaydi — faqat funksiyalar qo'shiladi.** Namuna: `dizayn/v7b/index.html`.
1. Premium: hozirgi sahifa + tepada shaxsiy natija qatori («64% — B gacha 18% qoldi»). Yangi qorong'i paywall bekor.
2. «Pul qaytariladi» kafolati hamma joydan olib tashlanadi (ilova, bot, AI sotuvchi, ads-nurture-text.ts, support.ts).
3. «AI» so'zi talabaga umuman ko'rinmaydi («AI tanladi», «AI ustoz» → «ustoz izohi»).
4. Eng kichik matn 15px, sarlavhalar kattaroq; mayda kulrang izohlar olib tashlanadi.
5. «Imtihongacha N kun» — ko'k kartadagi salom pufakchasida.
6. «Bugungi qadam» eng zaif mavzudan mashq ochadi — sababsiz, qo'shimcha matn yo'q.
7. Haftalik tahlil: Profil → Natijalar ichida (+ yakshanba bot xabari tugmasi).
8. Faqat hozirgi yorug' v6g; tungi rejim kerak emas.

## v7c Premium undash va maqom (8-poll, 13.10 kech) — DOYSE namunasida
1. «Imtihongacha N kun» faqat tepadagi 📅 chipda; pufakcha «Bugun N ta savol qoldi».
2. Bepul: Bosh sahifada «Bugungi qadam» ostida, seriya o'rnida Premium kartasi («A+ Premium · Imtihonga cheklovsiz tayyorlaning» + «Premium olish»).
3. Premium sahifasi o'zi ochiladi (har biri kuniga ≤1, sessiyada ≤1 avto oyna, Premiumga va jonli quiz paytida yo'q): limit tugaganda; yaxshi natijadan keyin; 3-ochilishda (bir marta); yakshanba musobaqa oldidan 18–20.
4. 🔒 Premium: sinov variantlari 2–10; haftalik tahlil qolgani; Xatolar jildi to'liq ro'yxati (bepulda oxirgi 10); Tayyorlov xaritasida 2-moduldan.
5. Maqom: ism yonida oltin toj «👑 Premium a'zo» (profil, reyting, guruh); avatarda oltin ramka; reytingda BARCHA Premiumlar qatori oltin; Bosh sahifada oltin-ko'k hero.
6. His: to'lovdan keyin tabrik ekrani (konfetti + ochilganlar); tab ustida oltin chiziq; «Premium klub» bo'limi (haftalik ustoz maslahati, yopiq musobaqa); bot xabarlarida «👑» va ism bilan murojaat.
7. Tugashidan 7 kun oldin Boshda «👑 Premium · N kun qoldi · Uzaytirish».
8. Taymer/chegirma faqat serverda haqiqiy taklif bo'lsa (do'st, limit −20%, sinov oxiri −30%); aks holda «3 kun bepul».
Namuna: dizayn/v7b/index.html (5 ekran).
