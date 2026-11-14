// Soxta chek: admin belgilaydi, 2-soxtadan keyin chek orqali to'lov bloklanadi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { fakeReceiptText } from "@/lib/bot/handler";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const newUser = async (role = "student") => {
  const id = `00000000-0000-0000-0000-0000000f${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `fk${n}@x.uz`]);
  if (role !== "student") await db.query(`update public.profiles set role = $2 where id = $1`, [id, role]);
  return id;
};
const pay = async (u: string, sha: string) =>
  (await db.query<{ r: { ok: boolean; id?: number; reason?: string } }>(`select public.create_manual_payment($1, 'oy1', 'x/y.jpg', $2) r`, [u, sha])).rows[0].r;
const fake = async (adm: string, id: number) =>
  (await db.query<{ r: { ok: boolean; fakes?: number; reason?: string } }>(`select public.mark_fake_payment($1, $2) r`, [adm, id])).rows[0].r;

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`insert into public.plans (code, title, months, price_uzs, is_active) values ('oy1', '1 oy', 1, 49000, true) on conflict (code) do update set is_active = true`);
}, 60_000);

describe("mark_fake_payment", () => {
  it("faqat admin; bir to'lov bir marta; 2-soxtadan keyin chek qabul qilinmaydi", async () => {
    const adm = await newUser("admin");
    const u = await newUser();
    const p1 = await pay(u, "a1");
    expect(p1.ok).toBe(true);
    expect((await fake(u, p1.id!)).reason).toBe("forbidden");
    expect(await fake(adm, p1.id!)).toMatchObject({ ok: true, fakes: 1 });
    expect((await fake(adm, p1.id!)).reason).toBe("done");
    expect((await db.query<{ status: string }>(`select status from public.payments where id = $1`, [p1.id])).rows[0].status).toBe("rejected");
    const p2 = await pay(u, "a2");
    expect(p2.ok).toBe(true);
    expect(await fake(adm, p2.id!)).toMatchObject({ ok: true, fakes: 2 });
    expect((await pay(u, "a3")).reason).toBe("blocked");
  });

  it("ogohlantirish matni", () => {
    expect(fakeReceiptText(1)).toContain("Ogohlantirish");
    expect(fakeReceiptText(2)).toContain("bloklandi");
  });
});
