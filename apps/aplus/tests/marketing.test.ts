// Marketing avtomatikasi: musobaqa natijalari (SQL + matn), kunlik hisobot.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { contestResultsText, dailyReportText, type ContestSummary, type DailyReport } from "@/lib/marketing-text";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
async function user(name: string, visible = true) {
  const id = `00000000-0000-0000-0000-0000000034${String(++n).padStart(2, "0")}`;
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `m${n}@x.uz`, JSON.stringify({ full_name: name })]);
  await db.query(`update public.profiles set full_name = $2, leaderboard_visible = $3 where id = $1`, [id, name, visible]);
  return id;
}

beforeAll(async () => {
  db = await createTestDb();
  const a = await user("Ali Valiyev"), b = await user("Laylo Karimova"), c = await user("Yashirin Odam", false), d = await user("Bobur");
  await db.exec(`
    insert into public.contests (id, title, question_ids, starts_at, ends_at, is_premium) values
      (101, 'Shanba oqshomi', '{1,2,3,4,5}', now() - interval '3 hours', now() - interval '1 hour', false),
      (102, 'Kelgusi', '{1}', now() + interval '1 day', now() + interval '2 days', false),
      (103, 'Eski', '{1}', now() - interval '10 days', now() - interval '9 days', false);
  `);
  for (const [u, rank, correct] of [[a, 1, 5], [b, 2, 4], [c, 2, 4], [d, 4, 1]] as const) {
    await db.query(`insert into public.contest_entries (contest_id, user_id, rank, correct) values (101, $1, $2, $3)`, [u, rank, correct]);
  }
});

describe("musobaqa natijalari", () => {
  it("faqat yaqinda tugagan va e'lon qilinmaganlar", async () => {
    const { rows } = await db.query<{ id: string }>(`select id from public.contests_to_announce()`);
    expect(rows.map((r) => Number(r.id))).toEqual([101]);
    await db.exec(`update public.contests set results_posted_at = now() where id = 101`);
    expect((await db.query(`select id from public.contests_to_announce()`)).rows).toEqual([]);
  });

  it("xulosa: qatnashchilar, o'rtacha, top — qisqa ism, yashirganlar 'Ishtirokchi'", async () => {
    const s = (await db.query<{ s: ContestSummary }>(`select public.contest_summary(101) s`)).rows[0].s;
    expect(Number(s.participants)).toBe(4);
    expect(Number(s.avg)).toBe(3.5);
    expect(s.top.map((t) => [t.rank, t.name, t.correct])).toEqual([[1, "Ali V.", 5], [2, "Ishtirokchi", 4], [2, "Laylo K.", 4], [4, "Bobur", 1]]);
    const text = contestResultsText({ ...s, participants: Number(s.participants), avg: Number(s.avg) });
    expect(text).toContain("🥇 Ali V. — <b>5</b>");
    expect(text).toContain("4. Bobur");
    expect(text).toContain("Qatnashdi: <b>4</b> kishi · 5 ta savol");
  });

  it("kunlik hisobot SQL'i ishlaydi va matnga aylanadi", async () => {
    const r = (await db.query<{ r: DailyReport }>(`select public.admin_daily_report() r`)).rows[0].r;
    expect(Number(r.users_total)).toBe(4);
    const text = dailyReportText({ ...r, sources: [{ source: "organic", n: 3 }, { source: "kanal_quiz", n: 2 }], pending: 1 });
    expect(text).toContain("to‘g‘ridan — 3, kanal_quiz — 2");
    expect(text).toContain("Tekshirilmagan chek: <b>1</b>");
  });
});

