// Texnik ishlar rejimi (MAINT=1): baza ko'chirilayotganda o'qish ishlaydi, yozuv rad etiladi (docs/BAZA-BIRLASHTIRISH-2611.md)
import { describe, expect, it } from "vitest";
import { d1Sql, isWrite, MAINT_MSG } from "@/lib/d1/sql";
import { createD1TestDb, d1Binding } from "./helpers/sqlite";

describe("D1 MAINT rejimi", () => {
  it("o'qish ishlaydi, yozuv (batch ichida ham) rad etiladi; o'chiq bo'lsa — oddiy", async () => {
    const db = createD1TestDb();
    const on = d1Sql(d1Binding(db), true), off = d1Sql(d1Binding(db), false);
    expect(await on.all("SELECT 1 AS x")).toEqual([{ x: 1 }]);
    await expect(on.run("INSERT INTO _d1_guard(ok) VALUES (1)")).rejects.toThrow(MAINT_MSG);
    await expect(on.batch([{ sql: "DELETE FROM _d1_guard" }])).rejects.toThrow(MAINT_MSG);
    expect((await off.run("INSERT INTO _d1_guard(ok) VALUES (1)")).changes).toBe(1);
    expect([isWrite("  update x set a=1"), isWrite("WITH t AS (SELECT 1) SELECT * FROM t"), isWrite("replace into x values(1)")]).toEqual([true, false, true]);
  });
});
