// supabase-js (PostgREST) ga mos D1 klient: mavjud 182 faylda `from(...).select().eq()...` va `.rpc()` o'zgarmaydi,
// DB=d1 bo'lganda createSupabaseAdmin() shu klientni qaytaradi (src/lib/supabase/server.ts).
// Faqat ilovada ishlatiladigan qism: select (embed, !inner, count), eq/neq/gt/gte/lt/lte/like/ilike/in/is/not/or/match/contains,
// order/limit/range/single/maybeSingle, insert/upsert/update/delete (+select). RLS yo'q — chaqiruvchi huquqni o'zi tekshiradi.
import { assertStmt, decode, encode, guardClear, pgError } from "./sql";
import { rlsCond } from "./rls";
import { SCHEMA } from "./schema.gen";
import type { Kind, Row, RtSchema, Sql } from "./types";

type PgErr = ReturnType<typeof pgError>;
type Res<T = unknown> = { data: T | null; error: PgErr | null; count: number | null; status: number; statusText: string };
/** ctx.uid — Postgres auth.uid() o'rnida: chaqiruvchi foydalanuvchi (admin klientda null) */
export type RpcFn = (sql: Sql, args: Record<string, unknown>, ctx: { uid: string | null }) => Promise<unknown>;

const qi = (s: string) => `"${s.replace(/"/g, '""')}"`;
const err = (message: string, code = "XX000"): PgErr => ({ message, code, details: null, hint: null });

// ---------- select satrini tahlil qilish ----------
type Sel = { kind: "col"; name: string; as: string } | { kind: "star" } | { kind: "count"; as: string }
  | { kind: "embed"; rel: string; hint?: string; inner: boolean; as: string; children: Sel[] };

function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

export function parseSelect(s: string): Sel[] {
  return splitTop(s.replace(/\s+/g, " ")).map((item): Sel => {
    let alias: string | undefined;
    const am = /^([A-Za-z_][\w]*):(?!:)(.+)$/.exec(item);
    if (am) { alias = am[1]; item = am[2].trim(); }
    const em = /^([A-Za-z_][\w!]*)\s*\((.*)\)$/.exec(item);
    if (em) {
      const [rel, ...mods] = em[1].split("!");
      const inner = mods.includes("inner");
      const hint = mods.find((m) => m !== "inner" && m !== "left");
      return { kind: "embed", rel, hint, inner, as: alias ?? rel, children: em[2].trim() ? parseSelect(em[2]) : [{ kind: "star" }] };
    }
    if (item === "*") return { kind: "star" };
    const name = item.replace(/::\w+$/, "");
    if (name === "count") return { kind: "count", as: alias ?? "count" };
    return { kind: "col", name, as: alias ?? name };
  });
}

// ---------- filtrlar ----------
type Filter = { col: string; op: string; val: unknown; not?: boolean } | { or: Filter[][]; and?: false } | { and: Filter[] };

/** PostgREST mantiqiy satri: "a.eq.1,and(b.lt.2,c.is.null)" */
function parseLogic(s: string): Filter[] {
  return splitTop(s).map((part): Filter => {
    const g = /^(and|or)\((.*)\)$/.exec(part);
    if (g) return g[1] === "and" ? { and: parseLogic(g[2]) } : { or: parseLogic(g[2]).map((f) => [f]) };
    const m = /^([\w.]+)\.(not\.)?(\w+)\.(.*)$/.exec(part);
    if (!m) throw new Error(`or() tushunarsiz: ${part}`);
    return { col: m[1], op: m[3], val: m[4], not: !!m[2] };
  });
}
const pgList = (v: string) => v.replace(/^\(|\)$/g, "").split(",").map((x) => x.trim().replace(/^"(.*)"$/, "$1")).filter((x) => x !== "");

// ---------- so'rov ----------
type Order = { col: string; asc: boolean; nullsFirst: boolean; table?: string };
type Opts = { count?: string; head?: boolean };

