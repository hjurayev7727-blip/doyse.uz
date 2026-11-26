import { APLUS_AMALLAR, DOYSE_AMALLAR, type AplusAmal, type DoyseAmal } from "@doyse/api/registry";

export type Side = "doyse" | "aplus";
export type Amal = (DoyseAmal | AplusAmal) & { side: Side };

export const BOLIMLAR = [
  { s: "odamlar", t: "Foydalanuvchilar va to'lovlar" },
  { s: "kontent", t: "Kontent" },
  { s: "xabar", t: "Xabarlar va guruhlar" },
  { s: "nazorat", t: "Statistika va nazorat" },
] as const;
export type Bolim = (typeof BOLIMLAR)[number]["s"];

export const XAVF: Record<DoyseAmal["x"], { t: string; c: string } | null> = {
  pul: { t: "Pul", c: "x-pul" },
  xabar: { t: "Xabar yuboradi", c: "x-xabar" },
  ochir: { t: "O'chiradi", c: "x-ochir" },
  yoz: { t: "O'zgartiradi", c: "x-yoz" },
  pii: { t: "Shaxsiy ma'lumot", c: "x-pii" },
  "": null,
};

// «Boshqa amallar» formasi: parametr → odam tilidagi yorliq, maydon turi, tanlovlar, izoh (qolganlari — oddiy matn, nomi bilan)
export type FieldSpec = { label: string; kind?: "long" | "num" | "pick" | "json" | "lines" | "date" | "datetime"; options?: [string, string][]; hint?: string };
const HA: [string, string][] = [["1", "Ha"], ["0", "Yo'q"]];
const yn = (label: string, hint?: string): FieldSpec => ({ label, kind: "pick", options: HA, hint });
export const FIELD: Record<string, FieldSpec> = {
  gr: { label: "Guruh", hint: "guruh kodi, masalan: lider" }, g: { label: "Guruh", hint: "guruh kodi" }, group: { label: "A+ guruh raqami", kind: "num" },
  pk: { label: "Talaba profili", hint: "odam kartasidagi profil kaliti" }, tg: { label: "Telegram ID", kind: "num", hint: "faqat raqam, odam kartasida bor" },
  user: { label: "A+ foydalanuvchi", hint: "odam kartasidagi A+ ID" }, name: { label: "Ism" }, id: { label: "ID" }, q: { label: "Qidiruv" },
  days: { label: "Kunlar", kind: "num", hint: "manfiy son — kun ayiradi" }, months: { label: "Oylar", kind: "num" }, amount: { label: "Miqdor", kind: "num" },
  price: { label: "Narx (so'm)", kind: "num" }, n: { label: "Soni" }, offset: { label: "Nechanchisidan", kind: "num" }, off: { label: "Nechanchisidan", kind: "num" },
  note: { label: "Izoh" }, reason: { label: "Sabab" }, sabab: { label: "Rad etish sababi", kind: "long", hint: "ixtiyoriy — so'rovchiga yuboriladi, 200 belgigacha" }, text: { label: "Matn", kind: "long" }, title: { label: "Sarlavha" }, url: { label: "Havola" }, btn: { label: "Tugma matni" },
  ok: { label: "Qaror", kind: "pick", options: [["1", "Tasdiqlash"], ["0", "Rad etish"]] },
  decision: { label: "Qaror", kind: "pick", options: [["accepted", "Qabul qilish"], ["rejected", "Rad etish"]] },
  aud: { label: "Kimga", kind: "pick", options: [["all", "Hammaga"], ["gr", "Bitta guruhga"], ["prem", "Premium"], ["free", "Bepul"], ["inc", "Kirmay qolganlar"]] },
  unit: { label: "Birlik", kind: "pick", options: [["kun", "kun"], ["oy", "oy"]] },
  dir: { label: "Yo'nalish", kind: "pick", options: [["up", "Yuqoriga"], ["down", "Pastga"]] },
  lang: { label: "Til", kind: "pick", options: [["uz", "O'zbekcha"], ["ru", "Ruscha"], ["en", "Inglizcha"]] },
  role: { label: "Rol", kind: "pick", options: [["student", "talaba"], ["teacher", "ustoz"], ["author", "muallif"], ["reviewer", "tekshiruvchi"], ["admin", "admin"]] },
  on: yn("Yoqilsinmi"), active: yn("Faolmi"), is_active: yn("Faolmi"), enabled: yn("Yoqilsinmi"), free: yn("Bepulmi"), archived: yn("Arxivdagilar"),
  send: yn("Haqiqatan yuborilsinmi", "«Yo'q» — faqat ko'rish"), dry: yn("Faqat sinab ko'rish", "«Ha» — hech narsa o'zgarmaydi, natija ko'rsatiladi"),
  force: yn("Majburan"), all: yn("Hammasi (yopilganlar ham)"), full: yn("To'liq"), test: yn("Sinov rejimi"), quiet: yn("Guruhga xabarsiz"), solo: yn("Yakka rejim"),
  list: { label: "Ro'yxat", kind: "json", hint: "JSON shaklida — panel yuborishdan oldin tekshiradi" }, plan: { label: "Tarif yoki reja sozlamasi", kind: "json", hint: "JSON shaklida — panel yuborishdan oldin tekshiradi" },
  ids: { label: "Tanlanganlar", kind: "lines", hint: "har qatorda bitta" }, users: { label: "Foydalanuvchilar", kind: "lines", hint: "har qatorda bitta" },
  teams: { label: "Jamoalar", hint: "vergul bilan" }, groups: { label: "Guruhlar", hint: "vergul bilan" },
  at: { label: "Vaqt", kind: "datetime" }, date: { label: "Sana", kind: "date" }, until: { label: "Qachongacha", kind: "date" }, ends_on: { label: "Tugash sanasi", kind: "date" },
  from: { label: "Dan" }, to: { label: "Gacha" }, before: { label: "Shu yozuvdan oldingilar" }, status: { label: "Holat" }, st: { label: "Holat" }, filter: { label: "Filtr" },
  room: { label: "Xona" }, fan: { label: "Fan" }, team: { label: "Jamoa" }, code: { label: "Kod" }, k: { label: "Kalit" }, v: { label: "Qiymat", kind: "long" },
};

