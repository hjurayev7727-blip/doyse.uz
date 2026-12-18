import "server-only";
import type { AplusAction } from "@doyse/api";
import { questionExpired } from "@/lib/anti-cheat";
import { topicQuestionCounts } from "@/lib/cached";
import { aiExplain, aiRegrade } from "@/lib/ai-server";
import { notifyAdminsReport } from "@/lib/bot/server";
import { env } from "@/lib/env";
import { saveMockAnswer, startMock } from "@/lib/mock-server";
import { markCheckout } from "@/lib/payment-nudges";
import { paymeCheckoutUrl, paymeEnv } from "@/lib/payme";
import { PRACTICE_SIZE } from "@/lib/practice";
import type { Response } from "@/lib/questions";
import { toOriginal } from "@/lib/shuffle";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * doyse.uz «Abituriyent» (Doyse 16-poll, 7–8): Mini App'ning mashq, takrorlash, musobaqa, reyting/liga, natijalar va Premium
 * bo'limlari server-server ko'rinishida. Mantiq — A+ ning o'z RPC lari; auth.uid() ga bog'liqlari doyse_* o'ramalari orqali (migratsiya 105).
 */
type Body = Record<string, unknown>;
const int = (v: unknown) => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
const SLUG = /^[a-z0-9-]{1,80}$/;
const started = (r: { data: unknown; error: { message: string } | null }) =>
  r.error ? { ok: false, reason: /no_questions/.test(r.error.message) ? "no_questions" : "server" } : { ok: true, id: r.data as string };