class Query<T = unknown> implements PromiseLike<Res<T>> {
  private filters: Filter[] = [];
  private orders: Order[] = [];
  private lim?: number;
  private off?: number;
  private embedLimits: Record<string, number> = {};
  private sel?: string;
  private selOpts: Opts = {};
  private mode: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private values: Row[] = [];
  private upOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {};
  private card: "many" | "single" | "maybe" = "many";
  private throwing = false;
  /** rls: foydalanuvchi klienti (Postgres RLS nusxasi, src/lib/d1/rls.ts); null — admin klient */
  constructor(private sql: Sql, private schema: RtSchema, private table: string, private rls: { uid: string | null } | null = null) {}

  /** RLS sharti (admin klientda yo'q). Parametrlar p ga SQL tartibida qo'shiladi. */
  private pol(table: string, cmd: "SELECT" | "INSERT" | "UPDATE" | "DELETE", kind: "using" | "check", alias: string, p: unknown[]): string[] {
    if (!this.rls) return [];
    const c = rlsCond(table, cmd, kind, alias, this.rls.uid);
    p.push(...c.params);
    return [c.sql];
  }

  select(cols = "*", opts: Opts = {}) {
    this.sel = cols;
    if (this.mode === "select") this.selOpts = opts;
    return this;
  }
  insert(v: Row | Row[], o: { count?: string } = {}) { this.mode = "insert"; this.values = [v].flat(); this.selOpts = o; return this; }
  upsert(v: Row | Row[], o: { onConflict?: string; ignoreDuplicates?: boolean } = {}) { this.mode = "upsert"; this.values = [v].flat(); this.upOpts = o; return this; }
  update(v: Row, o: { count?: string } = {}) { this.mode = "update"; this.values = [v]; this.selOpts = o; return this; }
  delete(o: { count?: string } = {}) { this.mode = "delete"; this.selOpts = o; return this; }

  private f(col: string, op: string, val: unknown, not = false) { this.filters.push({ col, op, val, not }); return this; }
  eq(c: string, v: unknown) { return this.f(c, "eq", v); }
  neq(c: string, v: unknown) { return this.f(c, "neq", v); }
  gt(c: string, v: unknown) { return this.f(c, "gt", v); }
  gte(c: string, v: unknown) { return this.f(c, "gte", v); }
  lt(c: string, v: unknown) { return this.f(c, "lt", v); }
  lte(c: string, v: unknown) { return this.f(c, "lte", v); }
  like(c: string, v: string) { return this.f(c, "like", v); }
  ilike(c: string, v: string) { return this.f(c, "ilike", v); }
  in(c: string, v: readonly unknown[]) { return this.f(c, "in", [...v]); }
  is(c: string, v: null | boolean) { return this.f(c, "is", v); }
  contains(c: string, v: unknown) { return this.f(c, "cs", v); }
  not(c: string, op: string, v: unknown) { return this.f(c, op, op === "in" && typeof v === "string" ? pgList(v) : v, true); }
  filter(c: string, op: string, v: unknown) {
    const neg = op.startsWith("not.");
    const o = neg ? op.slice(4) : op;
    return this.f(c, o, o === "in" && typeof v === "string" ? pgList(v) : v, neg);
  }
  match(o: Row) { for (const [k, v] of Object.entries(o)) this.eq(k, v); return this; }
  or(s: string, o: { foreignTable?: string; referencedTable?: string } = {}) {
    if (o.foreignTable || o.referencedTable) throw new Error("D1: or(foreignTable) qo'llab-quvvatlanmaydi");
    this.filters.push({ or: parseLogic(s).map((x) => [x]) });
    return this;
  }
  order(col: string, o: { ascending?: boolean; nullsFirst?: boolean; foreignTable?: string; referencedTable?: string } = {}) {
    const asc = o.ascending ?? true;
    this.orders.push({ col, asc, nullsFirst: o.nullsFirst ?? !asc, table: o.foreignTable ?? o.referencedTable });
    return this;
  }
  limit(n: number, o: { foreignTable?: string; referencedTable?: string } = {}) {
    const t = o.foreignTable ?? o.referencedTable;
    if (t) this.embedLimits[t] = n; else this.lim = n;
    return this;
  }
  range(a: number, b: number) { this.off = a; this.lim = b - a + 1; return this; }
  single() { this.card = "single"; return this as unknown as Query<T>; }
  maybeSingle() { this.card = "maybe"; return this as unknown as Query<T>; }
  returns<U>() { return this as unknown as Query<U>; }
  throwOnError() { this.throwing = true; return this; }
  abortSignal() { return this; }

