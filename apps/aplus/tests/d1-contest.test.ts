// D1: musobaqa / liga / reyting RPC lari Postgres (asl plpgsql) bilan bir xil (tests/helpers/parity.ts)
import { beforeAll, describe, expect, it } from "vitest";
import { leagueWeek, RPCS_CONTEST } from "../src/lib/d1/rpc/contest";
import { norm, parity } from "./helpers/parity";

let P: Awaited<ReturnType<typeof parity>>;
const id = (n: number) => `00000000-0000-0000-0000-00000000c${String(n).padStart(3, "0")}`;
const [A, B, C, D, E, ADM] = [1, 2, 3, 4, 5, 6].map(id);
const K1A = "00000000-0000-0000-0000-0000000ca001"; // tugagan musobaqa urinishlari
const K1B = "00000000-0000-0000-0000-0000000ca002";
const K1C = "00000000-0000-0000-0000-0000000ca003";
let Q: number[] = [];
let K1 = 0; // tugagan, haftalik
let K2 = 0; // davom etmoqda
let K3 = 0; // bugun boshlanadi
let week = "";

/** PGlite numeric/bigint ni matn qilib qaytarishi mumkin — sonlar bir xil ko'rinishda */
const nums = (x: unknown): unknown => JSON.parse(JSON.stringify(norm(x), (_k, v) => (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v)));
const same = (r: { pg: { data: unknown; error: string | null }; d1: { data: unknown; error: string | null } }, msg: string) => {
  expect(r.d1.error ? `xato: ${r.d1.error}` : "ok", `${msg} (pg: ${r.pg.error})`).toBe(r.pg.error ? `xato: ${r.d1.error}` : "ok");
  expect(nums(r.d1.data), msg).toEqual(nums(r.pg.data));
};
/** parity.ts: asUser jwt sub ni sessiyaga yozadi — uid null chaqiruvdan oldin tozalanadi */
const rpc = async (fn: string, args: Record<string, unknown> = {}, uid: string | null = null) => {
  if (!uid) await P.pg.query(`select set_config('request.jwt.claim.sub', '', false)`);
  return P.rpc(fn, args, uid);
};
const sorted = (x: unknown) => [...(nums(x) as unknown[])].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

