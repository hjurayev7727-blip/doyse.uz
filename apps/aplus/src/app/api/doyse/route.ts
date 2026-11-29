import { NextResponse, type NextRequest } from "next/server";
import { AplusRequest } from "@doyse/api";
import { resolveTelegramUser } from "@/lib/auth-telegram";
import { loadNews } from "@/lib/news";
import { finishMock, saveMockAnswer, startVariantMock } from "@/lib/mock-server";
import { QUESTION_COLUMNS, submitAnswer } from "@/lib/practice";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { applyPremiumSync, doyseSigOk, parsePremiumSync } from "@/lib/doyse-premium";
import { daysUntil, effectiveStreak } from "@/lib/dates";
import { examDate } from "@/lib/exam-date";
import { buildTodayPlan } from "@/lib/plan";
import { forecast } from "@/lib/readiness";
import { darsAction } from "./dars";
import { oyinAction } from "./oyin";
import { playAction } from "./play";

/**
 * doyse.uz platformasidagi «A+ Sertifikat» bo'limi (Doyse QURISH-REJA 2-bosqich, 75/100-qarorlar).
 * Faqat server-server: Doyse Worker telegram_id ni o'z sessiyasidan oladi va DOYSE_SSO_SECRET bilan chaqiradi.
 * Baholash va limitlar A+ ning o'z kodi bilan (mock-server.ts, practice.ts) — brauzer A+ ga to'g'ridan-to'g'ri ulanmaydi,
 * to'g'ri javob faqat javob yozilgandan keyin qaytadi (submitAnswer qoidasi).
 */
export const dynamic = "force-dynamic";

function secretOk(h: string | null) {
  const s = process.env.DOYSE_SSO_SECRET;
  if (!s || s.length < 32 || !h || h.length !== s.length) return false;
  let d = 0;
  for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ h.charCodeAt(i);
  return d === 0;
}
const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
const int = (v: unknown) => (Number.isInteger(v) && (v as number) > 0 ? (v as number) : null);
const bad = (e: string, status = 400) => NextResponse.json({ err: e }, { status });

async function userOf(tg: number, name: string) {
  const admin = createSupabaseAdmin();
  const find = () => admin.from("profiles").select("id, full_name, streak_days, last_active_on, diagnostic_at").eq("telegram_id", tg)
    .maybeSingle<{ id: string; full_name: string; streak_days: number | null; last_active_on: string | null; diagnostic_at: string | null }>();
  let { data } = await find();
  if (!data) {
    const r = await resolveTelegramUser(admin, { id: tg, first_name: name || "Talaba" } as Parameters<typeof resolveTelegramUser>[1]);
    if (!r.ok) return null;
    ({ data } = await find());
  }
  return data;
}

