# DHN Arena — qarorlar (09.10.2026, 4 poll × 4 savol)

| # | Savol | Qaror |
|---|---|---|
| 1 | Qayerda yashaydi | DOYSE ichida, fan almashtirgich (@doyse_uz_bot, doyse.uz/talaba) |
| 2 | Nom | DHN Arena |
| 3 | Blits | Boshlanishda: 10 savol · 60 soniya, T/N + 4 variant aralash |
| 4 | Manba | DHN darsligi (2-tahrir) + 15 ma'ruza; savol tagida «📚 Manba: Darslik, N-bob, N.M» |
| 5 | Rejimlar | Blits + 15 mavzu mashqi, Xatolar + Diagnostika, Tushuncha kartochkalari (jonli seminar YO'Q) |
| 6 | Bank hajmi | 15 × 30 = 450 savol |
| 7 | Premium | DOYSE umumiy obunasi; bepul — har rejim kuniga 1 marta |
| 8 | Guruhlar | Hamma guruh ko'radi |
| 9 | Almashtirgich | Bosh sahifa tepasida chip «⚖ Jinoyat huquqi \| 🏛 DHN», tanlov eslab qolinadi |
| 10 | Dizayn | DOYSE uslubi, DHN urg'u rangi moviy-zumrad (#0E9F9A → #0369A1) |
| 11 | Blits natijasi | XP + 🔥 seriya, haftalik TOP-10, diagnostikaga, ulashish kartasi |
| 12 | Topshirish | Namuna → tasdiq → deploy |
| 13 | Savol turlari | 70% 4 variant (mc), 20% To'g'ri/Noto'g'ri (tn), 10% vaziyat (kz) |
| 14 | Izoh | Qisqa izoh (1–2 gap) + manba |
| 15 | Kartochkalar | Har mavzuga 10 = 150 |
| 16 | Bot eslatmasi | Hozircha yo'q (ommaviy xabar — alohida ruxsat bilan) |

## Texnik
- Server: `src/dhn.mjs` (dhn.home, dhn.start, dhn.finish, dhn.cards), bank: `src/dhn_data.mjs` ← `node quiz/dhn/build.mjs` (manba JSON: `quiz/dhn/dNN_q.json`, `dNN_k.json`).
- Ilova: `site/dhn.js` (talaba.html ga ulangan). startapp: `hub_dhn` — DHN Blits bilan ochiladi.
- Blits serverda baholanadi: savol tartibi `dhs_<pk>` sessiyada, yakun bir marta (soxta natijaga qarshi). Reyting `dhw_<hafta>`.
- Bepul limit kalitlari `fu_<kun>_<pk>`: hb / ht / hd / hx (JH rejimlari b/d/s/v bilan aralashmaydi). Birinchi diagnostika va kartochkalar bepul.
- Javoblar `act.add` orqali umumiy XP, seriya va kunlik maqsadga qo'shiladi.
- Sifat: har mavzu — muallif agent + mustaqil tekshiruvchi agent (darslik bilan solishtirish). Topilgan kalit xatosi: 1 (d02 #20), tuzatildi.
- Test: `node test/dhn.test.mjs` (23 tekshiruv).

## O'qituvchi ko'rib chiqishi kerak bo'lgan bahsli joylar
- d05 q19: YeI — darslik «sui generis», Odilqoriyev «konfederatsiya» (savolda «darslikka ko'ra»).
- d07 q19: Konstitutsiya XIII bob — 69–75-moddalar (darslik bo'yicha; tekshirish tavsiya etiladi).
- d15 q29: bedarak yo'qolganni o'lgan deb e'lon qilish — fiksiya (darslik va ma'ruza), ba'zi manbalarda prezumpsiya.
- d14: referendum/veto vaziyatlarida «O'zbekistonda» ochiq yozilgan (Konstitutsiya normasi tekshiriladi).

## Sinf Blitsi (QR) — 09.10
Ustoz: doyse.uz/blits (yoki botdagi Panel → «⚡ DHN · Sinf Blitsi»). «Yangi Blits» → QR + kod. Talaba skanerlaydi → t.me/doyse_uz_bot?startapp=hub_dhnc_KOD → 3-2-1 → 10 savol · 60 s (hammaga bir xil, variantlar aralash), bepul limitga kirmaydi, bir urinish. Natijalar ustoz ekranida har 3 s: qo'shildi / topshirdi / o'rtacha, o'rinlar, «yechmoqda…». CSV yuklab olish, «Yakunlash» (yangi qo'shilish yopiladi). Sessiya 4 soat.

## Shtab «🏛 DHN» — 09.10
Sinf Blitsi tugmasi (blits.html), o'tgan Sinf Blitslari (sana, kod, ustoz, qo'shildi/topshirdi/o'rtacha → natijalar oynasi, CSV, jonli ekran blits?k=KOD), guruh natijalari (yechgan, aniqlik, mavzu ✓/15, diagnostika, xatolar, haftalik Blits; 15 mavzu kesimi, zaif mavzular, CSV). Ustoz — faqat o'z guruhlari va o'z Blitslari.

## Sinf Blitsi v2 — 09.10 (8-poll)
| # | Muammo | Qaror |
|---|---|---|
| 1 | Vaqt kam | Har savolga 20 s (alohida taymer), vaqt tugasa — keyingi savol |
| 2 | Talabalar JH guruhlariga tushdi | Bitta «DHN» guruhi (1 jamoa); QR (startapp hub_dhnc_) orqali yangi ro'yxat — serverda majburan DHN |
| 3 | Blits ekran pastida | Talaba telefonida to'liq ekran |
| 4 | Ism to'liq ko'rinmaydi | Ustoz ekrani, shtab, CSV — to'liq familiya-ism |
| 5 | Yangi Blits — hamma chiqib ketadi | Bitta QR — ko'p raund: «▶ Keyingi raund» → kutayotgan hamma telefonda o'zi boshlanadi; QR doskada qoladi |
| 6 | Noto'g'ri yozilganlar | Avtomatik ko'chirish (bir martalik, dhn_setup_v1): QR ochilgandan keyin ro'yxatdan o'tib, Sinf Blitsida qatnashganlar → DHN (natija/obuna/faollik saqlanadi) |
| 7 | Reyting | Jami ball (R1+R2+…), teng bo'lsa jami vaqt |
| 8 | Kech qolgan | Joriy raunddan qo'shiladi |
