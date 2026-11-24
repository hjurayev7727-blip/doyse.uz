// A+ Supabase sxemasini D1 ga moslash: barcha migratsiyalar PGlite'da qo'llanadi, yakuniy katalog o'qiladi.
// Natija (prod bazaga ulanmaydi, shaxsiy ma'lumot yo'q):
//   d1/schema.json   — jadvallar, ustun turlari, PK/FK/unique (D1 shim va eksport shu bilan ishlaydi)
//   d1/0001_aplus.sql — D1 DDL (wrangler d1 execute --file)
//   d1/inventory.json — funksiyalar (RPC), triggerlar, RLS siyosatlari, view'lar
// Ishga tushirish: npx tsx scripts/d1/introspect.mts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createTestDb } from "../../tests/helpers/db";
import { buildDdl, kindOf, type Schema, type Table } from "./ddl";

const out = join(import.meta.dirname, "..", "..", "d1");
const db = await createTestDb({ seed: false });
const q = async <T,>(sql: string) => (await db.query<T>(sql)).rows;

const cols = await q<{ table_name: string; column_name: string; udt: string; dims: number; nullable: boolean; dflt: string | null; is_identity: boolean; enum_vals: string[] | null }>(`
  select c.relname table_name, a.attname column_name,
         case when t.typcategory = 'A' then et.typname else t.typname end udt,
         case when t.typcategory = 'A' then 1 else 0 end dims,
         not a.attnotnull nullable, pg_get_expr(d.adbin, d.adrelid) dflt, a.attidentity <> '' is_identity,
         (select array_agg(e.enumlabel order by e.enumsortorder) from pg_enum e
           where e.enumtypid = case when t.typcategory = 'A' then et.oid else t.oid end) enum_vals
  from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
  join pg_type t on t.oid = a.atttypid left join pg_type et on et.oid = t.typelem
  left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
  where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
  order by c.relname, a.attnum`);

const cons = await q<{ table_name: string; conname: string; contype: string; cols: string[]; ftable: string | null; fcols: string[] | null; ondelete: string; def: string }>(`
  select c.relname table_name, k.conname, k.contype,
         array(select a.attname from unnest(k.conkey) with ordinality u(n, i) join pg_attribute a on a.attrelid = k.conrelid and a.attnum = u.n order by u.i) cols,
         f.relname ftable,
         case when k.confrelid <> 0 then array(select a.attname from unnest(k.confkey) with ordinality u(n, i) join pg_attribute a on a.attrelid = k.confrelid and a.attnum = u.n order by u.i) end fcols,
         k.confdeltype ondelete, pg_get_constraintdef(k.oid) def
  from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
  left join pg_class f on f.oid = k.confrelid
  where n.nspname = 'public' and k.contype in ('p','u','f','c') order by c.relname, k.conname`);

const idx = await q<{ table_name: string; indexname: string; indexdef: string }>(`
  select tablename table_name, indexname, indexdef from pg_indexes i
  where schemaname = 'public' and not exists (select 1 from pg_constraint k where k.conname = i.indexname)
  order by tablename, indexname`);

const tables: Record<string, Table> = {};
for (const c of cols) {
  const t = (tables[c.table_name] ??= { name: c.table_name, columns: [], pk: [], uniques: [], fks: [], checks: [], indexes: [] });
  t.columns.push({ name: c.column_name, pgType: c.udt, array: c.dims > 0, nullable: c.nullable, default: c.dflt, identity: c.is_identity, enum: c.enum_vals ?? undefined });
}
for (const k of cons) {
  const t = tables[k.table_name];
  if (!t) continue;
  if (k.contype === "p") t.pk = k.cols;
  else if (k.contype === "u") t.uniques.push(k.cols);
  else if (k.contype === "f" && k.ftable && k.fcols) t.fks.push({ cols: k.cols, table: k.ftable, fcols: k.fcols, onDelete: k.ondelete, name: k.conname });
  else if (k.contype === "c") t.checks.push(k.def);
}
for (const i of idx) tables[i.table_name]?.indexes.push({ name: i.indexname, def: i.indexdef });

const schema: Schema = { generatedFrom: "supabase/migrations (PGlite)", tables };

const funcs = await q<{ name: string; args: string; returns: string; lang: string; security_definer: boolean; lines: number; src: string }>(`
  select p.proname name, pg_get_function_identity_arguments(p.oid) args, pg_get_function_result(p.oid) returns,
         l.lanname lang, p.prosecdef security_definer, array_length(string_to_array(p.prosrc, E'\\n'), 1) lines, p.prosrc src
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
  where n.nspname = 'public' order by p.proname`);
const triggers = await q<{ table_name: string; tgname: string; func: string; def: string }>(`
  select c.relname table_name, t.tgname, p.proname func, pg_get_triggerdef(t.oid) def
  from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_proc p on p.oid = t.tgfoid
  join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and not t.tgisinternal order by 1, 2`);
const policies = await q<{ tablename: string; policyname: string; cmd: string; roles: string[]; qual: string | null; with_check: string | null }>(`
  select tablename, policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'public' order by 1, 2`);
const views = await q<{ viewname: string; definition: string }>(`select viewname, definition from pg_views where schemaname = 'public'`);
const rls = await q<{ relname: string }>(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity`);

mkdirSync(out, { recursive: true });
writeFileSync(join(out, "schema.json"), JSON.stringify(schema, null, 1) + "\n");
writeFileSync(join(out, "0001_aplus.sql"), buildDdl(schema));
// Ish vaqtidagi ixcham sxema (D1 shim: tur kodlash, embed uchun FK)
const rt = Object.fromEntries(Object.values(tables).map((t) => [t.name, {
  c: Object.fromEntries(t.columns.map((c) => [c.name, kindOf(c)])),
  pk: t.pk,
  fk: t.fks.map((f) => [f.name, f.cols, f.table, f.fcols]),
}]));
writeFileSync(join(out, "..", "src", "lib", "d1", "schema.gen.ts"),
  `// AVTOMATIK: npx tsx scripts/d1/introspect.mts — qo'lda tahrirlamang\nimport type { RtSchema } from "./types";\nexport const SCHEMA: RtSchema = ${JSON.stringify(rt)};\n`);
writeFileSync(join(out, "inventory.json"), JSON.stringify({ functions: funcs, triggers, policies, views, rlsTables: rls.map((r) => r.relname) }, null, 1) + "\n");
console.log(`jadval ${Object.keys(tables).length}, funksiya ${funcs.length}, trigger ${triggers.length}, siyosat ${policies.length}, view ${views.length}, RLS ${rls.length}`);
await db.close();