// A+ ning O'Z Premium'i (Doyse dan kelgan source='doyse' hisobsiz, migratsiya 116); 116 qo'llanmagan bo'lsa — user_is_premium
async function ownPremium(db: ReturnType<typeof createSupabaseAdmin>, uid: string) {
  const r = await db.rpc("aplus_own_premium", { p_user: uid });
  return r.error ? Boolean((await db.rpc("user_is_premium", { p_user: uid })).data) : Boolean(r.data);
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const b = (() => { try { return JSON.parse(raw) as Record<string, unknown> | null; } catch { return null; } })();
  // Doyse Premium/VIP/sinov → A+ (16.11 ko'prik): faqat imzoli so'rov (sir tanada ham, sarlavhada ham yuborilmaydi)
  if (request.headers.get("x-ap-sig")) {
    if (!(await doyseSigOk(raw, request.headers.get("x-ap-ts"), request.headers.get("x-ap-sig")))) return bad("auth", 401);
    const s = b?.a === "premium.sync" ? parsePremiumSync(b) : null;
    if (!s) return bad("arg");
    const r = await applyPremiumSync(s);
    return NextResponse.json(r, { status: "err" in r ? 500 : 200 });
  }
  if (!secretOk(request.headers.get("x-doyse-secret"))) return bad("auth", 401);
  const tg = Number(b?.tg);
  if (!b || !Number.isSafeInteger(tg) || tg <= 0) return bad("tg");
  if (b.a === "exists") {   // Doyse sayti: A+ da bormi — profil YARATMASDAN (userOf yaratadi)
    const db = createSupabaseAdmin();
    const { data: p } = await db.from("profiles").select("id, full_name").eq("telegram_id", tg).maybeSingle<{ id: string; full_name: string }>();
    if (!p) return NextResponse.json({ ok: 1, has: false });
    const own = await ownPremium(db, p.id);
    const { data: sub } = await db.from("subscriptions").select("ends_at").eq("user_id", p.id).neq("source", "doyse").order("ends_at", { ascending: false }).limit(1).maybeSingle<{ ends_at: string }>();
    return NextResponse.json({ ok: 1, has: true, name: p.full_name, own_premium: own, premium_until: sub?.ends_at ?? null });
  }
  // so'rov shakli Doyse bilan umumiy (packages/api): ro'yxatda yo'q amal — profil yaratilmasdan "action"
  const req = AplusRequest.safeParse({ tg, name: String(b.name ?? "").slice(0, 80), a: b.a, doyse_premium: b.doyse_premium === true });
  if (!req.success) return bad(req.error.issues.some((i) => i.path[0] === "tg") ? "tg" : "action");
  const { a } = req.data;
  const me = await userOf(tg, req.data.name);
  if (!me) return bad("user", 500);
  const uid = me.id, admin = createSupabaseAdmin();
  // bitta Premium (Doyse 24-poll): Doyse Worker sirli kalit bilan ishonchli; doyse_premium — faqat Doyse ning o'z obunasi
  const premium = Boolean((await admin.rpc("user_is_premium", { p_user: uid })).data) || req.data.doyse_premium;

  switch (a) {
    case "home": {
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
      const [vars, mocks, skills, docs, topics, groups, until, hub, prof, due, daily, usage, exam, news, own] = await Promise.all([
        admin.from("mock_variants").select("id, number, title, is_free").eq("is_active", true).order("number"),
        admin.from("attempts").select("id, variant_id, finished_at, scaled_score, grade, correct_count, started_at, deadline_at").eq("user_id", uid).eq("mode", "mock").order("started_at", { ascending: false }).limit(20),
        admin.from("topic_skill").select("unit, level, answered, correct").eq("user_id", uid),
        admin.from("documents").select("number, title, short_title"),
        admin.from("topics").select("id, title"),
        admin.from("group_members").select("group_id, paid_until, groups(name)").eq("user_id", uid),
        admin.from("subscriptions").select("ends_at").eq("user_id", uid).neq("source", "doyse").order("ends_at", { ascending: false }).limit(1).maybeSingle<{ ends_at: string }>(),
        process.env.YAGONA_ID === "1" ? admin.rpc("person_projects", { p_person: uid }).then((r) => r.data as { profile_no?: number } | null, () => null) : Promise.resolve(null),
        // Doyse Abituriyent (14.11 8-poll): Mini App «Bugun» sahifasi (app/page.tsx) bilan bir xil reja, kunlar, seriya va prognoz
        admin.from("profiles").select("diagnostic_at, streak_days, last_active_on").eq("id", uid).maybeSingle<{ diagnostic_at: string | null; streak_days: number; last_active_on: string | null }>(),
        admin.rpc("doyse_review_due", { p_user: uid }),
        admin.from("attempts").select("finished_at, started_at").eq("user_id", uid).eq("mode", "daily").order("started_at", { ascending: false }).limit(1).maybeSingle<{ finished_at: string | null; started_at: string }>(),
        admin.from("daily_usage").select("questions, day").eq("user_id", uid).order("day", { ascending: false }).limit(1).maybeSingle<{ questions: number; day: string }>(),
        examDate(),
        loadNews(admin, uid, 1).catch(() => []),
        ownPremium(admin, uid),
      ]);
      const dn = new Map((docs.data ?? []).map((d: { number: number; title: string; short_title: string | null }) => [`d${d.number}`, d.short_title || d.title]));
      const tn = new Map((topics.data ?? []).map((t: { id: number; title: string }) => [`t${t.id}`, t.title]));
      const sk = (skills.data ?? []).map((s: { unit: string; level: number; answered: number; correct: number }) => ({ ...s, title: dn.get(s.unit) || tn.get(s.unit) || s.unit }))
        .sort((x, y) => x.correct / Math.max(x.answered, 1) - y.correct / Math.max(y.answered, 1));
      const done = ((mocks.data ?? []) as { finished_at: string | null; scaled_score: number | null }[]).filter((m) => m.finished_at && m.scaled_score != null);
      const solved = new Set(done.map((m) => (m as { variant_id?: number }).variant_id));
      const nextVariant = ((vars.data ?? []) as { id: number; number: number; is_free: boolean }[]).find((v) => !solved.has(v.id) && (premium || v.is_free))?.number ?? null;
      const weakest = sk.find((s) => s.answered >= 3 && s.correct / s.answered < 0.6) ?? null;
      const reviewDue = Number(due.data ?? 0);
      const dailyToday = daily.data && new Date(daily.data.started_at).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }) === today ? daily.data : null;
      const plan = buildTodayPlan({
        premium, diagnosticDone: Boolean(prof.data?.diagnostic_at), reviewDue, usedToday: usage.data?.day === today ? usage.data.questions : 0,
        dailyDone: Boolean(dailyToday?.finished_at), weakestTitle: weakest?.title ?? null, lastMockAt: done[0]?.finished_at ?? null, nextVariant,
      });
      return NextResponse.json({
        plan, days_left: daysUntil(exam), streak: effectiveStreak(prof.data?.streak_days ?? 0, prof.data?.last_active_on ?? null),
        diagnostic_done: Boolean(prof.data?.diagnostic_at), review_due: reviewDue,
        forecast: forecast(done.map((m) => Number(m.scaled_score)), sk), news: news[0] ? { title: news[0].title, body: news[0].body } : null,
        ok: 1, name: me.full_name, premium, own_premium: own, premium_until: until.data?.ends_at ?? null, profile_no: hub?.profile_no ?? null,
        variants: vars.data ?? [], mocks: mocks.data ?? [], skills: sk.slice(0, 12),
        groups: (groups.data ?? []).map((g: { group_id: number; paid_until: string | null; groups: { name: string } | { name: string }[] | null }) => ({ id: g.group_id, paid_until: g.paid_until, name: Array.isArray(g.groups) ? g.groups[0]?.name : g.groups?.name })),
      });
    }
    case "mock.start": {
      const v = int(b.variant); if (!v) return bad("variant");
      return NextResponse.json(await startVariantMock(uid, v, premium));
    }
    case "blitz.start": {
      const { data, error } = await admin.rpc("start_blitz", { p_user: uid, p_premium: premium });
      return error ? bad("server", 500) : NextResponse.json(data);
    }
    case "daily.start": {
      const { data, error } = await admin.rpc("start_daily", { p_user: uid });
      return error ? NextResponse.json({ ok: false, reason: /no_questions/.test(error.message) ? "no_questions" : "server" }) : NextResponse.json({ ok: true, id: data });
    }
    case "attempt": {
      const id = uuid(b.id); if (!id) return bad("id");
      const { data: at } = await admin.from("attempts").select("id, mode, label, plan, question_ids, deadline_at, finished_at, raw_score, scaled_score, grade, correct_count, breakdown")
        .eq("id", id).eq("user_id", uid).maybeSingle<{ plan: { q: number }[] | null; question_ids: number[] } & Record<string, unknown>>();
      if (!at) return bad("not_found", 404);
      const ids = at.plan?.length ? at.plan.map((p) => p.q) : at.question_ids;
      const [qs, ans] = await Promise.all([
        admin.from("questions").select(QUESTION_COLUMNS).in("id", ids),
        admin.from("attempt_answers").select("question_id, response, is_correct, points").eq("attempt_id", id),
      ]);
      // yakunlanmagan urinishda to'g'ri/xato ko'rsatilmaydi (sinov imtihoni qoidasi)
      const answers = (ans.data ?? []).map((a: { question_id: number; response: unknown; is_correct: boolean | null; points: number | null }) => at.finished_at || at.mode !== "mock" ? a : { question_id: a.question_id, response: a.response });
      return NextResponse.json({ ok: 1, attempt: at, questions: qs.data ?? [], answers, premium });
    }
    case "mock.save": {
      const id = uuid(b.attempt), q = int(b.q); if (!id || !q) return bad("args");
      return NextResponse.json(await saveMockAnswer(uid, id, q, b.response));
    }
    case "mock.finish": {
      const id = uuid(b.attempt); if (!id) return bad("args");
      return NextResponse.json(await finishMock(uid, id, { notify: false }));
    }
    case "answer": {
      const id = uuid(b.attempt), q = int(b.q); if (!id || !q) return bad("args");
      return NextResponse.json(await submitAnswer({ userId: uid, premium: async () => premium, script: "latin", attemptId: id, questionId: q, response: b.response, timeMs: Number(b.ms) || 0 }));
    }
    case "finish": {
      const id = uuid(b.attempt); if (!id) return bad("args");
      const { data, error } = await admin.rpc("finish_attempt", { p_user: uid, p_attempt: id });
      if (error) return bad("not_found", 404);
      // diagnostika tugadi — Mini App finishPractice bilan bir xil: belgi + birinchi marta 3 kunlik sinov Premium
      if ((data as { label?: string | null } | null)?.label === "diagnostic") {
        const { data: first } = await admin.from("profiles").update({ diagnostic_at: new Date().toISOString() }).eq("id", uid).is("diagnostic_at", null).select("id");
        if (first?.length) await admin.rpc("start_trial", { p_user: uid });
      }
      return NextResponse.json({ ok: 1, attempt: data });
    }
    case "groups.open": {
      const { data } = await admin.rpc("open_groups");
      return NextResponse.json({ ok: 1, list: data ?? [] });
    }
    default: {
      // Dars tabi (146-qaror): dars.home, dars.material, dars.read, dars.start, dars.join, dars.payme, dars.teacher
      const r = a.startsWith("dars.") ? await darsAction(a, b, me, tg) : a.startsWith("game.") ? await oyinAction(a, b, uid, premium) : await playAction(a, b, uid, premium);
      return r ? NextResponse.json(r) : bad("action");
    }
  }
}