  then<A = Res<T>, B = never>(ok?: ((r: Res<T>) => A | PromiseLike<A>) | null, no?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.exec().then((r) => {
      if (this.throwing && r.error) throw Object.assign(new Error(r.error.message), r.error);
      return r;
    }).then(ok, no);
  }

  // ---------- SQL qurish ----------
  private tbl(name = this.table) {
    const t = this.schema[name];
    if (!t) throw Object.assign(new Error(`relation "public.${name}" does not exist`), { pg: "42P01" });
    return t;
  }

  private kindOf(table: string, col: string): Kind | undefined { return this.schema[table]?.c[col]; }

  /** PostgREST qiymatini (satr bo'lishi mumkin: or() ichida) ustun turiga ko'ra D1 qiymatiga */
  private val(table: string, col: string, v: unknown): unknown {
    const k = this.kindOf(table, col);
    if (k === "json" && typeof v === "string" && /^\{.*\}$/.test(v)) return JSON.stringify(pgList(v.slice(1, -1) === "" ? "" : `(${v.slice(1, -1)})`));
    if (k === "bool" && typeof v === "string") return v === "true" ? 1 : 0;
    return encode(k, v);
  }

  private cond(table: string, alias: string, f: Filter, p: unknown[]): string {
    if ("and" in f && f.and) return `(${f.and.map((x) => this.cond(table, alias, x, p)).join(" AND ")})`;
    if ("or" in f) return `(${f.or.map((grp) => grp.map((x) => this.cond(table, alias, x, p)).join(" AND ")).join(" OR ")})`;
    const c = `${alias}.${qi(f.col)}`;
    let s: string;
    switch (f.op) {
      case "eq": s = `${c} = ?`; p.push(this.val(table, f.col, f.val)); break;
      case "neq": s = `${c} <> ?`; p.push(this.val(table, f.col, f.val)); break;
      case "gt": s = `${c} > ?`; p.push(this.val(table, f.col, f.val)); break;
      case "gte": s = `${c} >= ?`; p.push(this.val(table, f.col, f.val)); break;
      case "lt": s = `${c} < ?`; p.push(this.val(table, f.col, f.val)); break;
      case "lte": s = `${c} <= ?`; p.push(this.val(table, f.col, f.val)); break;
      // Postgres LIKE katta-kichik harfni farqlaydi — SQLite'da GLOB; ILIKE → LIKE (ASCII da farqlamaydi)
      case "like": s = `${c} GLOB ?`; p.push(String(f.val).replace(/\*/g, "%").replace(/%/g, "*").replace(/_/g, "?")); break;
      case "ilike": s = `${c} LIKE ? ESCAPE '\\'`; p.push(String(f.val).replace(/\*/g, "%")); break;
      case "in": {
        const list = (Array.isArray(f.val) ? f.val : pgList(String(f.val))).map((v) => this.val(table, f.col, v));
        s = list.length ? `${c} IN (${list.map(() => "?").join(",")})` : "0";
        p.push(...list);
        break;
      }
      case "is": s = f.val === null || f.val === "null" ? `${c} IS NULL` : `${c} IS ${f.val === true || f.val === "true" ? 1 : 0}`; break;
      case "cs": {
        const arr = typeof f.val === "string" ? pgList(f.val.replace(/^\{|\}$/g, "")) : f.val;
        s = `NOT EXISTS (SELECT value FROM json_each(?) EXCEPT SELECT value FROM json_each(${c}))`;
        p.push(JSON.stringify(arr));
        break;
      }
      default: throw new Error(`D1: filtr operatori qo'llab-quvvatlanmaydi: ${f.op}`);
    }
    return f.not ? `NOT (${s})` : s;
  }

