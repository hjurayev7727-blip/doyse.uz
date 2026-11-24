// Postgres → SQLite (D1) tur va DDL tarjimasi. schema.json shu turlar bilan yoziladi;
// D1 shim (src/lib/d1) va eksport skripti ham shu `kind` bo'yicha qiymatni o'giradi.

export type Kind = "text" | "int" | "real" | "bool" | "json" | "ts" | "date" | "blob";
export interface Column { name: string; pgType: string; array: boolean; nullable: boolean; default: string | null; identity: boolean; enum?: string[] }
export interface Fk { cols: string[]; table: string; fcols: string[]; onDelete: string; name: string }
export interface Table { name: string; columns: Column[]; pk: string[]; uniques: string[][]; fks: Fk[]; checks: string[]; indexes: { name: string; def: string }[] }
export interface Schema { generatedFrom: string; tables: Record<string, Table> }

const INT = new Set(["int2", "int4", "int8", "oid"]);
const REAL = new Set(["float4", "float8", "numeric"]);

/** Ustunning D1 dagi saqlanish turi. Massiv va json → JSON matn; vaqt → ISO-8601 'Z' matn. */
export function kindOf(c: Pick<Column, "pgType" | "array">): Kind {
  if (c.array) return "json";
  if (INT.has(c.pgType)) return "int";
  if (REAL.has(c.pgType)) return "real";
  if (c.pgType === "bool") return "bool";
  if (c.pgType === "json" || c.pgType === "jsonb") return "json";
  if (c.pgType === "timestamptz" || c.pgType === "timestamp") return "ts";
  if (c.pgType === "date") return "date";
  if (c.pgType === "bytea") return "blob";
  return "text"; // uuid, text, varchar, citext, enum, time, interval, inet
}

const AFFINITY: Record<Kind, string> = { text: "TEXT", int: "INTEGER", real: "REAL", bool: "INTEGER", json: "TEXT", ts: "TEXT", date: "TEXT", blob: "BLOB" };
const q = (s: string) => `"${s}"`;
const UUID = `(lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(abs(random())%4),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6))))`;
export const NOW_SQL = `(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`;

/** Postgres default ifodasini SQLite ga. Tarjima bo'lmasa null (ilova/shim qiymat beradi). */
export function sqliteDefault(c: Column): string | null {
  const d = c.default;
  if (d == null || c.identity || /^nextval\(/.test(d)) return null;
  const k = kindOf(c);
  if (/gen_random_uuid\(\)|uuid_generate_v4\(\)/.test(d)) return UUID;
  if (/^(now\(\)|CURRENT_TIMESTAMP|timezone\('utc'::text, now\(\)\))$/i.test(d)) return NOW_SQL;
  if (/^CURRENT_DATE$/i.test(d) || /^\(?now\(\)\)?::date$/.test(d)) return `(date('now'))`;
  if (k === "bool") return d === "true" ? "1" : d === "false" ? "0" : null;
  if (/^'\{\}'::/.test(d)) return k === "json" && c.array ? `'[]'` : `'{}'`;
  if (/^'\[\]'::jsonb?$/.test(d)) return `'[]'`;
  if (/^ARRAY\[\]::/.test(d)) return `'[]'`;
  const lit = /^'((?:[^']|'')*)'(::[a-z_ ]+(\[\])?)*$/.exec(d);
  if (lit) {
    if (k === "json" && !c.array) return `'${lit[1]}'`; // '{"a":1}'::jsonb
    if (c.array) return null; // '{a,b}'::text[] — kam uchraydi, inventarda ko'rinadi
    return `'${lit[1]}'`;
  }
  if (/^\(?-?\d+(\.\d+)?\)?(::[a-z0-9 ]+)?$/.test(d)) return d.replace(/::.*$/, "").replace(/[()]/g, "");
  return null;
}

function colDdl(t: Table, c: Column): string {
  const k = kindOf(c);
  const single = t.pk.length === 1 && t.pk[0] === c.name;
  let s = `${q(c.name)} ${AFFINITY[k]}`;
  if (single && k === "int" && (c.identity || /^nextval\(/.test(c.default ?? ""))) return `${s} PRIMARY KEY AUTOINCREMENT`;
  if (single) s += " PRIMARY KEY";
  if (!c.nullable && !single) s += " NOT NULL";
  const def = sqliteDefault(c);
  if (def != null) s += ` DEFAULT ${def}`;
  if (c.enum && !c.array) s += ` CHECK (${q(c.name)} IN (${c.enum.map((v) => `'${v.replace(/'/g, "''")}'`).join(",")}))`;
  if (k === "bool") s += ` CHECK (${q(c.name)} IN (0,1))`;
  return s;
}

