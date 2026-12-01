import "server-only";
import type { AplusAction } from "@doyse/api";
import { requestExtension } from "@/lib/billing";
import { personalCourseInvite } from "@/lib/course-tg";
import { quizRanking } from "@/lib/dars";
import { darsGroupIds } from "@/lib/dars-roles";
import { attendance } from "@/lib/social";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Mini App «Dars» a'zo resurslari (egasi 01.12, 20-poll) — A+ saytidagi app/dars sahifalarining server-server ko'rinishi:
 * maxsus topshiriqlar, jonli quiz tahlili, davomat, ustozga savol, Telegram guruhga kirish, muddat uzaytirish.
 */
type Body = Record<string, unknown>;
const int = (v: unknown) => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const day0 = () => new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })}T00:00:00+05:00`).toISOString();

async function myGroup(uid: string) {
  const { data } = await createSupabaseAdmin().from("group_members").select("group_id, paid_until, ext_requested_at").eq("user_id", uid).limit(1)
    .maybeSingle<{ group_id: number; paid_until: string | null; ext_requested_at: string | null }>();
  return data;
}

async function extra(uid: string, tg: number, gid: number) {
  const admin = createSupabaseAdmin();
  const since = new Date(Date.now() - 60 * 864e5).toISOString();
  const [{ data: asg }, { data: g }, { data: cq }] = await Promise.all([
    admin.from("assignments").select("id, title, question_count, due_at").eq("group_id", gid).is("course_item_id", null).gt("created_at", since)
      .order("created_at", { ascending: false }).limit(12).returns<{ id: number; title: string; question_count: number; due_at: string | null }[]>(),
    admin.from("groups").select("tg_chat_id").eq("id", gid).maybeSingle<{ tg_chat_id: number | null }>(),
    admin.from("care_questions").select("id, name, body, answered_at, user_id").eq("group_id", gid).order("created_at", { ascending: false }).limit(15)
      .returns<{ id: number; name: string; body: string; answered_at: string | null; user_id: string | null }[]>(),
  ]);
  const chat = g?.tg_chat_id ?? null;
  const ids = (asg ?? []).map((a) => a.id), qids = (cq ?? []).map((q) => q.id);
  const [{ data: att }, { data: votes }, davomat, { data: qz }] = await Promise.all([
    ids.length ? admin.from("attempts").select("assignment_id, finished_at").eq("user_id", uid).in("assignment_id", ids) : Promise.resolve({ data: [] }),
    qids.length ? admin.from("care_question_votes").select("question_id, user_id").in("question_id", qids) : Promise.resolve({ data: [] }),
    attendance(tg || null, chat != null ? [chat] : []).catch(() => []),
    chat != null ? admin.from("group_quizzes").select("id, title, total, started_at").eq("chat_id", chat).eq("status", "done").order("started_at", { ascending: false }).limit(10)
      .returns<{ id: number; title: string; total: number; started_at: string }[]>() : Promise.resolve({ data: [] }),
  ]);
  const done = new Set(((att ?? []) as { assignment_id: number; finished_at: string | null }[]).filter((a) => a.finished_at).map((a) => a.assignment_id));
  const V = (votes ?? []) as { question_id: number; user_id: string }[];
  return {
    ok: 1,
    tasks: (asg ?? []).map((a) => ({ ...a, done: done.has(a.id) })),
    attendance: davomat,
    quizzes: qz ?? [],
    telegram: chat != null,
    questions: (cq ?? []).map((q) => ({ id: q.id, name: q.name, body: q.body, answered: Boolean(q.answered_at), mine: q.user_id === uid, votes: V.filter((v) => v.question_id === q.id).length, voted: V.some((v) => v.question_id === q.id && v.user_id === uid) }))
      .sort((a, b) => b.votes - a.votes),
  };
}

/** Yakunlangan jonli quiz: savollar, to'g'ri javob, izoh, mening javobim — faqat o'z guruhi chatidagi quiz */
async function quiz(uid: string, tg: number, id: number) {
  const admin = createSupabaseAdmin();
  const { data: q } = await admin.from("group_quizzes").select("id, chat_id, title, status, total").eq("id", id)
    .maybeSingle<{ id: number; chat_id: number; title: string; status: string; total: number }>();
  const gids = await darsGroupIds(uid);
  const { data: g } = q ? await admin.from("groups").select("id").eq("tg_chat_id", q.chat_id).in("id", gids.length ? gids : [0]).limit(1) : { data: null };
  if (!q || q.status !== "done" || !g?.length) return { err: "not_found" };
  const [ranking, { data: polls }] = await Promise.all([
    quizRanking(q.id),
    admin.from("group_quiz_polls").select("poll_id, idx, correct, question, options, explanation").eq("quiz_id", q.id).order("idx")
      .returns<{ poll_id: string; idx: number; correct: number; question: string | null; options: string[] | null; explanation: string | null }[]>(),
  ]);
  const { data: my } = tg && polls?.length
    ? await admin.from("group_quiz_answers").select("poll_id, option").eq("tg_user_id", tg).in("poll_id", polls.map((p) => p.poll_id))
    : { data: [] };
  const mine = new Map(((my ?? []) as { poll_id: string; option: number }[]).map((a) => [a.poll_id, a.option]));
  return {
    ok: 1, title: q.title, total: q.total,
    top: ranking.slice(0, 10).map((r) => ({ name: r.name, ok: r.ok, me: r.tgId === tg })),
    my_place: ranking.findIndex((r) => r.tgId === tg) + 1 || null,
    polls: (polls ?? []).filter((p) => p.question).map((p) => ({ n: p.idx, q: p.question, o: p.options ?? [], c: p.correct, e: p.explanation, my: mine.get(p.poll_id) ?? null })),
  };
}

export async function darsExtra(a: AplusAction, b: Body, me: { id: string; full_name: string }, tg: number) {
  if (!["dars.extra", "dars.quiz", "dars.tg", "dars.ext", "dars.ask", "dars.vote"].includes(a)) return null;
  const uid = me.id, admin = createSupabaseAdmin();
  const m = await myGroup(uid);
  if (!m) return { err: "no_group" };
  switch (a) {
    case "dars.extra":
      return { ...(await extra(uid, tg, m.group_id)), ext_requested: Boolean(m.ext_requested_at), paid_until: m.paid_until };
    case "dars.quiz": {
      const id = int(b.id);
      return id ? quiz(uid, tg, id) : { err: "id" };
    }
    case "dars.tg": {
      const { data: g } = await admin.from("groups").select("tg_chat_id").eq("id", m.group_id).maybeSingle<{ tg_chat_id: number | null }>();
      const url = await personalCourseInvite(me.full_name || "A+ o'quvchi", g?.tg_chat_id);
      return url ? { ok: 1, url } : { err: "tg" };
    }
    case "dars.ext":
      return { ok: 1, message: await requestExtension(m.group_id, uid) };
    case "dars.ask": {
      const body = String(b.body ?? "").trim().slice(0, 800);
      if (body.length < 5) return { ok: false, reason: "short" };
      if (!tg) return { ok: false, reason: "tg" };
      const { count } = await admin.from("care_questions").select("id", { count: "exact", head: true }).eq("user_id", uid).gte("created_at", day0());
      if ((count ?? 0) >= 3) return { ok: false, reason: "limit" };
      await admin.from("care_questions").insert({ group_id: m.group_id, tg_user_id: tg, user_id: uid, body, name: b.anon ? "Anonim" : me.full_name.slice(0, 120) || "Talaba" });
      return { ok: 1 };
    }
    case "dars.vote": {
      const id = int(b.id);
      if (!id) return { err: "id" };
      const { data: q } = await admin.from("care_questions").select("group_id").eq("id", id).maybeSingle<{ group_id: number }>();
      if (q?.group_id !== m.group_id) return { err: "not_found" };
      const { error } = await admin.from("care_question_votes").insert({ question_id: id, user_id: uid });
      if (error) await admin.from("care_question_votes").delete().eq("question_id", id).eq("user_id", uid); // ikkinchi bosish — qaytarib olish
      return { ok: 1 };
    }
  }
  return null;
}
