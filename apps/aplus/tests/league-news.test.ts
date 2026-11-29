// v6g (migratsiya 098, 099): haftalik liga (10 kishilik guruh, top 3 ↑, oxirgi 3 ↓) va «Yangiliklar» e'lonlari (RLS, hisoblagichlar).
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

let db: PGlite;
const uid = (n: number) => `00000000-0000-0000-0000-0000000980${String(n).padStart(2, "0")}`;
const ADMIN = uid(99);
const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
let qids: number[] = [];

/** n ta to'g'ri javob; weekAgo — o'tgan hafta o'rtasida */
async function answer(user: string, n: number, weekAgo = false) {
  const a = (await one<{ id: string }>(`insert into public.attempts (user_id, mode, question_ids) values ($1, 'practice', $2) returning id`, [user, qids])).id;
  for (let i = 0; i < n; i++) {
    await db.query(
      `insert into public.attempt_answers (attempt_id, question_id, response, is_correct, answered_at)
       values ($1, $2, '{"index":0}', true, case when $3 then (public.league_week() - 4)::timestamp at time zone 'Asia/Tashkent' else now() end)`,
      [a, qids[i], weekAgo],
    );
  }
}
type League = { joined: boolean; tier: number; rows?: { rank: number; name: string; score: number; is_me: boolean }[]; my_rank?: number; last?: { rank: number; moved: number } | null };
const myLeague = (u: string) => asUser(db, u, async () => (await one<{ r: League }>(`select public.my_league() as r`)).r);