// Amalga xos yorliq (umumiy FIELD ustidan)
export const EXAM_DATE: FieldSpec = { label: "Imtihon sanasi", kind: "date", hint: "Milliy sertifikat imtihoni kuni; saytdagi kunlar soni shundan. Bo'sh qoldirilsa — sana o'chiriladi." };
export const AMAL_FIELD: Record<string, Record<string, FieldSpec>> = {
  "adm.fan.name": { n: { label: "Yangi nomi", hint: "bo'sh qoldirilsa — asl nom qaytadi" } },
  "exam.set": { date: EXAM_DATE },
  // 26.11 (3-poll): Mini App'dan ko'chgan do'kon/poyga amallari
  "shop.item": { n: { label: "Sovg'a nomi", hint: "masalan: AirPods; nomida kitob/futbolka/quloqchin/telefon bo'lsa — Mini App'da mos rasm" }, d: { label: "Izoh" }, p: { label: "Narxi (tanga)", kind: "num" }, q: { label: "Soni", kind: "num" }, grand: { label: "Mavsum bosh sovrinimi", kind: "pick", options: [["0", "Yo'q — oddiy sovg'a"], ["1", "Ha — bosh sovrin (narx va son shart emas)"]] } },
  "shop.del": { id: { label: "Sovg'a ID", hint: "«Do'kon holati» ro'yxatidan" } },
  "shop.order": { id: { label: "Buyurtma ID", hint: "«Do'kon holati» ro'yxatidan" }, ok: { label: "Qaror", kind: "pick", options: [["1", "Topshirildi"], ["0", "Rad etish — tanga qaytadi"]] } },
  "season.open": { n: { label: "Mavsum nomi", hint: "masalan: Qish 2026" }, days: { label: "Necha kun", kind: "num", hint: "1–366; reyting noldan boshlanadi" } },
  "kazus.add": { q: { label: "Savol", kind: "long" }, o: { label: "Variantlar", kind: "lines", hint: "har qatorda bitta, 2–4 ta" }, c: { label: "To'g'ri variant raqami", kind: "num", hint: "0 — birinchisi" } },
  "chat.del": { id: { label: "Xabar ID", hint: "«Do'kon holati» → chat" }, ban: { label: "Muallif bloklansinmi", kind: "pick", options: [["0", "Yo'q — faqat xabar"], ["1", "Ha — barcha xabarlari o'chadi"]] } },
  "qonun.add": { t: { label: "Sarlavha" }, d: { label: "Nima o'zgardi", kind: "long" }, url: { label: "lex.uz havolasi" }, qs: { label: "Savollar", kind: "json", hint: '[{"q":"Savol?","o":["A","B"],"c":0}] — 3 tagacha, ixtiyoriy' }, del: { label: "O'chiriladigan yozuv ID", hint: "faqat o'chirishda; qolganini bo'sh qoldiring" } },
};