beforeAll(async () => {
  P = await parity({ rpcs: RPCS_CONTEST });
  const q = P.pg.query.bind(P.pg);
  const names = ["Anvar Aliyev", "Botir Bek", "Ciro", "Dilshod Davron", "Eldor Ergash", "Admin"];
  for (const [i, u] of [A, B, C, D, E, ADM].entries()) {
    await q(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [u, `${u.slice(-4)}@x.uz`, JSON.stringify({ full_name: names[i] })]);
  }
  await q(`update profiles set role = 'admin' where id = $1`, [ADM]);
  await q(`update profiles set telegram_id = 1000 + right(id::text, 1)::int, bot_enabled = true, region = 'Toshkent' where id in ($1, $2, $3)`, [A, B, C]);
  await q(`update profiles set leaderboard_visible = false, region = 'Samarqand' where id = $1`, [B]);
  await q(`update profiles set streak_days = 4, last_active_on = (now() at time zone 'Asia/Tashkent')::date - 3 where id in ($1, $2)`, [D, E]);
  await q(`update profiles set streak_days = 2, last_active_on = (now() at time zone 'Asia/Tashkent')::date where id = $1`, [A]);
  await q(`insert into subscriptions (user_id, plan, starts_at, ends_at, source) values ($1, 'premium', now() - interval '1 day', now() + interval '9 days', 'doyse')`, [C]);
  Q = (await q<{ id: number }>(`select id from questions where status = 'published' and pool = 'practice' and type = 'single' order by id limit 40`)).rows.map((r) => Number(r.id));
  week = String((await q<{ w: string }>(`select public.league_week()::text w`)).rows[0].w);

  // Mashq javoblari: shu hafta (reyting) va o'tgan hafta (liga yakuni)
  const practice = async (u: string, n: number, ok: number, when: string) => {
    const at = (await q<{ id: string }>(`insert into attempts (user_id, mode, question_ids, started_at) values ($1, 'practice', $2, ${when}) returning id`, [u, Q.slice(0, n)])).rows[0].id;
    for (let i = 0; i < n; i++) {
      await q(`insert into attempt_answers (attempt_id, question_id, response, is_correct, answered_at) values ($1, $2, '{}', $3, ${when})`, [at, Q[i], i < ok]);
    }
  };
  await practice(A, 30, 25, "now()");
  await practice(B, 25, 20, "now()");
  await practice(C, 22, 22, "now()");
  await practice(D, 5, 3, "now()");
  const lastWeek = `(public.league_week() - 4)::timestamp at time zone 'Asia/Tashkent'`;
  await practice(A, 10, 8, lastWeek);
  await practice(B, 10, 2, lastWeek);
  await practice(D, 10, 6, lastWeek);
  // O'tgan hafta liga guruhi (tier 1, 5 a'zo) — my_league uni yakunlaydi
  const g = (await q<{ id: number }>(`insert into league_groups (week_start, tier, size) values (public.league_week() - 7, 1, 5) returning id`)).rows[0].id;
  for (const [i, u] of [A, B, C, D, E].entries()) {
    await q(`insert into league_members (week_start, user_id, group_id, tier, joined_at) values (public.league_week() - 7, $1, $2, 1, now() - interval '9 days' + $3 * interval '1 minute')`, [u, g, i]);
  }

  // K1: tugagan haftalik musobaqa, 5 savol, javoblar hali baholanmagan
  K1 = (await q<{ id: number }>(`insert into contests (title, question_ids, starts_at, ends_at, kind, is_premium) values ('K1', $1, now() - interval '3 hours', now() - interval '1 hour', 'weekly', false) returning id`, [Q.slice(0, 5)])).rows[0].id;
  for (const [u, at, dur, flag] of [[A, K1A, 100, true], [B, K1B, 200, false], [C, K1C, 100, false]] as const) {
    await q(`insert into attempts (id, user_id, mode, question_ids, started_at, deadline_at, flagged) values ($1, $2, 'contest', $3, now() - interval '170 minutes', now() - interval '1 hour', $4)`, [at, u, Q.slice(0, 5), flag]);
    for (const qq of Q.slice(0, 5)) await q(`insert into attempt_answers (attempt_id, question_id, response, answered_at) values ($1, $2, '{}', now() - interval '2 hours')`, [at, qq]);
    await q(`insert into contest_entries (contest_id, user_id, attempt_id, duration_sec) values ($1, $2, $3, $4)`, [K1, u, at, dur]);
  }
  K2 = (await q<{ id: number }>(`insert into contests (title, question_ids, starts_at, ends_at, duration_min, shuffle_first, is_premium, require_telegram) values ('K2', $1, now() - interval '1 hour', now() + interval '1 hour', 30, 3, true, true) returning id`, [Q.slice(0, 6)])).rows[0].id;
  K3 = (await q<{ id: number }>(`insert into contests (title, question_ids, starts_at, ends_at, kind) values ('K3', $1, now() + interval '1 minute', now() + interval '2 minutes', 'weekly') returning id`, [Q.slice(0, 7)])).rows[0].id;

  // Guruh viktorinasi
  const gq = (await q<{ id: number }>(`insert into group_quizzes (chat_id, title) values (-100, 'GQ') returning id`)).rows[0].id;
  for (const p of ["p1", "p2"]) await q(`insert into group_quiz_polls (poll_id, quiz_id, idx, correct) values ($1, $2, 0, 0)`, [p, gq]);
  for (const [p, tg, name, un, ok] of [["p1", 1, "Ali", null, true], ["p2", 1, "Ali", null, true], ["p1", 2, "", "vali", false], ["p2", 2, "", "vali", true], ["p1", 3, "", null, false]] as const) {
    await q(`insert into group_quiz_answers (poll_id, tg_user_id, name, username, option, is_correct) values ($1, $2, $3, $4, 0, $5)`, [p, tg, name, un, ok]);
  }
  await P.copy();
}, 180_000);

