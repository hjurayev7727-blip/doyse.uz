import { DOYSE_AMALLAR, type DoyseAmal } from "@doyse/api/registry";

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
  team: "Jamoa", title: "Sarlavha", url: "Havola", price: "Narx", n: "Soni", k: "Kalit", v: "Qiymat", st: "Holat", send: "Yuborish (1)",
};

export const amal = (a: string) => DOYSE_AMALLAR.find((x) => x.a === a);
export const bolimAmallari = (s: string) => DOYSE_AMALLAR.filter((x) => x.s === s);
// Tasdiq oynasi majburiy: har yozuv amali va shaxsiy ma'lumot o'qilishi (8-poll, 5-qaror)
export const needsConfirm = (x: Pick<DoyseAmal, "w" | "x">) => x.w === 1 || x.x === "pii";