  /** parent → rel embed uchun FK: [m2o?, parentCols, childCols] */
  private rel(parent: string, e: Extract<Sel, { kind: "embed" }>): { many: boolean; pc: string[]; cc: string[] } {
    const P = this.tbl(parent), R = this.tbl(e.rel);
    const fit = (f: RtTable["fk"][number]) => !e.hint || f[0] === e.hint || (f[1].length === 1 && f[1][0] === e.hint);
    const out = P.fk.find((f) => f[2] === e.rel && fit(f));
    if (out) return { many: false, pc: out[1], cc: out[3] };
    const inc = R.fk.find((f) => f[2] === parent && fit(f));
    if (inc) return { many: true, pc: inc[3], cc: inc[1] };
    throw new Error(`D1: ${parent} → ${e.rel} bog'lanishi topilmadi${e.hint ? ` (${e.hint})` : ""}`);
  }

  /** embed ichidagi ustunlar → json_object argumentlari */
  private jsonCols(table: string, alias: string, sel: Sel[], p: unknown[], path: string, depth: number): string {
    const t = this.tbl(table);
    const parts: string[] = [];
    for (const s of sel) {
      if (s.kind === "star") for (const c of Object.keys(t.c)) parts.push(`'${c}', ${jsonVal(t.c[c], `${alias}.${qi(c)}`)}`);
      else if (s.kind === "col") parts.push(`'${s.as}', ${jsonVal(t.c[s.name], `${alias}.${qi(s.name)}`)}`);
      else if (s.kind === "embed") parts.push(`'${s.as}', json(${this.embedSql(table, alias, s, p, `${path}${s.as}.`, depth + 1)})`);
    }
    return parts.join(", ");
  }

  private embedFilters(path: string) {
    return this.filters.filter((f): f is { col: string; op: string; val: unknown; not?: boolean } =>
      "col" in f && f.col.startsWith(path) && !f.col.slice(path.length).includes("."));
  }

  private embedSql(parent: string, pa: string, e: Extract<Sel, { kind: "embed" }>, p: unknown[], path: string, depth: number): string {
    const r = this.rel(parent, e);
    const ca = `e${depth}_${e.as}`;
    const on = r.pc.map((c, i) => `${ca}.${qi(r.cc[i])} = ${pa}.${qi(c)}`);
    const where = [...on, ...this.embedFilters(path).map((f) => this.cond(e.rel, ca, { ...f, col: f.col.slice(path.length) }, p)),
      ...this.pol(e.rel, "SELECT", "using", ca, p)].join(" AND ");
    if (e.children.length === 1 && e.children[0].kind === "count")
      return `(SELECT json_array(json_object('count', count(*))) FROM ${qi(e.rel)} ${ca} WHERE ${where})`;
    const obj = `json_object(${this.jsonCols(e.rel, ca, e.children, p, path, depth)})`;
    if (!r.many) return `(SELECT ${obj} FROM ${qi(e.rel)} ${ca} WHERE ${where} LIMIT 1)`;
    const ord = this.orders.filter((o) => o.table === e.rel || o.table === e.as).map((o) => orderSql(ca, o)).join(", ");
    const lim = this.embedLimits[e.rel] ?? this.embedLimits[e.as];
    return `(SELECT coalesce(json_group_array(json(x)), '[]') FROM (SELECT ${obj} x FROM ${qi(e.rel)} ${ca} WHERE ${where}${ord ? ` ORDER BY ${ord}` : ""}${lim != null ? ` LIMIT ${Number(lim)}` : ""}))`;
  }

