// Admin panel v2: ommaviy xabar segmentlari (takrorsiz) va «Bugun» raqamlari.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";

let db: PGlite;
const A = "00000000-0000-0000-0000-00000000e001";
const B = "00000000-0000-0000-0000-00000000e002";
const C = "00000000-0000-0000-0000-00000000e003"; // bot bloklagan

const ids = async (seg: string, b: number | null = null) =>
  (await db.query<{ id: string }>(`select id from public.broadcast_targets($1, $2) order by id`, [seg, b])).rows.map((r) => r.id);

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  for (const [id, tg] of [[A, 101], [B, 102], [C, 103]] as const) {
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{"full_name":"X"}')`, [id, `${id.slice(-4)}@x.uz`]);
    await db.query(`update public.profiles set telegram_id = $2, bot_enabled = $3, onboarded_at = case when $1 = $4 then null else now() end where id = $1`, [id, tg, id !== C, B]);
  }
  await db.query(`insert into public.subscriptions (user_id, plan, starts_at, ends_at, source) values ($1, 'oy1', now() - interval '1 day', now() + interval '10 days', 'promo')`, [A]);
}, 60_000);

describe("ommaviy xabar", () => {
  it("segmentlar: bloklaganlar kirmaydi, Premium/bepul/tanishtiruv ajratiladi", async () => {
    expect(await ids("all")).toEqual([A, B]);
    expect(await ids("premium")).toEqual([A]);
    expect(await ids("free")).toEqual([B]);
    expect(await ids("not_onboarded")).toEqual([B]);
    expect(await ids("inactive3")).toEqual([A, B]);
  });

  it("yuborilganlarga qayta yuborilmaydi", async () => {
    const { rows } = await db.query<{ id: number }>(`insert into public.broadcasts (segment, body, status) values ('all', 'salom', 'sending') returning id`);
    const id = rows[0].id;
    await db.query(`insert into public.broadcast_recipients (broadcast_id, user_id, ok) values ($1, $2, true)`, [id, A]);
    expect(await ids("all", id)).toEqual([B]);
  });

  it("admin_stats raqamlarni qaytaradi", async () => {
    const { rows } = await db.query<{ s: Record<string, number> }>(`select public.admin_stats() as s`);
    expect(rows[0].s).toMatchObject({ users_total: 3, premium_active: 1, new_today: 3, new_not_onboarded: 1 });
  });
});

describe("broadcast_count", () => {
  it("segment sonini qaytaradi", async () => {
    const { rows } = await db.query<{ n: number }>(`select public.broadcast_count('all') as n`);
    expect(rows[0].n).toBe(2);
  });
});

describe("ommaviy xabar v2", () => {
  it("rejalashtirilgan holat va qulf: bir vaqtda faqat bitta ishlovchi", async () => {
    const { rows } = await db.query<{ id: number }>(`insert into public.broadcasts (segment, body, status, scheduled_at) values ('all', 'reja', 'scheduled', now()) returning id`);
    const id = rows[0].id;
    expect((await db.query<{ c: boolean | null }>(`select public.claim_broadcast($1) c`, [id])).rows[0].c).toBe(true);
    expect((await db.query<{ c: boolean | null }>(`select public.claim_broadcast($1) c`, [id])).rows[0].c).toBeNull();
  });
});

describe("segment: diagnostikani boshlamaganlar", () => {
  it("diagnostika boshlagan yoki tugatgan kirmaydi", async () => {
    await db.query(`update public.profiles set diagnostic_at = null where id in ($1, $2)`, [A, B]);
    await db.query(`insert into public.attempts (user_id, mode, label, question_ids) values ($1, 'practice', 'diagnostic', '{1}')`, [A]);
    expect(await ids("no_diagnostic")).toEqual([B]);
  });
});
