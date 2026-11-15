# Admin panel v3: Mini App admini bilan solishtirish

15.11.2026 kechki 8 ta so'rovnoma javobi asosida. Etalon — DOYSE Mini App admini (`apps/web/site/panel33.js`, `shtab21.js`; doyse.uz/panel). Panel — `apps/admin` (admin.doyse.uz).

Qisqa xulosa: quyidagi jadvallardagi 33 ta imkoniyatning hammasi endi panelda bor. v2 da ulardan 16 tasi yo'q yoki chala edi. Ustiga kompyuterga xos imkoniyatlar qo'shildi: katta jadval, bir nechta odamni belgilab amal, eksport.

## 1. Bugun

| Mini App adminida | Server amali | v2 da | v3 da |
|---|---|---|---|
| Oltin «Bugungi tushum» kartasi | `pn.today`, `adm.home`, `r.stats` | oddiy karta | bor — oltin karta, DOYSE va A+ alohida |
| Bugun faol, yangi talaba, faol Premium | `adm.home`, `r.stats` | bor | bor — har birida DOYSE va A+ alohida |
| «Diqqat talab»: cheklar, ustoz arizasi, so'rovlar | `adm.queue`, `r.payments`, `r.reports` | bor («Javob kutmoqda») | bor |
| «Diqqat talab»: yangi shikoyat, yangilik qoralamasi, server ogohlantirishi, jonli seminar | `pn.today`, `news.drafts`, `tch.reqs` | yo'q | bor |
| Seminarga kirish so'rovi: «Bugungi seminarga», «Guruhga», rad | `ses.approve`, `ses.reject` | yo'q | bor |
| So'nggi to'lovlar lentasi | `pay.list`, `r.payments` | yo'q | bor |

## 2. Pul

| Mini App adminida | Server amali | v2 da | v3 da |
|---|---|---|---|
| Bugun / Hafta / Oy | `pay.list`, `r.payments` | yo'q | bor |
| Ustunli grafik | shu ro'yxatdan hisoblanadi | yo'q (faqat chiziq) | bor — 7 yoki 30 kun, DOYSE va A+ ustma-ust |
| Chek rasmi, tasdiqlash, rad etish | `pay.photo`, `pay.approve`, `approvePayment`, `rejectPayment` | bor | bor |
| Tez Premium berish (ism bo'yicha) | `stud.find`, `sub.grant`, `r.users`, `grantPremium` | yo'q | bor |
| Tariflar | `plan.get`, `plan.set` | bor | bor |

## 3. Odamlar

| Mini App adminida | Server amali | v2 da | v3 da |
|---|---|---|---|
| Talabalar ro'yxati, guruh filtri | `stud.list`, `adm.groups` | yo'q (faqat qidiruv) | bor — jadval |
| Qidiruv | `stud.find`, `adm.users`, `r.find` | bor | bor — ikki tomonda birga |
| Ustozlar: ro'yxat, ariza tasdiq/rad, tahrir | `tch.list`, `tch.reqs`, `tch.approve`, `tch.reject`, `tch.set` | bor | bor |
| Guruhlar: jamoalar, havola, sig'im | `cfg`, `mem.list`, `grp.link`, `grp.tmax` | bor | bor |
| Karta 1: profilni ko'rish | `stud.card` | qisman | bor — yon panel va to'liq karta |
| Karta 2: uning ko'zi bilan (faqat ko'rish) | `ko.start` | yo'q (tashqi havola) | bor — panel ichidagi telefon oynasi |
| Karta 3: uning nomidan kirish | `ko.start` (`full`) | yo'q | bor — telefon oynasi, belgi, jurnal |
| Karta 4: Premium berish | `sub.grant` | bor | bor — 7 / 30 / 120 kun |
| Karta 5: guruh va jamoani o'zgartirish | `mem.add`, `mem.team` | faqat guruh | bor — guruh va jamoa |
| Karta 6: botda yozish | Telegram havolasi | yo'q | bor |
| Karta 7: yangi Telegram akkauntga ko'chirish | `acct.move` | yo'q | bor |

Kompyuterga xos qo'shimchalar (Mini App adminida yo'q): A+ foydalanuvchilari jadvali 7 ta filtr bilan (`r.users`); belgilangan odamlarga birdan Premium, xabar yoki guruhga qo'shish (`sub.grant`, `stud.nudge`, `bulkPremium`, `bulkMessage`, `bulkAddGroup`); jadvalni CSV qilib yuklab olish (jurnalga yoziladi).

## 4. Kontent

