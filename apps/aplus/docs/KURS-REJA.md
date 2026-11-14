# Kurs rejasi ustoz guruhlarida (20-poll, 2026-10-06)

Maqsad: Netlify'dagi kunlik testlar (aplus-huquq.netlify.app, 11 hafta) A+ platformasiga ko'chadi va ustoz guruhlarida avtomatik ishlaydi.

| # | Savol | Qaror |
|---|---|---|
| 1 | Savollar manbai | A+ bazasi, mavzu (hujjat) bo'yicha; har o'quvchiga aralash |
| 2 | Ulanish | Tayyor shablon (11 hafta) guruhga bir bosishda, boshlanish sanasi bilan |
| 3 | Ochilish | Har kuni 06:00 |
| 4 | Netlify | A+ ga to'liq o'tiladi, Netlify A+ ga yo'naltiradi |
| 5 | Kunlik quiz | 30–40 test (mavzuni maksimal qamrash) |
| 6 | Uy vazifasi | 50 test + 20 yozma (AI tekshiradi) |
| 7 | Haftalik test | Sertifikat formati, 45 topshiriq |
| 8 | Modul test | Sertifikat formati, 45 topshiriq, 90 daqiqa, 75 ballik shkala |
| 9 | Savol yetmasa | Yangi savollar yoziladi (~100/kun mavzusiga), muallif + tekshiruvchi agent |
| 10 | Yozma savollar | Yangi yozma (a/b) savollar + namunaviy javob + mezon, AI baholaydi |
| 11 | Yuklama | Maksimal; quiz o'sha kuni, vazifa muddati o‘sha kuni 23:59 (08.10 da o‘zgartirildi, migr 76) |
| 12 | Qiyinlik | Quiz o'rta, vazifa o'rta-qiyin, haftalik/modul — imtihon taqsimoti |
| 13 | Kechikish | "Qarzlar"da ochiq, ball yarim |
| 14 | Natijalar | Jurnal: kun × o'quvchi, rangli foiz + Excel/Sheets eksport |
| 15 | Raqobat | Haftalik reyting + juma kuni Telegram guruhga avtomatik post |
| 16 | Eslatmalar | 06:00 bugungi topshiriqlar + 20:00 bajarmaganlarga 1 eslatma |
| 17 | Qamrov | Avval "Faqat A+" (sinov), 1 haftadan keyin boshqa ustozlar |
| 18 | Tahrir | Ustoz shablonni nusxalab o'z guruhi uchun tahrirlaydi |
| 19 | Start | 7-oktabrdan, savollar yetganicha |
| 20 | Jonli seminar | Keyinroq (2-bosqich) |

Jadval: `content/kurs-reja-2026.json` (101 ta yozuv: QUIZ / VAZIFA / HAFTALIK_TEST / MODUL_TEST, hujjat raqamlari).

Savol yetishmovchiligi (7-okt holati): yozma savollar bazada 0 → har kun 20 ta yangi; testlar kuniga 0–70 ta yetmaydi (jami ~400).

## Bot Telegram guruhda (20-poll, 2026-10-06 kech)

| # | Savol | Qaror |
|---|---|---|
| 1 | Huquq | To'liq admin: post, pin, havola/spamni o'chirish |
| 2 | Bog'lash | Guruhda /bind (faqat ustoz) |
| 3 | Quiz vaqti | 21:00 avtomatik (Du–Ju, jadval kunlari) + /quiz |
| 4 | Hajm | 20–30 savol ketma-ket, oxirida natija (QuizBot kabi) |
| 5 | Vaqt | qisqa 30 s, o'rta 45 s, fikrli/kazus 60 s |
| 6 | Hisob | Hamma javob beradi; platformaga bog'langanlar jurnalga ham |
| 7 | Davomat | Savollarning yarmiga javob = qatnashgan |
| 8 | Yangi a'zo | Qisqa salom + havola + qo'llanma, 1 daqiqadan keyin o'chiriladi |
| 9 | Moderatsiya | Begona havola/reklama, qo'shildi/chiqdi xabarlari, quiz paytidagi xabarlar o'chiriladi |
| 10 | 06:00 | Guruhga post + pin + shaxsan |
| 11 | 20:00 | Guruhda bajarmaganlar ISMLARI bilan ro'yxat + shaxsan |
| 12 | Materiallar | 09_DARS_MATERIALLARI dagi hammasini Claude sanalar bo'yicha joylaydi; 06:00 postiga + platformada |
| 13 | Juma reytingi | Hafta yig'indisi: quiz + vazifa + guruh quizi + haftalik test |
| 14 | Savollar | Kun mavzusidan, kunlik testdagidan farqli |
| 15 | Natija posti | To'liq ro'yxat (hamma) |
| 16 | Buyruqlar | /quiz [son], /natija, /davomat (+/bind) |
| 17 | Kim | Faqat guruh egasi (ustoz) |
| 18 | Tartib | 7-okt 06:00 kurs + post; 21:00 gacha guruh boti va quiz; juma modul test + reyting |

