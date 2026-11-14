# DOYSE v30 — katta chiqarish: tekshiruv ro'yxati (10.10.2026)

Asos: docs/REJA-KATTA-CHIQARISH.md, docs/QARORLAR-FAN-ALMASHTIRISH.md. Zaxira (kod): zaxira/pre_katta_20261010.tar.gz.
**Faqat foydalanuvchi «deploy» buyrug'idan keyin.** Vaqt: seminar yo'q payt (masalan yakshanba kechqurun, musobaqa 20:00–20:22 dan keyin).

## 1. Oldin (lokal)
- [x] Barcha 26 test to'plami ✓ (10.10; grow/retain eski Payme tugma testlari ham yangilandi) + `test/v30.test.mjs` 50 ✓
- [x] 30 telefon yuklama (`test/load30.mjs`): ro'yxat+fan 30/30, seminar 300/300 javob, 0 xato, ans p95 ~117 ms (lokal)
- [x] Har fan bo'yicha qo'lda o'tish (8 fan): almashtirish, uy, Tayyorlov (Duel+Musobaqa), Blits savoli, kartochka, ulashish; topilgan 3 xato tuzatildi (arena musobaqa formati, Blits «bugun o'ynaldi» belgisi fanlararo, ulashish rasmi hajm chegarasi)
- [x] Talaba ko'zi: fan almashtirish (hamma fan) va asl JH guruhiga qaytish

- [x] Fan o'yinlari (7 fan × 3 = 21 o'yin, kontent 2 tekshiruvdan): `test/games.test.mjs` 170 ✓, `test/v30b.test.mjs` 7 ✓ (umumiy bepul Blits, ko'rilmagan savollar, duel fani); to'liq to'plam 28/28 ✓ + yuklama 0 xato (10.10)

## 2. Deploy kuni
1. Prod D1 eksport (shtab «Zaxira» yoki `wrangler d1 export doyse --remote`) → zaxira/
2. `sh deploy.sh` (Worker + Pages)
3. Prod bazada (bir marta):
   - `UPDATE tg_user SET lang = 'ru' WHERE lang = 'en';` (ingliz tili olib tashlandi — 7 kishi)
   - fanlarni ochish: admin `fan.open` → xoh, kh, fh, mol, mul, mh (`on:1`) — «Xabar ber» bosganlarga bot xabari o'zi ketadi
   - yangiliklar: `news.set` (DOYSE tabi karuseli va lentasi) — matn tasdiqlangandan keyin
4. Tekshiruv: doyse.uz/talaba (Telegram'da) — chip, fanlar ro'yxati, tanishtiruv, DOYSE tabi, Profil; bot: /start → til → «DOYSE ni ochish»
5. Muammo bo'lsa — orqaga: avvalgi Worker versiyasi (`wrangler rollback`) va Pages avvalgi deployment (Cloudflare panelida «Rollback»), ~5 daqiqa

## 3. Keyin (faqat ruxsat bilan)
- [ ] Ro'yxatda qotgan 22 kishiga «davom eting» xabari (matn: dizayn/fanlar/qoshimcha.html §1)
- [ ] E'lon: bot (hammaga) + @huquq_klubi kanali (matn: docs/ELON-v30.md)
- [ ] Femida Edu: BotFather → Main Mini App yoqilsa va baza qayta ishga tushsa — DOYSE tabiga HAMKOR kartasi (`V3PL` ga qo'shiladi)

## Ma'lum cheklovlar
- «Seminar boshlanmadi» ogohlantirishi yo'q — tizimda seminar jadvali (soati) saqlanmaydi.
- Arena fanlari musobaqasi natijasi shaxsiy xabar bilan (JH dagidek guruh chatlariga e'lon yo'q).
- Qorong'i rejim — keyingi bosqich (hozir faqat Telegram tepa paneli fan rangida).
