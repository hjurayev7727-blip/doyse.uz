import "server-only";
import type { AplusAction } from "@doyse/api";
import { CHANNEL_DAILY_BONUS, FREE_DAILY_LIMIT, PRACTICE_SIZE } from "@/lib/practice";
import type { Answer, ChoiceAnswer, MatchingAnswer, OrderingAnswer, Payload, QuestionType } from "@/lib/questions";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * doyse.uz «Abituriyent» o'yinlari (Doyse 14.11 8-poll): A+ savollari Doyse o'yin dvigatelida (jonli kanal, nusxasiz).
 *  game.set  — mashq urinishini A+ ning o'z RPC si bilan ochadi va uning savollarini JAVOBI bilan qaytaradi
 *              (faqat pool='practice' — o'yin brauzerda tekshiradi; variant savollari faqat o'sha variant yakunlangach).
 *  game.done — o'yindagi har javob record_answer orqali yoziladi: mavzu foizi, zaif mavzular, takrorlash navbati, bepul limit
 *              oddiy mashqdagidek ishlaydi (to'g'ri/xato o'yin dvigatelidan keladi).
 */
type Body = Record<string, unknown>;
type Q = { id: number; type: QuestionType; stem: string; context: string | null; payload: Payload; answer: Answer; explanation: string | null; source_note: string | null; pool?: string };
const SLUG = /^[a-z0-9-]{1,80}$/;
const KINDS = new Set(["smart", "review", "daily", "blitz"]);
const GAME_N = 30;   // bitta zanjir uchun savol (mashqdagi PRACTICE_SIZE dan ko'p — zanjirda bir nechta o'yin)
const COLS = "id, type, stem, context, payload, answer, explanation, source_note, pool";

// A+ savoli → Doyse o'yin ma'lumoti: q {q,o,c,e,s,id}, p [chap, o'ng], o {title, items, years}. Kazus, ko'p javobli va ochiq savollar o'yinga kirmaydi (mini-imtihonda).
export function toGame(qs: Q[]) {
  const q: { id: number; q: string; o: string[]; c: number; e: string; s: string }[] = [], p: [string, string][] = [], o: { id: number; title: string; items: string[]; years: string[] }[] = [];
  for (const x of qs) {
    const e = x.explanation ?? "", s = x.source_note ?? "";
    if (x.type === "single" || x.type === "fill_blank") {
      const opts = (x.payload as { options?: string[] }).options ?? [], c = (x.answer as ChoiceAnswer).index;
      if (opts.length >= 2 && Number.isInteger(c) && opts[c] != null) q.push({ id: x.id, q: x.stem, o: opts, c, e, s });
    } else if (x.type === "matching") {
      const { left = [], right = [] } = x.payload as { left?: string[]; right?: string[] }, map = (x.answer as MatchingAnswer).map ?? [];
      left.forEach((l, i) => { const r = right[map[i]]; if (l && r) p.push([l, r]); });
    } else if (x.type === "ordering") {
      const items = (x.payload as { items?: string[] }).items ?? [], ord = (x.answer as OrderingAnswer).order ?? [];
      const seq = ord.map((i) => items[i]).filter((t): t is string => typeof t === "string");
      if (seq.length >= 3 && seq.length === items.length) o.push({ id: x.id, title: x.stem, items: seq, years: seq.map((_, i) => String(i + 1)) });
    }
  }
  return { q, p, o };
}

// konspekt (markdown) → qisqa dars kartalari: sarlavhalar bo'yicha bo'linadi, har biri ~600 belgi, ko'pi bilan 6 ta
export function toLesson(body: string, title: string): [string, string][] {
  const parts = body.split(/^#{1,3}\s+/m).map((t) => t.trim()).filter(Boolean);
  const cards = (parts.length > 1 ? parts.map((t) => { const [h, ...r] = t.split("\n"); return [h.trim(), r.join("\n").trim()] as [string, string]; }) : [[title, body.trim()] as [string, string]])
    .map(([h, b]) => [h.replace(/[*_`]/g, ""), b.replace(/[*_`>#]/g, "").replace(/\n{2,}/g, "\n").slice(0, 600)] as [string, string]).filter(([, b]) => b.length > 0);
  return cards.slice(0, 6);
}

async function startFor(admin: ReturnType<typeof createSupabaseAdmin>, uid: string, premium: boolean, slug: string) {
  const id = (r: { data: unknown; error: unknown }) => (r.error ? null : typeof r.data === "string" ? r.data : ((r.data as { id?: string } | null)?.id ?? null));
  if (slug === "smart") return { id: id(await admin.rpc("start_smart_once", { p_user: uid, p_n: PRACTICE_SIZE })), topic: null };
  if (slug === "review") return { id: id(await admin.rpc("start_review", { p_user: uid, p_n: PRACTICE_SIZE })), topic: null };
  if (slug === "daily") return { id: id(await admin.rpc("start_daily", { p_user: uid })), topic: null };
  if (slug === "blitz") return { id: id(await admin.rpc("start_blitz", { p_user: uid, p_premium: premium })), topic: null };
  const { data: t } = await admin.from("topics").select("id, title").eq("slug", slug).maybeSingle<{ id: number; title: string }>();
  if (!t) return { id: null, topic: null };
  return { id: id(await admin.rpc("start_practice_once", { p_user: uid, p_topic: t.id, p_n: GAME_N })), topic: t };
}

// bepul limit: submitAnswer (practice.ts) zaxira yo'li bilan bir xil — mashq/takrorlash FREE_DAILY_LIMIT + bugungi kunlik test + kanal bonusi
async function limitFor(admin: ReturnType<typeof createSupabaseAdmin>, uid: string, premium: boolean, mode: string) {
  if (premium || mode === "daily") return null;
  const day0 = new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })}T00:00:00+05:00`).toISOString();
  const [{ data: daily }, { data: pr }] = await Promise.all([
    admin.from("attempts").select("id").eq("user_id", uid).eq("mode", "daily").gte("started_at", day0).limit(1).maybeSingle<{ id: string }>(),
    admin.from("profiles").select("channel_member").eq("id", uid).maybeSingle<{ channel_member: boolean | null }>(),
  ]);
  let done = 0;
  if (daily) done = (await admin.from("attempt_answers").select("*", { count: "exact", head: true }).eq("attempt_id", daily.id)).count ?? 0;
  return FREE_DAILY_LIMIT + done + (pr?.channel_member ? CHANNEL_DAILY_BONUS : 0);
}

export async function oyinAction(a: AplusAction, b: Body, uid: string, premium: boolean) {
  const admin = createSupabaseAdmin();
  if (a === "game.set") {
    const slug = typeof b.slug === "string" && (SLUG.test(b.slug) || KINDS.has(b.slug)) ? b.slug : null;
    if (!slug) return { ok: false, reason: "args" };
    const st = await startFor(admin, uid, premium, slug);
    if (!st.id) return { ok: false, reason: "no_questions" };
    const { data: at } = await admin.from("attempts").select("question_ids").eq("id", st.id).eq("user_id", uid).maybeSingle<{ question_ids: number[] }>();
    const ids = at?.question_ids ?? [];
    const [qs, mocks, mats] = await Promise.all([
      admin.from("questions").select(COLS).in("id", ids.length ? ids : [0]).eq("pool", "practice").returns<Q[]>(),
      st.topic ? admin.from("attempts").select("question_ids").eq("user_id", uid).eq("mode", "mock").not("finished_at", "is", null).limit(20).returns<{ question_ids: number[] | null }[]>() : Promise.resolve({ data: [] }),
      st.topic ? admin.from("materials").select("title, body, url, kind, is_premium").eq("topic_id", st.topic.id).eq("status", "published").order("sort")
        .returns<{ title: string; body: string | null; url: string | null; kind: string; is_premium: boolean }[]>() : Promise.resolve({ data: [] }),
    ]);
    // 8-poll: variant savollari — faqat abituriyent o'sha variantni yakunlagandan keyin (shu mavzudan), javoblari yozilmaydi (urinishda yo'q)
    const seen = [...new Set((mocks.data ?? []).flatMap((m) => m.question_ids ?? []))];
    const extra = st.topic && seen.length
      ? ((await admin.from("questions").select(COLS).in("id", seen).eq("topic_id", st.topic.id).eq("pool", "variant").eq("status", "published").limit(20).returns<Q[]>()).data ?? [])
      : [];
    const order = new Map(ids.map((id, i) => [id, i]));
    const main = (qs.data ?? []).sort((x, y) => (order.get(x.id) ?? 0) - (order.get(y.id) ?? 0));
    const g = toGame(main), gx = toGame(extra);
    const sum = (mats.data ?? []).find((m) => m.kind === "summary" && m.body && (premium || !m.is_premium));
    return {
      ok: 1, attempt: st.id, slug, title: st.topic?.title ?? null,
      q: g.q.concat(gx.q.map((x) => ({ ...x, id: 0 }))), p: g.p.concat(gx.p), o: g.o, t: [],
      lesson: sum?.body ? toLesson(sum.body, sum.title) : [],
      files: (mats.data ?? []).filter((m) => m.url && (premium || !m.is_premium)).map((m) => ({ title: m.title, url: m.url, kind: m.kind })),
    };
  }
  if (a === "game.done") {
    const id = typeof b.attempt === "string" && /^[0-9a-f-]{36}$/i.test(b.attempt) ? b.attempt : null;
    const list = Array.isArray(b.answers) ? (b.answers as { q?: unknown; ok?: unknown; ms?: unknown; k?: unknown }[]).slice(0, 60) : [];
    if (!id || !list.length) return { ok: false, reason: "args" };
    const { data: at } = await admin.from("attempts").select("mode, question_ids").eq("id", id).eq("user_id", uid).maybeSingle<{ mode: string; question_ids: number[] }>();
    if (!at) return { ok: false, reason: "not_found" };
    const inAt = new Set(at.question_ids), limit = await limitFor(admin, uid, premium, at.mode);
    let saved = 0, limited = false;
    for (const x of list) {   // ketma-ket: record_answer kunlik hisobni o'zi oshiradi, takror javob — «duplicate» bilan o'tkazib yuboriladi
      const q = Number(x.q);
      if (!Number.isSafeInteger(q) || !inAt.has(q)) continue;
      const ok = x.ok === true;
      const { data, error } = await admin.rpc("record_answer", {
        p_user: uid, p_attempt: id, p_question: q, p_response: { oyin: String(x.k ?? "").slice(0, 12) }, p_correct: ok, p_points: ok ? 1 : 0,
        p_time_ms: Math.max(0, Math.min(Math.round(Number(x.ms) || 0), 3_600_000)), p_limit: limit,
      });
      if (error) return { ok: false, reason: "server", saved };
      const r = data as { ok: boolean; reason?: string };
      if (r.ok) saved++; else if (r.reason === "limit") { limited = true; break; }
    }
    return { ok: 1, saved, limit: limited };
  }
  return null;
}
