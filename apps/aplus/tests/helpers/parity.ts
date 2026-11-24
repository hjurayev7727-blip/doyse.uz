// Postgres (asl plpgsql, PGlite) ↔ D1 (TS nusxa, node:sqlite) solishtirish uchun umumiy asbob.
// Ishlatish:
//   const P = await parity();                    // PGlite (migratsiya+seed+bundle), holatni shu yerda quring: P.pg.query(...)
//   await P.copy();                              // eksport skripti bilan D1 ga ko'chirish (+ triggerlar)
//   const r = await P.rpc("fn", { p_a: 1 }, U);  // ikkala tomonda; U — auth.uid() (yoki null)
//   expect(norm(r.d1)).toEqual(norm(r.pg));
//   const s = await P.snap(`select ... where x = ?`, [v]); expect(s.d1).toEqual(s.pg);
import type { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { deferredCols, tableOrderRt } from "../../scripts/d1/order";
import { diffStats, exportChunk, newStats, orderBy, statsOf } from "../../scripts/d1/transfer";
import type { RpcFn } from "../../src/lib/d1/client";
import { RPCS } from "../../src/lib/d1/rpc";
import { SCHEMA } from "../../src/lib/d1/schema.gen";
import type { Row, Sql } from "../../src/lib/d1/types";
import { asUser, createTestDb } from "./db";
import { createD1TestDb, sqliteSql } from "./sqlite";

/** Vaqt, tasodifiy kod va avtomatik id larni solishtirishdan chiqaradi */
export const norm = (x: unknown): unknown => JSON.parse(JSON.stringify(x ?? null), (k, v) =>
  /_time$|^time$/.test(k) && typeof v === "number" ? "T"
    : k === "code" && typeof v === "string" && /^A[A-Z0-9]{9}$/.test(v) ? "CODE"
      : /(^|_)id$/.test(k) && typeof v === "number" ? "ID"
        : typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v) ? new Date(v).toISOString().slice(0, 15)
          : v);

