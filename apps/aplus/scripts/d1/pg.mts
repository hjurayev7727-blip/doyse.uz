// Supabase (PG_URL) ga bitta SQL: psql o'rnida (o'tish kechasi, D1-RUNBOOK). Foydalanish: npx tsx scripts/d1/pg.mts "select 1"
import postgres from "postgres";

const url = process.env.PG_URL;
const q = process.argv[2];
if (!url || !q) throw new Error('foydalanish: PG_URL=… npx tsx scripts/d1/pg.mts "SQL"');
const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
try {
  console.log(JSON.stringify(await sql.unsafe(q), null, 1));
} finally {
  await sql.end();
}
