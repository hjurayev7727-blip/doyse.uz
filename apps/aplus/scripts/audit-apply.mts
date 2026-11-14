// Savollar auditi natijalarini bazaga qo'llash: content/audit/resultN.json → questions / channel_posts.
// npx tsx scripts/audit-apply.mts <N> [--dry]
// fix — o'zgarishlar (format tekshiriladi); remove — savol muomaladan olinadi (review); doubt — faqat ro'yxat.
// Har bir o'zgarishdan oldin asl holat content/audit/backup.jsonl ga yoziladi.
import { createClient } from "@supabase/supabase-js";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const n = process.argv[2];
const dry = process.argv.includes("--dry");
type Item = { id: number; verdict: "fix" | "remove" | "doubt"; severity?: string; issue: string; changes?: Record<string, unknown>; evidence?: string };
const res = JSON.parse(readFileSync(`content/audit/result${n}.json`, "utf8")) as { items?: Item[]; polls?: (Item & { changes?: { text?: string; poll?: unknown } })[] };

const { data: upcoming } = await s.from("contests").select("question_ids").gt("ends_at", new Date().toISOString());
const contestIds = new Set((upcoming ?? []).flatMap((c) => (c.question_ids ?? []).map(Number)));
const CYR = /[А-Яа-яЁёЎўҚқҒғҲҳ]/;

function validate(q: { type: string; payload: Record<string, unknown>; answer: Record<string, unknown> }, payload: any, answer: any): string | null {
  const keys = (o: object) => Object.keys(o).sort().join(",");
  if (keys(payload) !== keys(q.payload)) return `payload kalitlari o'zgargan (${keys(q.payload)} → ${keys(payload)})`;
  if (keys(answer) !== keys(q.answer)) return "answer kalitlari o'zgargan";
  const opts = payload.options as unknown[] | undefined;
  if (opts && (q.payload.options as unknown[]).length !== opts.length) return "variantlar soni o'zgargan";
  if (opts && "index" in answer && (answer.index < 0 || answer.index >= opts.length)) return "javob indeksi chegaradan tashqarida";
  if (opts && new Set(opts.map((x) => String(x).trim().toLowerCase())).size !== opts.length) return "takror variant";
  if ("indexes" in answer && (!Array.isArray(answer.indexes) || answer.indexes.some((i: number) => i < 0 || i >= (opts?.length ?? 0)))) return "indexes noto'g'ri";
  if ("map" in answer && (answer.map as number[]).length !== (payload.left as unknown[]).length) return "map uzunligi left ga teng emas";
  if ("map" in answer && (answer.map as number[]).some((i) => i < 0 || i >= (payload.right as unknown[]).length)) return "map indeksi noto'g'ri";
  if ("order" in answer && [...(answer.order as number[])].sort((a, b) => a - b).join() !== (payload.items as unknown[]).map((_, i) => i).join()) return "order permutatsiya emas";
  return null;
}

const report: string[] = [];
const doubts: Item[] = [];
for (const it of res.items ?? []) {
  const { data: q } = await s.from("questions").select("id, type, stem, payload, answer, explanation, source_note, status").eq("id", it.id).maybeSingle();
  if (!q) { report.push(`#${it.id}: topilmadi`); continue; }
  if (it.verdict === "doubt" || (it.verdict === "remove" && contestIds.has(it.id))) {
    doubts.push(it);
    report.push(`#${it.id}: SHUBHA${contestIds.has(it.id) ? " (musobaqa savoli)" : ""} — ${it.issue}`);
    continue;
  }
  if (it.verdict === "remove") {
    if (!dry) {
      appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: `audit${n}:remove`, before: q }) + "\n");
      await s.from("questions").update({ status: "review" }).eq("id", it.id);
    }
    report.push(`#${it.id}: OLINDI — ${it.issue}`);
    continue;
  }
  const c = it.changes ?? {};
  const upd: Record<string, unknown> = {};
  for (const k of ["stem", "explanation", "source_note", "context"] as const) if (typeof c[k] === "string") upd[k] = c[k];
  // Hujjat bog'lanishi (doc — hujjat nomi): documents dan topiladi
  if (typeof c.doc === "string") {
    const name = c.doc.replace(/[«»"“”]/g, "").trim();
    const { data: docs } = await s.from("documents").select("id, title, short_title");
    const norm = (x: string) => x.toLowerCase().replace(/[‘’ʻʼ']/g, "'").replace(/[«»"“”]/g, "");
    const hit = (docs ?? []).find((d) => norm(d.short_title) === norm(name)) ?? (docs ?? []).find((d) => norm(d.title).includes(norm(name)) || norm(name).includes(norm(d.short_title)));
    if (hit) upd.document_id = hit.id; else report.push(`#${it.id}: hujjat topilmadi: ${name}`);
  }
  const payload = (c.payload as object) ?? q.payload;
  const answer = (c.answer as object) ?? q.answer;
  const err = validate(q, payload, answer);
  if (err) { doubts.push({ ...it, issue: `${it.issue} [qo'llanmadi: ${err}]` }); report.push(`#${it.id}: FORMAT XATO — ${err}`); continue; }
  if (c.payload) upd.payload = payload;
  if (c.answer) upd.answer = answer;
  if (Object.values(upd).some((v) => CYR.test(JSON.stringify(v)) && !CYR.test(JSON.stringify(q)))) report.push(`#${it.id}: ogohlantirish — kirill harfi paydo bo'ldi`);
  if (!Object.keys(upd).length) { report.push(`#${it.id}: o'zgarish yo'q`); continue; }
  if (!dry) {
    appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: `audit${n}:fix`, before: q }) + "\n");
    const { error } = await s.from("questions").update(upd).eq("id", it.id);
    if (error) { report.push(`#${it.id}: BAZA XATO ${error.message}`); continue; }
  }
  report.push(`#${it.id}: TUZATILDI [${it.severity ?? "?"}] (${Object.keys(upd).join(", ")}) — ${it.issue}`);
}

for (const p of res.polls ?? []) {
  const { data: post } = await s.from("channel_posts").select("id, text, poll, sent_at").eq("id", p.id).maybeSingle();
  if (!post || post.sent_at) { report.push(`post ${p.id}: topilmadi yoki yuborilgan`); continue; }
  if (p.verdict !== "fix") { doubts.push(p); report.push(`post ${p.id}: ${p.verdict.toUpperCase()} — ${p.issue}`); continue; }
  const poll = (p.changes?.poll as { options: string[]; correct: number; explanation?: string }) ?? post.poll;
  if (!Array.isArray(poll.options) || poll.correct < 0 || poll.correct >= poll.options.length || poll.options.some((o) => o.length > 100)) {
    report.push(`post ${p.id}: FORMAT XATO (poll)`); doubts.push(p); continue;
  }
  if (!dry) {
    appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: `audit${n}:poll`, before: post }) + "\n");
    await s.from("channel_posts").update({ text: p.changes?.text ?? post.text, poll }).eq("id", p.id);
  }
  report.push(`post ${p.id}: TUZATILDI — ${p.issue}`);
}

writeFileSync(`content/audit/applied${n}.txt`, report.join("\n") + "\n");
if (doubts.length) writeFileSync(`content/audit/doubts${n}.json`, JSON.stringify(doubts, null, 1));
console.log(report.join("\n"));
console.log(`\n${dry ? "[DRY] " : ""}jami: ${report.length} · shubha: ${doubts.length}`);
