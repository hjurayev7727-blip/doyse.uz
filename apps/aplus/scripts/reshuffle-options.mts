// Bir martalik: qayta yozilgan (applied*.txt dagi) savollarning variantlarini aralashtirish — javob o'rni naqshini yo'qotish.
import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "node:fs";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const ids = new Set<number>();
for (const f of readdirSync("content/audit/rw").filter((f) => f.startsWith("applied")))
  for (const m of readFileSync(`content/audit/rw/${f}`, "utf8").matchAll(/^#(\d+): QAYTA YOZILDI/gm)) ids.add(Number(m[1]));
const { data: live } = await s.from("contests").select("question_ids").gt("ends_at", new Date().toISOString());
const locked = new Set((live ?? []).flatMap((c) => (c.question_ids ?? []).map(Number)));
let n = 0;
const list = [...ids].filter((i) => !locked.has(i));
for (let k = 0; k < list.length; k += 200) {
  const { data } = await s.from("questions").select("id, payload, answer, explanation").in("id", list.slice(k, k + 200));
  for (const q of data ?? []) {
    if (!Array.isArray(q.payload?.options) || typeof q.answer?.index !== "number" || /\b[A-F]\)|\b[A-F] variant|variant [A-F]\b/.test(q.explanation ?? "")) continue;
    const order = q.payload.options.map((_: unknown, i: number) => i).sort(() => Math.random() - 0.5);
    const { error } = await s.from("questions").update({ payload: { ...q.payload, options: order.map((i: number) => q.payload.options[i]) }, answer: { ...q.answer, index: order.indexOf(q.answer.index) } }).eq("id", q.id);
    if (!error) n++;
  }
}
console.log("aralashtirildi:", n, "/", list.length);
