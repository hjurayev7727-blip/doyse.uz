// D1 binding → Sql, qiymat kodlash (Postgres turlari ↔ D1 matn/son) va batch ichidagi «assert».
import type { Kind, Row, Sql, Stmt } from "./types";

/** Cloudflare D1Database ning bizga kerakli qismi (turlar paketisiz) */
export interface D1Like {
  prepare(sql: string): { bind(...v: unknown[]): D1Stmt } & D1Stmt;
  batch(stmts: D1Stmt[]): Promise<{ results?: Row[]; meta?: { changes?: number } }[]>;
}
interface D1Stmt { all(): Promise<{ results?: Row[]; meta?: { changes?: number } }> }

/** Texnik ishlar (MAINT=1, baza ko'chirilayotganda — docs/BAZA-BIRLASHTIRISH-2611.md): o'qish ishlaydi, yozuv rad etiladi */
export const MAINT_MSG = "Texnik ishlar ketmoqda — 15 daqiqadan keyin qayta urinib ko'ring.";
const WRITE = /^\s*(insert|update|delete|replace|create|drop|alter)\b/i;
export const isWrite = (sql: string) => WRITE.test(sql);

export function d1Sql(db: D1Like, maint = false): Sql {
  const st0 = (sql: string, p: unknown[] = []) => (p.length ? db.prepare(sql).bind(...p) : db.prepare(sql));
  const st = (sql: string, p: unknown[] = []) => {
    if (maint && isWrite(sql)) throw new Error(MAINT_MSG);
    return st0(sql, p);
  };
  return {
    all: async (sql, p) => (await st(sql, p).all()).results ?? [],
    run: async (sql, p) => {
      const r = await st(sql, p).all();
      return { changes: r.meta?.changes ?? 0, rows: r.results ?? [] };
    },
    batch: async (list) => (await db.batch(list.map((s) => st(s.sql, s.params)))).map((r) => r.results ?? []),
  };
}

/** Postgres now() bilan bir xil format: ISO-8601, millisekund, 'Z'. Hamma vaqt ustunlari shu shaklda saqlanadi. */
export const iso = (d: Date | number = Date.now()) => new Date(d).toISOString();
export const NOW = `strftime('%Y-%m-%dT%H:%M:%fZ','now')`;

/** JS qiymatini D1 ga yozish uchun (ustun turiga qarab). Noma'lum vaqt formati — o'zgarishsiz (CHECK/so'rov xato beradi). */
export function encode(kind: Kind | undefined, v: unknown): unknown {
  if (v === undefined || v === null) return null;
  switch (kind) {
    case "bool": return v === true || v === "true" || v === 1 || v === "t" ? 1 : 0;
    case "json": return JSON.stringify(v); // supabase-js ham har qiymatni JSON qilib yuboradi (satr → "\"…\"")
    case "ts": {
      if (v instanceof Date) return v.toISOString();
      const d = new Date(v as string);
      return Number.isNaN(d.getTime()) ? v : d.toISOString();
    }
    case "date": return v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
    case "int": return typeof v === "boolean" ? Number(v) : typeof v === "string" && /^-?\d+$/.test(v) ? Number(v) : v;
    default: return typeof v === "object" && !(v instanceof Uint8Array) ? JSON.stringify(v) : v;
  }
}

/** D1 dan o'qilgan qiymatni supabase-js qaytaradigan shaklga */
export function decode(kind: Kind | undefined, v: unknown): unknown {
  if (v === null || v === undefined) return null;
  if (kind === "bool") return v === 1 || v === true || v === "1";
  if (kind === "json") return typeof v === "string" ? JSON.parse(v) : v;
  return v;
}

/**
 * Batch ichidagi shart: bajarilmasa butun batch bekor qilinadi (_d1_guard CHECK ok=1 — 0002_triggers.sql).
 * Postgres'dagi «select … for update» o'rniga: o'qilgan holat yozish paytida ham o'zgarmaganini tekshiradi.
 */
export const assertStmt = (cond: string, params: unknown[] = []): Stmt => ({ sql: `INSERT INTO _d1_guard(ok) SELECT CASE WHEN ${cond} THEN 1 ELSE 0 END`, params });
export const guardClear: Stmt = { sql: `DELETE FROM _d1_guard` };

/** SQLite xatosini Postgres SQLSTATE ga (ilova kodi error.code === "23505" kabi tekshiradi) */
export function pgError(e: unknown): { message: string; code: string; details: string | null; hint: null } {
  const m = e instanceof Error ? e.message : String(e);
  const code = /UNIQUE constraint/.test(m) ? "23505" : /FOREIGN KEY constraint/.test(m) ? "23503"
    : /NOT NULL constraint/.test(m) ? "23502" : /CHECK constraint/.test(m) ? "23514" : "XX000";
  return { message: m, code, details: null, hint: null };
}

export type { Sql, Row, Stmt };
