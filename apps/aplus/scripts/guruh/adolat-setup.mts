/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// 04.11 adolat tahlili (10-poll): MAGIC/SUPER yakshanba sertifikat sinovlari (06/13/20.12, majburiy), 5-modul hamma guruhda 14–19.12,
// 5-modul testi 21.12, 22.12 yengil (faqat imtihon arafasi memorikasi), LEADER 14/15.12 testlari 13/20.12 yakshanbaga,
// 1-GROUP 16–22.12 sinov kunlariga modul memorikalari. Ko'p PDF'li kunlarni jamlash va LEADER test PDF'lari — combine.py.
// NODE_USE_ENV_PROXY=1 node scripts/guruh/adolat-setup.mts [--dry]
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const DRY = process.argv.includes("--dry");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

const M5DAYS: Record<string, number[]> = {
  "2026-12-14": [36, 37, 38], "2026-12-15": [40, 51, 39], "2026-12-16": [43, 52, 44],
  "2026-12-17": [45, 48, 46], "2026-12-18": [42, 47], "2026-12-19": [49, 50, 41],
};
const M5 = Object.values(M5DAYS).flat();
const ALL = Array.from({ length: 52 }, (_, i) => i + 1);
const GROUPS: Record<number, { id: number; chat: number }[]> = {
  2: [{ id: 3, chat: -1004370276193 }, { id: 4, chat: -1004487824847 }],
  3: [{ id: 5, chat: -1004437523854 }],
};
const SUNDAYS = ["2026-12-06", "2026-12-13", "2026-12-20"];
const ARAFA = { path: "memorika/imtihon-arafasi.pdf", title: "Imtihon arafasi · kalit raqamlar" };

const { data: docs } = await db.from("documents").select("number, short_title");
const short = new Map((docs ?? []).map((d: any) => [Number(d.number), d.short_title as string]));
const nm = (n: number) => `№${n} ${short.get(n)}`;
const hwRow = (g: { id: number; chat: number }, day: string, topic: string, materials: any[]) =>
  ({ chat_id: g.chat, group_id: g.id, day, topic, title: `${day} — dars`, body: "", questions: [], due_at: `${day}T23:59:00+05:00`, materials, key_numbers: [] });

for (const plan of [2, 3]) {
  const groups = GROUPS[plan], gids = groups.map((g) => g.id);
  const { data: old } = await db.from("course_items").select("id, day, kind").eq("plan_id", plan).gte("day", "2026-12-14");
  const m5ids = (old ?? []).filter((i: any) => i.kind !== "haftalik").map((i: any) => i.id);
  const { count: asg } = await db.from("assignments").select("id", { count: "exact", head: true }).in("course_item_id", (old ?? []).map((i: any) => i.id));
  if (asg) throw new Error(`plan ${plan}: ochilgan topshiriq bor — to'xtadim`);

  const items: any[] = [], hws: { day: string; topic: string; materials: any[] }[] = [];
  for (const [day, nums] of Object.entries(M5DAYS)) {
    const names = nums.map(nm).join(", ");
    items.push({ plan_id: plan, day, kind: "quiz", title: `Kunlik test: ${names}`, doc_numbers: nums, test_count: 35, written_count: 0, source_day: null });
    items.push({ plan_id: plan, day, kind: "vazifa", title: `Uy vazifasi: ${names}`, doc_numbers: nums, test_count: 50, written_count: 20, source_day: null });
    hws.push({ day, topic: `Yangi mavzu (5-modul): ${nums.map(nm).join(" + ")}`, materials: nums.map((n) => ({ path: `modul5/${n}.pdf`, title: `${nm(n)} — 3-qism kitobi bobi` })) });
  }
  items.push({ plan_id: plan, day: "2026-12-21", kind: "modul", title: "5-MODUL YAKUNIY TEST (sertifikat formati)", doc_numbers: M5, test_count: 35, written_count: 10, source_day: null });
  hws.push({ day: "2026-12-21", topic: "★ 5-MODUL YAKUNIY TEST", materials: [{ path: "jamlangan/modul5.pdf", title: "5-modul: barcha 17 bob bitta faylda" }] });
  hws.push({ day: "2026-12-22", topic: "Imtihon arafasi: kalit raqamlar", materials: [ARAFA] });
  if (plan === 2)
    SUNDAYS.forEach((day, i) => {
      items.push({ plan_id: plan, day, kind: "haftalik", title: `Sertifikat sinovi ${i + 1} (52 hujjat + 4 darslik, sertifikat formati)`, doc_numbers: ALL, test_count: 35, written_count: 10, source_day: null });
      hws.push({ day, topic: `★ Sertifikat sinovi ${i + 1} (52 hujjat + 4 darslik)`, materials: [] });
    });

  console.log(`plan ${plan}: o'chiriladi ${m5ids.length} ta 5-modul topshirig'i, qo'shiladi ${items.length}; kunlar:`);
  for (const h of hws.sort((a, b) => a.day.localeCompare(b.day))) console.log(" ", h.day, h.topic.slice(0, 90), "·", h.materials.length, "PDF");
  if (DRY) continue;

  await db.from("course_items").delete().in("id", m5ids).throwOnError();
  if (plan === 3) {
    // LEADER: 14.12 va 15.12 haftalik testlari yakshanbalarga, kun yozuvlari (PDF'lari bilan) birga ko'chadi
    for (const [from, to] of [["2026-12-14", "2026-12-13"], ["2026-12-15", "2026-12-20"]]) {
      await db.from("course_items").update({ day: to }).eq("plan_id", 3).eq("day", from).eq("kind", "haftalik").throwOnError();
      await db.from("group_homeworks").update({ day: to, title: `${to} — dars`, due_at: `${to}T23:59:00+05:00` }).eq("group_id", 5).eq("day", from).throwOnError();
    }
  }
  await db.from("group_homeworks").delete().in("group_id", gids).gte("day", "2026-12-14").in("day", [...Object.keys(M5DAYS), "2026-12-21", "2026-12-22"]).throwOnError();
  await db.from("course_items").insert(items).throwOnError();
  for (const g of groups) await db.from("group_homeworks").insert(hws.map((h) => hwRow(g, h.day, h.topic, h.materials))).throwOnError();
  console.log(`plan ${plan} tayyor`);
}

// 1-GROUP: sertifikat sinovi kunlariga modul memorikalari (16 — 1-modul … 21 — 5-modul), 22.12 — imtihon arafasi
const G1: Record<string, any> = {
  "2026-12-16": { path: "memorika/modul-1.pdf", title: "1-modul · yakuniy takror" },
  "2026-12-17": { path: "memorika/modul-2.pdf", title: "2-modul · yakuniy takror" },
  "2026-12-18": { path: "memorika/modul-3.pdf", title: "3-modul · yakuniy takror" },
  "2026-12-19": { path: "memorika/modul-4.pdf", title: "4-modul · yakuniy takror" },
  "2026-12-21": { path: "memorika/modul-5.pdf", title: "5-modul · yakuniy takror" },
  "2026-12-22": ARAFA,
};
for (const [day, m] of Object.entries(G1)) {
  console.log("1-GROUP", day, m.path);
  if (!DRY) await db.from("group_homeworks").update({ materials: [m] }).eq("group_id", 1).eq("day", day).throwOnError();
}
