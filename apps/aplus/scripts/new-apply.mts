/* eslint-disable @typescript-eslint/no-explicit-any -- JSON fayllardan o'qiladigan bir martalik skript */
// Yangi savollar: content/audit/new/new_<N>.json + check_<N>.json (mustaqil tekshiruvchi) → questions (published, practice).
// npx tsx scripts/new-apply.mts <N> [--dry]
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "node:fs";
import { moveCitation } from "./citation.mts";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const n = Number(process.argv[2]);
const dry = process.argv.includes("--dry");
const dir = "content/audit/new";
const src = JSON.parse(readFileSync(`${dir}/new_${n}.json`, "utf8")) as { items: { key: string; new: any }[] };
const chk = new Map((JSON.parse(readFileSync(`${dir}/check_${n}.json`, "utf8")).items as any[]).map((c) => [c.key, c]));
const { data: doc } = await s.from("documents").select("id").eq("number", n).single();
const { data: topic } = await s.from("topics").select("id").eq("document_id", doc!.id).maybeSingle();
const CYR = /[А-Яа-яЁёЎўҚқҒғҲҳ]/;
const rows: any[] = [], skipped: string[] = [];
for (const it of src.items) {
  const c = chk.get(it.key);
  let q = { ...it.new };
  if (!c) { skipped.push(`${it.key}: tekshiruv yo'q`); continue; }
  if (c.verdict !== "pass") {
    // Faqat kalit to'g'ri, javob ro'yxati tuzatilgan holatda — tuzatish qo'llanadi
    if (!c.fix) { skipped.push(`${it.key}: ${c.reason}`); continue; }
    q = { ...q, ...c.fix, answer: { ...q.answer, ...(c.fix.answer ?? {}) } };
  }
  if (CYR.test(JSON.stringify(q))) { skipped.push(`${it.key}: kirill`); continue; }
  if (["single", "fill_blank", "case"].includes(q.type) && (q.payload?.options?.length !== 4 || typeof q.answer?.index !== "number")) { skipped.push(`${it.key}: format`); continue; }
  q.stem = moveCitation(q.stem);
  if (Array.isArray(q.payload?.options) && typeof q.answer?.index === "number" && !/\b[A-F]\)|\b[A-F] variant|variant [A-F]\b/.test(q.explanation ?? "")) {
    const order = q.payload.options.map((_: unknown, i: number) => i).sort(() => Math.random() - 0.5);
    q.payload = { ...q.payload, options: order.map((i: number) => q.payload.options[i]) };
    q.answer = { ...q.answer, index: order.indexOf(q.answer.index) };
  }
  rows.push({ type: q.type, stem: q.stem, context: q.context ?? null, payload: q.payload, answer: q.answer, explanation: q.explanation, source_note: q.source_note,
    difficulty: [1, 2, 3].includes(q.difficulty) ? q.difficulty : 2, status: "published", pool: "practice", document_id: doc!.id, topic_id: topic?.id ?? null, legacy_key: `new-${it.key}` });
}
console.log(`${dry ? "[DRY] " : ""}hujjat ${n}: qo'shiladi ${rows.length}, o'tkazildi ${skipped.length}`, skipped);
if (!dry) {
  const { data, error } = await s.from("questions").upsert(rows, { onConflict: "legacy_key" }).select("id");
  console.log(error?.message ?? `✓ ${data?.length} ta yozildi`);
  writeFileSync(`${dir}/applied_${n}.txt`, (data ?? []).map((r) => r.id).join("\n") + "\n");
}