  /** !inner embed va embed ustunidagi filtrlar uchun ota jadval shartlari */
  private innerSql(parent: string, pa: string, sel: Sel[], p: unknown[], path: string, depth: number): string[] {
    const out: string[] = [];
    for (const e of sel) {
      if (e.kind !== "embed" || !e.inner) continue;
      const r = this.rel(parent, e);
      const ca = `i${depth}_${e.as}`;
      const sub = `${path}${e.as}.`;
      const rest = [
        ...this.embedFilters(sub).map((f) => this.cond(e.rel, ca, { ...f, col: f.col.slice(sub.length) }, p)),
        ...this.innerSql(e.rel, ca, e.children, p, sub, depth + 1),
        ...this.pol(e.rel, "SELECT", "using", ca, p),
      ];
      // 29.11: bitta ustunli bog'lanish IN bilan — EXISTS ota jadvalni to'liq skanerlardi (attempt_answers: 170 ming qator → 1)
      if (r.pc.length === 1)
        out.push(`${pa}.${qi(r.pc[0])} IN (SELECT ${ca}.${qi(r.cc[0])} FROM ${qi(e.rel)} ${ca}${rest.length ? ` WHERE ${rest.join(" AND ")}` : ""})`);
      else
        out.push(`EXISTS (SELECT 1 FROM ${qi(e.rel)} ${ca} WHERE ${[...r.pc.map((c, i) => `${ca}.${qi(r.cc[i])} = ${pa}.${qi(c)}`), ...rest].join(" AND ")})`);
    }
    return out;
  }

  private whereSql(p: unknown[], sel: Sel[] = []): string {
    const own = this.filters.filter((f) => !("col" in f) || !f.col.includes("."));
    const conds = [...own.map((f) => this.cond(this.table, "t", f, p)), ...this.innerSql(this.table, "t", sel, p, "", 0)];
    const cmd = this.mode === "update" ? "UPDATE" : this.mode === "delete" ? "DELETE" : "SELECT";
    conds.push(...this.pol(this.table, cmd, "using", "t", p));
    return conds.length ? ` WHERE ${conds.join(" AND ")}` : "";
  }

  private async exec(): Promise<Res<T>> {
    try {
      this.tbl();
      if (this.mode === "select") return await this.runSelect();
      return await this.runWrite();
    } catch (e) {
      const pg = (e as { pg?: string }).pg;
      return { data: null, error: pg ? err((e as Error).message, pg) : pgError(e), count: null, status: 400, statusText: "Bad Request" };
    }
  }