## Dars tabi v2 (12-poll, 2026-10-07 kech)

Holat (tahlil): kurs topshiriqlari (06:00, `assignments`) va «Bugungi dars» kartasi (`group_homeworks`) bog'lanmagan; yozma savollar banki faqat №1/19/34/35 da; yozma javob baholanmaydi; «ball yarim» ishlamaydi; juma reytingi yo'q.

| # | Savol | Qaror |
|---|---|---|
| 1 | Tuzilish | «Bugun» lentasi: kun kartasi qadamlar bilan (o'qish → test → vazifa → jonli quiz, progress), pastda Qarzlar va O'tgan kunlar |
| 2 | Vazifa | Bitta «Uy vazifasi»: 50 test + ustoz kazuslari (yozma qism); bankdagi yozma — qo'shimcha |
| 3 | Baholash | AI mezon bo'yicha darhol ball + izoh, ustoz tasdiqlaydi/o'zgartiradi |
| 4 | Kechikish | «Qarzlar» bo'limida ochiq, ball yarim |
| 5 | Jonli quiz | Natija + guruh top-10 + o'rningiz; qatnashmaganlar keyin ilovada yechadi (reytingsiz) |
| 6 | Ikki quiz | Ilovadagi kunlik test va 21:00 jonli quiz ikkalasi qoladi |
| 7 | Material | PDF ilova ichida + «Kalit raqamlar» bloki |
| 8 | Progress | Hafta chizig'i + guruh haftalik reytingi; juma guruhga reyting posti |
| 9 | Qo'llanma | Telegram albom 6–8 rasm + caption + «Darsni ochish» posti |
| 10 | Rasm uslubi | Brend jurnal sahifasi: navy+oltin, telefon ramkasida haqiqiy ekran, raqamli ko'rsatkichlar |
| 11 | Bosh tab | Qisqa «Bugungi dars» kartasi → Dars |
| 12 | Oldingi deploy | Qoldiriladi; yangi dizayn tasdiqlangach ustidan yangilanadi |

Tartib: namuna (dev) → foydalanuvchi tasdig'i → deploy → guruhga magazine qo'llanma.

## Guruh avtomatikasi va sinxron (12-poll, 2026-10-07 kech)

| # | Savol | Qaror |
|---|---|---|
| 1 | TG → ilova | Avtomatik: bot ko'rgan TG a'zosi (yozdi, quiz, qo'shildi, tugma) ilovadagi guruhga to'lovsiz qo'shiladi |
| 2 | Chiqish | Boshida ikkala ro'yxat bir xil qilinadi; keyin yo'nalish: platforma → TG (shaxsiy havola). TG'dan chiqqan — ilovadan ham chiqadi |
| 3 | Ilova → TG | Bot shaxsiy bir martalik havola yuboradi, 24 soatda kirmasa yana eslatma |
| 4 | Ulanmaganlar | 06:00 postda ism-ism + tugma; ustoz panelida ro'yxat |
| 5 | 06:00 | Kun posti (mavzu, topshiriqlar, muddatlar, tugma) + pin, kechagi pin olinadi |
| 6 | 20:00 | Guruhda bajarmaganlar ism-ism + botdan shaxsan |
| 7 | 21:00 | Jonli quiz serverda avtomatik (Supabase pg_cron har daqiqa), Du–Pa; juma — test kuni |
| 8 | Natija | Guruhda ro'yxat + har ishtirokchiga shaxsan natija va «xatolarni ko'rish» |
| 9 | Nazorat | «Guruh nazorati» sahifasi: TG va platforma yonma-yon, bajarish, davomat, qarzlar, jurnal, Excel |
| 10 | Qarz | 2 kun → shaxsiy eslatma, 3 kun → ustozga xabar |
| 11 | Yangi a'zo | Salom + tugma, 1 daqiqadan keyin o'chadi; qo'shildi/chiqdi xizmat xabarlari o'chiriladi |
| 12 | Rag'bat | Juma postida top-3 tabrik + profilda «Hafta yulduzi» nishoni |

Cheklov: Bot API TG guruhining mavjud a'zolar ro'yxatini bermaydi — a'zolar bot ko'rgan sari (xabar, quiz, qo'shilish, tugma) va platformadagi hamma Telegram hisoblarini getChatMember bilan tekshirib aniqlanadi.
