/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// MAGIC (group 3) o'z kalendarida: kurs boshidan, Du–Sha (shanba — test). scripts/guruh/magic-kalendar.json: {sana: [[asl_kun, kind, title]]}
// 1) yangi kurs rejasi + course_items (source_day bilan) 2) group_courses + quiz_days 3) kun materiallari (PDF) → group_homeworks
// npx tsx scripts/guruh/magic-setup.mts [--dry]
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const DRY = process.argv.includes("--dry");
const GROUP = 3, CHAT = -1004370276193;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const cal: Record<string, [string, string, string][]> = JSON.parse(readFileSync("scripts/guruh/magic-kalendar.json", "utf8"));
const ROOT = "../HUQUQSHUNOSLIK KURSI/09_DARS_MATERIALLARI";
const MON = ["", "yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const fileTag = (d: string) => `${d.slice(8)}-${MON[Number(d.slice(5, 7))]}`;
const weeks = readdirSync(ROOT).filter((w) => /^\d\d-hafta$/.test(w));
const findFile = (tag: string, kinds: string[]) => {
  for (const w of weeks) for (const k of kinds) { const f = `${ROOT}/${w}/${tag}_${k}.pdf`; if (existsSync(f)) return { path: f, name: `${tag}_${k}.pdf` }; }
  return null;
};
const { data: src } = await db.from("course_items").select("day, kind, title, doc_numbers, test_count, written_count").eq("plan_id", 1);
const srcOf = (day: string, kind: string) => (src ?? []).find((c: any) => c.day === day && c.kind === kind);

const rows: any[] = [], homeworks: any[] = [];
for (const [day, items] of Object.entries(cal)) {
  for (const [sday, kind] of items) {
    const c = srcOf(sday, kind);
    if (!c) throw new Error(`asl topshiriq yo'q: ${sday} ${kind}`);
    rows.push({ day, kind, title: c.title, doc_numbers: c.doc_numbers, test_count: c.test_count, written_count: c.written_count, source_day: sday });
  }
  const sday = items[0][0];
  const isTest = items.every(([, k]) => k === "haftalik" || k === "modul");
  const main = ((src ?? []).find((c: any) => c.day === sday && c.kind === "quiz") ?? srcOf(sday, items[0][1]))!;
  const topic = isTest ? `★ ${main.title.replace(/\s*\(sertifikat formati\)/, "")}` : main.title.replace(/^(Kunlik test|Uy vazifasi)\s*:\s*/, "");
  const f = isTest ? null : findFile(fileTag(sday), ["OQISH", "TAKRORLASH"]);
  homeworks.push({ day, topic, file: f });
}
console.log(`kunlar: ${Object.keys(cal).length}, topshiriqlar: ${rows.length}, PDF bor: ${homeworks.filter((h) => h.file).length}`);
for (const h of homeworks.slice(0, 8)) console.log(" ", h.day, "·", h.topic.slice(0, 60), "·", h.file?.name ?? "—");
if (DRY) process.exit(0);

const { data: plan, error: pe } = await db.from("course_plans").insert({ title: "MAGIC kalendari (Du–Sha, shanba — test)" }).select("id").single();
if (pe) throw pe;
const { error: ie } = await db.from("course_items").insert(rows.map((r) => ({ ...r, plan_id: plan.id })));
if (ie) throw ie;
await db.from("group_courses").upsert({ group_id: GROUP, plan_id: plan.id, shift_days: 0 }, { onConflict: "group_id" }).throwOnError();
await db.from("groups").update({ quiz_days: [1, 2, 3, 4, 5] }).eq("id", GROUP).throwOnError();
for (const h of homeworks) {
  const materials: { title: string; path: string }[] = [];
  if (h.file) {
    const path = `magic/${h.day}/${h.file.name}`;
    const { error } = await db.storage.from("materials").upload(path, readFileSync(h.file.path), { contentType: "application/pdf", upsert: true });
    if (error) throw error;
    materials.push({ title: h.file.name.includes("TAKRORLASH") ? "Takrorlash: savol-javob + memorika" : "O‘qish: qonun bobi + darslik betlari", path });
  }
  await db.from("group_homeworks").insert({ chat_id: CHAT, group_id: GROUP, day: h.day, topic: h.topic, title: `${h.day} — dars`, body: "", questions: [], due_at: `${h.day}T23:59:00+05:00`, materials, key_numbers: [] }).throwOnError();
}
console.log("tayyor: plan", plan.id);
