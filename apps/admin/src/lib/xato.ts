// Server xato kodlari (apps/api/src, admingw.mjs, A+ route) — odam tilida. Kod topilmasa — nima qilish kerakligi bilan.
import { FIELD } from "./sections.ts";

const XATO: Record<string, string> = {
  // kirish va ruxsat
  auth: "kirish tasdiqlanmadi — sahifani yangilang (Cloudflare Access qayta so'rasa, kiring)", role: "bu amalga ruxsat yo'q", noadmin: "admin akkaunti topilmadi",
  init: "Telegram ma'lumoti tekshiruvdan o'tmadi", sign: "imzo noto'g'ri yoki eskirgan", ko: "«uning ko'zi bilan» rejimida bu amal bajarilmaydi",
  // so'rov
  unknown: "bunday amal yo'q — panel eski bo'lishi mumkin, sahifani yangilang", json: "so'rov buzilgan — sahifani yangilang", big: "ma'lumot juda katta",
  arg: "maydonlardan biri noto'g'ri to'ldirilgan", args: "maydonlardan biri noto'g'ri to'ldirilgan", bad: "qiymat noto'g'ri", type: "turi mos emas",
  empty: "ro'yxat bo'sh — avval savol yoki element qo'shing", short: "matn juda qisqa", max: "chegaraga yetildi — avval bittasini o'chiring",
  item: "ro'yxatdagi elementlardan biri noto'g'ri (sanani YYYY-MM-DD shaklida yozing)", list: "ro'yxat noto'g'ri", dup: "bunday yozuv allaqachon bor",
  kalit: "bunday matn kaliti yo'q",
  // topilmadi
  none: "topilmadi", nf: "topilmadi", norec: "yozuv topilmadi", req: "so'rov topilmadi — allaqachon ko'rib chiqilgan bo'lishi mumkin",
  tg: "Telegram ID noto'g'ri", pk: "profil topilmadi", nopk: "profil topilmadi", gr: "guruh topilmadi", gid: "o'yin topilmadi", g: "guruh topilmadi", nogr: "guruh topilmadi",
  fan: "fan topilmadi", topic: "mavzu topilmadi", mid: "mavzu kodi topilmadi", game: "o'yin topilmadi", room: "xona topilmadi", sid: "talaba topilmadi",
  team: "bunday jamoa yo'q", cls: "sinf topilmadi", kod: "kurs kodi noto'g'ri", pid: "o'yinchi topilmadi", noteacher: "ustoz topilmadi", noust: "ustoz emas yoki arizasi ochiq emas",
  nokey: "talaba kaliti topilmadi — guruh va ismni tekshiring", nosess: "sessiya topilmadi", nojoin: "qo'shilish topilmadi", id: "ID noto'g'ri yoki topilmadi",
  // holat
  stale: "holat o'zgargan — sahifani yangilang", busy: "band — yangi akkauntda shu profil allaqachon bor yoki jarayon davom etmoqda", retry: "bir vaqtda boshqa o'zgarish bo'ldi — qayta urining",
  done: "allaqachon bajarilgan", already: "allaqachon bajarilgan", used: "allaqachon ishlatilgan", taken: "allaqachon band", have: "bunday guruh allaqachon bor", owned: "allaqachon sotib olingan",
  owner: "admin akkaunti ko'chirilmaydi", other: "talaba shu fanning boshqa guruhida",
  ended: "seminar allaqachon yakunlangan", closed: "vaqt oralig'i yopiq", phase: "seminar boshqa bosqichda", locked: "hali ochilmagan", lock: "kurs sotib olinmagan",
  soon: "fan hali ochilmagan", full: "joy qolmagan", kicked: "talaba xonadan chiqarilgan", expired: "muddati tugagan", late: "kech qoldi", paused: "to'xtatilgan",
  off: "bu funksiya serverda o'chiq (sozlama yo'q)", notready: "hali tayyor emas", state: "holat mos emas",
  // odam
  noto: "yangi akkaunt botda ro'yxatdan o'tmagan — avval botga /start bosishi kerak", noreg: "talaba botda ro'yxatdan o'tmagan", tgonly: "Telegram bog'lanmagan",
  nobot: "talabaning Telegram'i bog'lanmagan yoki bot sozlanmagan", bot: "talaba botni bloklagan", premium: "Premium faol emas", prem: "Premium yoki ustoz emas", own: "o'ziga o'zi bo'lmaydi", self: "o'ziga o'zi bo'lmaydi",
  // chegara
  slow: "juda tez-tez — bir daqiqadan keyin qayta urining", rate: "juda tez-tez — bir daqiqadan keyin qayta urining", often: "bu talabaga bugun xabar yuborilgan", quiet: "Tunda (22:00–08:00) eslatma yuborilmaydi",
  limit: "kunlik chegara tugadi", lim: "chegara tugadi", cap: "kunlik xabar chegarasi tugadi (bir odamga kuniga 3 ta)", month: "oylik chegara tugadi", budget: "AI byudjeti tugadi",
  // server
  srv: "serverda xato — bir daqiqadan keyin qayta urining; takrorlansa Statistika → Xatolar", hub: "xona bilan aloqa yo'q", aplus: "A+ bilan aloqa yo'q",
  code: "kod noto'g'ri yoki eskirgan", scan: "kod noto'g'ri yoki eskirgan", img: "rasm noto'g'ri yoki juda katta", time: "vaqt noto'g'ri", date: "Sana YYYY-MM-DD ko'rinishida bo'lsin", n: "nom 2–60 belgi bo'lsin",
};

const NEXT = "Nima qilish kerak: sahifani yangilab qayta urining; takrorlansa — Jurnal bo'limida shu amalni toping va kodni dasturchiga yuboring.";

// Odam tilidagi xabar. Satrda bo'sh joy bo'lsa — u allaqachon matn (A+ «HTTP 500», «Rasm topilmadi»)
export function xato(code: unknown): string {
  const c = String(code ?? "");
  if (!c) return "noma'lum xato. " + NEXT;
  if (XATO[c]) return XATO[c]!;
  if (/\s/.test(c)) return c;
  const f = FIELD[c];
  if (f) return `«${f.label}» maydoni noto'g'ri yoki to'ldirilmagan`;
  return `xato «${c}». ${NEXT}`;
}
