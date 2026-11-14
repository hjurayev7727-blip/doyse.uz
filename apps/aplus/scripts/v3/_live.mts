import postgres from "postgres";
import { writeFileSync } from "node:fs";
import { gradeResponse } from "../../src/lib/questions";
process.loadEnvFile(".env.local");
const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
const rows = await sql`select e.user_id, public.public_name(p.full_name) name, a.id att, a.started_at, a.finished_at, a.deadline_at, array_length(a.question_ids,1) n
  from contest_entries e join attempts a on a.id = e.attempt_id join profiles p on p.id = e.user_id where e.contest_id = 1`;
const qs = await sql`select id, type, payload, answer from questions where id = any(${(await sql`select question_ids from contests where id=1`)[0].question_ids})`;
const byId = new Map(qs.map((q) => [Number(q.id), q]));
const out = [];
for (const r of rows) {
  const ans = await sql`select question_id, response from attempt_answers where attempt_id = ${r.att}`;
  let correct = 0;
  for (const a of ans) { const q = byId.get(Number(a.question_id)); if (q && gradeResponse(q.type, q.payload, q.answer, a.response).correct) correct++; }
  const end = r.finished_at ?? (new Date(r.deadline_at) < new Date() ? r.deadline_at : null);
  out.push({ name: r.name, correct, answered: ans.length, n: r.n, done: !!end, min: Math.round(((end ? new Date(end) : new Date()).getTime() - new Date(r.started_at).getTime()) / 60000) });
}
out.sort((a, b) => b.correct - a.correct || a.min - b.min);
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out);
await sql.end();