  private async runSelect(where?: { sql: string; params: unknown[] }): Promise<Res<T>> {
    const sel = parseSelect(this.sel ?? "*");
    const t = this.tbl();
    const p: unknown[] = [];
    const cols: string[] = [];
    const decoders: [string, (v: unknown) => unknown][] = [];
    for (const s of sel) {
      if (s.kind === "star") for (const c of Object.keys(t.c)) { cols.push(`t.${qi(c)}`); decoders.push([c, (v) => decode(t.c[c], v)]); }
      else if (s.kind === "col") {
        if (!(s.name in t.c)) throw Object.assign(new Error(`column ${this.table}.${s.name} does not exist`), { pg: "42703" });
        cols.push(`t.${qi(s.name)} AS ${qi(s.as)}`);
        decoders.push([s.as, (v) => decode(t.c[s.name], v)]);
      } else if (s.kind === "embed") {
        cols.push(`${this.embedSql(this.table, "t", s, p, `${s.as}.`, 0)} AS ${qi(s.as)}`);
        decoders.push([s.as, (v) => (v == null ? null : JSON.parse(v as string))]);
      }
    }
    // embed nomi bilan filtr: "groups.tg_chat_id" — embed alias (yoki jadval nomi) bo'yicha yo'l
    for (const f of this.filters) if ("col" in f && f.col.includes(".")) {
      const head = f.col.split(".")[0];
      const e = sel.find((s): s is Extract<Sel, { kind: "embed" }> => s.kind === "embed" && (s.as === head || s.rel === head));
      if (e && head !== e.as) f.col = `${e.as}.${f.col.slice(head.length + 1)}`;
    }
    const wp: unknown[] = [];
    let w: string;
    if (where) {
      wp.push(...where.params);
      const rp = this.pol(this.table, "SELECT", "using", "t", wp);
      w = ` WHERE (${where.sql})${rp.length ? ` AND ${rp[0]}` : ""}`;
    } else w = this.whereSql(wp, sel);
    let count: number | null = null;
    if (this.selOpts.count) {
      // 29.11: filtrsiz «estimated» — max(rowid) 1 qator o'qiydi (count(*) butun jadvalni: attempt_answers 85 ming)
      const est = this.selOpts.count === "estimated" && !w;
      const r = await this.sql.all(`SELECT ${est ? "coalesce(max(rowid), 0)" : "count(*)"} AS n FROM ${qi(this.table)} t${w}`, wp);
      count = Number(r[0]?.n ?? 0);
      if (this.selOpts.head) return { data: null, error: null, count, status: 200, statusText: "OK" };
    }
    const ord = this.orders.filter((o) => !o.table).map((o) => orderSql("t", o)).join(", ");
    let q = `SELECT ${cols.join(", ") || "1"} FROM ${qi(this.table)} t${w}${ord ? ` ORDER BY ${ord}` : ""}`;
    const lim = this.card === "many" ? this.lim : this.card === "single" ? 2 : Math.min(this.lim ?? 2, 2);
    if (lim != null) q += ` LIMIT ${Number(lim)}`;
    if (this.off) q += `${lim == null ? " LIMIT -1" : ""} OFFSET ${Number(this.off)}`;
    const rows = (await this.sql.all(q, [...p, ...wp])).map((r) => Object.fromEntries(decoders.map(([k, d]) => [k, d(r[k])])));
    return this.shape(rows, count);
  }

  private shape(rows: Row[], count: number | null): Res<T> {
    if (this.card === "many") return { data: rows as T, error: null, count, status: 200, statusText: "OK" };
    if (rows.length > 1 || (this.card === "single" && rows.length === 0))
      return { data: null, error: err(`JSON object requested, multiple (or no) rows returned`, "PGRST116"), count, status: 406, statusText: "Not Acceptable" };
    return { data: (rows[0] ?? null) as T, error: null, count, status: 200, statusText: "OK" };
  }

  private enc(row: Row): [string[], unknown[]] {
    const t = this.tbl();
    const keys = Object.keys(row).filter((k) => row[k] !== undefined);
    for (const k of keys) if (!(k in t.c)) throw Object.assign(new Error(`column ${this.table}.${k} does not exist`), { pg: "42703" });
    return [keys, keys.map((k) => encode(t.c[k], row[k]))];
  }

