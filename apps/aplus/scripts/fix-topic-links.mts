// Savolning topic_id sini document_id ga mos mavzuga ko'chiradi (5-modul mavzulari aralashib ketgan + topic_id bo'sh savollar).
// Faqat stem/source_note dagi manba document_id bilan mos kelsa o'zgartiradi. Darslik mavzulari va faol/kelgusi musobaqa savollari tegilmaydi.
import { createClient } from "@supabase/supabase-js";
import { appendFileSync, readFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const dry = process.argv.includes("--dry");
// Manba qoidalari fix-doc-links.mts bilan bir xil bo'lishi uchun o'sha fayldan olinadi
const RULES = eval(readFileSync("scripts/fix-doc-links.mts", "utf8").match(/const RULES[^=]*=\s*(\[[\s\S]*?\n\]);/)![1]) as [RegExp, number][];
const pick = (t: string) => RULES.find(([re]) => re.test(t))?.[1] ?? null;

const { data: topics } = await s.from("topics").select("id, parent_id, document_id, title");
const byId = new Map(topics!.map((t) => [t.id, t]));
const docTopic = new Map(topics!.filter((t) => t.document_id).map((t) => [t.document_id as number, t]));
const { data: contests } = await s.from("contests").select("question_ids, ends_at").gt("ends_at", new Date().toISOString());
const locked = new Set<number>((contests ?? []).flatMap((c) => c.question_ids ?? []));

const all: { id: number; stem: string; source_note: string | null; document_id: number | null; topic_id: number | null }[] = [];
for (let i = 0; ; i += 1000) { const { data } = await s.from("questions").select("id, stem, source_note, document_id, topic_id").eq("status", "published").order("id").range(i, i + 999); all.push(...(data ?? [])); if ((data ?? []).length < 1000) break; }

let n = 0, skippedLocked = 0, leftThematic = 0; const moves: Record<string, number> = {}; const sample: string[] = [];
for (const q of all) {
  const cur = q.topic_id == null ? null : byId.get(q.topic_id)!;
  if (cur && !cur.document_id) continue; // darslik mavzusi
  const cite = q.stem.match(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/)?.[1] ?? "";
  const fromNote = q.source_note ? pick(q.source_note) : null, fromStem = cite ? pick(cite) : null;
  // document_id ham aralashgan: source_note va stem bir qonunni ko'rsatadi, document_id + topic_id esa boshqasini (bir-biriga mos holda)
  if (q.document_id && fromNote && fromNote === fromStem && fromNote !== q.document_id && cur?.document_id === q.document_id
      && cur.parent_id === 5 && docTopic.get(fromNote)?.parent_id === 5) {
    if (locked.has(q.id)) { skippedLocked++; continue; }
    const t = docTopic.get(fromNote)!; n++; const k = `[doc] ${cur.title} -> ${t.title}`; moves[k] = (moves[k] ?? 0) + 1;
    sample.push(`${q.id}\t${k}\t…${q.stem.slice(-90).replace(/\s+/g, " ")}`);
    if (dry) continue;
    appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: "doc+topic-link", before: { id: q.id, document_id: q.document_id, topic_id: q.topic_id } }) + "\n");
    const { error } = await s.from("questions").update({ document_id: fromNote, topic_id: t.id }).eq("id", q.id);
    if (error) throw new Error(`${q.id}: ${error.message}`);
    continue;
  }
  const target = q.document_id ? docTopic.get(q.document_id) : undefined;
  if (!target || target.id === q.topic_id) continue;
  if ((fromNote || fromStem || null) !== q.document_id) continue; // manba noaniq
  // Tizimli xato: topic bo'sh yoki ikkala mavzu ham 5-modulda (aralashgan blok). Qolganlari — ataylab tematik joylashtirilgan.
  if (cur && !(cur.parent_id === 5 && target.parent_id === 5)) { leftThematic++; continue; }
  if (locked.has(q.id)) { skippedLocked++; continue; }
  n++; const k = `${cur?.title ?? "—"} -> ${target.title}`; moves[k] = (moves[k] ?? 0) + 1;
  if (sample.length < 400) sample.push(`${q.id}\t${cur?.title ?? "—"} -> ${target.title}\t…${q.stem.slice(-90).replace(/\s+/g, " ")}`);
  if (dry) continue;
  appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: "topic-link", before: { id: q.id, topic_id: q.topic_id } }) + "\n");
  const { error } = await s.from("questions").update({ topic_id: target.id }).eq("id", q.id);
  if (error) throw new Error(`${q.id}: ${error.message}`);
}
console.log(`${dry ? "[DRY] " : ""}o'zgardi: ${n}; musobaqa sababli o'tkazildi: ${skippedLocked}; tematik (tegilmadi): ${leftThematic}`);
console.log(Object.entries(moves).sort((a, b) => b[1] - a[1]));
if (process.argv.includes("--sample")) console.log(sample.sort(() => Math.random() - 0.5).slice(0, 20).join("\n"));
