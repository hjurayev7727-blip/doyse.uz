// Bir martalik: bazadagi savollarda boshida turgan manba qavsini oxiriga ko'chiradi (asl holat backup.jsonl ga).
import { createClient } from "@supabase/supabase-js";
import { appendFileSync } from "node:fs";
import { moveCitation } from "./citation.mts";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const dry = process.argv.includes("--dry");
const all: { id: number; stem: string }[] = [];
for (let i = 0; ; i += 1000) { const { data } = await s.from("questions").select("id, stem").range(i, i + 999); all.push(...(data ?? [])); if ((data ?? []).length < 1000) break; }
let n = 0;
for (const q of all) {
  const next = moveCitation(q.stem);
  if (next === q.stem) continue;
  n++;
  if (n <= 3) console.log(`#${q.id}\n  OLDIN: ${q.stem.slice(0, 160)}\n  KEYIN: ${next.slice(0, 160)}…${next.slice(-90)}`);
  if (dry) continue;
  appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: "citation-end", before: q }) + "\n");
  await s.from("questions").update({ stem: next }).eq("id", q.id);
}
console.log(`${dry ? "[DRY] " : ""}ko'chirildi: ${n} / ${all.length}`);
