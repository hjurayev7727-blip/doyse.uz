/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// Bilim darajasi quizi: butun kursdan (7-sen – 18-noy) teng oraliqda 30 savol → day_quiz_items <kun> (guruhda kurs topshirig'i yo'q kun).
// Kurs oxirida o'sishni o'lchash uchun nusxa: scripts/guruh/bilim-darajasi-<kun>.json. npx tsx scripts/guruh/bilim-darajasi.mts 2026-10-09
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const DAY = process.argv[2];
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const all: any[] = [];
for (let from = 0; ; from += 1000) {
  const { data } = await db.from("day_quiz_items").select("day, idx, question, options, correct, explanation").gte("day", "2026-09-07").lte("day", "2026-11-18").neq("day", DAY).order("day").order("idx").range(from, from + 999);
  all.push(...(data ?? [])); if (!data || data.length < 1000) break;
}
const pick = Array.from({ length: 30 }, (_, i) => all[Math.floor(((i + 0.5) * all.length) / 30)]);
const { count } = await db.from("day_quiz_items").select("*", { count: "exact", head: true }).eq("day", DAY);
if (count) throw new Error(`${DAY} da savollar bor (${count}) — to'xtatildi`);
const { error } = await db.from("day_quiz_items").insert(pick.map((q, i) => ({ day: DAY, idx: i + 1, question: q.question, options: q.options, correct: q.correct, explanation: q.explanation })));
if (error) throw error;
writeFileSync(`scripts/guruh/bilim-darajasi-${DAY}.json`, JSON.stringify(pick, null, 1));
console.log("bank", all.length, "→ 30; kunlar:", [...new Set(pick.map((q) => q.day))].length);
