// Dars v3 (docs/KURS-REJA-TG-DARS-v3.md): ustoz/talaba rollari, kechikish 80%/50%, guruhda faqat spam o'chiriladi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { isSpamMessage } from "@/lib/bot/handler";
import { createTestDb } from "./helpers/db";

vi.mock("server-only", () => ({}));
const { lateFactor } = await import("@/lib/dars");

let db: PGlite;
let n = 0;
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000d${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `d3${n}@x.uz`]);
  return id;
};

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("kechikish koeffitsienti", () => {
  it("muddatda — 100%, 24 soat ichida — 80%, keyin — 50% (TS va SQL bir xil)", async () => {
    const due = "2026-10-07T18:59:59Z";
    expect(lateFactor("2026-10-07T18:00:00Z", due)).toBe(1);
    expect(lateFactor("2026-10-08T12:00:00Z", due)).toBe(0.8);
    expect(lateFactor("2026-10-09T12:00:00Z", due)).toBe(0.5);
    const f = async (fin: string) => Number((await db.query<{ f: string }>(`select public.late_factor($1::timestamptz, $2::timestamptz) f`, [fin, due])).rows[0].f);
    expect(await f("2026-10-07T18:00:00Z")).toBe(1);
    expect(await f("2026-10-08T12:00:00Z")).toBe(0.8);
    expect(await f("2026-10-09T12:00:00Z")).toBe(0.5);
  });
});

describe("ustoz o'z guruhi topshirig'ini ochadi, begona — yo'q", () => {
  it("start_assignment: ustoz a'zolik tekshiruvidan o'tadi, begona — not_member", async () => {
    const t = await newUser();
    const stranger = await newUser();
    const g = (await db.query<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'V3') returning id`, [t])).rows[0].id;
    const a = (await db.query<{ id: number }>(`insert into public.assignments (group_id, title, mode) values ($1, 'Sinov', 'assignment') returning id`, [g])).rows[0].id;
    const start = async (u: string) => (await db.query<{ r: { ok: boolean; reason?: string } }>(`select public.start_assignment($1, $2) r`, [u, a])).rows[0].r;
    expect((await start(stranger)).reason).toBe("not_member");
    expect((await start(t)).reason).not.toBe("not_member");
  });
});

describe("guruh moderatsiyasi", () => {
  it("faqat havola, kanal forvardi va bot reklamasi spam; oddiy gap va emoji — yo'q", () => {
    expect(isSpamMessage({ text: "Zo'r savol edi 🔥" })).toBe(false);
    expect(isSpamMessage({ text: "javob B" })).toBe(false);
    expect(isSpamMessage({ text: "kanalga o'ting t.me/xyz" })).toBe(true);
    expect(isSpamMessage({ text: "https://example.com" })).toBe(true);
    expect(isSpamMessage({ text: "bu yerda", entities: [{ type: "text_link" }] })).toBe(true);
    expect(isSpamMessage({ text: "reklama", forward_origin: { type: "channel" } })).toBe(true);
    expect(isSpamMessage({ text: "@pulbot ga yozing" })).toBe(true);
  });
});
