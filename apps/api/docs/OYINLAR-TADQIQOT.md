# DOYSE uchun o'yin mexanikalari tadqiqoti (11.10.2026)

Maqsad: 20 dan ortiq o'yin va o'qitish platformasini o'rganib, eng kuchli mexanikalarni Jinoyat huquqi (JH) va Davlat va huquq nazariyasi (DHN) ta'limiga moslashtirish. Talaba zerikmasin, eski arzon telefonda ham ishlasin, mavjud savollar banki qayta ishlatilsin. Hujjatdagi modda raqamlari namuna sifatida keltirildi: kontent yozishdan oldin har biri amaldagi JK matni bilan tekshirilishi shart.

## 1. DOYSE'da allaqachon bor narsalar

Takrorlanmaslik uchun mavjud rejimlar ro'yxati:

- **Jonli seminar, 5 bosqich** (BLITS, BRIFING, EKSPERTIZA, KARTOTEKA, VERDIKT): jamoa dalillari, sardor, SOYA maslahati (bitta noto'g'ri variantni yashirish, −2), «SOYA kim?» ovozi. Manba: `src/game.mjs:29`, `src/room.mjs`.
- **Blits** (10 savol × 30 s), **Diagnostika** (har mavzudan 2 ta, A+…D daraja), **Aqlli mashq** (zaif mavzular, xatolar, aralash). Manba: `src/modes.mjs`. **Imtihon variantlari V1–V10**: `src/center.mjs` (`exam.*`, `var.start`).
- **Duel** 1×1: `src/center.mjs` (`duel.*`).
- **Haftalik musobaqa**: Klassik, Tasnif marafoni, Aralash duel formatlari har hafta almashadi. Manba: `src/center.mjs` (`contest.*`), `site/center.js:239`.
- **JH mavzu o'yinlari** (15 mavzu): tasnif, juftlash, duel savollari. Manba: `src/games_data.mjs`.
- **«Kunning ishi» detektivi**: 30 ta ish, 4 dalil, keyin huquqiy savol. Manba: `src/detective.mjs`.
- **Kartochkalar** (150 ta), **Xatolar papkasi**, 1·3·7 kunlik takror. Manba: `src/center.mjs` (`cards`, `qmist`), `src/series.mjs`.
- **Sinf Blitsi** (Kahoot uslubi, QR, proyektor) va **Doska + telefon pult**. Manba: `src/dhn.mjs`, `src/doska.mjs`.
- **Fan o'yinlari, 9 ta dvigatel**: tasnif, swipe, pair, xron, bet (tikish), auction (kim oshdi), contract, num, kadr (3 qadamli kazus). Har fanda 3 tadan o'yin bor (DHN: Davlat quruvchi, Norma tuzilishi, Olimlar). Manba: `src/games.mjs`.
- **Ushlab qolish**: streak, unvonlar (Stajyor → Huquq ustozi), nishonlar, Telegram quiz-polllar (08:00 va 12:00), guruhlararo mini-jang (16:00), oylik diplomlar, taklif musobaqasi. Manba: `src/engage.mjs`, `src/retain.mjs`.

Banklar: JH bo'yicha 570 ta seminar savoli (`Q`), 340 ta mashq savoli (`QZ`), 150 ta kartochka, 30 ta detektiv ishi, shuningdek arena fanlarining savol va kartochkalari.

## 2. O'rganilgan platformalar (24 ta)

