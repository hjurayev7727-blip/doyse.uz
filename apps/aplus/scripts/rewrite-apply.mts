// Qayta yozilgan savollarni qo'llash: content/audit/rw/rewriteNN.json + checkNN.json (mustaqil tekshiruvchi) → questions.
// npx tsx scripts/rewrite-apply.mts <NN> [--dry]
// Faqat tekshiruvchi "pass" bergan va avtomatik tekshiruvlardan o'tgan savollar yoziladi; qolganlari rejectNN.json ga.
import { createClient } from "@supabase/supabase-js";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { moveCitation } from "./citation.mts";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const nn = process.argv[2].padStart(2, "0");
const dry = process.argv.includes("--dry");
const dir = "content/audit/rw";
type New = { type: string; stem: string; context?: string | null; payload: any; answer: any; explanation: string; source_note: string; difficulty?: number };
const rw = JSON.parse(readFileSync(`${dir}/rewrite${nn}.json`, "utf8")) as { items: { id: number; action: string; reason?: string; new?: New }[] };
const check = existsSync(`${dir}/check${nn}.json`)
  ? (JSON.parse(readFileSync(`${dir}/check${nn}.json`, "utf8")) as { items: { id: number; verdict: "pass" | "fail"; reason?: string }[] })
  : { items: [] };
const verdict = new Map(check.items.map((c) => [Number(c.id), c]));
const { data: live } = await s.from("contests").select("question_ids").gt("ends_at", new Date().toISOString());
const locked = new Set((live ?? []).flatMap((c) => (c.question_ids ?? []).map(Number)));
const CYR = /[А-Яа-яЁёЎўҚқҒғҲҳ]/;
const TYPES = new Set(["single", "multi", "fill_blank", "matching", "ordering", "case", "open"]);

function formatError(q: { type: string; pool: string }, n: New): string | null {
  if (!TYPES.has(n.type)) return "noma'lum tur";
  if ((q.pool === "variant" || q.type === "open") && n.type !== q.type) return `tur o'zgarmasligi kerak (${q.type})`;
  if (n.type !== "open" && q.type === "open") return "open o'zgarmaydi";
  if (!n.stem || n.stem.length < 15) return "stem qisqa";
  if (!/modda|band|qaror|nizom|farmon|ilova|darslik|darslig|konvensiya|ustav|deklaratsiya|pakt/i.test(n.stem) && n.type !== "open") return "stemda manba (modda) yo'q";
  if (CYR.test(JSON.stringify(n))) return "kirill harfi";
  const p = n.payload ?? {}, a = n.answer ?? {};
  if (["single", "fill_blank", "case"].includes(n.type)) {
    if (!Array.isArray(p.options) || p.options.length !== 4) return "4 ta variant bo'lishi kerak";
    if (typeof a.index !== "number" || a.index < 0 || a.index > 3) return "answer.index noto'g'ri";
    if (new Set(p.options.map((x: string) => x.trim().toLowerCase())).size !== 4) return "takror variant";
    if (n.type === "fill_blank" && !n.stem.includes("___") && !n.stem.includes("...")) return "fill_blank da bo'sh joy yo'q";
    const lens = p.options.map((x: string) => x.length), max = Math.max(...lens);
    if (lens[a.index] === max && max > 1.6 * Math.min(...lens) && max > 25) return "to'g'ri javob eng uzun (sizish)";
    if (p.statements && (!Array.isArray(p.statements) || p.statements.length < 3 || p.statements.length > 8)) return "fikrlar soni noto'g'ri";
  }
  if (n.type === "multi" && (!Array.isArray(p.options) || !Array.isArray(a.indexes) || a.indexes.some((i: number) => i < 0 || i >= p.options.length))) return "multi format";
  if (n.type === "matching" && (!Array.isArray(p.left) || !Array.isArray(p.right) || !Array.isArray(a.map) || a.map.length !== p.left.length || a.map.some((i: number) => i < 0 || i >= p.right.length))) return "matching format";
  if (n.type === "ordering" && (!Array.isArray(p.items) || [...(a.order ?? [])].sort((x: number, y: number) => x - y).join() !== p.items.map((_: unknown, i: number) => i).join())) return "ordering format";
  if (n.type === "open" && (!p.kind || !Array.isArray(a.accepted) || !a.accepted.length || !a.show)) return "open format";
  // Kalit so'z sizishi: to'g'ri variantning 6+ harfli o'ziga xos so'zi stemda bo'lsa va boshqa variantlarda bo'lmasa
  if (Array.isArray(p.options) && typeof a.index === "number" && !p.statements) {
    const words = (t: string) => new Set(t.toLowerCase().match(/\p{L}{6,}/gu) ?? []);
    const right = words(p.options[a.index]);
    const others = new Set(p.options.filter((_: string, i: number) => i !== a.index).flatMap((o: string) => [...words(o)]));
    const stem = n.stem.toLowerCase();
    const STOP = /^(o.?zbekiston|zbekiston|respublikasi|respublika|qonuni|qonunining|kodeksi|kodeksining|moddasi|moddasiga|tomonidan|bo.?yicha|to.?g.?risida|qilish|haqida|huquqi|bo.?lgan|bo.?ladi|mumkin|kerak|davlat)/u;
    const leak = [...right].filter((w) => !others.has(w) && !STOP.test(w) && stem.includes(w));
    if (leak.length) return `kalit so'z sizishi: ${leak.join(", ")}`;
  }
  return null;
}

