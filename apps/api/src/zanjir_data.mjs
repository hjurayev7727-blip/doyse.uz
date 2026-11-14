// 🔗 Malakalash zanjiri (v32, 11.10.2026): holat → 3 qadam (jinoyatmi · bosqich/ayb/ishtirok · modda). Har variantning birinchisi — to'g'ri (server aralashtiradi).
// Modda va qismlar JK (lex.uz, 12.09.2026 tahriri; i18n/jk/jk_uz.txt) bo'yicha tekshirilgan: 17, 20–23, 25, 26, 28, 37, 38, 97, 102, 104, 109, 164–166, 168, 169, 173, 277.
const IS = ['Ha — jinoyat tarkibi bor', 'Yo‘q — zaruriy mudofaa', 'Yo‘q — oxirgi zarurat', 'Yo‘q — javobgarlik yoshiga yetmagan'];
const isQ = (k, e, s) => ({ q: 'Qilmishda jinoyat bormi?', o: [IS[k], ...IS.filter((_, i) => i !== k)], e, s });
const ST = ['Jinoyatga tayyorgarlik', 'Jinoyatga suiqasd', 'Tugallangan jinoyat', 'Ixtiyoriy qaytish'];
const stQ = (k, e, s) => ({ q: 'Jinoyat qaysi bosqichda to‘xtadi?', o: [ST[k], ...ST.filter((_, i) => i !== k)], e, s });
const MOL = { 169: 'O‘g‘rilik (JK 169-m.)', 166: 'Talonchilik (JK 166-m.)', 164: 'Bosqinchilik (JK 164-m.)', 168: 'Firibgarlik (JK 168-m.)', 165: 'Tovlamachilik (JK 165-m.)', 167: 'O‘zlashtirish yoki rastrata (JK 167-m.)' };
const molQ = (k, alts, e, s) => ({ q: 'Qilmish qaysi modda bilan malakalanadi?', o: [MOL[k], ...alts.map(a => MOL[a])], e, s });