| # | Platforma | Asosiy mexanika | Nega jalb qiladi | Huquqqa ko'chirilishi |
|---|---|---|---|---|
| 1 | Kahoot | Jonli savol, tezlik uchun ball | Sinfda raqobat, musiqa, shou | **Bor**: Sinf Blitsi |
| 2 | Quizizz / Wayground | O'z tezligida o'ynash, memlar, kuchaytirgichlar | Kutish yo'q, kulgi | Kuchaytirgichlar SOYA va bet orqali mavjud |
| 3 | Blooket (Gold Quest, Tower Defense) | Javob uchun sandiq: o'g'irlash yoki ikki barobar | Omad va strategiya qo'shiladi | «Dalil sandig'i» (16-g'oya) |
| 4 | Gimkit (Trust No One, Floor is Lava) | Javob = pul, pul = kuchaytirgich; Among Us uslubidagi rejim | Iqtisod, kim yolg'onchi degan sir | Iqtisod bet bilan bir xil; sir **bor** (SOYA kim?) |
| 5 | Quizlet Match | Atama va ta'rifni vaqtga juftlash | Shaxsiy rekord | **Bor**: pair |
| 6 | Quizlet Gravity | Ta'riflar tushib keladi, atamani topish kerak | Bosim ortib boradi | «Atamalar yomg'iri» (5) |
| 7 | Quizlet Live | Jamoa a'zolarida javoblar bo'lingan | Majburiy hamkorlik | Seminar jamoalarida qisman bor |
| 8 | Duolingo | Yo'l, streak, haftalik ligalar, ko'tarilish va tushish | Yo'qotishdan qo'rqish | Streak **bor**; ligalar yo'q (8) |
| 9 | Brilliant | Interaktiv qadamlar, «qur va tekshir» | Tushunish orqali o'rganish | «Tarkibni yig'» (3) |
| 10 | Wordwall | Shablonlar: g'ildirak, guruhlash, anagramma | Tez yaratiladi | Tasnif va pair bilan bir xil |
| 11 | Baamboozle | Jamoaviy doska, kutilmagan kartalar | Omad, tenglashtiruvchi | Jeopardy doskasiga qo'shiladi (9) |
| 12 | Classcraft | Rol, HP, jamoa javobgarligi | Ijtimoiy majburiyat | Unvonlar mavjud; HP shart emas |
| 13 | Socrative Space Race | Jamoa raketalari poygasi | Ko'rinadigan progress | Sinf Blitsiga «teri» sifatida |
| 14 | iCivics «Do I Have a Right?» | Mijozni kerakli mutaxassisga yo'naltirish | Navbat va vaqt bosimi | «Huquq maslahatchisi» (17) |
| 15 | iCivics Argument Wars | Dalil kartalari bilan sud bahsi | Ikki tomonlama fikrlash | «Argument jangi» (18) |
| 16 | iCivics Court Quest | Ishni to'g'ri sudga yo'naltirish | Qisqa qaror | Tasnif dvigateli bilan bir xil |
| 17 | Ace Attorney | Guvohlik ichidan qarama-qarshilikni topib, «E'tiroz!» deyish | «Topdim!» lahzasi | «E'tiroz!» (10) |
| 18 | Papers, Please | Hujjatlarni qoidaga solishtirish; qoidalar kun sayin ko'payadi | Ritm, asta-sekin murakkablashuv | «Tergovchi stoli» (7) |
| 19 | Reigns | Chapga yoki o'ngga surish, 4 ko'rsatkich muvozanati | Har qarorning oqibati bor | «Hukm» (13) |
| 20 | Wordle | Kuniga bitta jumboq, ulashiladigan natija | Hamma bir xil topishmoqni yechadi | «Kunning moddasi» (2) |
| 21 | Codenames | Bitta so'zli ishora bilan bir nechta kartani bog'lash | Assotsiativ fikr, jamoa | «Kod so'zlar» (14) |
| 22 | Breakout EDU | Qulflar, kod javoblardan yig'iladi | Qochish ssenariysi | «Seyf» (6) |
| 23 | Lichess Puzzle Storm / Streak, Chess.com reytingi | 3 daqiqa, kombo vaqt qo'shadi, xato −10 s; bitta xato seriyani tugatadi; Elo reyting | «Yana bir marta!», o'sish o'lchanadi | «Bo'ron» (1), «Reyting seriyasi» (11) |
| 24 | Jeopardy, Sporcle, Trivia Crack, HQ Trivia, Anki, Moot court | Doska va final tikish; ro'yxatni eslash; toj yig'ish; jonli eliminatsiya; SRS; sud rol o'yini | Turli motivatsiyalar | 9, 12, 19, 15; Anki **bor** (1·3·7); Moot qisman bor (VERDIKT) |

## 3. DOYSE uchun 20 ta g'oya (ustuvorlik bo'yicha)

Belgilar: **R**: mavjud bankni qayta ishlatadi; **Y**: yangi ma'lumot kerak. Hajm: S kichik, M o'rta, L katta. «Arzon tel.»: oflayn rejim yoki zaif telefonda ishlaydimi.

| # | Nomi | O'yin jarayoni va huquqiy misol | Ilhom manbai | Format | Kontent | Hajm | Arzon tel. |
|---|---|---|---|---|---|---|---|
| 1 | ⚡ **Bo'ron (3 daqiqa)** | Uch daqiqa ichida imkon qadar ko'p T/N va test savoliga javob beriladi. 5 ta ketma-ket to'g'ri javob +3 s qo'shadi, xato −10 s oladi. Savollar tobora qiyinlashadi: JK 15-m. tasnifidan JK 25-m. bosqichlarigacha. Blitsning kengaytmasi bo'lgani uchun limit Blits bilan umumiy bo'lsin. | Lichess Puzzle Storm | yakka | R (QZ, tn) | S | ha |
| 2 | 🔤 **Kunning moddasi** | Har kuni bitta JK moddasi yashiriladi. Talaba 6 urinishda topadi; har urinishdan keyin «bob to'g'ri», «yaqin», «qism uzoq» kabi ishoralar chiqadi. Masalan, maqsad JK 169-m. (o'g'rilik), talaba esa 166-m.ni yozdi: «Bob to'g'ri — mulkka qarshi, 3 modda farq». Natija rangli kvadratlar bilan ulashiladi. | Wordle | yakka, kunlik | R (kartochkalardagi modda havolalari) | S | ha |
| 3 | 🧩 **Tarkibni yig'** | Qilmish beriladi va 4 bo'sh katakni to'ldirish kerak: obyekt, obyektiv tomon, subyekt, subyektiv tomon. Masalan, o'g'rilik (JK 169-m.): mulk munosabatlari; yashirin talon-toroj; 14 yoshga to'lgan aqli raso shaxs; to'g'ri qasd. DHN uchun ham ishlaydi: huquqbuzarlik tarkibi, norma tuzilishi. | Brilliant | yakka, duel | Y (har modda uchun 4 element) va qisman R | M | ha |
| 4 | 🔗 **Malakalash zanjiri** | Mavjud `kadr` dvigateli JHga ko'chiriladi. Bitta kazus 3 qadamda yechiladi: jinoyatmi? → qaysi bosqich (JK 25-m.: tayyorgarlik yoki suiqasd)? → qaysi modda va qism? | Duolingo yo'li, MH «Kadrlar bo'limi» | yakka | Y (kazuslar), dvigatel tayyor | S | ha |
| 5 | ☄️ **Atamalar yomg'iri** | Ta'rif yuqoridan tushib keladi, pastdagi 4 atamadan to'g'risini bosish kerak. Masalan: «oqibatni oldindan ko'rgan, lekin yengiltaklik bilan oldini olishga umid qilgan» → o'z-o'ziga ishonish (JK 21-m.). Animatsiya oddiy CSS bilan qilinadi. | Quizlet Gravity | yakka | R (150 kartochka) | S | ha |
| 6 | 🔐 **Seyf** | 4 ta qulf bor, har birining kodi javoblardan yig'iladi. Masalan, «Qasddan odam o'ldirish moddasi?» → 97; «Zaruriy mudofaa?» → 37. Barcha qulf ochilsa, ish papkasi ochiladi. Seminarda jamoa uchun ham qo'llasa bo'ladi. | Breakout EDU | yakka, jamoa | R (modda raqamli savollar, `num` dvigateli) | S–M | ha |
| 7 | 🗂 **Tergovchi stoli** | Ish materiallari ketma-ket keladi: «qo'zg'atish» yoki «rad etish» tanlanadi. Har kuni yangi qoida qo'shiladi: 1-kun javobgarlik yoshi (JK 17-m.), 2-kun muddat o'tishi, 3-kun amnistiya. Har xato uchun «ogohlantirish» beriladi. | Papers, Please | yakka | Y (qisqa holatlar) va R (tn) | M | ha |
| 8 | 🏆 **Haftalik ligalar** | 30 kishilik ligalar tuziladi: Bronza → Oltin → «Oliy sud». Haftaning TOP-7 tasi ko'tariladi, oxirgi 5 tasi tushadi. Ballar mavjud XP'dan olinadi. | Duolingo | hamma | R (`act`, XP) | S–M | ha |
| 9 | 🎯 **Huquq doskasi** | Doskada 5 mavzu va 100–500 ballik kataklar bor, jamoalar navbat bilan tanlaydi. Final savoldan oldin ball tikiladi. Ichida kutilmagan kartalar bo'ladi: «ballarni almashtir», «ikki barobar». `doska.mjs` va telefon pult orqali ishlaydi. | Jeopardy, Baamboozle | sinf, jamoa | R (QZ, mavzular bo'yicha) | M | proyektor kerak |
| 10 | ✋ **E'tiroz!** | Guvohlik 5 ta gapdan iborat. Gap tanlanadi va unga dalil-kartochka «tashlanadi». Misol: «Hujum tugagandan keyin ham urdim, lekin bu mudofaa edi». To'g'ri e'tiroz: JK 37-m., zaruriy mudofaa chegarasidan chiqish. | Ace Attorney | yakka | Y (ssenariy) va R (kartochkalar) | M–L | ha |
| 11 | 📈 **Reyting seriyasi** | Taymer yo'q, bitta xato seriyani tugatadi. Har savolning qiyinligi Elo bo'yicha hisoblanadi, talabaning «huquqiy reytingi» (masalan, 1240) profilda ko'rinadi. | Lichess Streak, Chess.com reytingi | yakka | R (javob statistikasidan qiyinlik) | M | ha |
| 12 | 📋 **Hammasini sana** | 90 soniyada ro'yxat to'ldiriladi. Masalan: «JK 43-m. bo'yicha jazo turlarini sanang». DHN uchun: «davlat funksiyalarini sanang». Chip-tugmalar bilan, matn yozmasdan. | Sporcle | yakka | Y (kichik ro'yxatlar) | S | ha |
| 13 | ⚖️ **Hukm** | Sudya kartochkani chapga yoki o'ngga suradi. 4 ko'rsatkich bor: Qonuniylik, Adolat, Insonparvarlik, Jamoat ishonchi. Har qarorning oqibati ko'rsatiladi, masalan, JK 7-m. insonparvarlik prinsipi. Ko'rsatkich nolga tushsa, «sudyalik vakolati tugatiladi». | Reigns | yakka | Y (qarorlar va oqibatlar) | M | ha |
| 14 | 🕵️ **Kod so'zlar** | 5×5 maydonda atamalar joylashgan. Sardor bitta so'z va son aytadi, masalan «Ehtiyotsizlik, 2». Jamoa «beparvolik» va «o'z-o'ziga ishonish»ni topadi. Seminarning qo'shimcha bosqichi yoki tanaffus o'yini bo'la oladi. | Codenames | jamoa | R (kartochka atamalari) | M | ha |
| 15 | 🔴 **Jonli final 21:00** | Har kuni 21:00 da 10 savollik jonli o'yin o'tadi, xato qilgan chiqib ketadi. Oxirgacha qolganlar Premium kunlarini bo'lishib oladi. Bu 12:00 dagi poll va haftalik musobaqadan farqli, chunki eliminatsiyaga asoslangan. | HQ Trivia | hamma | R | M (sinxron server) | tarmoq kerak |
| 16 | 📦 **Dalil sandig'i** | Javob to'g'ri bo'lsa, 3 sandiqdan biri tanlanadi: +ball, ×2 yoki raqibdan ball olish. Guruh ichida asinxron, bir hafta davom etadi. | Blooket Gold Quest | guruh | R | M | ha |
| 17 | 🧑‍⚖️ **Huquq maslahatchisi** | Mijozlar navbat bilan keladi va vaqt cheklangan. Ular to'g'ri bobga (JK: shaxsga, mulkka qarshi va hokazo) yoki DHNda to'g'ri organga yo'naltiriladi. **Tasnif dvigatelining «navbat» terisi sifatida birlashtiriladi**, alohida o'yin qilinmaydi. | iCivics «Do I Have a Right?» | yakka | R (tasnif to'plamlari) | S | ha |
| 18 | 🃏 **Argument jangi** | Ikki o'yinchi kazusning ikki tomonini oladi va qo'ldagi 5 dalil-kartadan (prinsip, modda, holat) eng kuchlisini qo'yadi. Ikkinchi tomon raddiya kartasi bilan javob beradi. | iCivics Argument Wars | duel | Y | L | ha |
| 19 | 👑 **Toj yig'ish** | Navbatli duel: g'ildirak 6 bo'limdan birini tanlaydi (obyekt, subyekt, obyektiv tomon, subyektiv tomon, jazo, ozod qilish). 6 tojni birinchi yig'gan yutadi. **Mavjud Duelning asinxron varianti sifatida birlashtiriladi.** | Trivia Crack | duel | R | M | ha |
| 20 | 🏛 **Sud majlisi** | Seminarda rollar taqsimlanadi: prokuror, advokat, sudya. Har biriga 2 daqiqa nutq beriladi, sinf ovoz beradi. **VERDIKT bosqichining kengaytmasi sifatida birlashtiriladi.** | Moot court | sinf | Y (rol kartalari) | M | ha |

**Kiritilmagan, chunki DOYSE'da allaqachon bor:**
- Kahoot va Space Race → Sinf Blitsi.
- Quizlet Match va Wordwall → pair va tasnif.
- Among Us va Gimkit «Trust No One» → «SOYA kim?».
- Anki → Xatolar papkasi va 1·3·7 takror.
- Jeopardy final tikishi va Gimkit iqtisodi → bet dvigateli.
- Court Quest → tasnif.

## 4. Tavsiya etilgan tartib

1. **Birinchi to'lqin (S, mavjud bank)**: 1 Bo'ron, 2 Kunning moddasi, 5 Atamalar yomg'iri, 4 Malakalash zanjiri. Bu o'yinlar uchun yangi dvigatel deyarli kerak emas, mavjud `games.mjs` naqshi va `fg.*` endpointlari yetarli.
2. **Ikkinchi to'lqin (retensiya)**: 8 Ligalar, 6 Seyf, 11 Reyting seriyasi.
3. **Uchinchi to'lqin (yangi kontent bilan)**: 3 Tarkibni yig', 7 Tergovchi stoli, 10 E'tiroz!, 13 Hukm. Kontent «qonun moddasi + 2 mustaqil tekshiruv» qoidasi bo'yicha yoziladi.
4. **Sinf uchun**: 9 Huquq doskasi, 14 Kod so'zlar, 20 Sud majlisi.

Umumiy talablar: raund serverda tuziladi, kalit mijozga yuborilmaydi (`games.mjs` naqshi). Har javobdan keyin manba ko'rsatiladi («📚 Manba: JK N-m. K-q.»). Rasm va og'ir kutubxona ishlatilmaydi, faqat CSS animatsiya.

## Manbalar

- Kahoot: https://kahoot.com
- Wayground (sobiq Quizizz): https://wayground.com
- Blooket: https://www.blooket.com
- Gimkit: https://www.gimkit.com; https://fltmag.com/?p=6898
- Quizlet: https://quizlet.com/features/learn ; Gravity va Match haqida: https://writingcenter.unc.edu/2020/10/studying-with-quizlet
- Duolingo ligalari: https://blog.duolingo.com
- Brilliant: https://brilliant.org
- Wordwall: https://wordwall.net
- Baamboozle: https://www.baamboozle.com
- Classcraft: https://www.classcraft.com
- Socrative: https://www.socrative.com
- iCivics: https://en.wikipedia.org/wiki/ICivics ; Argument Wars: https://www.filamentgames.com/project/argument-wars ; https://www.commonsense.org/education/website/argument-wars
- Ace Attorney: https://www.ace-attorney.com
- Papers, Please: https://papersplea.se
- Reigns: https://www.devolverdigital.com/games/reigns
- Wordle: https://www.nytimes.com/games/wordle
- Codenames: https://czechgames.com/en/codenames
- Breakout EDU: https://www.breakoutedu.com
- Lichess Puzzle Storm: https://lichess.org/page/storm ; https://lichess.org/blog/YBCoVBUAANCqHhLv/puzzlers-on-the-storm
- Chess.com Puzzle Rush: https://www.chess.com/puzzles/rush
- Sporcle: https://www.sporcle.com
- Trivia Crack: https://www.triviacrack.com
- HQ Trivia: https://en.wikipedia.org/wiki/HQ_(video_game)
- Anki: https://apps.ankiweb.net
