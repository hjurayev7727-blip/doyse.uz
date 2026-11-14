// topic_id bo'sh savollarni source_note dagi darslik (sinf + dars/§ raqami) bo'yicha darslik mavzulariga joylaydi.
// --dry: faqat ko'rsatadi; --check: hozir darslik mavzusida turgan savollarda mantiqni sinaydi.
import { createClient } from "@supabase/supabase-js";
import { appendFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const dry = process.argv.includes("--dry"), check = process.argv.includes("--check");
// BMT Ustavi / Xalqaro sud Statuti — 10-sinf 30-dars (BMT tizimi)
const OVERRIDE: [RegExp, string][] = [[/millatlar tashkiloti|BMT|xalqaro sud statuti/i, "10:30"]];

const { data: topics } = await s.from("topics").select("id, parent_id, title, slug");
const grades = new Map(topics!.filter((t) => /^darslik-\d+$/.test(t.slug)).map((t) => [t.id, +t.slug.split("-")[1]]));
// "7, 10, 11-dars", "1–6-dars", "10–11, 12, 13-§", "23, 24, 25–26-§" → sinf:dars kalitlari
const lessonTopic = new Map<string, number>();
for (const t of topics!) {
  const g = grades.get(t.parent_id!); if (!g) continue;
  for (const part of t.title.replace(/-(dars|§)$/, "").split(",")) {
    const [a, b] = part.trim().split("–").map(Number);
    for (let i = a; i <= (b || a); i++) lessonTopic.set(`${g}:${i}`, t.id);
  }
}
const locate = (note: string): string | null => {
  for (const [re, k] of OVERRIDE) if (re.test(note)) return k;
  // sinfdan keyingi birinchi dars/§ raqami: "7–8-dars", "2- va 5-darslar", "(1–2-, 13-darslar)", "24-§"
  const m = note.match(/(\d+)-sinf[^0-9·;]*?(\d+)(?=[–\-\d, va]*(?:dars|§))/);
  if (m) return `${m[1]}:${m[2]}`;
  const g = note.match(/(\d+)-sinf/); return g ? `${g[1]}:?` : null;
};
// Darsga mos kichik mavzu bo'lmasa — sinfning umumiy mavzusi (65, 75 da ham shunday savollar bor)
const gradeTopic = new Map([...grades].map(([id, g]) => [g, id]));
const resolve = (key: string | null) => key ? lessonTopic.get(key) ?? gradeTopic.get(+key.split(":")[0]) : undefined;

const { data: contests } = await s.from("contests").select("question_ids").gt("ends_at", new Date().toISOString());
const locked = new Set<number>((contests ?? []).flatMap((c) => c.question_ids ?? []));
const q0 = s.from("questions").select("id, topic_id, source_note").eq("status", "published");
const { data: qs } = check ? await q0.in("topic_id", [...new Set(lessonTopic.values())]) : await q0.is("topic_id", null).order("id");

if (check) {
  let ok = 0, bad = 0, none = 0;
  for (const q of qs!) { const t = lessonTopic.get(locate(q.source_note ?? "") ?? ""); if (!t) none++; else if (t === q.topic_id) ok++; else { bad++; if (bad <= 10) console.log("farq", q.id, q.topic_id, "->", t, q.source_note); } }
  console.log({ ok, bad, none }); process.exit(0);
}
let n = 0; const unplaced: string[] = []; const moves: Record<string, number> = {};
for (const q of qs!) {
  const key = locate(q.source_note ?? ""), t = resolve(key);
  if (!t) { unplaced.push(`${q.id}\t${key}\t${q.source_note}`); continue; }
  if (locked.has(q.id)) { unplaced.push(`${q.id}\tmusobaqada`); continue; }
  n++; const title = topics!.find((x) => x.id === t)!; const k = grades.has(t) ? `${title.title} (umumiy)` : `${grades.get(title.parent_id!)}-sinf ${title.title}`; moves[k] = (moves[k] ?? 0) + 1;
  console.log(q.id, "→", k, "|", q.source_note);
  if (dry) continue;
  appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: "topic-textbook", before: { id: q.id, topic_id: q.topic_id } }) + "\n");
  const { error } = await s.from("questions").update({ topic_id: t }).eq("id", q.id);
  if (error) throw new Error(`${q.id}: ${error.message}`);
}
console.log(`${dry ? "[DRY] " : ""}joylandi: ${n}; joylanmadi: ${unplaced.length}`, moves);
if (unplaced.length) console.log("Joylanmaganlar:\n" + unplaced.join("\n"));