beforeAll(async () => {
  db = await createTestDb({ seed: false });
  const users = Array.from({ length: 30 }, (_, i) => `('${uid(i + 1)}', 'u${i}@x.uz', '{"full_name":"Talaba ${i + 1} Familiya"}')`).join(",");
  await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values ${users}, ('${ADMIN}', 'a@x.uz', '{"full_name":"Admin"}');
    update public.profiles set role = 'admin' where id = '${ADMIN}';`);
  for (let i = 0; i < 12; i++) {
    qids.push((await one<{ id: number }>(`insert into public.questions (type, stem, payload, answer, status) values ('single', 'S${i}', '{"options":["a","b"]}', '{"index":0}', 'published') returning id`)).id);
  }
  qids = qids.map(Number);
}, 60_000);

describe("haftalik liga", () => {
  it("shu hafta javob bermagan — guruhga qo'shilmaydi", async () => {
    expect(await myLeague(uid(1))).toMatchObject({ joined: false, tier: 0 });
  });

  it("birinchi javobdan keyin Bronza guruhiga qo'shiladi; ball = to'g'ri javoblar", async () => {
    await answer(uid(1), 3);
    const l = await myLeague(uid(1));
    expect(l).toMatchObject({ joined: true, tier: 0, my_rank: 1 });
    expect(l.rows).toEqual([{ rank: 1, name: "Siz", score: 3, is_me: true, prm: false }]);
  });

  it("guruh 10 kishidan oshmaydi — 11-chi yangi guruhga tushadi", async () => {
    for (let i = 2; i <= 11; i++) {
      await answer(uid(i), 1);
      await myLeague(uid(i));
    }
    expect((await myLeague(uid(10))).rows).toHaveLength(10);
    expect((await myLeague(uid(11))).rows).toHaveLength(1);
    const { n } = await one<{ n: number }>(`select count(*)::int as n from public.league_groups where week_start = public.league_week()`);
    expect(n).toBe(2);
  });

  it("yakun: top 3 ko'tariladi, oxirgi 3 tushadi; takroriy chaqiruv hech narsa o'zgartirmaydi", async () => {
    // my_league() o'tgan haftani bo'sh holatda yakunlab qo'ygan — sinov uchun belgini olib tashlaymiz
    await db.exec(`delete from public.league_rollovers`);
    // o'tgan hafta: Oltin (2) guruhi, 10 kishi, ballar 10..1
    const g = (await one<{ id: number }>(`insert into public.league_groups (week_start, tier, size) values (public.league_week() - 7, 2, 10) returning id`)).id;
    for (let i = 0; i < 10; i++) {
      const u = uid(12 + i);
      await db.query(`insert into public.league_members (week_start, user_id, group_id, tier) values (public.league_week() - 7, $1, $2, 2)`, [u, g]);
      await db.query(`insert into public.league_players (user_id, tier) values ($1, 2)`, [u]);
      await answer(u, 10 - i, true);
    }
    expect((await one<{ n: number }>(`select public.league_rollover(public.league_week() - 7) as n`)).n).toBe(6);
    const tiers = (await db.query<{ tier: number }>(`select p.tier from public.league_players p join unnest($1::uuid[]) with ordinality u(id, k) on u.id = p.user_id order by k`,
      [Array.from({ length: 10 }, (_, i) => uid(12 + i))])).rows.map((r) => r.tier);
    expect(tiers).toEqual([3, 3, 3, 2, 2, 2, 2, 1, 1, 1]);
    expect((await one<{ n: number }>(`select public.league_rollover(public.league_week() - 7) as n`)).n).toBe(0);
    // yangi haftada yangi darajasi bilan qo'shiladi va o'tgan hafta natijasini ko'radi
    await answer(uid(12), 1);
    expect(await myLeague(uid(12))).toMatchObject({ joined: true, tier: 3, last: { rank: 1, moved: 1 } });
    // joriy haftani yakunlab bo'lmaydi
    expect((await one<{ n: number }>(`select public.league_rollover(public.league_week()) as n`)).n).toBe(0);
  });

  it("mijoz liga jadvallarini o'qiy olmaydi va yakunlashni chaqira olmaydi", async () => {
    await expect(asUser(db, uid(1), () => db.query(`select * from public.league_members`))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, uid(1), () => db.query(`select public.league_rollover(null)`))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, uid(1), () => db.query(`select * from public.league_scores(1)`))).rejects.toThrow(/permission denied/);
  });
});

describe("e'lonlar", () => {
  let live: number, draft: number, prem: number, later: number;
  beforeAll(async () => {
    const ins = async (v: string) => (await one<{ id: number }>(`insert into public.announcements (title, body, tag, status, audience, starts_at, carousel) values ${v} returning id`)).id;
    live = await ins(`('2-tur chempionat', '30 savol', 'musobaqa', 'active', 'all', now() - interval '1 hour', true)`);
    draft = await ins(`('Qoralama e''lon', '', 'yangilik', 'draft', 'all', now(), false)`);
    prem = await ins(`('Faqat Premium', '', 'aksiya', 'active', 'premium', now() - interval '1 hour', false)`);
    later = await ins(`('Ertaga', '', 'yangilik', 'active', 'all', now() + interval '1 day', false)`);
  });

  it("talaba faqat faol, vaqti kelgan va o'ziga mo'ljallangan e'lonni ko'radi; admin — hammasini", async () => {
    const mine = await asUser(db, uid(1), async () => (await db.query<{ id: number }>(`select id from public.announcements order by id`)).rows.map((r) => Number(r.id)));
    expect(mine).toEqual([live]);
    const all = await asUser(db, ADMIN, async () => (await db.query<{ id: number }>(`select id from public.announcements order by id`)).rows.length);
    expect(all).toBe(4);
    expect([draft, prem, later].every((x) => !mine.includes(x))).toBe(true);
  });

  it("Premium e'lon Premium foydalanuvchiga ko'rinadi", async () => {
    await db.query(`insert into public.subscriptions (user_id, starts_at, ends_at) values ($1, now() - interval '1 day', now() + interval '1 day')`, [uid(2)]);
    const ids = await asUser(db, uid(2), async () => (await db.query<{ id: number }>(`select id from public.announcements order by id`)).rows.map((r) => Number(r.id)));
    expect(ids).toEqual([live, prem]); // «all» ham, «premium» ham
  });

  it("ko'rish va bosish har foydalanuvchiga bir marta hisoblanadi; ko'rinmaydigan e'lon hisoblanmaydi", async () => {
    await asUser(db, uid(1), () => db.query(`select public.announcements_seen($1)`, [[live, draft]]));
    await asUser(db, uid(1), () => db.query(`select public.announcements_seen($1)`, [[live]]));
    await asUser(db, uid(1), () => db.query(`select public.announcement_click($1)`, [live]));
    await asUser(db, uid(1), () => db.query(`select public.announcement_click($1)`, [live]));
    await asUser(db, uid(3), () => db.query(`select public.announcement_click($1)`, [live]));
    expect(await one(`select views, clicks from public.announcements where id = $1`, [live])).toEqual({ views: 2, clicks: 2 });
    expect(await one(`select views from public.announcements where id = $1`, [draft])).toEqual({ views: 0 });
  });

  it("talaba e'lon yarata olmaydi, hisoblagichni o'zgartira olmaydi", async () => {
    await expect(asUser(db, uid(1), () => db.query(`insert into public.announcements (title) values ('Soxta e''lon')`))).rejects.toThrow(/row-level security/);
    await expect(asUser(db, ADMIN, () => db.query(`update public.announcements set views = 999 where id = $1`, [live]))).rejects.toThrow(/permission denied/);
    await asUser(db, uid(1), () => db.query(`update public.announcements set title = 'Buzildi' where id = $1`, [live]));
    expect(await one(`select title from public.announcements where id = $1`, [live])).toEqual({ title: "2-tur chempionat" });
  });

  it("noto'g'ri amal (oddiy sayt havolasi) qabul qilinmaydi — faqat ilova yo'li yoki Mini App", async () => {
    await expect(db.query(`insert into public.announcements (title, action) values ('Havola', 'https://doyse.uz')`)).rejects.toThrow(/check/);
    await db.query(`insert into public.announcements (title, action) values ('Doyse', 'tg:doyse_uz_bot?startapp=src_aplus')`);
  });
});
