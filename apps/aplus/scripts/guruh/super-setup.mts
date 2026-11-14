// SUPER (group 4) — MAGIC kalendari bilan aynan bir xil (plan 2, Du–Sha, shanba test) + ustoz shaxsiy e'tibori (12-poll 10.10).
// 1) groups: personal_care, quiz_days 2) group_courses → plan 2 3) kun materiallari (MAGIC'niki) → group_homeworks
// 4) bugungi (10.10) topshiriqlar ochiladi, muddati yakshanba 11.10 23:59 5) bilim darajasi testi topshirig'i
// Migratsiya 101 kerak. G=<guruh, standart 4 SUPER> npx tsx scripts/guruh/super-setup.mts [--dry]
// personal_care faqat SUPER (4); LEADER (5) — MAGIC kabi, shaxsiy e'tiborsiz
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const DRY = process.argv.includes("--dry");
const GROUP = Number(process.env.G ?? 4), CARE = GROUP === 4, SRC = 3, PLAN = 2, TODAY = "2026-10-10", DUE = "2026-10-11T23:59:59+05:00";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

const { data: g } = await db.from("groups").select("id, name, tg_chat_id, quiz_days").eq("id", GROUP).single();
const { data: gc } = await db.from("group_courses").select("*").eq("group_id", GROUP).maybeSingle();
const { data: hw } = await db.from("group_homeworks").select("day, topic, title, body, questions, due_at, materials, key_numbers").eq("group_id", SRC).order("day");
const { data: have } = await db.from("group_homeworks").select("day").eq("group_id", GROUP);
const haveDays = new Set((have ?? []).map((h) => h.day));
const copy = (hw ?? []).filter((h) => !haveDays.has(h.day));
const { data: items } = await db.from("course_items").select("id, kind, title").eq("plan_id", PLAN).eq("day", TODAY);
console.log(`guruh: ${g!.name} (TG ${g!.tg_chat_id}), hozirgi kurs: ${gc ? `plan ${gc.plan_id}` : "yo'q"}`);
console.log(`materiallar: MAGIC'da ${hw?.length} kun, SUPER'ga ko'chadi ${copy.length} (PDF bor: ${copy.filter((h) => h.materials?.length).length})`);
console.log(`bugungi topshiriqlar (${TODAY}):`, (items ?? []).map((i) => `${i.kind} #${i.id}`).join(", "), "→ muddat", DUE);
if (DRY) process.exit(0);

await db.from("groups").update({ personal_care: CARE, quiz_days: [1, 2, 3, 4, 5] }).eq("id", GROUP).throwOnError();
await db.from("group_courses").upsert({ group_id: GROUP, plan_id: PLAN, shift_days: 0 }, { onConflict: "group_id" }).throwOnError();
for (const h of copy) await db.from("group_homeworks").insert({ ...h, chat_id: g!.tg_chat_id, group_id: GROUP }).throwOnError();
// Bugun 06:00 o'tib ketgan — SUPER uchun bugungi topshiriqlar qo'lda (open_course_items bilan bir xil maydonlar)
const { data: src } = await db.from("course_items").select("id, kind, title, doc_numbers, test_count, written_count").eq("plan_id", PLAN).eq("day", TODAY);
for (const c of src ?? []) {
  const { data: ex } = await db.from("assignments").select("id").eq("group_id", GROUP).eq("course_item_id", c.id).maybeSingle();
  if (ex) { await db.from("assignments").update({ due_at: DUE }).eq("id", ex.id).throwOnError(); continue; }
  const { data: magic } = await db.from("assignments").select("guide").eq("group_id", SRC).eq("course_item_id", c.id).maybeSingle();
  await db.from("assignments").insert({ group_id: GROUP, title: c.title, mode: "assignment", kind: c.kind, course_item_id: c.id, doc_numbers: c.doc_numbers, question_count: c.test_count, written_count: c.written_count, due_at: DUE, guide: magic?.guide ?? null }).throwOnError();
}
// Bilim darajasi testi (savollar har a'zoga qo'shilganda lib/care.ts ensureBilimAttempt bilan — MAGIC'dagi o'sha 30 savol)
const { data: bil } = await db.from("assignments").select("id").eq("group_id", GROUP).eq("title", "Bilim darajasi testi (30 savol)").maybeSingle();
const bilimId = bil?.id ?? (await db.from("assignments").insert({ group_id: GROUP, title: "Bilim darajasi testi (30 savol)", mode: "assignment", question_count: 30 }).select("id").single()).data!.id;
const { data: asg } = await db.from("assignments").select("id, kind, title, due_at, guide").eq("group_id", GROUP).order("id");
for (const a of asg ?? []) console.log(" ", a.id, a.kind ?? "custom", a.title, a.due_at, a.guide ? "guide ✓" : "");
console.log("tayyor. bilim testi:", bilimId);