describe("yakshanba chempionati", () => {
  it("keyingi yakshanba 20:00 yaratiladi, kanal e'loni 12:00 da; takror chaqiruv — yangi yo'q", async () => {
    // yaqin kunlardagi boshqa musobaqalar (oldingi testlardagi) yaratishga to'sqinlik qiladi — sanaga bog'liq bo'lmasin
    await db.exec(`delete from public.contests where starts_at > now() - interval '9 days' and starts_at < now() + interval '9 days'`);
    await db.exec(`insert into public.questions (type, stem, answer, status) select 'single', 'Q' || g, '{"index":0}', 'published' from generate_series(1, 50) g`);
    const id = (await db.query<{ id: string | null }>(`select public.ensure_weekly_contest('@k') id`)).rows[0].id;
    expect(id).not.toBeNull();
    const { rows } = await db.query<{ kind: string; dow: number; hh: number; n: number; mins: number; prem: boolean }>(`
      select kind, extract(isodow from starts_at at time zone 'Asia/Tashkent')::int dow, extract(hour from starts_at at time zone 'Asia/Tashkent')::int hh,
        coalesce(array_length(question_ids, 1), 0) n, extract(epoch from ends_at - starts_at)::int / 60 mins, is_premium prem
      from public.contests where id = $1`, [id]);
    expect(rows[0]).toMatchObject({ kind: "weekly", dow: 7, hh: 20, mins: 90, prem: false });
    const post = (await db.query<{ hh: number; text: string }>(
      `select extract(hour from send_at at time zone 'Asia/Tashkent')::int hh, text from public.channel_posts where chat = '@k' order by id desc limit 1`,
    )).rows[0];
    expect(post.hh).toBe(12);
    expect(post.text).toContain("1 oylik Premium");
    expect((await db.query<{ id: string | null }>(`select public.ensure_weekly_contest('@k') id`)).rows[0].id).toBeNull();
  });

  it("g'olib(lar)ga 30 kun Premium bir marta, faqat haftalik va yakunlangan musobaqada", async () => {
    const w = await user("Golib Bir");
    await db.exec(`insert into public.contests (id, title, question_ids, starts_at, ends_at, is_premium, kind, finalized)
      values (201, 'Yakshanba', '{1}', now() - interval '3 hours', now() - interval '2 hours', false, 'weekly', true)`);
    await db.query(`insert into public.contest_entries (contest_id, user_id, rank, correct) values (201, $1, 1, 40)`, [w]);
    const first = (await db.query<{ w: string[] }>(`select public.award_weekly_prize(201) w`)).rows[0].w;
    expect(first).toEqual([w]);
    expect((await db.query<{ w: string[] }>(`select public.award_weekly_prize(201) w`)).rows[0].w).toEqual([]);
    expect((await db.query<{ w: string[] }>(`select public.award_weekly_prize(101) w`)).rows[0].w).toEqual([]); // haftalik emas
    const { rows } = await db.query<{ src: string }>(`select source src from public.subscriptions where user_id = $1`, [w]);
    expect(rows.map((r) => r.src)).toEqual(["prize"]);
  });

  it("bugungi musobaqalar ro'yxati va matn", async () => {
    const { contestTodayText } = await import("@/lib/marketing-text");
    expect(contestTodayText({ title: "Yakshanba <b>", time: "20:00", questions: 45, weekly: true })).toContain("Yakshanba &lt;b&gt;");
    await db.exec(`insert into public.contests (id, title, question_ids, starts_at, ends_at, is_premium)
      values (301, 'Bugun', '{1}', now() + interval '1 minute', now() + interval '2 hours', false)`);
    const ids = (await db.query<{ id: string }>(`select id from public.contests_to_broadcast()`)).rows.map((r) => Number(r.id));
    // Toshkent kun oxiriga 1 daqiqadan kam qolgan bo'lsa ertangi kunga o'tadi — bunday holatni tekshirmaymiz
    if ((new Date().getUTCHours() + 5) % 24 !== 23) expect(ids).toContain(301);
  });
});

describe("sinov tugashi — shaxsiy natija", () => {
  it("trial_progress: sinovdan keyingi javoblar va eng yaxshi sinov", async () => {
    const u = await user("Sinov Qiluvchi");
    await db.query(`update public.profiles set trial_used_at = now() - interval '2 days' where id = $1`, [u]);
    const { rows: q } = await db.query<{ id: number }>(`insert into public.questions (type, stem, answer, status) values ('single', 'T', '{"index":0}', 'published') returning id`);
    const { rows: a } = await db.query<{ id: string }>(
      `insert into public.attempts (user_id, mode, question_ids, finished_at, scaled_score, grade) values ($1, 'mock', '{}', now(), 38, null) returning id`, [u]);
    await db.query(`insert into public.attempt_answers (attempt_id, question_id, response, is_correct) values ($1, $2, '{}', true)`, [a[0].id, q[0].id]);
    const p = (await db.query<{ p: { answers: number; accuracy: number; mocks: number; best_scaled: number; best_grade: string | null } }>(
      `select public.trial_progress($1) p`, [u])).rows[0].p;
    expect(Number(p.answers)).toBe(1);
    expect(Number(p.accuracy)).toBe(100);
    expect(Number(p.mocks)).toBe(1);
    expect(Number(p.best_scaled)).toBe(38);
  });

  it("matn: C gacha qolgan ball, sinov ishlanmagan holat, bo'sh holat", async () => {
    const { trialProgressText } = await import("@/lib/marketing-text");
    expect(trialProgressText({ answers: 120, accuracy: 64, mocks: 1, best_scaled: 38, best_grade: null }))
      .toContain("C darajasigacha <b>8</b> ball qoldi");
    expect(trialProgressText({ answers: 120, accuracy: 64, mocks: 1, best_scaled: 52, best_grade: "C+" })).toContain("<b>C+</b> · 52 / 75");
    expect(trialProgressText({ answers: 30, accuracy: null, mocks: 0, best_scaled: null, best_grade: null })).toContain("hali ishlamadingiz");
    expect(trialProgressText({ answers: 0, accuracy: null, mocks: 0, best_scaled: null, best_grade: null })).toBe("");
    expect(trialProgressText(null)).toBe("");
    expect(trialProgressText({ answers: 34, accuracy: 82, mocks: 1, best_scaled: 0, best_grade: null })).toContain("hali ishlamadingiz");
  });
});

describe("sinov tugashi: zaif mavzular", () => {
  it("zaif mavzular va yana nechtasi ko'rsatiladi", async () => {
    const { trialProgressText } = await import("@/lib/marketing-text");
    const t = trialProgressText({ answers: 40, accuracy: 55, mocks: 0, best_scaled: null, best_grade: null, weak: ["Mehnat kodeksi", "Soliq <kodeksi>"], weak_count: 5 });
    expect(t).toContain("<b>Mehnat kodeksi, Soliq &lt;kodeksi&gt;</b> va yana 3 ta");
  });
});