export async function playAction(a: AplusAction, b: Body, uid: string, premium: boolean) {
  const admin = createSupabaseAdmin();
  switch (a) {
    case "mashq.home": {
      const [topics, counts, prog, due] = await Promise.all([
        admin.from("topics").select("id, parent_id, slug, title, sort").order("sort"),
        topicQuestionCounts(),
        admin.rpc("doyse_topic_progress", { p_user: uid }),
        admin.rpc("doyse_review_due", { p_user: uid }),
      ]);
      const n = new Map(counts.map((c) => [c.topic_id, c.total]));
      const p = new Map(((prog.data ?? []) as { topic_id: number; answered: number; correct: number }[]).map((x) => [Number(x.topic_id), x]));
      const all = (topics.data ?? []) as { id: number; parent_id: number | null; slug: string; title: string }[];
      const byId = new Map(all.map((t) => [t.id, t]));
      // Mini App mashq sahifasidagi guruhlash: ildiz mavzu «modul-…» — Qonunchilik hujjatlari, «darslik-…» — Darsliklar
      const root = (t: (typeof all)[number]) => { let r = t; for (let i = 0; i < 5 && r.parent_id != null && byId.has(r.parent_id); i++) r = byId.get(r.parent_id)!; return r; };
      const list = all
        .filter((t) => (n.get(t.id) ?? 0) > 0)
        .map((t) => ({ slug: t.slug, title: t.title, grp: root(t).id === t.id ? null : root(t).title, kind: root(t).slug.startsWith("darslik-") ? "darslik" : root(t).slug.startsWith("modul-") ? "modul" : null, n: n.get(t.id) ?? 0, answered: Number(p.get(t.id)?.answered ?? 0), correct: Number(p.get(t.id)?.correct ?? 0) }));
      return { ok: 1, topics: list, review_due: Number(due.data ?? 0), premium };
    }
    case "mashq.start": {
      const slug = typeof b.slug === "string" && SLUG.test(b.slug) ? b.slug : null; if (!slug) return { ok: false, reason: "args" };
      const { data: t } = await admin.from("topics").select("id").eq("slug", slug).maybeSingle<{ id: number }>();
      if (!t) return { ok: false, reason: "not_found" };
      // 18.12 (Sultan): bir ishlashdagi savollar soni Doyse tarifiga bog'liq — son Doyse serveridan keladi (b.n), 1–400
      const n = Math.min(400, int(b.n) ?? PRACTICE_SIZE);
      return started(await admin.rpc("start_practice_once", { p_user: uid, p_topic: t.id, p_n: n }));
    }
    case "smart.start": return started(await admin.rpc("start_smart_once", { p_user: uid, p_n: PRACTICE_SIZE }));
    case "review.start": return started(await admin.rpc("start_review", { p_user: uid, p_n: PRACTICE_SIZE }));
    case "rating": {
      const period = b.period === "all" ? "all" : "week";
      const { data } = await admin.rpc("doyse_leaderboard", { p_user: uid, p_period: period });
      return { ok: 1, period, list: data ?? [] };
    }
    case "league": {
      const { data } = await admin.rpc("doyse_league", { p_user: uid });
      return { ok: 1, league: data ?? null };
    }
    case "contests": {
      const [c, e] = await Promise.all([
        admin.from("contests").select("id, title, starts_at, ends_at, is_premium, finalized").order("starts_at", { ascending: false }).limit(20),
        admin.from("contest_entries").select("contest_id, rank, attempt_id").eq("user_id", uid),
      ]);
      const my = new Map(((e.data ?? []) as { contest_id: number; rank: number | null; attempt_id: string | null }[]).map((x) => [x.contest_id, x]));
      return { ok: 1, list: ((c.data ?? []) as { id: number }[]).map((x) => ({ ...x, my: my.get(x.id) ?? null })), premium };
    }
    case "contest.start": {
      const id = int(b.id); if (!id) return { ok: false, reason: "args" };
      const { data } = await admin.rpc("start_contest", { p_user: uid, p_contest: id, p_premium: premium });
      const r = data as { ok: boolean; reason?: string } | null;
      if (!r?.ok) return { ok: false, reason: r?.reason ?? "server" };
      const { data: en } = await admin.from("contest_entries").select("attempt_id").eq("contest_id", id).eq("user_id", uid).maybeSingle<{ attempt_id: string }>();
      return { ok: true, id: en?.attempt_id ?? null };
    }
    case "contest.save": {   // Mini App saveContestAnswer bilan bir xil: 2 daqiqa qulfi + aralashtirilgan variantni asl indeksga qaytarish
      const id = uuid(b.attempt), q = int(b.q); if (!id || !q) return { ok: false, reason: "args" };
      const { data: at } = await admin.from("attempts").select("q_seen").eq("id", id).eq("user_id", uid).maybeSingle<{ q_seen: Record<string, string> | null }>();
      if (!at) return { ok: false, reason: "not_found" };
      if (questionExpired(at.q_seen?.[String(q)], Date.now())) return { ok: false, reason: "locked" };
      let resp = b.response as Response;
      if (resp && typeof resp === "object" && ("index" in resp || "indexes" in resp)) {
        const { data: en } = await admin.from("contest_entries").select("contests(shuffle_options)").eq("attempt_id", id).eq("user_id", uid)
          .maybeSingle<{ contests: { shuffle_options: boolean } | null }>();
        if (en?.contests?.shuffle_options) {
          const { data: qq } = await admin.from("questions").select("payload").eq("id", q).maybeSingle<{ payload: { options?: string[] } }>();
          const n = qq?.payload.options?.length ?? 0;
          if (n) resp = toOriginal(resp, id, q, n);
        }
      }
      return saveMockAnswer(uid, id, q, resp);
    }
    case "contest.finish": {
      const id = uuid(b.attempt); if (!id) return { ok: false, reason: "args" };
      const { data: en } = await admin.from("contest_entries").select("contest_id").eq("attempt_id", id).eq("user_id", uid).maybeSingle<{ contest_id: number }>();
      if (!en) return { ok: false, reason: "not_found" };
      await admin.rpc("close_contest_attempt", { p_user: uid, p_attempt: id });
      return { ok: true, contest: en.contest_id };
    }
    case "results": {
      const [att, wk, due] = await Promise.all([
        admin.from("attempts").select("id, mode, label, finished_at, correct_count, scaled_score, grade, question_ids").eq("user_id", uid).not("finished_at", "is", null)
          .order("finished_at", { ascending: false }).limit(30),
        admin.from("weekly_reports").select("week_start, data").eq("user_id", uid).order("week_start", { ascending: false }).limit(8),
        admin.rpc("doyse_review_due", { p_user: uid }),
      ]);
      const hist = ((att.data ?? []) as { question_ids: number[] | null }[]).map(({ question_ids, ...x }) => ({ ...x, n: question_ids?.length ?? null }));
      return { ok: 1, history: hist, weekly: wk.data ?? [], review_due: Number(due.data ?? 0) };
    }
    case "premium": {
      const [plans, until] = await Promise.all([
        admin.from("plans").select("code, title, months, price_uzs, list_price_uzs, sale_until, sort").order("sort"),
        admin.from("subscriptions").select("ends_at").eq("user_id", uid).order("ends_at", { ascending: false }).limit(1).maybeSingle<{ ends_at: string }>(),
      ]);
      return { ok: 1, premium, until: until.data?.ends_at ?? null, plans: plans.data ?? [] };
    }
    // ---- Doyse 8-poll (11.11): Mini App'da bor, saytda yo'q edi ----
    case "diag.start": return started(await admin.rpc("start_diagnostic", { p_user: uid }));
    case "mock.random": return startMock(uid, premium);
    case "contest.seen": {   // savol birinchi ko'rilgan vaqt — contest.save dagi 2 daqiqa qulfi shundan hisoblanadi
      const id = uuid(b.attempt), q = int(b.q); if (!id || !q) return { ok: false, reason: "args" };
      const { data } = await admin.rpc("mark_seen", { p_user: uid, p_attempt: id, p_question: q });
      return { ok: 1, seen: (data as string | null) ?? null };
    }
    case "ai.explain": {
      const id = uuid(b.attempt), q = int(b.q); if (!id || !q) return { ok: false, message: "Noto'g'ri so'rov" };
      return aiExplain(uid, premium, id, q, String(b.question ?? "").slice(0, 500), "latin");
    }
    case "ai.regrade": {
      const id = uuid(b.attempt), q = int(b.q); if (!id || !q) return { ok: false, message: "Noto'g'ri so'rov" };
      return aiRegrade(uid, premium, id, q, "latin");
    }
    case "report": {
      const q = int(b.q), msg = String(b.message ?? "").trim().slice(0, 1000); if (!q || msg.length < 3) return { ok: false, message: "Kamida 3 ta belgi yozing" };
      const { data: rep, error } = await admin.from("reports").insert({ question_id: q, user_id: uid, message: msg }).select("id").maybeSingle<{ id: number }>();
      if (error || !rep) return { ok: false, message: "Yuborib bo'lmadi" };
      await notifyAdminsReport(rep.id);
      return { ok: true, message: "Rahmat! Ekspert tekshiradi — xato tasdiqlansa, botga xabar keladi." };
    }
    case "premium.payme": {   // premium/actions.ts payWithPayme bilan bir xil (narx serverda); qaytish — doyse.uz
      const plan = typeof b.plan === "string" && /^[a-z0-9_-]{1,32}$/.test(b.plan) ? b.plan : null, cfg = paymeEnv();
      if (!plan || !cfg) return { url: null };
      await admin.rpc("end_expired_sales");
      const { data, error } = await admin.rpc("create_payme_order", { p_user: uid, p_plan: plan });
      const r = data as { ok: boolean; code?: string; amount_uzs?: number } | null;
      if (error || !r?.ok || !r.code || !r.amount_uzs) { console.error("create_payme_order", error?.message ?? r); return { url: null }; }
      await markCheckout(uid, "premium", plan, "payme");
      const back = typeof b.back === "string" && /^https:\/\/doyse\.uz\//.test(b.back) ? b.back : `${env().NEXT_PUBLIC_SITE_URL}/app/premium?payme=${r.code}`;
      return { url: paymeCheckoutUrl(cfg, { code: r.code, amountUzs: r.amount_uzs }, back) };
    }
    case "promo": {
      const code = String(b.code ?? "").trim().slice(0, 64); if (code.length < 3) return { ok: false, reason: "short" };
      const { data, error } = await admin.rpc("redeem_promo", { p_user: uid, p_code: code });
      const r = data as { ok: boolean; reason?: string; kind?: string; days?: number; pct?: number; scope?: string } | null;
      return error || !r ? { ok: false, reason: "server" } : r;
    }
    default: return null;
  }
}
