# Admin v3: ekran → amal jadvali
YASALGAN — `node apps/admin/scripts/ekranlar.mjs` (qo'lda tahrirlamang). Jami 311 amal: ekranda 217, ustoz dars vositasi (faqat zaxira) 30, faqat zaxira 64.
Hech bir amal yo'qolmagan: ekranda bo'lmaganlari ham menyudagi «Boshqa amallar» → umumiy forma (`/amal/<tomon>/<amal>`) orqali ishlaydi (tasdiq oynasi + jurnal bilan).

## Ekranlarda (217)
| Tomon | Amal | Nima | Turi | Ekran |
|---|---|---|---|---|
| A+ | `r.bottexts` | Bot matnlari | ko'rish | Sozlamalar va matnlar |
| A+ | `saveBotTexts` | Bot matnlarini saqlash (salom, eslatmalar) | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `deleteAnnouncement` | O'chirish | o'zgartiradi | Kontent |
| A+ | `r.announcements` | E'lonlar | ko'rish | Kontent |
| A+ | `saveAnnouncement` | E'lon yaratish/tahrirlash | o'zgartiradi | Kontent |
| A+ | `setAnnouncementStatus` | Holatini o'zgartirish | o'zgartiradi | Kontent |
| A+ | `addToGroup` | To'lovsiz guruhga qo'shish (+N oy) | o'zgartiradi | Odam kartasi |
| A+ | `blockUser` | Bloklash (sabab bilan) | o'zgartiradi | Odam kartasi |
| A+ | `bulkMessage` | Ommaviy: belgilanganlarga xabar (≤500) | o'zgartiradi | Odamlar |
| A+ | `bulkPremium` | Ommaviy: belgilanganlarga N kun Premium | o'zgartiradi | Odamlar |
| A+ | `grantPremium` | Premium berish (N kun yoki N oy) | o'zgartiradi | Odam kartasi, To'lovlar |
| A+ | `messageUser` | Shaxsiy bot xabari | o'zgartiradi | Odam kartasi |
| A+ | `r.bytg` | Telegram ID bo'yicha holat | ko'rish | Odamlar: yon panel, Odamlar, Odam kartasi |
| A+ | `r.find` | Odamni topish (Telegram ID yoki ism) | ko'rish | Odamlar |
| A+ | `r.staff` | Xodimlar | ko'rish | Guruhlar va ustozlar |
| A+ | `r.user` | Profil kartasi | ko'rish | Odamlar: yon panel, Odam kartasi |
| A+ | `r.users` | Foydalanuvchilar ro'yxati (filtr, qidiruv) | ko'rish | Odamlar, To'lovlar |
| A+ | `revokePremium` | Premiumni olib qo'yish (sabab bilan) | o'zgartiradi | Odam kartasi |
| A+ | `setRole` | Rolni o'zgartirish | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `unblockUser` | Blokdan chiqarish | o'zgartiradi | Odam kartasi |
| A+ | `addMember` | A'zo qo'shish (@username/telefon, +N oy) | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `archiveGroup` | Arxivlash / arxivdan chiqarish | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `deleteGroup` | Guruhni o'chirish | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `duplicateGroup` | Guruh nusxasi | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `extendMember` | To'lov muddatini uzaytirish (+3/+7/+14 kun / bepul oy) | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `messageGroup` | Guruhga bot xabari | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `moveMember` | Boshqa guruhga ko'chirish | o'zgartiradi | Odam kartasi, Guruhlar va ustozlar |
| A+ | `r.group` | Guruh a'zolari | ko'rish | Chek rasmi / tasdiq oynasi, Guruhlar va ustozlar |
| A+ | `r.groups` | Guruhlar ro'yxati | ko'rish | Odamlar: yon panel, Guruhlar va ustozlar, Odamlar, Odam kartasi |
| A+ | `r.requests` | Guruhga yozilish so'rovlari | ko'rish | Guruhlar va ustozlar |
| A+ | `removeMember` | A'zoni chiqarish | o'zgartiradi | Guruhlar va ustozlar |
| A+ | `decideLeadAction` | Lid javobini tasdiqlash/tahrirlash/rad etish | o'zgartiradi | Xabarlar |
| A+ | `r.leads` | Lidlar | ko'rish | Xabarlar |
| A+ | `r.support` | Yordam suhbatlari | ko'rish | Xabarlar |
| A+ | `sendAllReengageAction` | Qaytarish qoralamalarini hammasini yuborish (≤100) | o'zgartiradi | Xabarlar |
| A+ | `addSpend` | Reklama xarajatini kiritish | o'zgartiradi | Statistika |
| A+ | `payoutPartner` | Hamkorga to'landi deb belgilash | o'zgartiradi | Statistika |
| A+ | `r.partners` | Manbalar va hamkorlar | ko'rish | Statistika |
| A+ | `setPartner` | Hamkor belgisi (20% komissiya) | o'zgartiradi | Statistika |
| A+ | `cancelContest` | Bekor qilish | o'zgartiradi | Kontent |
| A+ | `createContest` | Yaratish (+ hammaga e'lon) | o'zgartiradi | Kontent |
| A+ | `duplicateContest` | Nusxa (yangi savollar bilan) | o'zgartiradi | Kontent |
| A+ | `giftWinners` | G'oliblarga sovrin (+N kun Premium) | o'zgartiradi | Kontent |
| A+ | `r.contests` | Musobaqalar | ko'rish | Kontent |
| A+ | `updateContest` | Tahrirlash (nom, vaqt, davomiylik) | o'zgartiradi | Kontent |
| A+ | `deleteDraft` | Qoralamani o'chirish | o'zgartiradi | Xabarlar |
| A+ | `deleteSentBatch` | Yuborilganni Telegramdan o'chirish | o'zgartiradi | Xabarlar |
| A+ | `duplicateBroadcast` | Nusxa olish | o'zgartiradi | Xabarlar |
| A+ | `r.broadcasts` | Ommaviy xabarlar (qoralama va yuborilgan) | ko'rish | Chek rasmi / tasdiq oynasi, Xabarlar |
| A+ | `saveBroadcast` | Qoralama saqlash / o'ziga namuna (rasm bilan) | o'zgartiradi | Xabarlar |
| A+ | `scheduleBroadcast` | Rejalashtirish | o'zgartiradi | Xabarlar |
| A+ | `sendBatch` | Partiyani yuborish | o'zgartiradi | Xabarlar |
| A+ | `unscheduleBroadcast` | Rejani bekor qilish | o'zgartiradi | Xabarlar |
| A+ | `createPromo` | Promo yaratish | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `deletePromo` | Promo o'chirish | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `r.promo` | Promo-kodlar | ko'rish | Sozlamalar va matnlar, Bosh sahifa / To'lovlar |
| A+ | `togglePromo` | Promo yoqish/o'chirish | o'zgartiradi | Sozlamalar va matnlar, To'lovlar |
| A+ | `updatePromo` | Promo tahrirlash | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `r.reports` | Shikoyatlar | ko'rish | Kontent, Bosh sahifa / To'lovlar, Bugun / Pul |
| A+ | `reopenReport` | Shikoyatni qayta ochish | o'zgartiradi | Kontent |
| A+ | `resolveReport` | Shikoyatni qabul qilish/rad etish | o'zgartiradi | Kontent, Bosh sahifa / To'lovlar |
| A+ | `r.daily` | 14 kunlik tushum | ko'rish | Bosh sahifa / To'lovlar |
| A+ | `r.log` | A+ admin jurnali | ko'rish | Statistika |
| A+ | `r.overview` | Bosh sahifa ko'rsatkichlari | ko'rish | Odamlar |
| A+ | `r.stats` | Umumiy statistika (admin_stats) | ko'rish | Statistika, Bosh sahifa / To'lovlar |
| A+ | `deletePlan` | Tarifni o'chirish | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `movePlan` | Tarif tartibi yuqoriga/pastga | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `r.plans` | Tariflar | ko'rish | Sozlamalar va matnlar, Bosh sahifa / To'lovlar |
| A+ | `togglePlan` | Tarifni yoqish/o'chirish | o'zgartiradi | Sozlamalar va matnlar, To'lovlar |
| A+ | `r.settings` | To'lov va ilova sozlamalari | ko'rish | Sozlamalar va matnlar |
| A+ | `savePaymentSettings` | Karta rekvizitlari | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `savePaymeSetting` | Payme tugmasi yoq/o'chir | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `savePlan` | Tarif yaratish/tahrirlash | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `setBillingMode` | Dars to'lov nazorati: test/real | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `setExamDate` | Imtihon sanasi | o'zgartiradi | Sozlamalar va matnlar |
| A+ | `approvePayment` | Chekni tasdiqlash | o'zgartiradi | Bosh sahifa / To'lovlar |
| A+ | `r.payments` | To'lovlar (holat bo'yicha) | ko'rish | Menyu, Bosh sahifa / To'lovlar, Bugun / Pul |
| A+ | `r.receipt` | Chek rasmi (10 daqiqalik havola) | ko'rish | Chek rasmi / tasdiq oynasi |
| A+ | `r.shares` | Ustozlar ulushi (oyma-oy) | ko'rish | Guruhlar va ustozlar, Bosh sahifa / To'lovlar |
| A+ | `refundPayment` | To'lovni qaytarish (refund) | o'zgartiradi | To'lovlar |
| A+ | `rejectPayment` | Chekni rad etish (sabab) | o'zgartiradi | Bosh sahifa / To'lovlar |
| DOYSE | `tg.req` | Seminarga faqat bot orqali kirish majburiy | o'zgartiradi | Sozlamalar va matnlar |
| DOYSE | `tg.setup` | Webhook/menyu sozlash | o'zgartiradi | Sozlamalar va matnlar |
| DOYSE | `tg.status` | Bot holati (webhook, chatlar, ulanganlar) | ko'rish | Sozlamalar va matnlar |
| DOYSE | `adm.bot.list` | Bot matnlari (asl va o'zgartirilgan) | ko'rish | Bot matnlari |
| DOYSE | `adm.bot.set` | Bot matnini o'zgartirish | o'zgartiradi | Bot matnlari |
| DOYSE | `dk.del` | Doskani uzish | o'zgartiradi | Seminar va pult / Doska |
| DOYSE | `dk.list` | Ulangan doskalar | ko'rish | Seminar va pult / Doska |
| DOYSE | `dk.name` | Doska nomi | o'zgartiradi | Seminar va pult / Doska |
| DOYSE | `dk.pair` | Doskani (proyektor) ulash | o'zgartiradi | Seminar va pult / Doska |
| DOYSE | `adm.fan.name` | Fan nomini o'zgartirish | o'zgartiradi | Kontent, Sozlamalar va matnlar |
| DOYSE | `acct.move` | Telegram akkaunt almashsa profillarni ko'chirish | o'zgartiradi | Odamlar: yon panel |
| DOYSE | `adm.user` | Telegram ID bo'yicha holat | ko'rish | Odamlar, Odam kartasi |
| DOYSE | `adm.users` | Odamni topish (Telegram ID yoki ism) | ko'rish | Odamlar |
| DOYSE | `ko.start` | «Talaba ko'zi bilan»/«uning nomidan» token | o'zgartiradi | Chek rasmi / tasdiq oynasi |
| DOYSE | `stud.card` | Talaba kartasi (profil, to'lov, faollik) | ko'rish | Odamlar: yon panel |
| DOYSE | `stud.find` | Talabani ism bo'yicha qidirish | ko'rish | Odamlar, To'lovlar |
| DOYSE | `stud.list` | Guruh talabalari ro'yxati + ism belgilari | ko'rish | Guruhlar va ustozlar, Odamlar |
| DOYSE | `stud.nudge` | Talabaga maqtov/eslatma (bot DM) | o'zgartiradi | Odam kartasi, Odamlar |
| DOYSE | `adm.groups` | Guruhlar ro'yxati | ko'rish | Odamlar: yon panel, Odamlar, Seminar va pult / Doska, Odam kartasi |
| DOYSE | `cfg` | Barcha guruhlar sozlamasi (jamoa, missiya, liga, jonli xona) | ko'rish | Guruhlar va ustozlar, Statistika, Xabarlar |
| DOYSE | `grp.approve` | Guruh so'rovini tasdiqlash | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `grp.link` | Guruh taklif havolasi (yangilash) | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `grp.masof` | Guruh masofaviy rejimi | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `grp.mnew` | Yangi masofaviy guruh (admin — darhol; ustoz — so'rov) | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `grp.reject` | Guruh so'rovini rad etish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `grp.reqs` | Guruh so'rovlari ro'yxati | ko'rish | Guruhlar va ustozlar |
| DOYSE | `grp.tmax` | Jamoa sig'imi (max a'zo) | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `mem.add` | Talabani guruh/jamoaga qo'shish | o'zgartiradi | Odamlar: yon panel, Odam kartasi, Guruhlar va ustozlar |
| DOYSE | `mem.jreq` | Havola orqali kirish so'rovini hal qilish | o'zgartiradi | Guruhlar va ustozlar, Bosh sahifa / To'lovlar |
| DOYSE | `mem.kick` | A'zoni guruhdan chiqarish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `mem.list` | Guruh a'zolari jamoa bo'yicha + so'rovlar | ko'rish | Odamlar: yon panel, Guruhlar va ustozlar |
| DOYSE | `mem.move` | Guruhdan-guruhga o'tish so'rovini hal qilish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `mem.team` | A'zoni jamoaga o'tkazish | o'zgartiradi | Odamlar: yon panel, Guruhlar va ustozlar |
| DOYSE | `teams.set` | Jamoa nomlari/tarkibi | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `dhn.topics.get` | Fan mavzulari (DHN/arena) | ko'rish | Kontent |
| DOYSE | `dhn.topics.set` | Fan mavzularini ochish/yopish | o'zgartiradi | Kontent |
| DOYSE | `fan.open` | Fanni ochish/yopish | o'zgartiradi | Kontent |
| DOYSE | `fan.st` | Fanlar holati | ko'rish | Kontent, Sozlamalar va matnlar |
| DOYSE | `g31.adm` | O'yinlar (g31) boshqaruv ro'yxati | ko'rish | Kontent |
| DOYSE | `g31.set` | O'yin sozlamasi | o'zgartiradi | Kontent |
| DOYSE | `mk.official` | Bozorga DOYSE materiali qo'shish | o'zgartiradi | Kontent |
| DOYSE | `mk.queue` | Bozor: tasdiq kutayotgan materiallar | ko'rish | Kontent |
| DOYSE | `news.add` | Yangilik qo'shish | o'zgartiradi | Kontent |
| DOYSE | `news.del` | Yangilik o'chirish | o'zgartiradi | Kontent |
| DOYSE | `news.drafts` | Yangilik qoralamalari | ko'rish | Kontent, Bugun / Pul |
| DOYSE | `news.drop` | Qoralamani tashlash | o'zgartiradi | Kontent |
| DOYSE | `news.get` | Yangiliklar ro'yxati | ko'rish | Kontent |
| DOYSE | `news.pub` | Qoralamani chop etish | o'zgartiradi | Kontent |
| DOYSE | `qr.list` | Savol shikoyatlari ro'yxati | ko'rish | Kontent |
| DOYSE | `qr.set` | Shikoyat holatini o'zgartirish | o'zgartiradi | Kontent |
| DOYSE | `qz.del` | Savolni yashirish/o'chirish | o'zgartiradi | Kontent |
| DOYSE | `qz.list` | Savol muharriri: ro'yxat | ko'rish | Kontent |
| DOYSE | `qz.reset` | Savolni aslga qaytarish | o'zgartiradi | Kontent |
| DOYSE | `qz.save` | Savolni saqlash | o'zgartiradi | Kontent |
| DOYSE | `sh.event` | Sahna: ustoz efiri e'loni (vaqt: 2026-12-01 19:00) | o'zgartiradi | Kontent |
| DOYSE | `sh.queue` | Sahna: tasdiq kutayotgan chiqishlar | ko'rish | Kontent |
| DOYSE | `ug.cat` | Katalog + shikoyatlar | ko'rish | Kontent |
| DOYSE | `ug.feat` | O'yinni «Tavsiya» qilish | o'zgartiradi | Kontent |
| DOYSE | `ug.hide` | Katalogdan yashirish | o'zgartiradi | Kontent |
| DOYSE | `ug.no` | O'yinni rad etish (sabab) | o'zgartiradi | Kontent |
| DOYSE | `ug.ok` | O'yinni katalogga tasdiqlash | o'zgartiradi | Kontent |
| DOYSE | `ug.queue` | Ommaviy o'yinlar tasdiq navbati | ko'rish | Kontent |
| DOYSE | `ug.repclear` | O'yin shikoyatlarini tozalash | o'zgartiradi | Kontent |
| DOYSE | `vid.no` | Videoni rad etish | o'zgartiradi | Kontent |
| DOYSE | `vid.queue` | Creator videolari navbati | ko'rish | Kontent |
| DOYSE | `vid.set` | Videoni katalogga qo'shish/tasdiqlash | o'zgartiradi | Kontent |
| DOYSE | `arch.list` | Arxiv (oxirgi 150) | ko'rish | Statistika |
| DOYSE | `arch.orphans` | Arxivga tushmagan xonalar | ko'rish | Statistika |
| DOYSE | `arch.rescue` | Yo'qolgan seminarni logdan tiklash | o'zgartiradi | Statistika |
| DOYSE | `liga.rebuild` | Ligani arxivdan qayta hisoblash | o'zgartiradi | Statistika |
| DOYSE | `ses.approve` | Ro'yxatda yo'q talabani qabul qilish | o'zgartiradi | Bosh sahifa, Seminar va pult / Doska |
| DOYSE | `ses.cmd` | Pult buyrug'i (RoomHub) | o'zgartiradi | Seminar va pult / Doska |
| DOYSE | `ses.end` | Seminarni yakunlash | o'zgartiradi | Seminar va pult / Doska |
| DOYSE | `ses.open` | Jonli seminar ochish | o'zgartiradi | Seminar va pult / Doska |
| DOYSE | `ses.plan.del` | Rejani o'chirish | o'zgartiradi | Seminar va pult / Doska |
| DOYSE | `ses.plans` | «Mening rejalarim» | ko'rish | Seminar va pult / Doska |
| DOYSE | `ses.pult` | Pult ma'lumoti (javoblar, kim yo'q) | ko'rish | Seminar va pult / Doska |
| DOYSE | `ses.reject` | Kirish so'rovini rad etish | o'zgartiradi | Bosh sahifa, Seminar va pult / Doska |
| DOYSE | `ses.report` | Dars hisoboti | ko'rish | Seminar va pult / Doska |
| DOYSE | `exam.set` | Milliy sertifikat imtihoni sanasi | o'zgartiradi | Sozlamalar va matnlar |
| DOYSE | `act.inactive` | Faol emaslar ro'yxati | ko'rish | Statistika |
| DOYSE | `act.report` | Guruh faollik hisoboti | ko'rish | Statistika |
| DOYSE | `adm.home` | Bosh sahifa: bugun, kecha, 14 kunlik tushum | ko'rish | Bosh sahifa / To'lovlar |
| DOYSE | `adm.jlog` | A+ amalini umumiy jurnalga yozish (ichki) | ko'rish | Chek rasmi / tasdiq oynasi |
| DOYSE | `adm.journal` | Panel jurnali (kim, qachon, nima) | ko'rish | Jurnal, Odam kartasi |
| DOYSE | `adm.overview` | Bosh sahifa ko'rsatkichlari | ko'rish | Odamlar, Bosh sahifa / To'lovlar |
| DOYSE | `al.list` | Admin amallari jurnali | ko'rish | Statistika |
| DOYSE | `dhn.report` | DHN natijalari (guruh) | ko'rish | Statistika |
| DOYSE | `pn.today` | «Bugun» paneli (faol, Premium, tushum, jonli xonalar) | ko'rish | Seminar va pult / Doska, Statistika, Bugun / Pul |
| DOYSE | `sayt.stats` | Sayt/Hamjamiyat statistikasi (o'yinlar, AI xarajati) | ko'rish | Statistika |
| DOYSE | `srv.errclear` | Xatolar ro'yxatini tozalash | o'zgartiradi | Statistika |
| DOYSE | `srv.stat` | Server holati (D1, limitlar, xonalar, xatolar) | ko'rish | Statistika |
| DOYSE | `teacher.daily` | Kunlik hisobot (ko'rish / send:1 yuborish) | o'zgartiradi | Statistika |
| DOYSE | `adm.queue` | Javob kutayotgan ishlar (cheklar, so'rovlar, arizalar) | ko'rish | Menyu, Bosh sahifa / To'lovlar |
| DOYSE | `ak.req.done` | Akademiya so'rovini bajarildi deb belgilash | o'zgartiradi | Bosh sahifa / To'lovlar |
| DOYSE | `pay.approve` | Qo'lda to'lov chekini tasdiqlash/rad etish | o'zgartiradi | Bosh sahifa / To'lovlar |
| DOYSE | `pay.list` | To'lovlar ro'yxati (status filtri, 200 ta) | ko'rish | Bosh sahifa / To'lovlar, Bugun / Pul |
| DOYSE | `pay.photo` | Chek rasmini ko'rish (Telegram file) | ko'rish | Chek rasmi / tasdiq oynasi |
| DOYSE | `pay.selftest` | Payme tayyorlik tekshiruvi | ko'rish | Sozlamalar va matnlar |
| DOYSE | `plan.free` | Guruhni bepul qilish/olish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `plan.get` | Tarif sozlamalari + daromad statistikasi | ko'rish | Chek rasmi / tasdiq oynasi, Sozlamalar va matnlar, Bosh sahifa / To'lovlar |
| DOYSE | `plan.ponly` | Guruhni «faqat Premium» qilish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `plan.set` | Tarif narxi/kunlar/usullar/chegirma | o'zgartiradi | Sozlamalar va matnlar |
| DOYSE | `sub.grant` | Talabaga Premium kun qo'shish/ayirish | o'zgartiradi | Odamlar: yon panel, Odam kartasi, Odamlar, To'lovlar |
| DOYSE | `sub.list` | Obunalar ro'yxati (guruh bo'yicha, 300) | ko'rish | Guruhlar va ustozlar |
| DOYSE | `ust.pul` | Ustozlarga to'lanadigan ulushlar (balans) | ko'rish | Guruhlar va ustozlar, Bosh sahifa / To'lovlar |
| DOYSE | `ust.pul.pay` | Ustoz ulushini «to'landi» deb yopish | o'zgartiradi | Guruhlar va ustozlar, To'lovlar |
| DOYSE | `tch.approve` | Arizani tasdiqlash (guruhlar biriktiriladi) | o'zgartiradi | Guruhlar va ustozlar, Bosh sahifa / To'lovlar |
| DOYSE | `tch.del` | Ustozni o'chirish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `tch.list` | Seminarchi ustozlar ro'yxati | ko'rish | Guruhlar va ustozlar |
| DOYSE | `tch.msg` | Ustozga bot orqali xabar | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `tch.reject` | Arizani rad etish | o'zgartiradi | Guruhlar va ustozlar, Bosh sahifa / To'lovlar |
| DOYSE | `tch.reqs` | Ustoz/Creator arizalari ro'yxati | ko'rish | Guruhlar va ustozlar, Bugun / Pul |
| DOYSE | `tch.set` | Ustoz qo'shish/tahrirlash (ism, guruh, parol, on/off) | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `tg.unteach` | O'qituvchi huquqini olib tashlash | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `ust.block` | Ustozni bloklash/ochish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `ust.list` | Sayt ustozlari ro'yxati (sinflar bilan) | ko'rish | Guruhlar va ustozlar |
| DOYSE | `ust.vip` | Ustozga VIP berish/olish | o'zgartiradi | Guruhlar va ustozlar |
| DOYSE | `bc.count` | Auditoriya soni (all/gr/prem/free/inc) | ko'rish | Chek rasmi / tasdiq oynasi, Xabarlar |
| DOYSE | `bc.list` | Yuborilgan xabarlar tarixi | ko'rish | Xabarlar |
| DOYSE | `bc.send` | Ommaviy xabar yuborish | o'zgartiradi | Xabarlar |
| DOYSE | `bc.test` | Ommaviy xabar sinovi (o'zimga) | o'zgartiradi | Xabarlar |
| DOYSE | `dhn.back.list` | «Qaytish» taklifi ro'yxati (ko'rish) | ko'rish | Xabarlar |
| DOYSE | `dhn.back.send` | «Qaytish» taklifini yuborish | o'zgartiradi | Xabarlar |
| DOYSE | `dhn.ev.off` | DHN tadbirini bekor qilish | o'zgartiradi | Xabarlar |
| DOYSE | `dhn.ev.set` | DHN tadbiri e'loni (go:1 yuboradi, pin) | o'zgartiradi | Xabarlar |
| DOYSE | `dhn.gp.run` | Jadval slotini hozir yuborish | o'zgartiradi | Xabarlar |
| DOYSE | `dhn.gp.set` | DHN guruh jadvali on/off | o'zgartiradi | Xabarlar |
| DOYSE | `dhn.gp.status` | Jadval holati | ko'rish | Xabarlar |
| DOYSE | `ham.post` | Hamjamiyat kunlik postini chiqarish | o'zgartiradi | Xabarlar |
| DOYSE | `tg.dhnpost` | DHN guruhiga e'lon/quiz | o'zgartiradi | Xabarlar |
| DOYSE | `tg.post` | Guruh chatiga post (liga/matn) | o'zgartiradi | Xabarlar |
| DOYSE | `tg.test` | O'qituvchilarga sinov xabari | o'zgartiradi | Sozlamalar va matnlar |
| DOYSE | `bk.restore` | Snapshotdan tiklash | o'zgartiradi | Statistika |
| DOYSE | `bk.snap` | Qo'lda snapshot | o'zgartiradi | Statistika |
| DOYSE | `bk.snaps` | Snapshotlar ro'yxati | ko'rish | Statistika |

## Faqat zaxirada — ustozlarning dars vositasi (8-poll №7: seminar, doska, pult, vazifalar) (30)
| Tomon | Amal | Nima | Turi | Ekran |
|---|---|---|---|---|
| DOYSE | `dk.cmd` | Telefon pulti buyrug'i | o'zgartiradi | — |
| DOYSE | `dk.live` | Doska: joriy xona | ko'rish | — |
| DOYSE | `dk.state` | Doska holati | ko'rish | — |
| DOYSE | `dk.view` | Doska holati (HTTP) | ko'rish | — |
| DOYSE | `ct.nudge` | Musobaqada qatnashmaganlarga eslatma | o'zgartiradi | — |
| DOYSE | `dhn.cls.end` | Sinf Blitsini yakunlash | o'zgartiradi | — |
| DOYSE | `dhn.cls.go` | Sinf Blitsi boshqaruvi | o'zgartiradi | — |
| DOYSE | `dhn.cls.list` | Sinf Blitslari ro'yxati | ko'rish | — |
| DOYSE | `dhn.cls.new` | DHN Sinf Blitsi yaratish (QR) | o'zgartiradi | — |
| DOYSE | `dhn.cls.res` | Sinf Blitsi proyektor holati | ko'rish | — |
| DOYSE | `sem.weak` | Zaif mavzular xaritasi | ko'rish | — |
| DOYSE | `ses.buy` | Dalil sotib olish | o'zgartiradi | — |
| DOYSE | `ses.data` | Seminar log ma'lumoti (delta) | ko'rish | — |
| DOYSE | `ses.kick` | Talabani xonadan chiqarish | o'zgartiradi | — |
| DOYSE | `ses.liga` | Natijani ligaga qo'shish (+tuzatish) | o'zgartiradi | — |
| DOYSE | `ses.plan` | Lobbida rejani almashtirish | o'zgartiradi | — |
| DOYSE | `ses.plan.save` | Rejani saqlash | o'zgartiradi | — |
| DOYSE | `ses.push` | Seminar holatini boshqarish (savol, pauza, natija) | o'zgartiradi | — |
| DOYSE | `ses.tpl` | Konstruktor shablonlari | ko'rish | — |
| DOYSE | `ses.unkick` | Chiqarilganni qaytarish | o'zgartiradi | — |
| DOYSE | `ses.unlock` | Dalilni jamoaga ochish/sotish | o'zgartiradi | — |
| DOYSE | `ses.watch` | «Ustoz kuzatyapti» signali | o'zgartiradi | — |
| DOYSE | `att.journal` | Davomat jurnali (sana oralig'i) | ko'rish | — |
| DOYSE | `hw.list` | Uy vazifalari: kim bajardi | ko'rish | — |
| DOYSE | `hw.make` | Seminar uchun uy vazifasini berish | o'zgartiradi | — |
| DOYSE | `nz.get` | Nazorat sanalari | ko'rish | — |
| DOYSE | `nz.set` | Nazorat sanalarini saqlash | o'zgartiradi | — |
| DOYSE | `qvz.del` | Quiz vazifasini o'chirish | o'zgartiradi | — |
| DOYSE | `qvz.list` | Quiz vazifalari va natijalar | ko'rish | — |
| DOYSE | `qvz.new` | Quiz vazifasi yaratish | o'zgartiradi | — |

## Faqat zaxirada — qolganlari (64)
Bir martalik/eskirgan tuzatishlar, kirish (parol, token), cron qo'lda ishga tushirish, xom eksport va ekranga hali chiqmagan kam ishlatiladigan amallar.
| Tomon | Amal | Nima | Turi | Ekran |
|---|---|---|---|---|
| A+ | `bulkAddGroup` | Ommaviy: belgilanganlarni guruhga | o'zgartiradi | — |
| A+ | `r.export` | Foydalanuvchilar eksporti (telefonlar bilan) | ko'rish | — |
| A+ | `setGroupPremium` | Guruh a'zolariga Premium berish belgisi | o'zgartiradi | — |
| A+ | `setStaff` | Qo'shimcha huquqlar va ustoz ulushi % | o'zgartiradi | — |
| A+ | `createGroup` | Guruh yaratish | o'zgartiradi | — |
| A+ | `updateGroup` | Guruhni tahrirlash / ustoz almashtirish | o'zgartiradi | — |
| A+ | `decideMilestone` | Referal bosqich sovg'asi (5 — e-kitob, 10 — sertifikat) | o'zgartiradi | — |
| A+ | `replaceContestQuestion` | Bitta savolni almashtirish | o'zgartiradi | — |
| A+ | `r.counts` | Kutilayotgan ishlar soni | ko'rish | — |
| A+ | `saveCourseOptions` | Dars (guruh) umumiy narxlari | o'zgartiradi | — |
| A+ | `setPremiumKlub` | Premium klub (maslahat, yopiq musobaqa) | o'zgartiradi | — |
| DOYSE | `engage.run` | Engage/musobaqa cronini ishga tushirish | o'zgartiradi | — |
| DOYSE | `grow.run` | Grow cronini ishga tushirish | o'zgartiradi | — |
| DOYSE | `learn.run` | Learn cronini ishga tushirish | o'zgartiradi | — |
| DOYSE | `retain.run` | Retain ishlari (sovg'a, jang...) | o'zgartiradi | — |
| DOYSE | `retain.status` | Retain holati | ko'rish | — |
| DOYSE | `lead.regroup` | Lidni boshqa guruhga ko'chirish | o'zgartiradi | — |
| DOYSE | `leads.list` | Bot foydalanuvchilari (lidlar) ro'yxati, 1000 tadan sahifa | ko'rish | — |
| DOYSE | `stud.merge` | Talabalarni birlashtirish/qayta nomlash | o'zgartiradi | — |
| DOYSE | `stud.nudge.log` | Maqtov/eslatma tarixi | ko'rish | — |
| DOYSE | `tg.linked` | Guruhdagi Telegram bog'lanishlar | ko'rish | — |
| DOYSE | `tg.unlink` | Talabaning Telegram bog'lanishini uzish | o'zgartiradi | — |
| DOYSE | `groups.set` | Guruhlar ro'yxatini o'zgartirish | o'zgartiradi | — |
| DOYSE | `mem.orph` | Jurnalda bor, a'zolikda yo'qlar | ko'rish | — |
| DOYSE | `open.set` | Ochiq missiyalar (mavzular) | o'zgartiradi | — |
| DOYSE | `roster.addOne` | Ro'yxatga bitta talaba | o'zgartiradi | — |
| DOYSE | `roster.apply` | Ro'yxat rejasi bo'yicha tartiblash (bir martalik) | o'zgartiradi | — |
| DOYSE | `roster.del` | Ro'yxatdan o'chirish | o'zgartiradi | — |
| DOYSE | `roster.get` | Guruh ro'yxati (jurnal) | ko'rish | — |
| DOYSE | `roster.run105` | 105 rejasi (bir martalik) | o'zgartiradi | — |
| DOYSE | `roster.runV2` | 103/104 ro'yxat + liga qayta hisob (bir martalik) | o'zgartiradi | — |
| DOYSE | `roster.set` | Guruh ro'yxatini saqlash | o'zgartiradi | — |
| DOYSE | `chpw` | Admin parolini almashtirish (prodda parol yo'li o'chiq) | o'zgartiradi | — |
| DOYSE | `logout` | Chiqish (tokenni o'chirish) | o'zgartiradi | — |
| DOYSE | `whoami` | Kim kirganini aniqlash (rol, guruhlar) | ko'rish | — |
| DOYSE | `bank.all` | Savollar banki (to'liq) | ko'rish | — |
| DOYSE | `chat.del` | Chat yozuvini o'chirish (ban=1 — muallifni bloklash) | o'zgartiradi | — |
| DOYSE | `dhn.setup` | DHN guruhi bir martalik sozlash | o'zgartiradi | — |
| DOYSE | `kazus.add` | Yopiq kazus qo'shish (variantlar har qatorda) | o'zgartiradi | — |
| DOYSE | `mk.no` | Bozor materialini rad etish | o'zgartiradi | — |
| DOYSE | `mk.ok` | Bozor materialini tasdiqlash | o'zgartiradi | — |
| DOYSE | `news.set` | Yangiliklarni almashtirish | o'zgartiradi | — |
| DOYSE | `qonun.add` | «Qonun o'zgardi» yozuvi (del — o'chirish) | o'zgartiradi | — |
| DOYSE | `qz.check` | Savolni tekshirish | ko'rish | — |
| DOYSE | `season.open` | Mavsum poygasini ochish (reyting noldan) | o'zgartiradi | — |
| DOYSE | `sh.no` | Sahna chiqishini rad etish | o'zgartiradi | — |
| DOYSE | `sh.ok` | Sahna chiqishini tasdiqlash | o'zgartiradi | — |
| DOYSE | `shop.del` | Sovg'ani o'chirish | o'zgartiradi | — |
| DOYSE | `shop.item` | Sovg'a qo'shish (tangada; grand=1 — mavsum bosh sovrini) | o'zgartiradi | — |
| DOYSE | `shop.order` | Sovg'a buyurtmasi: topshirildi (1) yoki rad (0 — tanga qaytadi) | o'zgartiradi | — |
| DOYSE | `shop.view` | Do'kon, poyga, chat va kazus banki holati | ko'rish | — |
| DOYSE | `ug.full` | O'yin to'liq matni | ko'rish | — |
| DOYSE | `vid.del` | Videoni o'chirish | o'zgartiradi | — |
| DOYSE | `arch.add` | Seminar natijasini arxivga yozish | o'zgartiradi | — |
| DOYSE | `arch.att` | Davomatni qo'lda tuzatish | o'zgartiradi | — |
| DOYSE | `arch.clear` | Arxivni tozalash | o'zgartiradi | — |
| DOYSE | `liga.add` | Liga ballarini qo'shish (delta) | o'zgartiradi | — |
| DOYSE | `liga.set` | Ligani to'liq almashtirish/tozalash | o'zgartiradi | — |
| DOYSE | `act.rooms` | Xona-guruh bog'lanishi | ko'rish | — |
| DOYSE | `ak.reqs` | Akademiya so'rovlari (kurs/sertifikat) | ko'rish | — |
| DOYSE | `tg.code` | Ustozni botga ulash kodi (10 daq.) | o'zgartiradi | — |
| DOYSE | `bk.export` | Eksport (kv/arch/prog/sub/pay) | ko'rish | — |
| DOYSE | `bk.import` | Import | o'zgartiradi | — |
| DOYSE | `fix.v3` | Bir martalik tuzatish v3 | o'zgartiradi | — |
