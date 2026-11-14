/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// 5-modul (№36–52, 3-qism kitobi boblari) MAGIC/SUPER (plan 2) va LEADER (plan 3) oxiriga — 16-poll 04.11, loyihadagi kalendar.
// Har kun: quiz 35 + vazifa 50/20, material modul5/<n>.pdf; 22.12 — 5-modul testi. node scripts/guruh/m5-setup.mts [--dry]
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const DRY = process.argv.includes("--dry");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

const M5 = [36, 37, 38, 40, 51, 39, 43, 52, 44, 45, 48, 46, 42, 47, 49, 50, 41];
const PLANS: { plan: number; groups: { id: number; chat: number }[]; cal: Record<string, number[]> }[] = [
  {
    plan: 2,
    groups: [{ id: 3, chat: -1004370276193 }, { id: 4, chat: -1004487824847 }],
    cal: { "2026-12-14": [36], "2026-12-15": [37, 38], "2026-12-16": [40, 51, 39], "2026-12-17": [43, 52], "2026-12-18": [44, 45, 48], "2026-12-19": [46, 42, 47], "2026-12-21": [49, 50, 41] },
  },
  {
    plan: 3,
    groups: [{ id: 5, chat: -1004437523854 }],
    cal: { "2026-12-16": [36, 37, 38], "2026-12-17": [40, 51, 39], "2026-12-18": [43, 52, 44], "2026-12-19": [45, 48, 46], "2026-12-21": [42, 47, 49, 50, 41] },
  },
];
const TEST_DAY = "2026-12-22";

const { data: docs } = await db.from("documents").select("number, short_title");
const short = new Map((docs ?? []).map((d: any) => [Number(d.number), d.short_title as string]));

for (const p of PLANS) {
  const items: any[] = [], homeworks: any[] = [];
  const days = Object.keys(p.cal).sort();
  if (new Set(days.flatMap((d) => p.cal[d])).size !== M5.length) throw new Error(`plan ${p.plan}: 17 hujjat to'liq emas`);
  for (const day of days) {
    const nums = p.cal[day], names = nums.map((n) => `№${n} ${short.get(n)}`);
    items.push({ plan_id: p.plan, day, kind: "quiz", title: `Kunlik test: ${names.join(", ")}`, doc_numbers: nums, test_count: 35, written_count: 0, source_day: null });
    items.push({ plan_id: p.plan, day, kind: "vazifa", title: `Uy vazifasi: ${names.join(", ")}`, doc_numbers: nums, test_count: 50, written_count: 20, source_day: null });
    homeworks.push({ day, topic: `Yangi mavzu (5-modul): ${names.join(" + ")}`, materials: nums.map((n, i) => ({ path: `modul5/${n}.pdf`, title: `${names[i]} — 3-qism kitobi bobi` })) });
  }
  items.push({ plan_id: p.plan, day: TEST_DAY, kind: "modul", title: "5-MODUL YAKUNIY TEST (sertifikat formati)", doc_numbers: M5, test_count: 35, written_count: 10, source_day: null });
  homeworks.push({ day: TEST_DAY, topic: "★ 5-MODUL YAKUNIY TEST", materials: M5.map((n) => ({ path: `modul5/${n}.pdf`, title: `№${n} ${short.get(n)}` })) });

  const { data: exist } = await db.from("course_items").select("day").eq("plan_id", p.plan).gte("day", days[0]);
  const { data: hwEx } = await db.from("group_homeworks").select("group_id, day").in("group_id", p.groups.map((g) => g.id)).gte("day", days[0]);
  console.log(`plan ${p.plan}: topshiriqlar ${items.length}, kunlar ${homeworks.length}; mavjud: items ${exist?.length ?? 0}, hw ${hwEx?.length ?? 0}`);
  for (const h of homeworks) console.log(" ", h.day, "·", h.topic.slice(0, 110), "·", h.materials.length, "PDF");
  if (DRY) continue;
  if (exist?.length || hwEx?.length) throw new Error(`plan ${p.plan}: ${days[0]} dan keyin qatorlar bor — to'xtadim`);
  await db.from("course_items").insert(items).throwOnError();
  for (const g of p.groups)
    await db.from("group_homeworks").insert(homeworks.map((h) => ({ chat_id: g.chat, group_id: g.id, day: h.day, topic: h.topic, title: `${h.day} — dars`, body: "", questions: [], due_at: `${h.day}T23:59:00+05:00`, materials: h.materials, key_numbers: [] }))).throwOnError();
  console.log(`plan ${p.plan} tayyor`);
}
