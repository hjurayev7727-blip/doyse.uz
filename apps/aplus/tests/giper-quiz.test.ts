// GIPER quiz API (giper-server): pollarni yozish → bot javobi → natija, D1 klienti sqlite ustida.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createD1Client } from "../src/lib/d1/client";
import { RPCS } from "../src/lib/d1/rpc";
import { createD1TestDb, sqliteSql } from "./helpers/sqlite";

vi.mock("server-only", () => ({}));
const lite = createD1TestDb();
lite.exec("PRAGMA foreign_keys = OFF;"); // groups→profiles zanjiri bu sinovga kerak emas
const db = createD1Client(sqliteSql(lite), RPCS);
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdmin: () => db }));

const { giperNatija, giperQuizPolls, GIPER_CHAT } = await import("../src/lib/giper-server");
const poll = (id: string, idx: number) => ({ poll_id: id, idx, correct: 1, message_id: idx + 10, question: `S${idx}`, options: ["a", "b", "c", "d"], explanation: "e" });

describe("GIPER quiz", () => {
  beforeAll(async () => {
    await db.from("tg_group_members").insert([
      { chat_id: GIPER_CHAT, tg_user_id: 11, name: "Ali", status: "member" },
      { chat_id: GIPER_CHAT, tg_user_id: 12, name: "Vali", status: "left" },
    ]);
  });

  it("bir kunga bitta quiz, pollar qayta yuborilsa takrorlanmaydi", async () => {
    const a = await giperQuizPolls("2026-11-26", [poll("p1", 0), poll("p2", 1)]);
    const b = await giperQuizPolls("2026-11-26", [poll("p2", 1), poll("p3", 2)]);
    expect(b).toBe(a);
    const { data } = await db.from("group_quiz_polls").select("poll_id").eq("quiz_id", a);
    expect(data).toHaveLength(3);
  });

  it("natija: faqat a'zolar, kun bo'yicha to'g'ri/javob va savol soni", async () => {
    await db.from("group_quiz_answers").insert([
      { poll_id: "p1", tg_user_id: 11, name: "Ali", option: 1, is_correct: true },
      { poll_id: "p2", tg_user_id: 11, name: "Ali", option: 0, is_correct: false },
    ]);
    await db.from("giper_results").insert({ variant: "G-02", tg_user_id: 11, name: "Ali", correct: 30, closed: 25, open: 5, answered: 45, late: false, answers: {} });
    const r = await giperNatija();
    expect(r.members.map((m) => Number(m.tg_user_id))).toEqual([11]);
    expect(r.quiz["2026-11-26"]["11"]).toEqual({ ok: 1, n: 2 });
    expect(r.total["2026-11-26"]).toBe(3);
    expect(r.tests).toHaveLength(1);
  });
});