  private async runWrite(): Promise<Res<T>> {
    const t = this.tbl();
    const stmts: { sql: string; params: unknown[] }[] = [];
    if (this.mode === "insert" || this.mode === "upsert") {
      for (const row of this.values) {
        const [keys, vals] = this.enc(row);
        if (this.rls) await this.checkValues(keys, vals);
        let s = keys.length
          ? `INSERT INTO ${qi(this.table)} (${keys.map(qi).join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`
          : `INSERT INTO ${qi(this.table)} DEFAULT VALUES`;
        if (this.mode === "upsert") {
          const target = this.upOpts.onConflict ? this.upOpts.onConflict.split(",").map((x) => x.trim()) : t.pk;
          const set = keys.filter((k) => !target.includes(k));
          const up: unknown[] = [];
          const upW = this.pol(this.table, "UPDATE", "using", qi(this.table), up);
          s += ` ON CONFLICT (${target.map(qi).join(", ")}) DO ${this.upOpts.ignoreDuplicates || !set.length ? "NOTHING" : `UPDATE SET ${set.map((k) => `${qi(k)} = excluded.${qi(k)}`).join(", ")}${upW.length ? ` WHERE ${upW[0]}` : ""}`}`;
          vals.push(...up);
        }
        stmts.push({ sql: `${s} RETURNING *`, params: vals });
      }
    } else {
      const wp: unknown[] = [];
      const w = this.whereSql(wp);
      if (!w) return { data: null, error: err(`${this.mode.toUpperCase()} requires a WHERE clause`, "21000"), count: null, status: 400, statusText: "Bad Request" };
      if (this.mode === "update") {
        const [keys, vals] = this.enc(this.values[0]);
        if (!keys.length) return { data: null, error: err("update: bo'sh qiymat"), count: null, status: 400, statusText: "Bad Request" };
        if (this.rls) {
          // USING: yangilanadigan qatorlar; WITH CHECK: yangilangandan keyingi qatorlar — bitta batch, buzilsa hammasi bekor
          const ids = (await this.sql.all(`SELECT t.rowid AS r FROM ${qi(this.table)} AS t${w}`, wp)).map((r) => Number(r.r));
          if (!ids.length) return this.sel === undefined ? { data: null, error: null, count: 0, status: 204, statusText: "No Content" } : this.shape([], 0);
          const inIds = `t.rowid IN (${ids.join(",")})`;
          const cp: unknown[] = [];
          const chk = this.pol(this.table, "UPDATE", "check", "t", cp)[0];
          const res = await this.sql.batch([
            { sql: `UPDATE ${qi(this.table)} AS t SET ${keys.map((k) => `${qi(k)} = ?`).join(", ")} WHERE ${inIds} RETURNING *`, params: vals },
            assertStmt(`NOT EXISTS (SELECT 1 FROM ${qi(this.table)} AS t WHERE ${inIds} AND NOT ${chk})`, cp),
            guardClear,
          ]).catch((e) => { throw /d1_guard/.test(String(e)) ? Object.assign(new Error(`new row violates row-level security policy for table "${this.table}"`), { pg: "42501" }) : e; });
          return this.afterWrite(res[0]);
        }
        stmts.push({ sql: `UPDATE ${qi(this.table)} AS t SET ${keys.map((k) => `${qi(k)} = ?`).join(", ")}${w} RETURNING *`, params: [...vals, ...wp] });
      } else stmts.push({ sql: `DELETE FROM ${qi(this.table)} AS t${w} RETURNING *`, params: wp });
    }
    const res = stmts.length === 1 ? [await this.sql.all(stmts[0].sql, stmts[0].params)] : await this.sql.batch(stmts);
    return this.afterWrite(res.flat());
  }

  /** INSERT ning WITH CHECK i: berilgan qiymatlar (qolgan ustunlar NULL) bilan shart; bajarilmasa — 42501 */
  private async checkValues(keys: string[], vals: unknown[]) {
    const cols = Object.keys(this.tbl().c);
    const p: unknown[] = [];
    const row = cols.map((c) => { const i = keys.indexOf(c); if (i < 0) return `NULL AS ${qi(c)}`; p.push(vals[i]); return `? AS ${qi(c)}`; }).join(", ");
    const chk = this.pol(this.table, "INSERT", "check", "t", p)[0];
    const ok = await this.sql.all(`SELECT 1 FROM (SELECT ${row}) AS t WHERE ${chk}`, p);
    if (!ok.length) throw Object.assign(new Error(`new row violates row-level security policy for table "${this.table}"`), { pg: "42501" });
  }

  private async afterWrite(raw: Row[]): Promise<Res<T>> {
    const t = this.tbl();
    const count = this.selOpts.count ? raw.length : null;
    if (this.sel === undefined) return { data: null, error: null, count, status: 201, statusText: "Created" };
    // Qaytariladigan qatorlar: kalit (pk) bo'yicha qayta o'qiladi — select() dagi embed va tur kodlash bir joyda
    if (this.mode === "delete" || !t.pk.length) {
      const rows = raw.map((r) => Object.fromEntries(Object.keys(r).map((k) => [k, decode(t.c[k], r[k])])));
      return this.shape(rows, count);
    }
    if (!raw.length) return this.shape([], count);
    const keyCond = raw.map(() => `(${t.pk.map((k) => `t.${qi(k)} = ?`).join(" AND ")})`).join(" OR ");
    const keyParams = raw.flatMap((r) => t.pk.map((k) => r[k]));
    this.filters = [];
    this.mode = "select";
    return this.runSelect({ sql: keyCond, params: keyParams });
  }
}