export async function parity(o: { bundle?: boolean; rpcs?: Record<string, RpcFn> } = {}) {
  const pg: PGlite = await createTestDb({ bundle: o.bundle ?? true });
  const rpcs = { ...RPCS, ...(o.rpcs ?? {}) };
  let lite!: DatabaseSync;
  let d1!: Sql;

  /** pg dagi butun holatni D1 ga ko'chiradi (export → import → triggerlar). Har jadval checksum'i mos bo'lishi shart. */
  async function copy() {
    lite = createD1TestDb(":memory:", { triggers: false });
    d1 = sqliteSql(lite);
    const bad: string[] = [];
    const defer = deferredCols(SCHEMA);
    const fixups: string[] = [];
    const stats = new Map<string, ReturnType<typeof newStats>>();
    const order = tableOrderRt(SCHEMA);
    for (const t of order) {
      const rows = (await pg.query<Row>(`select * from public."${t}" order by ${orderBy(SCHEMA, t)}`)).rows;
      const st = newStats();
      for (const s of exportChunk(SCHEMA, t, rows, st, defer[t], fixups)) lite.exec(s);
      stats.set(t, st);
    }
    for (const f of fixups) lite.exec(f);
    for (const t of order) {
      const d = diffStats(stats.get(t)!, statsOf(SCHEMA, t, lite.prepare(`select * from "${t}"`).all() as Row[], true));
      if (d.length) bad.push(`${t}: ${d.join("; ")}`);
    }
    // auth.users → auth_users (eksport skriptidagi kabi: id, email, app_metadata)
    for (const u of (await pg.query<Row>(`select id::text id, email, coalesce(raw_app_meta_data, '{}'::jsonb)::text app_meta from auth.users`)).rows)
      lite.prepare(`INSERT INTO auth_users (id, email, app_meta) VALUES (?, ?, ?)`).run(u.id as string, (u.email as string | null) ?? null, u.app_meta as string);
    lite.exec(readFileSync(join(__dirname, "..", "..", "d1", "0002_triggers.sql"), "utf8"));
    if (bad.length) throw new Error(`eksport/import farqi: ${bad.join(" | ")}`);
  }

  /** Postgres: select public.fn(p_a => $1, ...) — nomli argumentlar; uid berilsa auth.uid() = uid */
  async function pgCall(fn: string, args: Record<string, unknown>, uid: string | null) {
    const keys = Object.keys(args);
    const ph = keys.map((k, i) => {
      const v = args[k];
      return `${k} => $${i + 1}${v !== null && typeof v === "object" && !Array.isArray(v) ? "::jsonb" : ""}`;
    }).join(", ");
    const vals = keys.map((k) => { const v = args[k]; return v !== null && typeof v === "object" && !Array.isArray(v) ? JSON.stringify(v) : v; });
    const run = async () => {
      try {
        // setof/table funksiyalar: select * from fn(...) — bitta qiymat bo'lsa ham massiv qaytaradi (PostgREST kabi)
        const r = await pg.query<Row>(`select * from public.${fn}(${ph}) as r`, vals);
        const scalar = r.fields.length === 1 && r.fields[0].name === "r";
        const data = scalar ? (r.rows.length === 1 ? r.rows[0].r : r.rows.map((x) => x.r)) : r.rows;
        return { data, error: null as string | null };
      } catch (e) {
        return { data: null, error: (e as Error).message };
      }
    };
    if (uid) return asUser(pg, uid, run);
    // asUser sessiya darajasida yozadi — anon chaqiruvdan oldin tozalanadi (aks holda oldingi uid qoladi)
    await pg.query(`select set_config('request.jwt.claim.sub', '', false)`);
    return run();
  }

  async function d1Call(fn: string, args: Record<string, unknown>, uid: string | null) {
    const f = rpcs[fn];
    if (!f) throw new Error(`D1: ${fn} ro'yxatda yo'q`);
    try {
      return { data: (await f(d1, args, { uid })) ?? null, error: null as string | null };
    } catch (e) {
      return { data: null, error: (e as Error).message };
    }
  }

  return {
    pg,
    get d1() { return d1; },
    get lite() { return lite; },
    copy,
    /** Ikkala tomonda bir xil chaqiruv. Xato bo'lsa .error da matn (solishtirishda faqat «xato bor/yo'q» tekshiring) */
    async rpc(fn: string, args: Record<string, unknown> = {}, uid: string | null = null) {
      return { pg: await pgCall(fn, args, uid), d1: await d1Call(fn, args, uid) };
    },
    /** Bir xil SQL (? parametrlar) ikkala bazada; vaqtlar daqiqagacha, bool → 0/1 */
    async snap(q: string, p: unknown[] = []) {
      const round = (r: Row) => Object.fromEntries(Object.entries(r).map(([k, v]) => {
        if (v instanceof Date) return [k, v.toISOString().slice(0, 15)];
        if (typeof v === "string" && /^\d{4}-\d\d-\d\dT/.test(v)) return [k, new Date(v).toISOString().slice(0, 15)];
        if (typeof v === "boolean") return [k, Number(v)];
        if (typeof v === "bigint") return [k, Number(v)];
        return [k, v];
      }));
      let i = 0;
      const a = (await pg.query<Row>(q.replace(/\?/g, () => `$${++i}`), p)).rows.map(round);
      const b = (await d1.all(q, p)).map(round);
      return { pg: a, d1: b };
    },
    /** Bir xil yozuv ikkala bazaga (holatni copy() dan keyin o'zgartirish uchun) */
    async exec(q: string, p: unknown[] = []) {
      let i = 0;
      await pg.query(q.replace(/\?/g, () => `$${++i}`), p);
      await d1.run(q, p.map((v) => (typeof v === "boolean" ? Number(v) : v)));
    },
  };
}
