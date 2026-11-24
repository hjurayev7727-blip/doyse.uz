// Testlar uchun D1 o'rnida node:sqlite (D1 ham SQLite): d1/0001_aplus.sql + 0002_triggers.sql qo'llanadi.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Row, Sql } from "../../src/lib/d1/types";

const root = join(__dirname, "..", "..");

/** triggers: false — ma'lumot importi uchun (triggerlar importdan keyin qo'llanadi, runbook bilan bir xil) */
export function createD1TestDb(file = ":memory:", o: { triggers?: boolean } = {}) {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON;");
  for (const f of ["0001_aplus.sql", "0003_auth.sql", ...(o.triggers === false ? [] : ["0002_triggers.sql"])]) db.exec(readFileSync(join(root, "d1", f), "utf8"));
  return db;
}

const norm = (p: unknown[] = []) => p.map((v) => (typeof v === "boolean" ? Number(v) : v === undefined ? null : v)) as (string | number | null)[];

export function sqliteSql(db: DatabaseSync): Sql {
  const all = (sql: string, p?: unknown[]) => db.prepare(sql).all(...norm(p)) as Row[];
  return {
    all: async (sql, p) => all(sql, p),
    run: async (sql, p) => {
      const rows = all(sql, p);
      return { changes: Number((db.prepare("SELECT changes() c").get() as Row).c), rows };
    },
    // D1 batch kabi: bitta tranzaksiya, xato bo'lsa hammasi qaytariladi
    batch: async (list) => {
      db.exec("BEGIN");
      try {
        const out = list.map((s) => all(s.sql, s.params));
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

/** Cloudflare D1Database API sini node:sqlite ustida (src/lib/d1/sql.ts → d1Sql adapterini ham tekshirish uchun) */
export function d1Binding(db: DatabaseSync) {
  type St = { sql: string; v: unknown[]; bind: (...v: unknown[]) => St; all: () => Promise<{ results: Row[]; meta: { changes: number } }> };
  const mk = (sql: string, v: unknown[] = []): St => ({
    sql, v,
    bind: (...nv) => mk(sql, nv),
    all: async () => {
      const results = db.prepare(sql).all(...norm(v)) as Row[];
      return { results, meta: { changes: Number((db.prepare("SELECT changes() c").get() as Row).c) } };
    },
  });
  return {
    prepare: (sql: string) => mk(sql),
    batch: async (list: St[]) => {
      db.exec("BEGIN");
      try {
        const out = [];
        for (const s of list) out.push(await s.all());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
