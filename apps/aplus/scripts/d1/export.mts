// A+ Postgres → D1 import fayllari + manifest (har jadval: qatorlar, checksum, sha256).
//
//   Sinov (shaxsiy ma'lumotsiz):  npx tsx scripts/d1/export.mts --synthetic 1381 --out <papka>
//   Prod (FAQAT reliz sessiyasida, egasi «ha» deganda): PG_URL=<supabase direct url> npx tsx scripts/d1/export.mts --out <repodan TASHQARI papka>
//
// Natija: 00_schema.sql, 10_<nn>_<jadval>.sql …, 90_triggers.sql, manifest.json.
// Triggerlar ataylab OXIRIDA: import paytida referal/obuna triggerlari qayta ishlab ketmasin.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { SCHEMA } from "../../src/lib/d1/schema.gen";
import type { Row } from "../../src/lib/d1/types";
import { deferredCols, tableOrderRt } from "./order";
import { exportChunk, finish, newStats, orderBy, type TableStats } from "./transfer";

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const outDir = resolve(arg("--out") ?? join(process.env.TMPDIR ?? "/tmp", "aplus-d1-export"));
const synthetic = arg("--synthetic");
const repo = resolve(import.meta.dirname, "..", "..", "..", "..");
if (!synthetic && outDir.startsWith(repo)) throw new Error(`Prod eksporti shaxsiy ma'lumot: --out repodan tashqarida bo'lsin (${outDir})`);

type Q = (sql: string) => Promise<Row[]>;
let query: Q;
let close: () => Promise<void>;
let source: string;
if (synthetic) {
  const { buildSynthetic } = await import("./synth");
  const db = await buildSynthetic(Number(synthetic));
  query = async (s) => (await db.query<Row>(s)).rows;
  close = () => db.close();
  source = `synthetic:${synthetic}`;
} else {
  const url = process.env.PG_URL;
  if (!url) throw new Error("PG_URL yo'q (yoki --synthetic N)");
  const postgres = (await import("postgres")).default;
  // Faqat o'qish: tranzaksiya READ ONLY + bitta snapshot (hamma jadval bir lahzadagi holat)
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  await sql.unsafe(`begin transaction isolation level repeatable read read only`);
  query = (s) => sql.unsafe(s) as unknown as Promise<Row[]>;
  close = async () => { await sql.unsafe("commit"); await sql.end(); };
  source = "postgres";
}

mkdirSync(outDir, { recursive: true });
const d1 = join(import.meta.dirname, "..", "..", "d1");
copyFileSync(join(d1, "0001_aplus.sql"), join(outDir, "00_schema.sql"));
copyFileSync(join(d1, "0002_triggers.sql"), join(outDir, "90_triggers.sql"));
copyFileSync(join(d1, "0003_auth.sql"), join(outDir, "01_auth_schema.sql"));

const manifest: { source: string; at: string; tables: Record<string, TableStats>; files: string[] } = { source, at: new Date().toISOString(), tables: {}, files: ["00_schema.sql", "01_auth_schema.sql"] };
const order = tableOrderRt(SCHEMA);
const defer = deferredCols(SCHEMA, order);
const fixups: string[] = [];
// Egasi 25.11 (8 poll): faqat kerakli va kelajakdagi ma'lumot. To'liq nusxa pg_dump faylida qoladi.
// Loglar va zaxira jadvallar ko'chmaydi (D1 da bo'sh, verify 0 qator kutadi).
const SKIP = new Set(["client_logs", "channel_posts_zaxira_1109", "channel_posts_zaxira_2411", "bot_notices", "broadcast_recipients", "nurture_sends"]);
// Test tarixi: obunasi bor, guruhda yoki oxirgi 30 kunda test ishlaganlar (egasi: «oxirgi 30 kunda faollar»)
const K = `(select user_id from public.subscriptions where ends_at > now() union select user_id from public.group_members union select user_id from public.attempts where started_at > now() - interval '30 days')`;
const ATT = `(select id from public.attempts where user_id in ${K})`;
const WHERE: Record<string, string> = {
  attempts: `user_id in ${K}`,
  review_queue: `user_id in ${K}`,
  attempt_answers: `attempt_id in ${ATT}`,
  attempt_jokers: `attempt_id in ${ATT}`,
  attempt_joker_uses: `attempt_id in ${ATT}`,
};
// Ko'chmagan urinishga ishora (FK SET NULL) — Postgres'dagi o'chirish kabi NULL bo'ladi
const NULLIFY: Record<string, string[]> = { contest_entries: ["attempt_id"], duels: ["c_attempt", "o_attempt"] };
const cols = (t: string) => Object.keys(SCHEMA[t].c).map((c) => (NULLIFY[t]?.includes(c) ? `case when "${c}" in ${ATT} then "${c}" end as "${c}"` : `"${c}"`)).join(", ");
let i = 0;
for (const t of order) {
  const st = newStats();
  if (SKIP.has(t)) { manifest.tables[t] = finish(st); continue; }
  const parts: string[] = ["PRAGMA defer_foreign_keys = true;"];
  // Katta jadvallar bo'laklab (keyset emas — OFFSET; 176 MB uchun yetarli, bitta snapshot ichida barqaror)
  for (let off = 0; ; off += 5000) {
    const rows = await query(`select ${cols(t)} from public."${t}"${WHERE[t] ? ` where ${WHERE[t]}` : ""} order by ${orderBy(SCHEMA, t)} limit 5000 offset ${off}`);
    parts.push(...exportChunk(SCHEMA, t, rows, st, defer[t], fixups));
    if (rows.length < 5000) break;
  }
  manifest.tables[t] = finish(st);
  if (st.rows) {
    const f = `10_${String(++i).padStart(2, "0")}_${t}.sql`;
    writeFileSync(join(outDir, f), parts.join("\n") + "\n");
    manifest.files.push(f);
  }
}
// Supabase Auth: faqat id va email (parol xeshi, tokenlar ko'chirilmaydi) — Google bilan kirganlarni bog'lash uchun
const au = await query(`select id::text id, email, coalesce(raw_app_meta_data, '{}'::jsonb) - 'provider' - 'providers' as app_meta, coalesce((to_jsonb(u) ->> 'created_at')::timestamptz, now()) as created_at from auth.users u order by id`);
const sq = (v: unknown) => (v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
writeFileSync(join(outDir, "80_auth_users.sql"), au.map((r) =>
  `INSERT INTO auth_users (id, email, app_meta, created_at) VALUES (${sq(r.id)}, ${sq(r.email)}, ${sq(JSON.stringify(r.app_meta ?? {}))}, ${sq(new Date(r.created_at as string).toISOString())});`).join("\n") + "\n");
writeFileSync(join(outDir, "85_fk_fixups.sql"), ["PRAGMA defer_foreign_keys = true;", ...fixups].join("\n") + "\n");
manifest.files.push("80_auth_users.sql", "85_fk_fixups.sql", "90_triggers.sql");
manifest.tables.auth_users = { rows: au.length, sums: {} };
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
await close();
const total = Object.values(manifest.tables).reduce((a, s) => a + s.rows, 0);
console.log(`${source}: ${order.length} jadval, ${total} qator → ${outDir} (${manifest.files.length} fayl)`);