const ok: string[] = [], bad: { id: number; why: string }[] = [];
for (const it of rw.items) {
  if (it.action !== "rewrite" || !it.new) { ok.push(`#${it.id}: o'zgarishsiz (${it.reason ?? "keep"})`); continue; }
  const v = verdict.get(Number(it.id));
  if (!v) { bad.push({ id: it.id, why: "tekshiruvchi natijasi yo'q" }); continue; }
  if (v.verdict !== "pass") { bad.push({ id: it.id, why: `tekshiruvchi: ${v.reason ?? "fail"}` }); continue; }
  if (locked.has(Number(it.id)) && !process.argv.includes("--allow-contest")) { bad.push({ id: it.id, why: "faol musobaqa savoli" }); continue; }
  const { data: q } = await s.from("questions").select("*").eq("id", it.id).maybeSingle();
  if (!q) { bad.push({ id: it.id, why: "topilmadi" }); continue; }
  const err = formatError(q, it.new);
  if (err) { bad.push({ id: it.id, why: err }); continue; }
  const n = it.new;
  // Manba qavsi savol oxirida (namunalardagidek)
  n.stem = moveCitation(n.stem);
  // Variantlar tasodifiy aralashtiriladi — to'g'ri javob o'rni naqsh hosil qilmasin (izohda harfli havola bo'lsa — tegilmaydi)
  if (Array.isArray(n.payload?.options) && typeof n.answer?.index === "number" && !/\b[A-F]\)|\b[A-F] variant|variant [A-F]\b/.test(n.explanation ?? "")) {
    const order = n.payload.options.map((_: unknown, i: number) => i).sort(() => Math.random() - 0.5);
    n.payload = { ...n.payload, options: order.map((i: number) => n.payload.options[i]) };
    n.answer = { ...n.answer, index: order.indexOf(n.answer.index) };
  }
  const upd = { type: n.type, stem: n.stem, context: n.context ?? null, payload: n.payload, answer: n.answer, explanation: n.explanation, source_note: n.source_note,
    ...(n.difficulty && [1, 2, 3].includes(n.difficulty) ? { difficulty: n.difficulty } : {}), version: (q.version ?? 1) + 1 };
  if (!dry) {
    appendFileSync("content/audit/backup.jsonl", JSON.stringify({ at: new Date().toISOString(), reason: `rewrite${nn}`, before: q }) + "\n");
    const { error } = await s.from("questions").update(upd).eq("id", it.id);
    if (error) { bad.push({ id: it.id, why: `baza: ${error.message}` }); continue; }
  }
  ok.push(`#${it.id}: QAYTA YOZILDI (${q.type}→${n.type}, d${n.difficulty ?? "?"})`);
}
writeFileSync(`${dir}/applied${nn}.txt`, ok.join("\n") + "\n");
writeFileSync(`${dir}/reject${nn}.json`, JSON.stringify(bad, null, 1));
console.log(`${dry ? "[DRY] " : ""}partiya ${nn}: yozildi/qoldi ${ok.length} · rad ${bad.length}`);
for (const b of bad.slice(0, 8)) console.log(`  rad #${b.id}: ${b.why}`);
