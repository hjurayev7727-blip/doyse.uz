// GIPER avtomatik yuborish: bir kunlik tick'lar, takrorsizlik, xatodan keyin davom etish.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BotApiError } from "../src/lib/bot/api";
import { createD1Client } from "../src/lib/d1/client";
import { RPCS } from "../src/lib/d1/rpc";
import { createD1TestDb, sqliteSql } from "./helpers/sqlite";

vi.mock("server-only", () => ({}));
let db: ReturnType<typeof createD1Client>;
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdmin: () => db }));
const { giperKunRaqami, giperNatijaMatn, giperPoll, giperTick } = await import("../src/lib/giper-yubor");
const { GIPER_CHAT } = await import("../src/lib/giper-server");

const DAY = "2026-12-11";
const at = (hm: string) => new Date(`${DAY}T${hm}:00+05:00`);
const savol = (n: number) => ({ n, q: n === 2 ? "u".repeat(400) : `Savol ${n}`, o: ["a", "b", "c", "d"], c: 1, e: "izoh" });
const kun = {
  sana: DAY, mavzu: "3.1 — Oila & nikoh", variant: "G-17", material: ["17-material.pdf", "17-darslik.pdf", "17-qonun.pdf"],
  waves: ["09:00", "12:00", "15:00", "18:00"].map((vaqt, i) => ({ vaqt, items: Array.from({ length: 25 }, (_, j) => savol(i * 25 + j + 1)) })),
};

function muhit(json: unknown = kun) {
  const log: string[] = [];
  let id = 100;
  const x = {
    yiqil: null as null | ((m: string) => Error | null),
    log,
    deps: {
      api: {
        call: async (m: string, p: Record<string, unknown>) => {
          const e = x.yiqil?.(m);
          if (e) throw e;
          log.push(m === "sendPoll" ? `poll:${String(p.question).split(/[.-]/)[0]}` : `msg:${String(p.text).slice(0, 12)}`);
          id++;
          return { message_id: id, poll: { id: `p${id}` } };
        },
        sendMessage: async () => {},
      } as never,
      fayl: async (y: string) => (y.endsWith("kun.json") ? (json ? new Blob([JSON.stringify(json)]) : null) : new Blob(["pdf"])),
      hujjat: async (nom: string) => void log.push(`doc:${nom}`),
      kut: async () => {},
    },
  };
  return x;
}
const tick = (m: ReturnType<typeof muhit>, hm: string) => giperTick(null, at(hm), m.deps);
const failures = async () => ((await db.from("ops_failures").select("job").returns<{ job: string }[]>()).data ?? []).length;

beforeEach(async () => {
  const lite = createD1TestDb();
  lite.exec("PRAGMA foreign_keys = OFF;");
  db = createD1Client(sqliteSql(lite), RPCS);
  await db.from("tg_group_members").insert([
    { chat_id: GIPER_CHAT, tg_user_id: 11, name: "Ali <b>", status: "member" },
    { chat_id: GIPER_CHAT, tg_user_id: 1912830573, name: "Ustoz", status: "member" },
  ]);
});

describe("GIPER yuborish", () => {
  it("kurs kuni 25.11–22.12", () => {
    expect([giperKunRaqami("2026-11-24"), giperKunRaqami("2026-11-25"), giperKunRaqami(DAY), giperKunRaqami("2026-12-22"), giperKunRaqami("2026-12-23")]).toEqual([null, 1, 17, 28, null]);
  });

  it("kechikkan kun: material, 100 savol tartib bilan bir martadan, minutiga ≤20 xabar", async () => {
    const m = muhit();
    const sonlar: number[] = [];
    for (let i = 0; i < 12; i++) sonlar.push(await tick(m, `19:${10 + i}`));
    expect(m.log.slice(0, 4)).toEqual(["doc:17-material.pdf", "doc:17-darslik.pdf", "doc:17-qonun.pdf", "msg:⚡ <b>1-to‘lq"]);
    expect(m.log.filter((l) => l.startsWith("poll:"))).toEqual(Array.from({ length: 100 }, (_, i) => `poll:${i + 1}`));
    expect(Math.max(...sonlar)).toBeLessThanOrEqual(17);
    expect(sonlar.at(-1)).toBe(0);
    const { data } = await db.from("group_quiz_polls").select("idx, correct").returns<{ idx: number }[]>();
    expect(new Set((data ?? []).map((r) => Number(r.idx))).size).toBe(100);
  });

  it("vaqti kelmagan to'lqin chiqmaydi; 22:00 dan keyin quiz yo'q; test 21:00, kalit va natija 22:30", async () => {
    const m = muhit();
    await tick(m, "05:59");
    expect(m.log).toEqual([]);
    await tick(m, "06:00");
    expect(m.log).toHaveLength(3);
    await tick(m, "21:00");
    expect(m.log.slice(3, 5)).toEqual(["doc:17-test.pdf", "doc:17-javob-varaqasi.pdf"]);
    const oldin = m.log.length;
    await tick(m, "22:10");
    expect(m.log).toHaveLength(oldin);
    await tick(m, "22:30");
    await tick(m, "22:31");
    expect(m.log.slice(oldin)).toEqual(["doc:17-kalit.pdf", "msg:📊 <b>GIPER."]);
  });

  it("429 da to'xtaydi va keyingi tickda o'sha savoldan davom etadi; 400 savolni tashlab ketadi", async () => {
    const m = muhit();
    let n = 0;
    m.yiqil = (x) => (x === "sendPoll" && ++n === 3 ? new BotApiError("sendPoll", 429, "Too Many Requests", 5) : null);
    await tick(m, "09:00");
    expect(m.log.filter((l) => l.startsWith("poll:"))).toEqual(["poll:1", "poll:2"]);
    m.yiqil = (x) => (x === "sendPoll" && ++n === 5 ? new BotApiError("sendPoll", 400, "Bad Request") : null);
    await tick(m, "09:01");
    expect(m.log.filter((l) => l.startsWith("poll:")).slice(0, 4)).toEqual(["poll:1", "poll:2", "poll:3", "poll:5"]);
    expect(await failures()).toBe(2);
  });

  it("fayl R2 da bo'lmasa jim qolmaydi: kuniga bitta ogohlantirish", async () => {
    const m = muhit(null);
    await tick(m, "09:00");
    await tick(m, "09:01");
    expect(m.log).toEqual([]);
    expect(await failures()).toBe(1);
  });

  it("uzun savol alohida matnda, natijada ustoz yo'q va ism qochiriladi", () => {
    expect(giperPoll(savol(2)).oldin).toHaveLength(403);
    expect(giperPoll(savol(1)).oldin).toBeNull();
    const t = giperNatijaMatn({
      members: [{ tg_user_id: 11, name: "Ali <b>", username: null }, { tg_user_id: 12, name: "Vali", username: null }, { tg_user_id: 1912830573, name: "Ustoz", username: null }],
      quiz: { [DAY]: { "11": { ok: 95, n: 100 } }, "2026-12-10": { "11": { ok: 5, n: 10 } } }, total: { [DAY]: 100 },
      tests: [{ variant: "G-17", tg_user_id: 12, correct: 20, late: false }, { variant: "G-17", tg_user_id: 11, correct: 45, late: true }],
    } as never, kun, 17);
    expect(t).toContain("1. Ali &lt;b&gt; — <b>95</b>/100 ✅");
    expect(t).toContain("1. Vali — <b>20</b>/45 ⚠️");
    expect(t).toContain("Quiz jami:\n1. Ali &lt;b&gt; — <b>100</b>");
    expect(t).not.toContain("Ustoz");
  });
});