export const ZANJIR = [
  { id: 'z01', t: 'A. qo‘shnisining uyiga o‘g‘irlik uchun kirdi va buyumlarni sumkaga joyladi. Shu payt uy egasi qaytib keldi va A.ni ushlab qoldi.', steps: [
    isQ(0, 'Qasddan, o‘zganing mulkini egallashga qaratilgan qilmish — jinoyat.', 'JK 14-m.'),
    stQ(1, 'Jinoyat boshlangan, lekin shaxsga bog‘liq bo‘lmagan sabab (egasi qaytdi) bilan oxiriga yetkazilmagan — suiqasd.', 'JK 25-m. 2-q.'),
    molQ(169, [166, 164, 168], 'Mulkni yashirin olishga harakat qilgan — o‘g‘rilikka suiqasd.', 'JK 169-m.')] },
  { id: 'z02', t: 'B. do‘kon kassasini o‘marish uchun qulf buzadigan asbob sotib oldi va do‘kon rejasini chizdi. Ertasi kuni rejani bajarishdan oldin u boshqa ish bo‘yicha ushlandi.', steps: [
    isQ(0, 'Qasddan qilinadigan jinoyat uchun shart-sharoit yaratilgan.', 'JK 25-m. 1-q.'),
    stQ(0, 'Jinoyatni sodir etish boshlanmagan, shart-sharoit yaratish o‘ziga bog‘liq bo‘lmagan sabab bilan to‘xtagan — tayyorgarlik.', 'JK 25-m. 1-q.'),
    molQ(169, [166, 168, 164], 'Do‘kon kassasini yashirin o‘marish rejasi — o‘g‘rilikka tayyorgarlik.', 'JK 169-m.')] },
  { id: 'z03', t: 'V. bekatda yo‘lovchining qo‘lidan telefonini yulqib oldi va hamma ko‘rib turganida qochib ketdi. Hech kimga zo‘rlik ishlatmadi.', steps: [
    isQ(0, 'O‘zganing mulkini egallash — jinoyat.', 'JK 14-m.'),
    stQ(2, 'Telefonni olib, uni tasarruf etish imkoniga ega bo‘lgan — tugallangan.', 'JK 166-m.'),
    molQ(166, [169, 164, 168], 'Ochiqdan-ochiq, zo‘rliksiz talon-toroj — talonchilik.', 'JK 166-m. 1-q.')] },
  { id: 'z04', t: 'G. pichoq ko‘rsatib, «Pulni ber, bo‘lmasa so‘yaman!» deb kechki ko‘chada D.ga hujum qildi. D. pulni berdi.', steps: [
    isQ(0, 'Hujum va qo‘rqitish orqali mulkni egallash — jinoyat.', 'JK 14-m.'),
    stQ(2, 'Bosqinchilik hujum qilingan paytdan tugallangan hisoblanadi.', 'JK 164-m.'),
    molQ(164, [166, 165, 169], 'Mulkni talon-toroj qilish maqsadida hujum qilib, hayot uchun xavfli zo‘rlik bilan qo‘rqitish — bosqinchilik.', 'JK 164-m. 1-q.')] },
  { id: 'z05', t: 'E. internetda «arzon telefon» deb e’lon berdi, oldindan to‘lov olib, telefonni yubormadi va aloqani uzdi.', steps: [
    isQ(0, 'Aldov yo‘li bilan o‘zganing mulkini egallash — jinoyat.', 'JK 14-m.'),
    stQ(2, 'Pul E.ning ixtiyoriga o‘tgan — tugallangan.', 'JK 168-m.'),
    molQ(168, [169, 167, 165], 'Aldash yoki ishonchni suiiste’mol qilish yo‘li bilan mulkni qo‘lga kiritish — firibgarlik.', 'JK 168-m. 1-q.')] },
  { id: 'z06', t: 'Ombor mudiri J. o‘ziga ishonib topshirilgan mollarning bir qismini sotib, pulini o‘zlashtirdi.', steps: [
    isQ(0, 'Ishonib topshirilgan mulkni talon-toroj qilish — jinoyat.', 'JK 14-m.'),
    stQ(2, 'Mol sotilib, pul o‘zlashtirilgan — tugallangan.', 'JK 167-m.'),
    molQ(167, [168, 169, 166], 'Aybdorga ishonib topshirilgan mulkni talon-toroj qilish — o‘zlashtirish yoki rastrata.', 'JK 167-m.')] },
  { id: 'z07', t: 'Z. qo‘shnisidan «Pul bermasang, sirlaringni hammaga oshkor qilaman» deb pul talab qildi.', steps: [
    isQ(0, 'Qo‘rqitib mulk talab qilish — jinoyat.', 'JK 14-m.'),
    stQ(2, 'Tovlamachilik talab qo‘yilgan paytdan tugallangan hisoblanadi.', 'JK 165-m.'),
    molQ(165, [164, 168, 166], 'Sharmanda qiluvchi ma’lumotlarni oshkor qilish bilan qo‘rqitib mulk talab qilish — tovlamachilik.', 'JK 165-m.')] },
  { id: 'z08', t: 'I. kechasi uyiga bostirib kirgan va pichoq bilan hujum qilgan bosqinchini o‘zini himoya qilib, qo‘lidagi tayoq bilan urib, yengil jarohatladi.', steps: [
    isQ(1, 'Qonunga xilof tajovuzdan himoyalanish chog‘ida tajovuzchiga zarar yetkazilgan, chegaradan chiqilmagan.', 'JK 37-m. 1-q.'),
    { q: 'Zaruriy mudofaa chegarasidan chiqilganmi?', o: ['Yo‘q — himoya tajovuzga mos', 'Ha — haddan oshgan', 'Mudofaa umuman bo‘lmagan', 'Faqat sud hal qiladi, shuning uchun jinoyat'], e: 'Pichoqli hujumga tayoq bilan yengil jarohat yetkazish — tajovuz xavfliligiga mos.', s: 'JK 37-m. 2-q.' },
    { q: 'Huquqiy natija qanday?', o: ['Jinoyat deb topilmaydi', 'Badanga yengil shikast (JK 109-m.)', 'Bezorilik (JK 277-m.)', 'Jazo yengillashtiriladi, lekin javobgarlik bor'], e: 'Zaruriy mudofaa holatida chegaradan chiqilmagan harakat jinoyat deb topilmaydi.', s: 'JK 37-m. 1-q.' }] },
  { id: 'z09', t: 'K. ko‘chada uni qo‘l bilan turtgan va so‘kkan mast kishiga qarata o‘q uzdi va uni o‘ldirdi.', steps: [
    isQ(0, 'Tajovuz xavfliligiga mutlaqo mos bo‘lmagan himoya — mudofaa chegarasidan chiqish; qilmish jinoyat bo‘lib qoladi.', 'JK 37-m. 2-q.'),
    { q: 'Holatni qanday baholaysiz?', o: ['Zaruriy mudofaa chegarasidan chiqish', 'Chegaradan chiqmagan zaruriy mudofaa', 'Oxirgi zarurat', 'Tasodif (aybsiz zarar)'], e: 'Turtish va so‘kishga o‘q bilan javob — tajovuz xususiyatiga butunlay mos kelmaydi.', s: 'JK 37-m. 2-q.' },
    { q: 'Qaysi moddani tekshirish kerak?', o: ['Zaruriy mudofaa chegarasidan chiqib odam o‘ldirish (JK 100-m.)', 'Qasddan odam o‘ldirish, og‘irlashtiruvchi (JK 97-m. 2-q.)', 'Ehtiyotsizlik orqasida o‘ldirish (JK 102-m.)', 'Bezorilik (JK 277-m.)'], e: 'Mudofaa chegarasidan chiqib qasddan o‘ldirish alohida, yengilroq tarkib sifatida nazarda tutilgan.', s: 'JK 100-m.' }] },
  { id: 'z10', t: 'Haydovchi L. tormozi ishdan chiqqan mashinani odamlar to‘la bekatga urilmaslik uchun burib, birovning darvozasini buzdi.', steps: [
    isQ(2, 'Ko‘proq zararning oldini olish uchun qo‘riqlanadigan manfaatga kamroq zarar yetkazilgan.', 'JK 38-m. 1-q.'),
    { q: 'Oxirgi zarurat shartlaridan qaysi biri asosiy?', o: ['Yetkazilgan zarar oldi olingan zarardan kam', 'Zarar tajovuzchiga yetkazilgan', 'Haydovchi yordam so‘ramagan', 'Darvoza egasi rozi bo‘lgan'], e: 'Xavfni boshqa chora bilan qaytarishning iloji yo‘q va yetkazilgan zarar kamroq.', s: 'JK 38-m. 1-q.' },
    { q: 'Huquqiy natija?', o: ['Jinoyat deb topilmaydi', 'Mulkni qasddan nobud qilish (JK 173-m.)', 'Bezorilik (JK 277-m.)', 'Zaruriy mudofaa (JK 37-m.)'], e: 'Oxirgi zarurat holatidagi qilmish jinoyat deb topilmaydi.', s: 'JK 38-m. 1-q.' }] },
  { id: 'z11', t: '15 yoshli M. maktab yaqinidagi do‘kondan yashirincha qimmatbaho naushnik olib chiqib ketdi.', steps: [
    isQ(0, 'O‘g‘rilik uchun javobgarlik 14 yoshdan boshlanadi; 15 yoshli M. javobgar bo‘ladi.', 'JK 17-m.'),
    stQ(2, 'Narsani olib chiqib ketgan — tugallangan.', 'JK 169-m.'),
    molQ(169, [166, 168, 167], 'Yashirin talon-toroj — o‘g‘rilik.', 'JK 169-m.')] },
  { id: 'z12', t: '15 yoshli N. jamoat transportida firibgarlik yo‘li bilan yo‘lovchidan pul undirdi (aldab).', steps: [
    isQ(3, 'Firibgarlik (JK 168) 14 yoshdan javobgarlik belgilangan ro‘yxatda yo‘q — umumiy yosh 16.', 'JK 17-m.'),
    { q: 'Firibgarlik uchun javobgarlik yoshi nechadan?', o: ['16 yoshdan', '14 yoshdan', '13 yoshdan', '18 yoshdan'], e: 'Umumiy qoida: jinoyat sodir etgunga qadar 16 yoshga to‘lgan aqli raso shaxslar javobgar.', s: 'JK 17-m.' },
    { q: 'Qaysi yo‘nalishda ish ko‘riladi?', o: ['Jinoiy javobgarlik emas — voyaga yetmaganlarga ta’sir choralari', 'Firibgarlik (JK 168-m.) bo‘yicha hukm', 'Talonchilik (JK 166-m.)', 'O‘g‘rilik (JK 169-m.)'], e: 'Javobgarlik yoshiga yetmagan shaxs jinoiy javobgarlikka tortilmaydi.', s: 'JK 17-m.' }] },
  { id: 'z13', t: 'O. raqibini zaharlash uchun choyiga zahar soldi, lekin choyni ichishidan oldin rahmi kelib, piyolani o‘zi to‘kib tashladi.', steps: [
    isQ(0, 'Qasddan odam o‘ldirishga qaratilgan harakatlar boshlangan; keyin ixtiyoriy to‘xtatilgan — baholash kerak.', 'JK 26-m.'),
    stQ(3, 'Oxiriga yetkazish mumkinligini anglagan holda o‘zi to‘xtatgan va oqibatning oldini olgan — ixtiyoriy qaytish.', 'JK 26-m. 1-q.'),
    { q: 'Huquqiy natija?', o: ['O‘ldirish uchun javobgarlik istisno qilinadi', 'Qasddan odam o‘ldirishga suiqasd (JK 25, 97-m.)', 'Tayyorgarlik uchun to‘liq javobgarlik', 'Jazo faqat yengillashtiriladi'], e: 'Ixtiyoriy qaytish javobgarlikni istisno qiladi (amalda sodir etilgan boshqa tarkib bo‘lsa — shu uchun javob beradi).', s: 'JK 26-m. 2-q.' }] },
  { id: 'z14', t: 'P. dushmanini otib o‘ldirish uchun o‘q uzdi, lekin miltiq tiqilib qoldi; atrofdagilar uni qurolsizlantirdi.', steps: [
    isQ(0, 'Odam o‘ldirishga qaratilgan qasddan harakat.', 'JK 14-m.'),
    stQ(1, 'Jinoyat boshlangan, shaxsga bog‘liq bo‘lmagan sabab (qurol tiqilishi) bilan tugallanmagan — suiqasd.', 'JK 25-m. 2-q.'),
    { q: 'Qaysi modda bilan malakalanadi?', o: ['Qasddan odam o‘ldirishga suiqasd (JK 25, 97-m.)', 'Bezorilik (JK 277-m.)', 'Qasddan badanga og‘ir shikast (JK 104-m.)', 'Ehtiyotsizlik orqasida o‘ldirish (JK 102-m.)'], e: 'Tamom bo‘lmagan jinoyat maxsus qism moddasi va JK 25-m. ga havola bilan malakalanadi.', s: 'JK 25-m. 2-q.; JK 97-m.' }] },
  { id: 'z15', t: 'R. ovda butaning orqasida qimirlagan narsani yovvoyi hayvon deb o‘ylab o‘q uzdi; u yerda o‘tin terayotgan odam halok bo‘ldi. R. ehtiyot choralarini ko‘rmagan edi.', steps: [
    isQ(0, 'Oqibatni oldindan ko‘ra bilishi lozim va mumkin bo‘lgan — ehtiyotsizlik bilan sodir etilgan jinoyat.', 'JK 22-m.'),
    { q: 'Ayb shakli qaysi?', o: ['Ehtiyotsizlik (beparvolik)', 'Egri qasd', 'To‘g‘ri qasd', 'Aybsiz zarar yetkazish'], e: 'Oqibat yuz berishini oldindan ko‘rmagan, lekin ko‘rishi lozim va mumkin edi — beparvolik.', s: 'JK 22-m.' },
    { q: 'Qaysi modda?', o: ['Ehtiyotsizlik orqasida odam o‘ldirish (JK 102-m.)', 'Qasddan odam o‘ldirish (JK 97-m.)', 'Kuchli ruhiy hayajonda o‘ldirish (JK 98-m.)', 'Bezorilik (JK 277-m.)'], e: 'Ehtiyotsizlik orqasida o‘lim keltirish — JK 102-m.', s: 'JK 102-m.' }] },
  { id: 'z16', t: 'S. to‘yxonada janjal chiqarib, sababsiz mehmonlarni urib-do‘pposladi, stol va idishlarni sindirdi.', steps: [
    isQ(0, 'Jamiyatda yurish-turish qoidalarini qasddan mensimaslik, urish va mulkka zarar — jinoyat.', 'JK 277-m.'),
    { q: 'Asosiy belgisi nima?', o: ['Jamiyatda yurish-turish qoidalarini qasddan mensimaslik', 'Mulkni talon-toroj qilish maqsadi', 'Shaxsiy adovat va qasos', 'Ehtiyotsizlik'], e: 'Bezorilikning motivi — jamiyatga hurmatsizlik, sababsiz tajovuz.', s: 'JK 277-m.' },
    { q: 'Qaysi modda?', o: ['Bezorilik (JK 277-m.)', 'Mulkni qasddan nobud qilish (JK 173-m.)', 'Qasddan badanga yengil shikast (JK 109-m.)', 'Talonchilik (JK 166-m.)'], e: 'Urish-do‘pposlash va mulkka shikast yetkazish bilan bog‘liq jamoat tartibini buzish — bezorilik.', s: 'JK 277-m.' }] },
  { id: 'z17', t: 'T. o‘g‘rilikni rejalashtirdi va U.ga eshikni ochib berishni topshirdi; U. eshikni ochdi, T. esa ichkariga kirib narsalarni olib chiqdi.', steps: [
    isQ(0, 'Bir necha shaxsning qasddan birgalikda jinoyatda ishtirok etishi.', 'JK 27-m.'),
    { q: 'U.ning roli qanday?', o: ['Yordamchi', 'Tashkilotchi', 'Dalolatchi', 'Bajaruvchi emas, javobgar ham emas'], e: 'Jinoyat sodir etilishiga to‘siqlarni yo‘qotish bilan ko‘maklashgan shaxs — yordamchi.', s: 'JK 28-m.' },
    molQ(169, [166, 164, 168], 'Yashirin talon-toroj — o‘g‘rilik; ishtirokchilar JK 28-m. ga havola bilan javob beradi.', 'JK 169-m.; JK 28-m.')] },
  { id: 'z18', t: 'F. do‘stini qo‘shnisining mashinasini yoqib yuborishga ko‘ndirdi (qayta-qayta undadi). Do‘sti mashinani yoqdi.', steps: [
    isQ(0, 'Qasddan mulkni nobud qilishda ishtirokchilik.', 'JK 27-m.'),
    { q: 'F.ning roli qanday?', o: ['Dalolatchi', 'Yordamchi', 'Bajaruvchi', 'Tashkilotchi'], e: 'Jinoyat sodir etilishiga qiziqtirgan (ko‘ndirgan) shaxs — dalolatchi.', s: 'JK 28-m.' },
    { q: 'Bajaruvchining qilmishi qaysi modda?', o: ['Mulkni qasddan nobud qilish (JK 173-m.)', 'Bezorilik (JK 277-m.)', 'O‘g‘rilik (JK 169-m.)', 'Bosqinchilik (JK 164-m.)'], e: 'O‘zganing mulkini qasddan nobud qilish — JK 173-m.', s: 'JK 173-m.' }] },
  { id: 'z19', t: 'X. janjal paytida H.ning yuziga musht urdi; ekspertiza bo‘yicha H.ning sog‘lig‘i 10 kunga yomonlashgan.', steps: [
    isQ(0, 'Qasddan badanga shikast yetkazish — jinoyat.', 'JK 14-m.'),
    { q: 'Ayb shakli?', o: ['Qasd', 'Ehtiyotsizlik', 'Murakkab ayb', 'Aybsiz zarar'], e: 'Musht urishda shikast yetkazishni anglagan va bunga yo‘l qo‘ygan.', s: 'JK 21-m.' },
    { q: 'Qaysi modda (sog‘liq 10 kunga yomonlashgan)?', o: ['Qasddan badanga yengil shikast (JK 109-m.)', 'Qasddan badanga og‘ir shikast (JK 104-m.)', 'Qasddan odam o‘ldirishga suiqasd (JK 25, 97-m.)', 'Bezorilik (JK 277-m.)'], e: 'Sog‘liqning qisqa vaqt — 6 kundan ortiq, 21 kundan ko‘p bo‘lmagan muddatga yomonlashuvi — qasddan badanga yengil shikast.', s: 'JK 109-m.' }] },
  { id: 'z20', t: 'Sh. qorong‘i yo‘lakda yo‘lovchining sumkasini tortib oldi; yo‘lovchi qarshilik qilgani uchun uni itarib yubordi (hayot uchun xavfsiz zo‘rlik).', steps: [
    isQ(0, 'Mulkni ochiqdan-ochiq egallash va zo‘rlik — jinoyat.', 'JK 14-m.'),
    stQ(2, 'Sumka egallangan — tugallangan.', 'JK 166-m.'),
    molQ(166, [164, 169, 165], 'Ochiqdan-ochiq talon-toroj, hayot va sog‘liq uchun xavfli bo‘lmagan zo‘rlik bilan — talonchilik (og‘irlashtiruvchi qism). Xavfli zo‘rlik bo‘lsa — bosqinchilik.', 'JK 166-m.')] }
];
