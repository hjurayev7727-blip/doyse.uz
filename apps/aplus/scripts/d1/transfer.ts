// Postgres qatorlari → D1 INSERT lar + har jadval uchun tekshiruv vektori (son va «checksum»).
// Checksum ikkala tomonda bir xil formula bilan hisoblanadi: matn ustunlari — belgilar soni yig'indisi,
// butun/bool — qiymatlar yig'indisi, real — 2 xonali yig'indi; qo'shimcha: qatorlar xeshi (tartibga bog'liq emas:
// har qator sha256 ining 8 bayti yig'indisi mod 2^64 — Postgres va SQLite saralash farqi (collation) ta'sir qilmaydi).
import { createHash } from "node:crypto";
import { encode } from "../../src/lib/d1/sql";
import type { Kind, Row, RtSchema } from "../../src/lib/d1/types";

export type TableStats = { rows: number; sums: Record<string, number>; sha256?: string; acc?: bigint };

const lit = (v: unknown): string => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "bigint") return v.toString();
  if (v instanceof Uint8Array) return `X'${Buffer.from(v).toString("hex")}'`;
  return `'${String(v).replace(/'/g, "''")}'`;
};

/** Postgres qiymati → D1 qiymati (ustun turi bo'yicha). postgres.js int8/numeric ni satr qaytaradi. */
export function toD1(kind: Kind, v: unknown): unknown {
  if (v === null || v === undefined) return null;
  if (kind === "real") return typeof v === "string" ? Number(v) : v;
  if (kind === "int" && typeof v === "bigint") return Number(v);
  if (kind === "int" && typeof v === "string" && !Number.isSafeInteger(Number(v))) throw new Error(`int8 ${v} JS sonidan katta`);
  if (kind === "blob") return v instanceof Uint8Array ? v : Buffer.from(String(v));
  return encode(kind, v);
}

const cp = (s: string) => [...s].length; // SQLite length() — kod nuqtalari

/** Bitta D1 qatorining hissasi (D1 dan o'qilganda ham, eksportda ham bir xil) */
function addRow(sums: Record<string, number>, cols: Record<string, Kind>, r: Row) {
  for (const [c, k] of Object.entries(cols)) {
    const v = r[c];
    if (v === null || v === undefined) continue;
    if (k === "int" || k === "bool") sums[c] = (sums[c] ?? 0) + Number(v);
    else if (k === "real") sums[c] = Math.round(((sums[c] ?? 0) + Number(v)) * 100) / 100;
    else if (k === "blob") sums[c] = (sums[c] ?? 0) + (v as Uint8Array).length;
    else sums[c] = (sums[c] ?? 0) + cp(String(v));
  }
}

const canon = (cols: Record<string, Kind>, r: Row) =>
  JSON.stringify(Object.keys(cols).map((c) => {
    const v = r[c];
    if (v === null || v === undefined) return null;
    if (cols[c] === "blob") return Buffer.from(v as Uint8Array).toString("hex");
    if (cols[c] === "int" || cols[c] === "bool" || cols[c] === "real") return Number(v);
    return String(v);
  }));

export function newStats(): TableStats { return { rows: 0, sums: {}, acc: BigInt(0) }; }

const MASK = (BigInt(1) << BigInt(64)) - BigInt(1);
function addHash(st: TableStats, line: string) {
  st.acc = ((st.acc ?? BigInt(0)) + createHash("sha256").update(line).digest().readBigUInt64BE(0)) & MASK;
}
/** acc → manifest dagi sha256 maydoni (JSON da bigint yo'q) */
export function finish(st: TableStats): TableStats {
  const { acc, ...rest } = st;
  return { ...rest, sha256: (acc ?? BigInt(0)).toString(16).padStart(16, "0") };
}

/** Eksport: Postgres qatorlari bo'lagi → INSERT lar; stats va hash yangilanadi */
/** defer — keyin tiklanadigan FK ustunlari (order.ts → deferredCols); ularning UPDATE lari fixups ga yoziladi */
export function exportChunk(schema: RtSchema, table: string, rows: Row[], st: TableStats, defer: string[] = [], fixups: string[] = []): string[] {
  const cols = schema[table].c;
  const names = Object.keys(cols);
  const out: string[] = [];
  let buf: string[] = [];
  let size = 0;
  const flush = () => {
    if (buf.length) out.push(`INSERT INTO "${table}" (${names.map((n) => `"${n}"`).join(", ")}) VALUES\n${buf.join(",\n")};`);
    buf = [];
    size = 0;
  };
  for (const r of rows) {
    const d1: Row = Object.fromEntries(names.map((c) => [c, toD1(cols[c], r[c])]));
    st.rows++;
    addRow(st.sums, cols, d1);
    addHash(st, canon(cols, d1));
    const tuple = `(${names.map((c) => (defer.includes(c) ? "NULL" : lit(d1[c]))).join(", ")})`;
    const back = defer.filter((c) => d1[c] != null);
    if (back.length) {
      const pk = schema[table].pk.length ? schema[table].pk : names;
      fixups.push(`UPDATE "${table}" SET ${back.map((c) => `"${c}" = ${lit(d1[c])}`).join(", ")} WHERE ${pk.map((k) => `"${k}" = ${lit(d1[k])}`).join(" AND ")};`);
    }
    // D1: bitta SQL bayonot 100 KB dan oshmasin
    if (size + tuple.length > 90_000) flush();
    buf.push(tuple);
    size += tuple.length;
  }
  flush();
  return out;
}

/** D1 tomonida (sqlite) shu jadval qatorlari bo'yicha stats — verify.mts va testlar ishlatadi */
export function statsOf(schema: RtSchema, table: string, rows: Row[], full: boolean): TableStats {
  const st = newStats();
  const cols = schema[table].c;
  for (const r of rows) {
    st.rows++;
    addRow(st.sums, cols, r);
    if (full) addHash(st, canon(cols, r));
  }
  if (full) return finish(st);
  delete st.acc;
  return st;
}

/** Barqaror tartib (hash uchun): birlamchi kalit bo'yicha */
export const orderBy = (schema: RtSchema, table: string) =>
  (schema[table].pk.length ? schema[table].pk : Object.keys(schema[table].c)).map((c) => `"${c}"`).join(", ");

/** SQL bilan D1 da stats (qatorlarni o'qimasdan; prod tekshiruvi uchun arzon) */
export function statsSql(schema: RtSchema, table: string): string {
  const cols = schema[table].c;
  const parts = Object.entries(cols).map(([c, k]) => {
    const e = k === "int" || k === "bool" ? `sum("${c}")` : k === "real" ? `round(sum("${c}"), 2)` : `sum(length("${c}"))`;
    return `${e} AS "${c}"`;
  });
  return `SELECT count(*) AS __rows, ${parts.join(", ")} FROM "${table}"`;
}

export function diffStats(a: TableStats, b: TableStats): string[] {
  const out: string[] = [];
  if (a.rows !== b.rows) out.push(`qatorlar ${a.rows} ≠ ${b.rows}`);
  for (const c of new Set([...Object.keys(a.sums), ...Object.keys(b.sums)])) {
    const x = a.sums[c] ?? 0, y = b.sums[c] ?? 0;
    if (Math.abs(x - y) > 0.011) out.push(`${c}: ${x} ≠ ${y}`);
  }
  const ha = a.sha256 ?? (a.acc != null ? finish(a).sha256 : undefined), hb = b.sha256 ?? (b.acc != null ? finish(b).sha256 : undefined);
  if (ha && hb && ha !== hb) out.push(`xesh ${ha} ≠ ${hb}`);
  return out;
}
