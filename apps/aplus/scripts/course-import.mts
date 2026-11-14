// Netlify kurs jadvali (content/kurs-reja-2026.json) → course_plans/course_items; guruhga ulash.
// npx tsx scripts/course-import.mts [--group 1] [--dry]
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const dry = process.argv.includes("--dry");
const gi = process.argv.indexOf("--group");
const group = gi > 0 ? Number(process.argv[gi + 1]) : null;
type Row = { week: number; date: string; kind: string; title: string; docs: number[] };
const rows = JSON.parse(readFileSync("content/kurs-reja-2026.json", "utf8")) as Row[];
const SIZE = { quiz: [35, 0], vazifa: [50, 20], haftalik: [35, 10], modul: [35, 10] } as const;
const quizDocs = (pred: (r: Row) => boolean) => [...new Set(rows.filter((r) => r.kind === "QUIZ" && pred(r)).flatMap((r) => r.docs))];
const items: { day: string; kind: keyof typeof SIZE; title: string; doc_numbers: number[] }[] = [];
let lastModulWeek = 0;
for (const r of rows) {
  if (r.kind === "QUIZ") items.push({ day: r.date, kind: "quiz", title: `Kunlik test: ${r.title}`, doc_numbers: r.docs });
  else if (r.kind === "VAZIFA") {
    const same = quizDocs((q) => q.date === r.date);
    const docs = same.length ? same : quizDocs((q) => q.week === r.week);
    const quizTitle = rows.find((q) => q.kind === "QUIZ" && q.date === r.date)?.title;
    items.push({ day: r.date, kind: "vazifa", title: `Uy vazifasi: ${quizTitle ?? `${r.week}-hafta mavzulari (${docs.map((d) => `№${d}`).join(", ")})`}`, doc_numbers: docs });
  } else if (r.kind === "HAFTALIK_TEST" || r.kind === "NAZORAT") {
    items.push({ day: r.date, kind: "haftalik", title: `${r.week}-hafta testi (sertifikat formati)`, doc_numbers: quizDocs((q) => q.week === r.week) });
  } else if (r.kind === "MODUL_TEST") {
    const docs = quizDocs((q) => q.week > lastModulWeek && q.week <= r.week);
    items.push({ day: r.date, kind: "modul", title: `${r.title} (sertifikat formati)`, doc_numbers: docs });
    lastModulWeek = r.week;
  }
}
const bad = items.filter((i) => !i.doc_numbers.length);
console.log("items", items.length, "hujjatsiz", bad.map((b) => `${b.day} ${b.kind}`).join(", ") || "yo'q");
if (dry) { console.log(items.filter((i) => i.day >= "2026-10-05" && i.day <= "2026-10-10")); process.exit(0); }
let { data: plan } = await s.from("course_plans").select("id").eq("title", "A+ Huquq kursi 2026 (11 hafta)").maybeSingle();
if (!plan) plan = (await s.from("course_plans").insert({ title: "A+ Huquq kursi 2026 (11 hafta)" }).select("id").single()).data;
const { error } = await s.from("course_items").upsert(items.filter((i) => i.doc_numbers.length).map((i) => ({ plan_id: plan!.id, ...i, test_count: SIZE[i.kind][0], written_count: SIZE[i.kind][1] })), { onConflict: "plan_id,day,kind" });
console.log("plan", plan!.id, error?.message ?? "✓ items yozildi");
if (group) console.log("guruh", group, (await s.from("group_courses").upsert({ group_id: group, plan_id: plan!.id, shift_days: 0 })).error?.message ?? "✓ ulandi");