| Mini App adminida | Server amali | v2 da | v3 da |
|---|---|---|---|
| Fanni ochish, sinovga qo'yish, yopish | `fan.st`, `fan.open` | bor | bor |
| O'yinni ochish, yopish, sana | `g31.adm`, `g31.set` | bor | bor |
| Qoralama: «E'lon qilish», «O'chirish» | `news.drafts`, `news.pub`, `news.drop` | bor (boshqa nom bilan) | bor — nomlari Mini App'dagi kabi |
| Yangilik qo'shish, olib tashlash | `news.add`, `news.del`, `news.get` | bor | bor |

## 5. Yana

| Mini App adminida | Server amali | v2 da | v3 da |
|---|---|---|---|
| Seminar va pult | `ses.pult`, `ses.cmd`, `ses.open`, `ses.end`, `ses.report`, `ses.plans`, `ses.plan.del` | yo'q (faqat umumiy forma) | bor — «Seminar va pult» sahifasi |
| Ommaviy xabar | `bc.count`, `bc.test`, `bc.send`, `bc.list` | bor | bor |
| Shikoyatlar | `qr.list`, `qr.set` | bor | bor |
| Doska | `dk.list`, `dk.pair`, `dk.name`, `dk.del`, `dk.cmd` | yo'q (faqat umumiy forma) | bor — «Doska» bo'limi |
| Sozlama | `plan.*`, bot matnlari | bor | bor |
| Texnik: server, amallar jurnali | `srv.stat`, `al.list` | bor | bor |
| Texnik: lidlar | `leads.list` | umumiy forma | «Yana» sahifasidan, tasdiq bilan |

## Server tomonida nima o'zgardi

Yangi server amali yozilmadi. Uchta kichik o'zgarish:

1. `apps/api/src/admingw.mjs` — `adm.jlog` jurnal yozuviga tomonni (`doyse` yoki `aplus`) qabul qiladi. Jadval eksporti shu orqali jurnalga tushadi.
2. `apps/telegram/src/_headers` — Mini App'ni `admin.doyse.uz` va `admin-sinov.doyse.uz` ichidagi oynada ochishga ruxsat (`frame-ancestors`).
3. `apps/telegram/src/index.html` — «uning ko'zi bilan» sessiyasini manzil xeshidan (`#dyko=…`) qabul qiladi. Faqat oyna ichida ishlaydi, xesh darhol o'chiriladi.

## Cheklovlar

- Telefon oynasi faqat prod panelda ishlaydi. Sinov paneli sinov bazasidan token oladi, u prod Mini App'da yaroqsiz; shuning uchun sinovda tugma tushuntirish bilan to'xtaydi va token chiqarmaydi.
- Telefon oynasi ishlashi uchun Mini App ham (2 va 3-o'zgarish) prodga chiqishi kerak: `sh scripts/deploy-mini.sh sinov`, keyin `prod`.
- Pul sahifasidagi davr hisobi oxirgi 200 ta DOYSE to'lovidan olinadi (`pay.list` chegarasi). Oyiga 200 dan ko'p to'lov bo'lsa, «Oy» jami kamroq ko'rinadi.
- Doska ro'yxati egasi bo'yicha saqlanadi. Mini App'dan ulangan doskalar panelda ko'rinmasligi mumkin; haqiqiy muhitda tekshirilmagan.
- Seminar ochishda mavzu kodi qo'lda yoziladi (masalan `m03`). Mavzu tanlash ro'yxati hali yo'q.
- Hammasi lokal namuna ma'lumotida (`ADMIN_MOCK=1`) bosib tekshirilgan. Haqiqiy server bilan tekshiruv sinov panelida qilinadi.

## Lokal tekshiruv (15.11.2026)

- 57 ta manzil ochildi, hammasi xatosiz (bo'sh holatlar ham: topilmagan qidiruv, bo'sh filtr, Telegram bog'lanmagan odam).
- 25 ta sahifada 197 ta tugma bosildi, hammasida tasdiq oynasi ochildi.
- 31 ta v3 amali oxirigacha bajarildi (ikkitasi ataylab xato bilan: noto'g'ri doska kodi, ro'yxatdan o'tmagan yangi akkaunt).
- Telefon kengligida (375) 6 ta sahifa: gorizontal siljish yo'q, pastki tab-bar ishlaydi.
- Testlar: `apps/admin` 32/32, `scripts/admin-config.test.mjs` 7/7, `admingw.unit` 41/41, `apps/telegram` testi o'tdi.

## Sinovga chiqarish

Deploy faqat `main` branchdan ishlaydi, shuning uchun avval `admin-v3` ni `main` ga qo'shish kerak.

```sh
git merge admin-v3
QURUQ=1 sh scripts/deploy-admin.sh sinov
sh scripts/deploy-admin.sh sinov
```

Amallar ro'yxati: `docs/ADMIN-EKRANLAR.md` (291 amaldan 209 tasi ekranda; v2 da 189 edi).
