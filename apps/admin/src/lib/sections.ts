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

// Parametr nomlari → odam tilida (qolganlari nomining o'zi bilan)
export const PARAM: Record<string, string> = {
  gr: "Guruh", g: "Guruh", pk: "Profil (pk)", tg: "Telegram ID", name: "Ism", days: "Kunlar", note: "Izoh", text: "Matn", id: "ID",
  ok: "Tasdiqlash (1) / rad (0)", aud: "Kimga (all, gr, prem, free, inc)", btn: "Tugma matni", on: "Yoqilgan (1/0)", q: "Qidiruv",
  status: "Holat", room: "Xona", fan: "Fan", list: "Ro'yxat (JSON)", plan: "Tarif (JSON)", off: "Boshlanish (sahifa)", from: "Dan", to: "Gacha",
  user: "Foydalanuvchi (uuid)", group: "Guruh (raqam)", amount: "Miqdor", unit: "Birlik (kun/oy)", reason: "Sabab", role: "Rol", months: "Oylar",
  code: "Kod", active: "Faol (1/0)", decision: "Qaror", ids: "Tanlanganlar (har qatorda bitta)", at: "Vaqt (YYYY-MM-DDTHH:MM)", filter: "Filtr", offset: "Boshlanish",
  team: "Jamoa", title: "Sarlavha", url: "Havola", price: "Narx", n: "Soni", k: "Kalit", v: "Qiymat", st: "Holat", send: "Yuborish (1)",
};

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
