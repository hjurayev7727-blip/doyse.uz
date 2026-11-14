// Guruh postlari matnlari (16-poll 04.11): har kuni boshqa so'z va boshqa tuzilma; 20:00 — juda qattiq, «A» namunasi
import { EXAM_DATE } from "@/lib/plan";

const DAY_MS = 86400_000;

/**
 * Kalit boshidagi sana (YYYY-MM-DD) → kun raqami, qolgani tuz. Ketma-ket kunlar ketma-ket variant oladi,
 * shuning uchun ro'yxat uzunligi kunlar sonidan kam bo'lmaguncha ikki kun bir xil matn chiqmaydi.
 * (Eski usul belgilar kodlari yig'indisi edi: 04.11 va 13.11 bir xil chiqardi.)
 */
export function pick<T>(key: string, list: T[]): T {
  const m = /^(\d{4}-\d{2}-\d{2})(.*)$/.exec(key);
  const dayNum = m ? Math.floor(Date.parse(`${m[1]}T00:00:00Z`) / DAY_MS) : 0;
  const salt = [...(m ? m[2] : key)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return list[(dayNum + salt) % list.length];
}

/** Imtihongacha qolgan kun (shu kun hisobga olinmaydi) */
export function daysLeft(day: string): number {
  const exam = Date.parse(EXAM_DATE.toISOString().slice(0, 10) + "T00:00:00Z");
  return Math.max(0, Math.round((exam - Date.parse(`${day}T00:00:00Z`)) / DAY_MS));
}

// ── 06:00 ertalabki post ──
export const MORNING_GREET = [
  "Xayrli tong, A+ chilarim!",
  "Xayrli tong, azizlarim!",
  "Assalomu alaykum, tinglovchilar!",
  "Tong muborak, kelajak huquqshunoslari!",
  "Turdikmi? Bugun ham ish bor!",
  "Assalomu alaykum! Yangi kun, yangi mavzu.",
  "Xayrli tong! Choy tayyormi? Kitob ham tayyor bo‘lsin.",
  "Uyg‘oning, A+ chilar, bugun ham jiddiy kun!",
  "Salom, mening eng mehnatkash guruhim!",
  "Xayrli tong! Sertifikat sari yana bir qadam.",
  "Assalomu alaykum, azizlar! Bugungi reja tayyor.",
  "Tong otdi, demak, ish boshlandi!",
];

export const MORNING_PUSH = (left: number) => [
  "Bir soatingizni ayamang. Kechqurun kim bajarganini ko‘raman, kim bajarmaganini ham.",
  "Bugungi ishni ertaga qoldirmang. 20:00 da ro‘yxatni o‘zim tekshiraman.",
  "Avval o‘qing, keyin test. Shoshmang, lekin kechiktirmang ham!",
  `Imtihonga ${left} kun qoldi. Har kungi bir soat aynan o‘sha kuni hal qiluvchi bo‘ladi.`,
  "Kecha o‘qiganingiz bugun mustahkamlanmasa, ertaga unutiladi. Bugungi PDF’ni qoldirmang.",
  "Telefonni chalg‘ituvchi ilovalardan bir soatga uzib qo‘ying. Shu bir soat sizniki.",
  "Qoida o‘sha: o‘qiysiz, kalit raqamlarni yozasiz, testni yechasiz. Bahona qabul qilinmaydi.",
  `${left} kundan keyin sizni hech kim eslatmaydi. Hozir eslatayotganim uchun foydalanib qoling.`,
  "Bugun ham ismingiz kechki «barakalla» qatorida bo‘lsin, boshqa ro‘yxatda emas.",
  "Kuniga bir soat ishlagan odam imtihonda xotirjam o‘tiradi. Bajaring!",
  "Material qisqa, test bir bosishda ochiladi. Kechgacha cho‘zmang.",
  "Ertalab boshlagan odam kechqurun dam oladi. Kechqurun boshlagan odam tun bo‘yi qiynaladi.",
];

// ── 09/10/14 topshiriq posti ──
export const TASK_HEAD = [
  "Bir daqiqa e’tibor qiling!",
  "Diqqat, talabalar!",
  "A+ chilarim, e’tibor!",
  "Navbatdagi ish keldi!",
  "Hamma shu yerga qarasin!",
  "Telefonni qo‘ymang, yangi topshiriq!",
  "Vaqt keldi, boshlaymiz!",
  "Diqqat, guruh!",
  "Endi navbat amaliyotga!",
  "O‘qidingizmi? Endi tekshiramiz!",
  "Mana bugungi asosiy sinov!",
  "Kuting-kuting, eng muhimi shu!",
];

export const TASK_CLOSE = [
  "Kechqurun kim bajarganini ko‘raman.",
  "Bajaring, keyin dam olasiz!",
  "Bajarmaganlarni 20:00 da ismi bilan yozaman.",
  "Kechiktirgan har bir soat qarzga aylanadi.",
  "Boshlaganni tugating, tugatganni tekshiring.",
  "Bahona emas, natija kutaman.",
  "Bu ishni bugun yopmasangiz, ertaga ikki barobar bo‘ladi.",
  "Muddatgacha bir daqiqa ham uzaytirilmaydi.",
  "Testni yechib, xatolar izohini albatta o‘qing.",
  "Imtihonda aynan shunday savollar tushadi.",
];

// ── 20:00 hisob (juda qattiq, A namunasi) ──
export const EVENING_HEAD = [
  "📋 <b>20:00. Hisob-kitob vaqti.</b>",
  "⏰ <b>Soat 20:00, ro‘yxat tayyor.</b>",
  "📊 <b>Bugungi hisobot</b>",
  "🔎 <b>20:00: kim bajardi, kim yo‘q</b>",
  "📌 <b>Kun tugashiga 4 soat qoldi</b>",
  "🧾 <b>Bugungi hisob-kitob</b>",
  "⚖️ <b>20:00. Adolatli hisob</b>",
  "🔔 <b>Kechki tekshiruv</b>",
  "📋 <b>Kun yakuni: natijalar</b>",
  "⏳ <b>Muddatgacha 4 soat. Hisob:</b>",
  "🧮 <b>Sanab chiqdim</b>",
  "📣 <b>Kechki ro‘yxat e’lon qilinadi</b>",
];

export const LAZY_HEAD = [
  "Hali qimirlamaganlar",
  "Bugungi qarzdorlar",
  "Hali tugatmaganlar",
  "Ishni chala qoldirganlar",
  "Dangasalar ro‘yxati",
  "Qizil ro‘yxat",
  "Ishi yopilmaganlar",
  "Bugun meni xafa qilganlar",
  "Hali ham kutayotganlarim",
  "Bugungi vazifadan qochganlar",
  "Ro‘yxatda qolganlar",
  "Ertaga uyaladiganlar",
];

export const LAZY_BODY = (left: number) => [
  `Imtihonga ${left} kun qoldi, siz esa bugungi ishni hali yopmadingiz. 23:59 da tizim yopiladi, undan keyin hech qanday bahona qabul qilinmaydi. Telefonni oling va hozir boshlang.`,
  `${left} kundan keyin imtihon xonasida o‘tirasiz. U yerda «vaqtim bo‘lmadi» degan javob varianti yo‘q. 23:59 gacha tugating.`,
  `Har bir bajarilmagan kun imtihonda kamida bitta yo‘qotilgan savol. ${left} kun qoldi, buni o‘zingizga ravo ko‘rmang. 23:59 gacha vaqt bor.`,
  "Men bahonalarni yig‘moqchi emasman, natijani kutyapman. 23:59 oxirgi chegara, undan keyin bu ish qarz bo‘lib yoziladi.",
  `Bugun bir soat ajratmagan odam ${left} kundan keyin butun mehnatini xavf ostiga qo‘yadi. Hozir boshlang, ertalabgacha kutmang.`,
  "Bu guruhda tomoshabin yo‘q. Ro‘yxatdagi har bir ism 23:59 gacha yo‘qolishi shart.",
  "Telefon qo‘lingizda, test bir bosishda ochiladi. Bahona qolmadi. 23:59 gacha kutaman.",
  `Imtihon kuni hech kim «bugun charchadim» deya olmaydi. ${left} kun qoldi. Hozir turing va bajaring.`,
  "Raqiblaringiz shu daqiqada test yechyapti. Siz-chi? 23:59 gacha shu ro‘yxatdan chiqing.",
  "Yarim ishni ish deb hisoblamayman. Boshlaganlar oxiriga yetkazsin, boshlamaganlar hozir boshlasin. Muddat: 23:59.",
  `Ertalab bu ismlarni yana ko‘rsam, alohida gaplashamiz. ${left} kun qoldi, vaqt o‘yin emas.`,
  "Sertifikat sovg‘a qilinmaydi, u har kungi shunday kichik ishlardan yig‘iladi. Bugungisini 23:59 gacha yoping.",
  "Ustoz sifatida ochiq aytaman: bugun qilmagan ishingiz imtihonda o‘zini ko‘rsatadi. Hozir oching.",
  "Bugungi testni yechmay uxlasangiz, ertaga ikki barobar ish bilan uyg‘onasiz. 23:59 gacha tugating.",
];

/** Muddati ertaga bo'lgan kun: hali boshlamaganlar */
export const NOT_STARTED_HEAD = ["Hali boshlamaganlar", "Hali ochib ham ko‘rmaganlar", "Ertaga deb yurganlar", "Kechikayotganlar"];
export const NOT_STARTED_BODY = [
  "Muddat ertaga, lekin oxirgi kunga qoldirmang. Bugun boshlab qo‘ying!",
  "Ertaga yangi mavzu keladi. Bugungisini hozir boshlamasangiz, ikkalasi ustma-ust tushadi.",
  "Oxirgi kechaga qoldirilgan ish doim chala chiqadi. Bugun yarmini qilib qo‘ying.",
  "Muddat borligi kutish uchun emas. Bugun boshlang, ertaga xotirjam yopasiz.",
];

/** «Barakalla» qatori: {names} va bajargan odamlar soni */
export const DONE_LINE = (names: string, n: number) => [
  `<b>Barakalla</b>, ${names}: ${n === 1 ? "hammasini bajarib qo‘ydi" : "hammasini bajarib qo‘yishdi"}.`,
  `Bugungi ishni yopganlar: ${names}. Rahmat, shunday davom eting.`,
  `${names}: bugun so‘zingizda turdingiz 👏`,
  `Bugun ishonchimni oqlaganlar: ${names}.`,
  `Vazifa topshirildi: ${names}. Ertaga ham shu tartib.`,
  `${names}: mana bu haqiqiy A+ chilar.`,
  `Ishni vaqtida bitirganlar: ${names}. Barakalla!`,
  `${names}: bugungi kun siz uchun yopiq, dam oling 🙂`,
];

export const ALL_DONE = (names: string, left: number) => [
  `🎉 <b>20:00 hisob: hamma bajardi!</b>\n\nBarakalla, A+ chilarim: ${names}.`,
  `🏆 <b>Bugun bitta ham qarzdor yo‘q!</b>\n\n${names}, sizlar bilan faxrlanaman.`,
  `✅ <b>Ro‘yxat bo‘sh, hamma ishini yopdi.</b>\n\n${names}. Imtihonga ${left} kun, shu tempda davom etamiz.`,
  `🔥 <b>100% bajarildi!</b>\n\n${names}, bugun dars beruvchi sifatida xursandman.`,
  `👏 <b>Hamma vazifa topshirildi.</b>\n\n${names}. Ertaga ham shunday bo‘lsin!`,
  `🌟 <b>Bugun mukammal kun bo‘ldi.</b>\n\n${names}, barakalla!`,
];

// ── 21:00 jonli quiz natijasi (8-poll 04.11): maqtov faqat 90%+; 60–89% — «yetarli emas»; past — ismi bilan qattiq ──
export const QUIZ_HEAD = [
  "🏁 Quiz tugadi. Natijalar:",
  "📊 Bugungi quiz hisobi:",
  "🧾 Jonli quiz yakuni:",
  "⏱ Vaqt tugadi. Kim qayerda turibdi:",
  "📋 Bugungi bellashuv natijasi:",
  "🔔 Quiz yopildi. Raqamlar gapiradi:",
  "📌 21:00 quiz — hisob-kitob:",
  "🧮 Bugun kim nimani bildi:",
  "🗂 Quiz natijalari, ochiq va adolatli:",
  "🎯 Nishonga tekkanlar va tekmaganlar:",
  "📈 Bugungi quiz jadvali:",
  "⚖️ Quiz yakuni — ortiqcha gapsiz:",
];
export const QUIZ_TOP = (names: string, ok: number, n: number) => [
  `${names} — ${ok}/${n}. Mana bu imtihon darajasi, shunday davom eting!`,
  `${names}: ${ok}/${n}. Sertifikatga tayyor odamning natijasi bu.`,
  `${names} bugun haqiqiy a’lochi: ${ok}/${n}. Hurmat!`,
  `${ok}/${n} — ${names}. Material o‘qilgani shundoq ko‘rinib turibdi.`,
  `${names}, ${ok}/${n}! Mana shunday natijani har kuni kutaman.`,
  `${names} — ${ok}/${n}. Boshqalar shu darajaga yetib olishi kerak.`,
  `Bugungi namuna: ${names}, ${ok}/${n}. Gap yo‘q.`,
  `${names} ${ok}/${n} bilan chiqdi. Imtihonda ham xuddi shunday bo‘lsin.`,
  `${ok}/${n}! ${names}, bu mehnatning natijasi.`,
  `${names}: ${ok}/${n}. Yaxshi, lekin to‘xtamaymiz.`,
  `${names} — ${ok}/${n}. Shu ritmni bo‘shatmang.`,
  `Eng yuqori natija: ${names}, ${ok}/${n}. Mana bu boshqa gap!`,
];
export const QUIZ_NOBODY_TOP = (best: number, n: number) => [
  `Bugun hech kim a’lo natija ko‘rsatmadi. Eng yaxshisi ham ${best}/${n} — bu imtihonda yetmaydi.`,
  `A’lochi yo‘q. Eng yuqori ball ${best}/${n}. Bunday natija bilan sertifikat olinmaydi.`,
  `Bugun maqtaydigan natija bo‘lmadi: eng yaxshisi ${best}/${n}.`,
  `${best}/${n} — bugungi eng yuqori natija. Bu g‘alaba emas, bu ogohlantirish.`,
  `Hech kim 90% ga chiqmadi. Eng yaxshi natija ${best}/${n}, demak material oxirigacha o‘qilmagan.`,
  `Bugun birinchi o‘rin ham ${best}/${n} bilan. Imtihonda bunaqa «birinchi o‘rin» yo‘q.`,
  `Eng yuqori ball ${best}/${n}. Maqtovni 90% dan keyin eshitasiz.`,
  `A’lo natija nol. Eng yaxshisi ${best}/${n} — qayta o‘qish kerak.`,
  `${best}/${n} eng yaxshi natija bo‘ldi. Bunga qanoat qilmaymiz.`,
  `Bugun hech kim o‘zini ko‘rsata olmadi: tepada ${best}/${n}.`,
  `Eng yaxshi natija ${best}/${n}. Bu daraja bilan 23-dekabrga borib bo‘lmaydi.`,
  `Bugun a’lochi chiqmadi. ${best}/${n} — bu «o‘rtacha», «yaxshi» emas.`,
];
export const QUIZ_MID = (names: string) => [
  `Yetarli emas: ${names}. Yarmidan ko‘pini topish — hali imtihon darajasi emas.`,
  `${names} — o‘rtacha natija. O‘rtacha bilan sertifikat olinmaydi.`,
  `${names}: chala o‘qilgan material shunday natija beradi.`,
  `${names}, bilasiz, lekin yetarlicha emas. PDF'ni yana bir bor oching.`,
  `O‘rtadagilar: ${names}. Xatolaringizni bugun kechasi ko‘rib chiqing.`,
  `${names} — yarim yo‘ldasiz. Qolgan yarmi imtihonda hal qiladi.`,
  `${names}: natija bor, lekin quvonadigan joyi yo‘q.`,
  `Hali ish ko‘p: ${names}.`,
  `${names}, bu natija bilan to‘xtasangiz, imtihonda ham shu yerda to‘xtaysiz.`,
  `${names} — material yuzaki o‘qilgan. Chuqurroq o‘qing.`,
  `Qoniqarli emas: ${names}. Ertaga yaxshiroq bo‘lishi shart.`,
  `${names}: xatolar ro‘yxati natijadan uzunroq bo‘lmasin.`,
];
export const QUIZ_LOW = (names: string) => [
  `${names} — bu natija yomon. Bugungi materialni o‘qimagansiz, bu aniq. Bugun kechasi qayta o‘qing.`,
  `Past natija: ${names}. Taxmin bilan belgilash o‘qish o‘rnini bosmaydi.`,
  `${names}, yarmini ham topmadingiz. Bunday natija bilan imtihonga kirib bo‘lmaydi.`,
  `${names}: bu ball sizning darajangiz emas, o‘qimaganingiz natijasi. Ertaga boshqacha bo‘lsin.`,
  `${names} — material ochilmagan. Ertalabki PDF hali ham chatda turibdi.`,
  `Yomon: ${names}. Xatolaringizni ilovada ko‘rib, bugun tuzating.`,
  `${names}, bu natijani ko‘rib jim turolmayman. Bugungi PDF'ni boshidan oxirigacha o‘qing.`,
  `${names} — imtihonga yo‘l hali uzoq. Quizdan oldin materialni o‘qib keling.`,
  `${names}: tavakkal bilan javob berish ko‘rinib turibdi. Bunday qilmang.`,
  `Natija qoniqarsiz: ${names}. Ertangi quizda shu ismlarni yuqorida ko‘rishni xohlayman.`,
  `${names} — bugun kitob ochilmagan. Ertaga bunday bo‘lmasin.`,
  `${names}, savollarning yarmi ham topilmasa, bu ogohlantirish. Jiddiy oling.`,
];
export const QUIZ_ABSENT = (names: string) => [
  `Quizga kelmaganlar: ${names}. Bahona qabul qilinmaydi, ertaga 21:00 da hammangiz shu yerda bo‘lasiz.`,
  `${names} — bugun ham yo‘q. Quiz ixtiyoriy emas.`,
  `Qatnashmadi: ${names}. Imtihonda «vaqtim bo‘lmadi» degan javob yo‘q.`,
  `${names}, 21:00 sizning ham vaqtingiz. Ertaga kutaman.`,
  `Bugun ko‘rinmaganlar: ${names}. Shu ro‘yxat ertaga bo‘sh bo‘lishi kerak.`,
  `${names} — quizni o‘tkazib yuborish o‘zingizga zarar.`,
  `Yo‘qlama: ${names}. Hisobda bu qatnashmaslik sifatida turadi.`,
  `${names}: guruh ishlayapti, sizlar esa yo‘q. Ertaga bo‘lmasin.`,
  `Kelmaganlar ro‘yxati: ${names}. Uyalib qo‘ying, ertaga keling.`,
  `${names} — quiz bor-yo‘g‘i yarim soat. Shu vaqt topilmadimi?`,
  `${names}, sizlarsiz quiz chala. Ertaga ishtirok shart.`,
  `Bugun quizni chetlab o‘tganlar: ${names}. Ustoz ham ko‘rib turibdi.`,
];
export const QUIZ_CALL = [
  "⏰ 10 daqiqadan keyin, 21:00 da guruhda jonli quiz. Telefonni oling, konspektni yoping.",
  "🔔 21:00 da quiz! 10 daqiqa qoldi — guruhga kiring.",
  "⏳ Quizgacha 10 daqiqa. Bugungi mavzu bo‘yicha 30 ta qiyin savol kutmoqda.",
  "📣 21:00 jonli quiz. Sizni guruhda kutyapmiz, kechikmang.",
  "🧠 10 daqiqadan keyin bilimingiz tekshiriladi: 21:00, guruhda.",
  "⏰ Eslatma: 21:00 da quiz. Bugun qatnashmaslik — qatnashmaganlar ro‘yxatiga tushish.",
  "🔔 Quiz vaqti yaqin: 21:00. Guruhni oching.",
  "📌 21:00 — jonli quiz, 30 savol. Kutib qolamiz.",
  "⏳ 10 daqiqa qoldi. Bugungi PDF'ni bir ko‘zdan kechirib oling va guruhga kiring.",
  "🎯 21:00 da quiz boshlanadi. O‘z natijangizni ko‘ring.",
  "⏰ Quiz 21:00 da. Bu safar o‘tkazib yubormang.",
  "📣 Guruhda 21:00 quiz. Hamma bo‘lishi shart.",
];