type RtTable = RtSchema[string];

function jsonVal(k: Kind | undefined, expr: string): string {
  if (k === "bool") return `CASE WHEN ${expr} IS NULL THEN NULL WHEN ${expr} THEN json('true') ELSE json('false') END`;
  if (k === "json") return `json(${expr})`;
  return expr;
}

const orderSql = (a: string, o: Order) => `${a}.${qi(o.col)} ${o.asc ? "ASC" : "DESC"} NULLS ${o.nullsFirst ? "FIRST" : "LAST"}`;

// ---------- klient ----------
class RpcCall<T = unknown> implements PromiseLike<Res<T>> {
  private card: "many" | "single" | "maybe" = "many";
  private throwing = false;
  constructor(private run: () => Promise<unknown>, private name: string) {}
  single() { this.card = "single"; return this; }
  maybeSingle() { this.card = "maybe"; return this; }
  select() { return this; }
  returns<U>() { return this as unknown as RpcCall<U>; }
  throwOnError() { this.throwing = true; return this; }
  abortSignal() { return this; }
  then<A = Res<T>, B = never>(ok?: ((r: Res<T>) => A | PromiseLike<A>) | null, no?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(
      (d): Res<T> => {
        const data = this.card !== "many" && Array.isArray(d) ? (d[0] ?? null) : d;
        return { data: data as T, error: null, count: null, status: 200, statusText: "OK" };
      },
      (e): Res<T> => {
        const r = { data: null, error: pgError(e), count: null, status: 400, statusText: "Bad Request" };
        if (this.throwing) throw Object.assign(new Error(`${this.name}: ${r.error.message}`), r.error);
        return r;
      },
    ).then(ok, no);
  }
}

const notYet = (what: string) => async () => ({ data: null, error: err(`D1: ${what} hali ko'chirilmagan (docs/D1-KOCHIRISH.md)`) });

/**
 * opts.rls — foydalanuvchi klienti (RLS siyosatlari ctx.uid bilan). opts.auth — supabase.auth o'rnini bosuvchi obyekt (src/lib/d1/auth.ts).
 */
const AUTH_STUB = { getClaims: notYet("auth"), admin: { getUserById: notYet("auth"), createUser: notYet("auth"), generateLink: notYet("auth") } };
export function createD1Client<A extends object = typeof AUTH_STUB>(sql: Sql, rpcs: Record<string, RpcFn>, schema: RtSchema = SCHEMA, ctx: { uid: string | null } = { uid: null },
  opts: { rls?: boolean; auth?: A; storage?: object } = {}) {
  return {
    from: <T = unknown>(table: string) => new Query<T>(sql, schema, table, opts.rls ? { uid: ctx.uid } : null),
    rpc: <T = unknown>(name: string, args: Record<string, unknown> = {}) => {
      const fn = rpcs[name];
      return new RpcCall<T>(() => (fn ? fn(sql, args, ctx) : Promise.reject(new Error(`D1: RPC ${name} hali ko'chirilmagan`))), name);
    },
    // Fayllar R2 ga alohida ko'chadi (docs/D1-KOCHIRISH.md, «Storage»); auth — Telegram ID ga
    storage: opts.storage ?? { from: () => ({ upload: notYet("storage"), remove: notYet("storage"), download: notYet("storage"), createSignedUrl: notYet("storage"), getPublicUrl: () => ({ data: { publicUrl: "" } }) }) },
    auth: (opts.auth ?? AUTH_STUB) as A,
    sql,
  };
}
export type D1Client = ReturnType<typeof createD1Client>;
