/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// Bilim darajasi quizi (qiyin, imtihon formatida): platforma bazasidan single, qiyinlik 3, har hujjatdan bittadan, Telegram quiz chegarasiga sig'adigani.
// npx tsx scripts/guruh/bilim-qiyin.mts <kun>
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const DAY = process.argv[2];
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const all: any[] = [];
for (let from = 0; ; from += 1000) {
  const { data } = await db.from("questions").select("id, stem, payload, answer, explanation, document_id").eq("status", "published").eq("type", "single").eq("difficulty", 3).order("id").range(from, from + 999);
  all.push(...(data ?? [])); if (!data || data.length < 1000) break;
}
const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");
const fit = all.map((q) => {
  const st: string[] = q.payload?.statements ?? [];
  const text = st.length ? `${q.stem}\n${st.join("\n")}` : q.stem;
  return { id: q.id, doc: q.document_id, question: text, options: q.payload?.options ?? [], correct: q.answer?.index, explanation: q.explanation ? cut(q.explanation, 200) : null };
}).filter((q) => q.question.length <= 300 && q.options.length >= 2 && q.options.length <= 10 && q.options.every((o: string) => o.length <= 100) && Number.isInteger(q.correct));
// har hujjatdan bittadan, hujjatlar bo'yicha teng tarqalgan
const byDoc = new Map<number, any[]>();
for (const q of fit) { const k = q.doc ?? -q.id; (byDoc.get(k) ?? byDoc.set(k, []).get(k)!).push(q); }
const docs = [...byDoc.keys()].sort((a, b) => a - b);
const pick: any[] = [];
for (let i = 0; pick.length < 30 && i < 200; i++) for (const d of docs) { const l = byDoc.get(d)!; if (l[i] && pick.length < 30) pick.push(l[Math.floor((l.length * (i * 7 + 3)) / 11) % l.length]); }
const uniq = [...new Map(pick.map((q) => [q.id, q])).values()].slice(0, 30);
await db.from("day_quiz_items").delete().eq("day", DAY);
const { error } = await db.from("day_quiz_items").insert(uniq.map((q, i) => ({ day: DAY, idx: i + 1, question: q.question, options: q.options, correct: q.correct, explanation: q.explanation })));
if (error) throw error;
writeFileSync(`scripts/guruh/bilim-darajasi-${DAY}.json`, JSON.stringify(uniq, null, 1));
console.log("mos:", fit.length, "hujjat:", docs.length, "tanlandi:", uniq.length);
for (const q of uniq.slice(0, 3)) console.log("-", q.question.slice(0, 140).replace(/\n/g, " / "));
