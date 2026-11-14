# DOYSE — fan almashtirish va talaba ilovasini tozalash (09.10.2026, 20-poll)

Sabab: foydalanuvchi talaba sifatida (admin → «Talaba ko'zi») kirdi — «Fanni o'zgartirish» ishlamadi; almashtirish Profil tagida
ko'rinmas; Bosh sahifa «bardak» (6 xil rangli blok). A+ va Ilmiy agent kabi toza bo'lsin.

Xato sababi: Talaba ko'zi (?ko=1) rejimida fanChange() sahifani qayta yuklaydi, lekin koBoot har doim KO.gr ga qaytadi,
fan.list esa admin (r≠'s') uchun «noreg» — natijada hech narsa o'zgarmaydi.

| # | Savol | Qaror |
|---|---|---|
| 1 | Almashtirgich joyi | Bosh tepasida fan chipi «⚖ Jinoyat huquqi ▾» → pastdan ro'yxat, 1 bosishda o'tadi |
| 2 | «Boshqa fanlarni ham o'rganing» | Bosh pastida gorizontal surma kartalar |
| 3 | Yozilmagan fan kartasi | Avval tanishtiruv oynasi |
| 4 | O'tish | Fan rangida qisqa parda + titrash (oq ekransiz) |
| 5 | Bosh bloklari | 4 ta: fan chipi → «Bugungi qadam» (halqa+tugma ichida) → Kunning ishi (JH) → Boshqa fanlar |
| 6 | Ranglar | Bitta urg'u = joriy fan rangi; rang-baranglik faqat fan kartalarida |
| 7 | SOYA hikoyasi | Tayyorlovga |
| 8 | Haftalik maqsad | Olib tashlanadi |
| 9 | Tablar | 4 ta qoladi (foydalanuvchi 09.10): Bosh · Tayyorlov · Dars · Profil — Mashq → «Tayyorlov», Seminar → «Dars» |
| 10 | Profil | A+ uslubi: ism+fan+guruh kartasi → (Fanlarim YO‘Q — takror, 09.10 tuzatish) → Natijalar (yig'iladigan) → Premium/taklif → Sozlamalar |
| 11 | Mavzular kesimi | Tayyorlovga (progress + bosib mashq) |
| 12 | PIN bloki | Butunlay olib tashlanadi (UI) |
| 13 | Botdan kirish | Oxirgi fanga darhol, tanlash ekranisiz |
| 14 | Tanishtiruv oynasi | A+ dek chiroyli, ushlab qoladigan, tushunarli (foydalanuvchi so'zi) |
| 15 | Tez kunda fanlar | Kulrang + «🔔 Ochilganda xabar ber» |
| 16 | Talaba ko'zi | Hamma fan, sinovdagilar ham; natija yozilmaydi |
| 17 | Fan uyi shabloni | JH alohida qoladi; arena fanlari o'z shablonida |
| 18 | Fan kartasi mazmuni | Faqat ikon + nom |
| 19 | Seriya/XP | Har fan alohida (chip yonidagi 🔥 — joriy fanniki) |
| 20 | Tartib | Namuna → tasdiq → deploy |

## Tuzatish (09.10 kech, foydalanuvchi)
- Bosh pastida fanlar o'rniga **«Boshqa platformalarimizni ham sinab ko'ring»**: A+ Huquq (t.me/aplushuquq_bot), Ilmiy agent (t.me/ilmiyagentbot), Femida Edu (t.me/femidaedu_bot) — har biri startapp bilan o'z Mini App'ida.
- **Fanlarim — Profilda, kartochka formatida** (joriy ✓, yozilgan — guruh, qo'shilish ＋ → tanishtiruv, tez kunda 🔔). Bosh tepasidagi fan chipi qoladi.
- Platforma kartasi **bot chatini emas, Mini App'ning o'zini (bosh sahifasini)** ochadi: `TGW.openTelegramLink('https://t.me/<bot>?startapp=src_doyse')`. A+ va Ilmiy agentda `src_*` → bosh sahifa (/app) + manba «doyse» yoziladi. Shart: botda Main Mini App yoqilgan — A+ ✓, Ilmiy agent ✓, **Femida Edu ✗** (BotFather'da yoqish kerak, URL https://femidaedu.vercel.app/tg).

## Markaziy DOYSE tabi (09.10 kech, 8-poll) — A+ dagi markaziy emblema kabi «imzo»
Menyu: Bosh · Tayyorlov · **[DOYSE]** · Dars · Profil (4 oddiy tab + markazda ko'tarilgan imzo tugma).
| # | Savol | Qaror |
|---|---|---|
| 1 | Tugma | Dumaloq, ko‘tarilgan; ichida DOYSE ning o‘z logosi (sariq papka, to‘q fon — site/icon-192.png); atrofida joriy fan rangidagi halqa |
| 2 | Tepada | Katta yangilik-karusel (3–5 ta, avto aylanadi) |
| 3 | Reklamalar | Lentada har 2–3 yangilikdan keyin «HAMKOR» kartasi → Mini App to'g'ridan |
| 4 | Bosh dagi platformalar bloki | DOYSE tabiga ko'chadi (Bosh — 3 blok) |
| 5 | Yangiliklarni kim qo'shadi | Claude (foydalanuvchi aytadi) — admin UI shart emas |
| 6 | Belgi | Qizil nuqta + o'qilmaganlar soni |
| 7 | Qo'shimcha | Haftaning TOP-10 (barcha fanlar), do'st taklifi, Premium taklifi (faqat bepulga), kanal + hamjamiyat |
| 8 | Kimga | Umumiy — hammaga; fan yangiligi — o'sha fan talabalariga; Premium taklifi — faqat bepulga |
Profildagi Premium taklifi va do'st kartasi DOYSE tabiga ko'chdi (takror bo'lmasin).

## A+ / Ilmiy agentdan ko'chiriladiganlar (09.10 kech, 3 poll, ko'p tanlov)
Namuna (almashtirish.html) foydalanuvchiga YOQDI. Kodda tekshirildi — DOYSE da yo'q edi:
| Guruh | Kiritiladi | Kiritilmaydi |
|---|---|---|
| Qulaylik | Telegram CloudStorage (oxirgi mavzu/rejim, yarim test boshqa qurilmada davom); Telegram mavzusi bilan sinxron (header/bottom bar = fan rangi, qorong'i rejimga moslashish) | Telegram MainButton/BackButton, AI yordamchi |
| O'sish | Limitga birinchi yetganda −20% 24 soat (1 marta); do'st: kelganga −30%, u to'lasa taklif qilganga −30% (+3 kun qoladi); to'lovni tugatmaganga 1 va 24 soat eslatma, 24 soatda −10% (boshqa chegirma bilan qo'shilmaydi); faol chegirma jonli sanog'i + 3 soat qolganda bot eslatmasi | — |
| Ulashish/boshqaruv | Natija kartochkasi shareMessage (Blits/seminar/diagnostika, havola startapp); Story'ga ulashish (podium/unvon); adminga avtomatik ogohlantirish (bot/cron xatosi, D1 limiti yaqin, seminar boshlanmadi, chek kutmoqda); har kuni 21:00 qisqa hisobot (yangi, faol, to'lov, zaif mavzu) | — |

## Audit (09–10.10, prod D1 dan o'qildi) + 3 poll
Raqamlar: 278 talaba; MEHMON 69 (50 shu hafta faol); ro'yxatda qotgan 22 (telefon 11, ism 5, guruh 4, til 2, pin 2); 09.10 — 181 faol, 5 428 javob (rekord); bloklagan 24; to'lagan Premium 9; til uz 255 / ru 18 / en 7.
| Tur | Qaror |
|---|---|
| Tuzatish | MEHMON → Boshda «Faningiz va guruhingizni tanlang» (1 bosish; QR/DHN orqali kelganlar avto DHN) |
| Tuzatish | Telefon bosqichi ro'yxatdan olinadi (faqat to'lovda); qotgan 22 kishiga 1 marta «davom eting» — YUBORISHDAN OLDIN RUXSAT |
| Tuzatish | Baza limiti: seminar so'rovlarini keshlash/kamaytirish + 70% da adminga ogohlantirish |
| Tuzatish | PIN qoldiqlari (bot bosqichlari, brauzer PIN kirish) butunlay olib tashlanadi |
| Qo'shish | DHN va boshqa arena fanlariga Duel + Musobaqa |
| Qo'shish | Ustozga har dushanba botda haftalik hisobot (faollik, zaif mavzular, faol bo'lmaganlar) |
| Olib tashlash | Eski Sinf Blitsi (blits.html) |
| Olib tashlash | Ingliz tili (rus qoladi) |
| Yo'q | Imtihon sanog'i, seriya muzlatgich; eski keng shtab qoladi |
- 10.10: «Arena» so'zi foydalanuvchiga ko'rinadigan hamma joydan olib tashlandi (ilova, bot tugmasi «🏛 DOYSE · DHN», seminar xabari, shtab sarlavhasi, namunalar). Kod ichidagi nomlar (arena.mjs) o'zgarmaydi.