// Forma qiymatini tekshirish (bo'sh — o'tkaziladi: parametrlar ixtiyoriy). Xato bo'lsa — odam tilida sabab
export function checkField(k: string, raw: string): string | null {
  const v = raw.trim(), f = FIELD[k];
  if (!v || !f) return null;
  if (k === "tg" && !/^\d{3,15}$/.test(v)) return "faqat raqam bo'lsin";
  if (f.kind === "num" && !/^-?\d+(\.\d+)?$/.test(v)) return "son bo'lsin";
  if (f.kind === "json") { try { JSON.parse(v); } catch { return "JSON noto'g'ri — qavs va qo'shtirnoqlarni tekshiring"; } }
  if (f.kind === "pick" && !f.options!.some(([o]) => o === v)) return "ro'yxatdan tanlang";
  if (f.kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return "sana YYYY-MM-DD ko'rinishida bo'lsin";
  return null;
}

// Gateway'ning o'z amallari (apps/api/src/admingw.mjs) — inventarda yo'q, yangi
const GW: DoyseAmal[] = [
  { a: "adm.fan.name", t: "Fan nomini o'zgartirish", s: "kontent", g: "Fanlar", w: 1, x: "yoz", p: ["id", "n"], n: "kv fanlar; bo'sh — asl nom" },
  { a: "adm.bot.list", t: "Bot matnlari (asl va o'zgartirilgan)", s: "kontent", g: "Bot matnlari", w: 0, x: "", p: [], n: "" },
  { a: "adm.bot.set", t: "Bot matnini o'zgartirish", s: "kontent", g: "Bot matnlari", w: 1, x: "yoz", p: ["lang", "k", "v"], n: "kv txt_bot; bo'sh — asl matn; o'rinbosar va HTML tekshiriladi" },
  { a: "adm.overview", t: "Bosh sahifa ko'rsatkichlari", s: "nazorat", g: "Statistika", w: 0, x: "", p: [], n: "" },
  { a: "adm.users", t: "Odamni topish (Telegram ID yoki ism)", s: "odamlar", g: "Foydalanuvchilar", w: 0, x: "", p: ["tg", "q"], n: "" },
  { a: "adm.user", t: "Telegram ID bo'yicha holat", s: "odamlar", g: "Foydalanuvchilar", w: 0, x: "", p: ["tg"], n: "" },
  { a: "adm.home", t: "Bosh sahifa: bugun, kecha, 14 kunlik tushum", s: "nazorat", g: "Statistika", w: 0, x: "", p: [], n: "" },
  { a: "adm.queue", t: "Javob kutayotgan ishlar (cheklar, so'rovlar, arizalar)", s: "odamlar", g: "To'lovlar", w: 0, x: "", p: [], n: "" },
  { a: "adm.groups", t: "Guruhlar ro'yxati", s: "xabar", g: "Guruhlar", w: 0, x: "", p: [], n: "" },
  { a: "adm.journal", t: "Panel jurnali (kim, qachon, nima)", s: "nazorat", g: "Statistika", w: 0, x: "", p: ["before"], n: "" },
  { a: "adm.jlog", t: "A+ amalini umumiy jurnalga yozish (ichki)", s: "nazorat", g: "Statistika", w: 0, x: "", p: [], n: "panel o'zi chaqiradi" },
];
const ALL: Amal[] = [...[...DOYSE_AMALLAR, ...GW].map((x) => ({ ...x, side: "doyse" as const })), ...APLUS_AMALLAR.map((x) => ({ ...x, side: "aplus" as const }))];
export const amal = (side: string, a: string) => ALL.find((x) => x.side === side && x.a === a);
export const bolimAmallari = (s: string) => ALL.filter((x) => x.s === s);
// Tasdiq oynasi majburiy: har yozuv amali va shaxsiy ma'lumot o'qilishi (8-poll, 5-qaror)
export const needsConfirm = (x: Pick<DoyseAmal, "w" | "x">) => x.w === 1 || x.x === "pii";
