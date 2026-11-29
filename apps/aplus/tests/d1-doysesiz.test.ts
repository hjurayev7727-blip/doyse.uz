// 26.11 (DOY-0027 3e): Doyse «Hammaga» xabarining A+ qismi — segment 'doysesiz' va jadvalni qayta quruvchi migratsiya 0005
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RPCS_GROUP } from "@/lib/d1/rpc/group";
import { createD1TestDb, sqliteSql } from "./helpers/sqlite";

const SQL5 = readFileSync(join(__dirname, "..", "d1", "0005_broadcast_doysesiz.sql"), "utf8");
const targets = RPCS_GROUP.broadcast_targets as (sql: unknown, a: Record<string, unknown>) => Promise<{ id: string }[]>;

describe("doysesiz segmenti", () => {
  it("Doyse botida faol talaba bo'lganlar chiqariladi; tg_user yo'q bazada boshqa segmentlar ishlaydi", async () => {
    const db = createD1TestDb(), sql = sqliteSql(db);
    db.exec(`INSERT INTO profiles (id, full_name, telegram_id, bot_enabled) VALUES ('a', 'A', 1, 1), ('b', 'B', 2, 1), ('c', 'C', 3, 0), ('d', 'D', 4, 1)`);
    expect((await targets(sql, { p_segment: "all", p_broadcast: null })).length).toBe(3); // tg_user jadvalisiz
    db.exec(`CREATE TABLE tg_user (tg INTEGER PRIMARY KEY, r TEXT, st TEXT, blocked INTEGER);
      INSERT INTO tg_user VALUES (1, 's', 'ok', 0), (4, 's', 'ok', 1)`); // 1 — Doyse da bor; 4 — Doyse botini bloklagan
    expect((await targets(sql, { p_segment: "doysesiz", p_broadcast: null })).map((r) => r.id).sort()).toEqual(["b", "d"]);
  });
  it("0005 migratsiya: qatorlar va id lar saqlanadi, yangi segment yoziladi, recipients FK ishlaydi", async () => {
    const db = createD1TestDb();
    db.exec(`INSERT INTO profiles (id, full_name) VALUES ('u', 'U');
      INSERT INTO broadcasts (id, segment, body) VALUES (7, 'all', 'salom');
      INSERT INTO broadcast_recipients (broadcast_id, user_id, ok) VALUES (7, 'u', 1)`);
    db.exec(SQL5);
    expect(db.prepare("SELECT id, body FROM broadcasts").all()).toEqual([{ id: 7, body: "salom" }]);
    expect(Number((db.prepare("SELECT count(*) n FROM broadcast_recipients").get() as { n: number }).n)).toBe(1);
    db.exec(`INSERT INTO broadcasts (segment, body, status) VALUES ('doysesiz', 'x', 'scheduled')`);
    expect(() => db.exec(`INSERT INTO broadcasts (segment, body) VALUES ('yoq', 'x')`)).toThrow();
    expect(() => db.exec(`INSERT INTO broadcast_recipients (broadcast_id, user_id, ok) VALUES (999, 'u', 1)`)).toThrow();
  });
});
