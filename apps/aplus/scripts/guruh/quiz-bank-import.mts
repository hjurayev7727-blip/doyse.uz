// 09_DARS_MATERIALLARI/*/DD-mmm_QUIZ.html → day_quiz_items (21:00 jonli quiz savollari, kun bo'yicha).
// Faqat test (mc) savollar, Telegram quiz chegaralariga sig'adiganlari. npx tsx scripts/guruh/quiz-bank-import.mts [--from 2026-10-05]
import { readdirSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const ROOT = "../HUQUQSHUNOSLIK KURSI/09_DARS_MATERIALLARI";
const fromIdx = process.argv.indexOf("--from");
const FROM = fromIdx > 0 ? process.argv[fromIdx + 1] : "2026-10-05";
const toIdx = process.argv.indexOf("--to");
const TO = toIdx > 0 ? process.argv[toIdx + 1] : "2099-12-31";
const MON: Record<string, string> = { sen: "09", okt: "10", noy: "11", dek: "12" };
type Q = { type: string; q: string; o: string[]; a: number; e?: string; list?: string[]; src?: string };
const cut = (s: string, n: number) => {
  if (s.length <= n) return s;
  const c = s.slice(0, n - 1);
  const dot = c.lastIndexOf(". ");
  return dot > n * 0.5 ? c.slice(0, dot + 1) : c.replace(/\s+\S*$/, "") + "…";
};
let total = 0;
for (const week of readdirSync(ROOT).filter((d) => /^\d\d-hafta$/.test(d)).sort()) {
  for (const f of readdirSync(`${ROOT}/${week}`).filter((x) => /^\d\d-[a-z]{3}_QUIZ\.html$/.test(x))) {
    const [dd, mm] = f.slice(0, 6).split("-");
    const day = `2026-${MON[mm]}-${dd}`;
    if (day < FROM || day > TO) continue;
    const line = readFileSync(`${ROOT}/${week}/${f}`, "utf8").split("\n").find((l) => l.startsWith("const QUIZ="));
    if (!line) continue;
    const bank: Q[] = JSON.parse(line.slice("const QUIZ=".length).replace(/;\s*$/, "")).questions;
    const items = bank.filter((q) => q.type === "mc" && q.o?.length >= 2).map((q) => {
      let text = q.q;
      const law = q.src?.match(/^(“[^”]+”gi qonun)/)?.[1];
      if (law && /^Qonun\b/.test(text)) text = text.replace(/^Qonun/, law);
      if (q.list) text = `${text}\n${q.list.map((x, i) => `${i + 1}) ${x}`).join("\n")}`;
      return { question: text, options: q.o, correct: q.a, explanation: q.e ? cut(q.e, 200) : null };
    }).filter((q) => q.question.length <= 285 && q.options.every((o) => o.length <= 100));
    await db.from("day_quiz_items").delete().eq("day", day);
    const { error } = await db.from("day_quiz_items").insert(items.map((q, i) => ({ day, idx: i + 1, ...q })));
    if (error) throw error;
    total += items.length;
    console.log(day, f, items.length);
  }
}
console.log("jami", total);
