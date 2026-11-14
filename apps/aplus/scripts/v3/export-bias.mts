// Mashq hovuzidagi "to'g'ri javob keskin uzun" savollarni qayta ishlash uchun partiyalarga ajratadi: npx tsx scripts/v3/export-bias.mts
import { writeFileSync } from "node:fs";
import postgres from "postgres";
import { longestOptionBias } from "../../src/lib/bias";
process.chdir("/Users/sultan/CLAUDE AI/APLUS"); process.loadEnvFile(".env.local");
const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
const rows = await sql<{ id: number; type: string; stem: string; payload: { options?: string[]; statements?: string[] }; answer: { index?: number }; source_note: string | null; doc: number | null; short: string | null }[]>`
  select q.id, q.type, q.stem, q.payload, q.answer, q.source_note, d.number as doc, d.short_title as short
  from public.questions q left join public.documents d on d.id = q.document_id
  where q.status = 'published' and q.pool = 'practice' and q.answer ? 'index' and q.payload ? 'options' order by d.number nulls last, q.id`;
const biased = rows.filter((r) => longestOptionBias(r.payload.options!, r.answer.index!).biased)
  .map((r) => ({ id: Number(r.id), doc: r.doc, doc_title: r.short, stem: r.stem, statements: r.payload.statements, options: r.payload.options, correct: r.answer.index, source: r.source_note }));
const per = Math.ceil(biased.length / 5);
for (let b = 0; b < 5; b++) writeFileSync(`content/bias/in_${b + 1}.json`, JSON.stringify(biased.slice(b * per, (b + 1) * per), null, 1));
console.log(rows.length, "choice;", biased.length, "biased; per batch", per);
await sql.end();
