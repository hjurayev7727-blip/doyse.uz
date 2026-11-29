// Odam kartasi amallari (v2 dan ko'chirilgan, o'zgarishsiz): to'liq karta (/odam/<tg>) va v3 yon paneli bir xil tugmalarni ishlatadi.
import { grName, kun } from "@/lib/fmt.ts";
import type { AUser, DUser } from "@/lib/person.ts";
import { XAVF } from "@/lib/sections.ts";
import type { ActSpec } from "./Act.tsx";

export function headActs(tg: number, name: string, d: DUser | null, a: AUser | null): ActSpec[] {
  const L: ActSpec[] = [];
  if (a) L.push({ side: "aplus", a: "messageUser", label: "Xabar yoz", title: `${name} ga bot orqali xabar (A+)`, form: { user: a.id }, danger: XAVF.xabar,
    fields: [{ k: "text", label: "Xabar matni", type: "long" }], after: { kimga: name, matn: "{text}" } });
  else if (d?.groups[0]) L.push({ side: "doyse", a: "stud.nudge", label: "Xabar yoz", title: `${name} ga bot orqali xabar (Doyse)`, form: { name: d.name, k: "r" }, danger: XAVF.xabar,
    fields: [{ k: "gr", label: "Guruh", type: "select", options: d.groups.map((g) => [g.id, grName(g.name)]) }, { k: "text", label: "Xabar matni", type: "long", hint: "kuniga cheklangan" }], after: { kimga: name, matn: "{text}" } });
  if (a && !a.blocked) L.push({ side: "aplus", a: "blockUser", label: "Bloklash", kind: "d", title: `${name}: A+ da bloklash`, form: { user: a.id }, danger: XAVF.ochir,
    fields: [{ k: "reason", label: "Sabab" }], before: { holat: "faol" }, after: { holat: "bloklangan", sabab: "{reason}" } });
  if (a?.blocked) L.push({ side: "aplus", a: "unblockUser", label: "Blokdan chiqarish", title: `${name}: blokdan chiqarish`, form: { user: a.id }, danger: XAVF.xabar, before: { holat: "bloklangan" }, after: { holat: "faol" } });
  void tg;
  return L;
}

export function doyseActs(tg: number, d: DUser, groups: string[]): ActSpec[] {
  const pk = d.groups.filter((g) => g.pk).map((g) => [g.pk!, grName(g.name)] as [string, string]);
  const L: ActSpec[] = [];
  if (pk.length) {
    L.push({ side: "doyse", a: "sub.grant", label: "Premium ber", kind: "p", title: `${d.name}: Doyse Premium`, form: { name: d.name }, danger: XAVF.pul,
      fields: [{ k: "pk", label: "Qaysi guruh profili", type: "select", options: pk }, { k: "days", label: "Necha kun", type: "number", value: "30" }, { k: "note", label: "Izoh", hint: "masalan: musobaqa g'olibi", opt: true }],
      before: { premium: d.premium_until ? `${kun(d.premium_until)}gacha` : "yo'q" }, after: { premium: "+{days} kun", izoh: "{note}" } });
    L.push({ side: "doyse", a: "sub.grant", label: "Premiumni qisqartir", kind: "d", title: `${d.name}: Premium kunlarini ayirish`, form: { name: d.name }, danger: XAVF.pul,
      fields: [{ k: "pk", label: "Qaysi guruh profili", type: "select", options: pk }, { k: "days", label: "Kun (manfiy son)", type: "number", value: "-30" }, { k: "note", label: "Sabab" }],
      before: { premium: d.premium_until ? `${kun(d.premium_until)}gacha` : "yo'q" }, after: { premium: "{days} kun", sabab: "{note}" } });
  }
  const free = groups.filter((g) => !d.groups.some((x) => x.id === g));
  if (free.length) L.push({ side: "doyse", a: "mem.add", label: "Guruhga qo'sh", title: `${d.name}: Doyse guruhiga qo'shish`, form: { tg: String(tg) }, danger: XAVF.xabar,
    fields: [{ k: "gr", label: "Guruh", type: "select", options: free.map((g) => [g, grName(g)]) }], before: { guruh: d.groups.map((g) => grName(g.name)).join(", ") || "yo'q" }, after: { guruh: "+ {gr}", talaba: "botda xabar oladi" } });
  return L;
}

export function aplusActs(a: AUser, groups: { id: number; name: string }[]): ActSpec[] {
  const mine = a.groups.map((g) => [String(g.id), g.name] as [string, string]), other = groups.filter((g) => !a.groups.some((x) => x.id === g.id)).map((g) => [String(g.id), g.name] as [string, string]);
  const L: ActSpec[] = [
    { side: "aplus", a: "grantPremium", label: a.premium_until ? "Muddatni uzaytir" : "Premium ber", kind: "p", title: `${a.name}: A+ Premium`, form: { user: a.id }, danger: XAVF.pul,
      fields: [{ k: "amount", label: "Miqdor", type: "number", value: "7" }, { k: "unit", label: "Birlik", type: "select", options: [["kun", "kun"], ["oy", "oy"]] }],
      before: { premium: a.premium_until ? `${kun(a.premium_until)}gacha` : "yo'q" }, after: { premium: "+{amount} {unit}", talaba: "botda xabar oladi" } },
  ];
  if (a.premium_until) L.push({ side: "aplus", a: "revokePremium", label: "Premiumni ol", kind: "d", title: `${a.name}: Premiumni olib qo'yish`, form: { user: a.id }, danger: XAVF.pul,
    fields: [{ k: "reason", label: "Sabab", hint: "talabaga yuboriladi" }], before: { premium: `${kun(a.premium_until)}gacha` }, after: { premium: "yo'q", sabab: "{reason}" } });
  if (other.length) L.push({ side: "aplus", a: "addToGroup", label: "Guruhga qo'sh", title: `${a.name}: A+ guruhiga qo'shish`, form: { user: a.id }, danger: XAVF.pul,
    fields: [{ k: "group", label: "Guruh", type: "select", options: other }, { k: "months", label: "To'lovsiz necha oy", type: "number", value: "1", hint: "0 — to'lov muddati qo'yilmaydi" }],
    before: { guruh: mine.map((g) => g[1]).join(", ") || "yo'q" }, after: { guruh: "+ {group}", muddat: "{months} oy" } });
  if (mine.length && other.length) L.push({ side: "aplus", a: "moveMember", label: "Guruhni almashtir", title: `${a.name}: boshqa guruhga ko'chirish`, form: { user: a.id }, danger: XAVF.xabar,
    fields: [{ k: "group", label: "Hozirgi guruh", type: "select", options: mine }, { k: "to", label: "Yangi guruh", type: "select", options: other }],
    before: { guruh: "{group}" }, after: { guruh: "{to}" } });
  return L;
}
