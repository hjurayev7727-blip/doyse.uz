// 26.11 3-bosqich «bitta Premium»: Doyse jadvallari shu D1 bazada — Doyse Premium / sinov / VIP A+ da ham ochiladi (shared.ts doysePremium)
import { describe, expect, it } from "vitest";
import { userIsPremium } from "@/lib/d1/rpc/shared";
import { d1Sql } from "@/lib/d1/sql";
import { createD1TestDb, d1Binding } from "./helpers/sqlite";

describe("A+: Doyse Premium shu bazadan", () => {
  it("Doyse jadvallari yo'q — false; sub/VIP faol — true; tugagan — false", async () => {
    const db = createD1TestDb(), sql = d1Sql(d1Binding(db));
    await sql.run("INSERT INTO profiles (id, full_name, telegram_id) VALUES ('u1', 'A', 777), ('u2', 'B', 778), ('u3', 'C', NULL)");
    expect(await userIsPremium(sql, "u1")).toBe(false); // sub/kv jadvali yo'q — xatosiz
    db.exec(`CREATE TABLE sub (pk TEXT PRIMARY KEY, until INTEGER, trial INTEGER, src TEXT, ts INTEGER);
      CREATE TABLE tg_user (tg INTEGER PRIMARY KEY, pk TEXT); CREATE TABLE mem (pk TEXT PRIMARY KEY, tg INTEGER); CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT)`);
    const t = Date.now();
    await sql.run("INSERT INTO tg_user (tg, pk) VALUES (777, 'p1'), (778, 'p2')");
    await sql.run("INSERT INTO sub (pk, until, src) VALUES ('p1', ?, 'payme'), ('p2', ?, 'payme')", [t + 864e5, t - 1000]);
    expect(await userIsPremium(sql, "u1")).toBe(true);
    expect(await userIsPremium(sql, "u2")).toBe(false);
    expect(await userIsPremium(sql, "u3")).toBe(false);
    await sql.run("INSERT INTO kv (k, v) VALUES ('vip_778', ?)", [JSON.stringify({ until: t + 864e5 })]);
    expect(await userIsPremium(sql, "u2")).toBe(true);
  });
});
