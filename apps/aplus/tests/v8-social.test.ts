// v8 2-bosqich (16.11): duel urinishi (start_duel_attempt), do'stlik va RLS, g'olib aniqlash, startapp havolalari.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

vi.mock("server-only", () => ({}));
const { duelWinner, shortName } = await import("@/lib/social");
const { startAppPath } = await import("@/lib/telegram");

let db: PGlite;
const A = "00000000-0000-0000-0000-0000000000a1";
const B = "00000000-0000-0000-0000-0000000000b2";
const C = "00000000-0000-0000-0000-0000000000c3";

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${A}', 'a@x.uz', '{"full_name":"Ali Valiyev"}'), ('${B}', 'b@x.uz', '{"full_name":"Bekzod Eshonov"}'), ('${C}', 'c@x.uz', '{"full_name":"Comil"}');
  `);
});

const start = async (u: string, d: string) =>
  (await db.query<{ r: { ok: boolean; id?: string; reason?: string } }>(`select public.start_duel_attempt('${u}', '${d}') r`)).rows[0].r;

describe("duel", () => {
  it("yaratuvchi va raqib bir xil savollar bilan bittadan urinish oladi; uchinchi kishi — taken", async () => {
    // seed savolsiz bo'lishi mumkin — o'z savollarimiz (avval «o'tkazamiz» edi va 'duel' yorlig'i cheklovi sezilmay qolgan)
    const q = await db.query<{ id: number }>(`insert into public.questions (type, stem, payload, answer, status)
      select 'single', 'D' || g, '{"options":["a","b"]}', '{"index":0}', 'published' from generate_series(1, 3) g returning id`);
    const ids = q.rows.map((r) => r.id);
    const { rows } = await db.query<{ id: string }>(`insert into public.duels (creator, question_ids) values ('${A}', '{${ids.join(",")}}') returning id`);
    const d = rows[0].id;
    const c1 = await start(A, d), c2 = await start(A, d);
    expect(c1.ok).toBe(true);
    expect(c2.id).toBe(c1.id); // ikkinchi bosish — o'sha urinish
    const o = await start(B, d);
    expect(o.ok).toBe(true);
    expect(o.id).not.toBe(c1.id);
    expect((await start(C, d)).reason).toBe("taken");
    const att = await db.query<{ question_ids: number[]; label: string; mode: string }>(`select question_ids, label, mode from public.attempts where id = '${o.id}'`);
    expect(att.rows[0].label).toBe("duel");
    expect(att.rows[0].mode).toBe("practice");
    expect(att.rows[0].question_ids.map(Number)).toEqual(ids.map(Number));
  });

  it("duel o'z-o'ziga bo'lmaydi; do'stlik juftligi a < b", async () => {
    await expect(db.exec(`insert into public.duels (creator, opponent, question_ids) values ('${A}', '${A}', '{1}')`)).rejects.toThrow();
    await expect(db.exec(`insert into public.friendships (a, b) values ('${B}', '${A}')`)).rejects.toThrow();
    await db.exec(`insert into public.friendships (a, b) values ('${A}', '${B}')`);
  });

  it("RLS: do'stlikni faqat ishtirokchilar ko'radi", async () => {
    const seenByA = await asUser(db, A, () => db.query("select * from public.friendships"));
    const seenByC = await asUser(db, C, () => db.query("select * from public.friendships"));
    expect(seenByA.rows.length).toBe(1);
    expect(seenByC.rows.length).toBe(0);
  });

  it("g'olib: ko'p to'g'ri javob, teng bo'lsa — tezroq; tugamagan — null", () => {
    const base = { creator: A, opponent: B, c_ms: 50_000, o_ms: 40_000 };
    expect(duelWinner({ ...base, c_correct: 8, o_correct: 7 })).toBe(A);
    expect(duelWinner({ ...base, c_correct: 7, o_correct: 7 })).toBe(B);
    expect(duelWinner({ ...base, c_correct: 7, o_correct: 7, c_ms: 1, o_ms: 1 })).toBe("draw");
    expect(duelWinner({ ...base, c_correct: 7, o_correct: null })).toBeNull();
    expect(duelWinner({ ...base, opponent: null, c_correct: 7, o_correct: 7 })).toBeNull();
  });
});

describe("havolalar va ism", () => {
  it("startapp: d_<32 hex> → duel, f_<kod> → do'stlik; boshqasi — null", () => {
    expect(startAppPath("d_0123456789abcdef0123456789abcdef")).toBe("/app/duel/01234567-89ab-cdef-0123-456789abcdef");
    expect(startAppPath("f_ab23cd45")).toBe("/app/dost/ab23cd45");
    expect(startAppPath("d_xyz")).toBeNull();
  });
  it("boshqa talabaning ismi — «Ism F.»", () => {
    expect(shortName("Sulton Juraev")).toBe("Sulton J.");
    expect(shortName("  ")).toBe("Talaba");
  });
});

describe("duel turi va savollar", () => {
  it("duel turi faqat friend | rand; standart — friend", async () => {
    const { rows } = await db.query<{ kind: string }>(`insert into public.duels (creator, question_ids) values ('${C}', '{1}') returning kind`);
    expect(rows[0].kind).toBe("friend");
    await expect(db.exec(`insert into public.duels (creator, question_ids, kind) values ('${C}', '{1}', 'boshqa')`)).rejects.toThrow();
  });
  it("duel_question_ids: takrorsiz, 20 dan ko'p emas, faqat chop etilgan single", async () => {
    const { rows } = await db.query<{ r: number[] }>("select public.duel_question_ids(50) r");
    const ids = rows[0].r.map(Number);
    expect(ids.length).toBeLessThanOrEqual(20);
    expect(new Set(ids).size).toBe(ids.length);
    if (ids.length) {
      const bad = await db.query(`select id from public.questions where id = any('{${ids.join(",")}}'::bigint[]) and (status <> 'published' or type <> 'single')`);
      expect(bad.rows.length).toBe(0);
    }
  });
  it("duel_question_ids — talabaga yopiq", async () => {
    await expect(asUser(db, A, () => db.query("select public.duel_question_ids(5)"))).rejects.toThrow();
  });
});