const ON_DELETE: Record<string, string> = { c: " ON DELETE CASCADE", n: " ON DELETE SET NULL", d: " ON DELETE SET DEFAULT", r: " ON DELETE RESTRICT", a: "" };

/** FK ga ko'ra tartiblangan jadvallar (ota-ona oldin) — import va DDL tartibi. */
export function tableOrder(s: Schema): string[] {
  const done: string[] = [];
  const seen = new Set<string>();
  const visit = (n: string, path: Set<string>) => {
    if (seen.has(n) || path.has(n)) return;
    path.add(n);
    for (const f of s.tables[n].fks) if (f.table !== n && s.tables[f.table]) visit(f.table, path);
    seen.add(n);
    done.push(n);
  };
  for (const n of Object.keys(s.tables).sort()) visit(n, new Set());
  return done;
}

/** Postgres indeksini SQLite ga (oddiy ustun indekslari; ifoda/GIN/partial-murakkab bo'lsa izoh). */
function indexDdl(t: Table, i: { name: string; def: string }): string {
  const m = /^CREATE (UNIQUE )?INDEX \S+ ON public\.\S+ USING (\w+) \((.+?)\)( WHERE (.+))?$/.exec(i.def);
  if (!m || m[2] !== "btree") return `-- KO'CHMAGAN indeks (${i.name}): ${i.def}`;
  const cols = m[3].split(",").map((x) => x.trim());
  if (cols.some((x) => !/^"?[a-z_0-9]+"?( (DESC|ASC))?$/.test(x))) return `-- KO'CHMAGAN indeks (ifoda): ${i.def}`;
  let where = "";
  if (m[5]) {
    // payments_receipt_unique (chek hash dublikati) kabi partial unique indekslar MUHIM — tarjima qilinadi
    const w = m[5].replace(/::[a-z_ ]+(\[\])?/g, "").replace(/\btrue\b/g, "1").replace(/\bfalse\b/g, "0")
      .replace(/= ANY \(ARRAY\[([^\]]+)\]\)/g, "IN ($1)");
    if (/ANY|ARRAY|now\(\)|~/.test(w)) return `-- KO'CHMAGAN indeks (shart): ${i.def}`;
    where = ` WHERE ${w}`;
  }
  return `CREATE ${m[1] ?? ""}INDEX IF NOT EXISTS ${q(i.name)} ON ${q(t.name)} (${cols.join(", ")})${where};`;
}

/** Postgres CHECK → SQLite. Regex (~) va jsonb tekshiruvlari D1 da yo'q — null (DDL da izoh bo'lib qoladi). */
export function sqliteCheck(def: string): string | null {
  const w = def.replace(/'(-?\d+)'::integer/g, "$1").replace(/::[a-z_ ]+(\[\])?/g, "")
    .replace(/= ANY \(ARRAY\[([^\]]+)\]\)/g, "IN ($1)").replace(/\bchar_length\(/g, "length(");
  return /~|jsonb|->|ANY|ARRAY/.test(w) ? null : w;
}

export function buildDdl(s: Schema): string {
  const out = [
    "-- A+ D1 sxemasi. AVTOMATIK: npx tsx scripts/d1/introspect.mts (supabase/migrations dan). Qo'lda tahrirlamang.",
    "-- Postgres CHECK, RLS, trigger va funksiyalar bu yerga ko'chmaydi: docs/D1-KOCHIRISH.md ga qarang.",
    "PRAGMA foreign_keys = ON;",
  ];
  for (const n of tableOrder(s)) {
    const t = s.tables[n];
    const parts = t.columns.map((c) => "  " + colDdl(t, c));
    if (t.pk.length > 1) parts.push(`  PRIMARY KEY (${t.pk.map(q).join(", ")})`);
    for (const u of t.uniques) parts.push(`  UNIQUE (${u.map(q).join(", ")})`);
    for (const f of t.fks) if (s.tables[f.table]) parts.push(`  FOREIGN KEY (${f.cols.map(q).join(", ")}) REFERENCES ${q(f.table)} (${f.fcols.map(q).join(", ")})${ON_DELETE[f.onDelete] ?? ""}`);
    const skipped: string[] = [];
    for (const c of t.checks) {
      const w = sqliteCheck(c);
      if (w) parts.push(`  ${w}`);
      else skipped.push(`-- KO'CHMAGAN CHECK (${n}): ${c.replace(/\n/g, " ")}`);
    }
    out.push(`\nCREATE TABLE IF NOT EXISTS ${q(n)} (\n${parts.join(",\n")}\n);`, ...skipped);
    for (const i of t.indexes) out.push(indexDdl(t, i));
  }
  return out.join("\n") + "\n";
}