describe("D1 musobaqa RPC lari", () => {
  it("o'qish: participants, to_announce, to_broadcast, quiz_ranking, weekly_candidates", async () => {
    same(await rpc("contest_participants", { p_contest: K1 }), "contest_participants");
    same(await rpc("contests_to_announce"), "contests_to_announce");
    const b = await rpc("contests_to_broadcast");
    expect(sorted(b.d1.data)).toEqual(sorted(b.pg.data));
    expect((b.d1.data as unknown[]).length).toBe(1);
    same(await rpc("quiz_ranking", { p_quiz: 1 }), "quiz_ranking");
    for (const lim of [6, 1, null]) {
      const w = await rpc("weekly_candidates", { p_week: week, p_limit: lim });
      // limit order by siz — faqat soni (limit 1 da tanlov ixtiyoriy)
      expect((w.d1.data as unknown[]).length, `weekly_candidates ${lim}`).toBe((w.pg.data as unknown[]).length);
      if (lim !== 1) expect(sorted(w.d1.data)).toEqual(sorted(w.pg.data));
    }
    const w0 = await rpc("weekly_candidates", { p_week: week });
    expect(sorted(w0.d1.data)).toEqual(sorted(w0.pg.data));
  });

  it("contest_pick: invariantlar (soni, mavzu bo'yicha)", async () => {
    for (const [n, topic] of [[3, null], [20, null], [500, null], [null, null]] as const) {
      const r = await rpc("contest_pick", { p_n: n, p_topic: topic });
      expect((r.d1.data as number[]).length, `n=${n}`).toBe((r.pg.data as number[]).length);
    }
    const t = (await P.pg.query<{ t: number }>(`select topic_id t from questions where status = 'published' and pool = 'practice' and topic_id is not null group by topic_id order by count(*) desc limit 1`)).rows[0].t;
    const r = await rpc("contest_pick", { p_n: 10, p_topic: t });
    const ok = new Set((await P.pg.query<{ id: number }>(`select id from questions where id in (select public.topic_subtree($1)) or topic_id in (select public.topic_subtree($1))`, [t])).rows.map((x) => Number(x.id)));
    const d1 = r.d1.data as number[];
    expect(d1.length).toBe((r.pg.data as number[]).length);
    for (const x of d1) expect(ok.has(Number(x))).toBe(true);
  });

  it("start_contest / close_contest_attempt", async () => {
    for (const [args, label] of [
      [{ p_user: A, p_contest: 999999, p_premium: true }, "not_found"],
      [{ p_user: A, p_contest: K3, p_premium: true }, "not_started"],
      [{ p_user: A, p_contest: K1, p_premium: true }, "ended"],
      [{ p_user: A, p_contest: K2, p_premium: false }, "premium"],
      [{ p_user: D, p_contest: K2, p_premium: true }, "telegram"],
    ] as const) same(await rpc("start_contest", args), label);
    const s1 = await rpc("start_contest", { p_user: A, p_contest: K2, p_premium: true });
    expect((s1.d1.data as { ok: boolean }).ok).toBe(true);
    const s2 = await rpc("start_contest", { p_user: A, p_contest: K2, p_premium: null });
    expect(s2.d1.data).toEqual(s1.d1.data); // takror — o'sha urinish
    expect(s2.pg.data).toEqual(s1.pg.data);
    const snap = `select a.mode, a.deadline_at, a.finished_at, json_array_length(a.question_ids::json) n, e.duration_sec, e.finished_at ef
      from contest_entries e join attempts a on a.id = e.attempt_id where e.contest_id = ? and e.user_id = ?`;
    // PG massiv → json uchun to_json
    const sq = async () => {
      const pg = (await P.pg.query(snap.replace("a.question_ids::json", "to_json(a.question_ids)").replace("?", "$1").replace("?", "$2"), [K2, A])).rows;
      const d1 = await P.d1.all(snap.replace("a.question_ids::json", "a.question_ids"), [K2, A]);
      return { pg: nums(pg), d1: nums(d1) };
    };
    let s = await sq();
    expect(s.d1).toEqual(s.pg);
    // shuffle_first=3: birinchi 3 tasi aralashadi, qolgani joyida
    const ids = JSON.parse(String((await P.d1.all(`select question_ids from attempts where id = ?`, [(s1.d1.data as { id: string }).id]))[0].question_ids)) as number[];
    expect([...ids.slice(0, 3)].sort()).toEqual([...Q.slice(0, 3)].sort());
    expect(ids.slice(3)).toEqual(Q.slice(3, 6));

    const pgId = (s1.pg.data as { id: string }).id;
    const d1Id = (s1.d1.data as { id: string }).id;
    const close = async (u: string) => ({
      pg: (await P.pg.query<{ r: unknown }>(`select public.close_contest_attempt($1, $2) r`, [u, pgId])).rows[0].r,
      d1: await RPCS_CONTEST.close_contest_attempt(P.d1, { p_user: u, p_attempt: d1Id }, { uid: null }),
    });
    let c = await close(B);
    expect(c.d1).toEqual(c.pg);
    c = await close(A);
    expect(c.d1).toEqual(c.pg);
    c = await close(A);
    expect(c.d1).toEqual(c.pg);
    s = await sq();
    expect(s.d1).toEqual(s.pg);
  });

  it("finish → finalize → results/summary → mukofotlar", async () => {
    same(await rpc("finish_contest_attempt", { p_attempt: "00000000-0000-0000-0000-0000000cffff", p_results: [] }), "finish not_found");
    const res = (n: number) => Q.slice(0, 5).map((q, i) => ({ q, correct: i < n }));
    same(await rpc("finalize_contest", { p_contest: K1 }), "finalize ungraded");
    same(await rpc("finish_contest_attempt", { p_attempt: K1A, p_results: res(5) }), "finish A");
    same(await rpc("finish_contest_attempt", { p_attempt: K1A, p_results: res(1) }), "finish A again");
    same(await rpc("finish_contest_attempt", { p_attempt: K1B, p_results: [...res(5).slice(0, 3), { q: Q[3], correct: "f" }] }), "finish B (qisman)");
    same(await rpc("finish_contest_attempt", { p_attempt: K1C, p_results: res(5) }), "finish C");
    const s1 = await P.snap(`select a.id, a.finished_at, a.correct_count, a.raw_score, e.correct, e.score, e.duration_sec, e.finished_at ef
      from attempts a join contest_entries e on e.attempt_id = a.id where e.contest_id = ? order by a.id`, [K1]);
    expect(nums(s1.d1)).toEqual(nums(s1.pg));
    const s2 = await P.snap(`select attempt_id, question_id, is_correct, points from attempt_answers where attempt_id in (?, ?, ?) order by 1, 2`, [K1A, K1B, K1C]);
    expect(nums(s2.d1)).toEqual(nums(s2.pg));

    same(await rpc("contest_results", { p_contest: K1 }, A), "results before finalize");
    same(await rpc("award_weekly_prize", { p_contest: K1 }), "prize before finalize");
    same(await rpc("finalize_contest", { p_contest: K1 }), "finalize");
    same(await rpc("finalize_contest", { p_contest: K1 }), "finalize again");
    same(await rpc("finalize_contest", { p_contest: K2 }), "finalize not_ended");
    const r = await P.snap(`select user_id, rank from contest_entries where contest_id = ? order by user_id`, [K1]);
    expect(r.d1).toEqual(r.pg);

    for (const [args, uid] of [[{ p_contest: K1 }, A], [{ p_contest: K1 }, null], [{ p_contest: K1, p_limit: 1 }, B], [{ p_contest: K1, p_limit: null }, null]] as const) {
      same(await rpc("contest_results", args, uid), `results ${JSON.stringify(args)} ${uid}`);
    }
    same(await rpc("contest_summary", { p_contest: K1 }), "summary");
    same(await rpc("contest_summary", { p_contest: K3 }), "summary empty");
    same(await rpc("contest_summary", { p_contest: 999999 }), "summary none");

    const w = await rpc("award_weekly_prize", { p_contest: K1 });
    expect(sorted(w.d1.data)).toEqual(sorted(w.pg.data));
    expect(w.d1.data).toEqual([C]); // A belgilangan (flagged) — avtomatik emas
    same(await rpc("award_weekly_prize", { p_contest: K1 }), "prize again");
    for (const [args, label] of [
      [{ p_admin: A, p_contest: K1, p_user: A }, "forbidden"],
      [{ p_admin: ADM, p_contest: K1, p_user: C }, "not_winner"],
      [{ p_admin: ADM, p_contest: K1, p_user: A }, "ok"],
      [{ p_admin: ADM, p_contest: K1, p_user: A }, "done"],
    ] as const) same(await rpc("award_flagged_prize", args), `flagged ${label}`);
    const subs = await P.snap(`select user_id, source, starts_at, ends_at from subscriptions where source = 'prize' order by user_id`);
    expect(subs.d1).toEqual(subs.pg);
    expect(subs.d1).toHaveLength(2);
    const k = await P.snap(`select prize_awarded_at is not null p from contests where id = ?`, [K1]);
    expect(k.d1).toEqual(k.pg);
  });

  it("leaderboard / leaderboard_ranks / doyse_leaderboard", async () => {
    for (const [args, uid] of [
      [{ p_period: "week", p_region: null, p_limit: 50 }, A],
      [{ p_period: "week", p_region: null, p_limit: 1 }, C],
      [{ p_period: "week", p_region: "Toshkent", p_limit: 50 }, null],
      [{ p_period: "week" }, D],
      [{ p_period: "all", p_region: null, p_limit: 50 }, A],
    ] as const) same(await rpc("leaderboard", args, uid), `leaderboard ${JSON.stringify(args)}`);
    for (const p of ["week", "all"]) {
      const r = await rpc("leaderboard_ranks", { p_period: p });
      expect(sorted(r.d1.data), p).toEqual(sorted(r.pg.data));
    }
    same(await rpc("doyse_leaderboard", { p_user: C, p_period: "week" }), "doyse_leaderboard");
    const e = await rpc("doyse_leaderboard", { p_user: null, p_period: "week" });
    expect(!!e.d1.error).toBe(!!e.pg.error);
  });

  it("liga: my_league (o'tgan hafta yakuni + qo'shilish), league_rollover, doyse_league", async () => {
    same(await rpc("league_rollover", { p_week: week }), "rollover current week");
    same(await rpc("my_league", {}, null), "my_league anon");
    same(await rpc("my_league", {}, E), "my_league E (javobsiz)");
    const m = await rpc("my_league", {}, A);
    same(m, "my_league A");
    const mem = await P.snap(`select cast(week_start as text) w, user_id, tier, final_rank, final_score, moved from league_members order by w, user_id`);
    expect(mem.d1).toEqual(mem.pg);
    const pl = await P.snap(`select user_id, tier from league_players order by user_id`);
    expect(pl.d1).toEqual(pl.pg);
    same(await rpc("league_rollover", {}), "rollover again (done)");
    same(await rpc("doyse_league", { p_user: B }), "doyse_league B");
    same(await rpc("my_league", {}, A), "my_league A again");
    const gr = await P.snap(`select cast(week_start as text) w, tier, size from league_groups order by w, tier`);
    expect(gr.d1).toEqual(gr.pg);
    const e = await rpc("doyse_league", { p_user: null });
    expect(!!e.d1.error).toBe(!!e.pg.error);
  });

  it("ensure_weekly_contest (ikki marta) va reset_stale_streaks", async () => {
    const a = await rpc("ensure_weekly_contest", { p_chat: "@kanal" });
    expect(a.d1.data == null).toBe(a.pg.data == null);
    same(await rpc("ensure_weekly_contest", { p_chat: "@kanal" }), "ensure again");
    const c = await P.snap(`select title, starts_at, ends_at, is_premium, kind from contests where kind = 'weekly' and title like 'Yakshanba%'`);
    expect(c.d1).toEqual(c.pg);
    const pgPost = (await P.pg.query(`select chat, send_at, text, buttons from channel_posts`)).rows;
    const d1Post = (await P.d1.all(`select chat, send_at, text, buttons from channel_posts`)).map((r) => ({ ...r, buttons: JSON.parse(String(r.buttons)) }));
    expect(nums(d1Post)).toEqual(nums(pgPost));

    same(await rpc("reset_stale_streaks"), "reset_stale_streaks");
    const s = await P.snap(`select id, streak_days from profiles order by id`);
    expect(s.d1).toEqual(s.pg);
    same(await rpc("reset_stale_streaks"), "reset_stale_streaks again");
  });
});

describe("Toshkent haftasi chegaralari", () => {
  it("league_week: dushanba 00:00 Toshkent (= yakshanba 19:00 UTC) atrofida Postgres bilan bir xil", async () => {
    for (const t of ["2026-11-22T18:59:59.999Z", "2026-11-22T19:00:00.000Z", "2026-11-29T18:59:59Z", "2026-12-31T19:30:00Z", "2027-01-03T19:00:00Z", "2026-03-01T00:00:00Z"]) {
      const pg = (await P.pg.query<{ w: string }>(`select public.league_week($1::timestamptz)::text w`, [t])).rows[0].w;
      expect(leagueWeek(Date.parse(t)), t).toBe(pg);
    }
  });
});
