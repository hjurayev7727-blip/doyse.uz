import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { NARX_ZAXIRA, parseNarx, type DoyseNarx } from "@/lib/bugungi-narx";

/** Mavzular bo'yicha savollar soni — deyarli o'zgarmaydi; 10 daqiqa keshlanadi (har sahifada 3 600+ savolni sanamaslik uchun) */
export const topicQuestionCounts = unstable_cache(
  async (): Promise<{ topic_id: number; total: number }[]> => {
    const { data } = await createSupabaseAdmin().rpc("topic_question_counts");
    return ((data ?? []) as { topic_id: number; total: number }[]).map((r) => ({ topic_id: Number(r.topic_id), total: Number(r.total) }));
  },
  ["topic_question_counts"],
  { revalidate: 600 },
);

/** Premium sahifasidagi ishonch bloki: haqiqiy raqamlar (1 soat keshlanadi) */
export const platformStats = unstable_cache(
  async (): Promise<{ users: number; answers: number; questions: number; variants: number }> => {
    const admin = createSupabaseAdmin();
    const head = { count: "exact" as const, head: true };
    const [u, a, q, v] = await Promise.all([
      admin.from("profiles").select("*", head),
      admin.from("attempt_answers").select("*", { count: "estimated", head: true }),
      admin.from("questions").select("*", head).eq("status", "published"),
      admin.from("mock_variants").select("*", head),
    ]);
    return { users: u.count ?? 0, answers: a.count ?? 0, questions: q.count ?? 0, variants: v.count ?? 0 };
  },
  ["platform_stats"],
  { revalidate: 3600 },
);

/** Landing: sotuvdagi ommaviy tariflar (admin plans jadvalida o'zgartiradi) — 10 daqiqa keshlanadi */
export const publicPlans = unstable_cache(
  async (): Promise<{ code: string; title: string; months: number; price_uzs: number }[]> => {
    const { data } = await createSupabaseAdmin().from("plans").select("code, title, months, price_uzs").eq("is_active", true).is("offer_until", null).order("sort");
    return (data ?? []) as { code: string; title: string; months: number; price_uzs: number }[];
  },
  ["public_plans"],
  { revalidate: 600 },
);

/** Haftalik reytingning umumiy qismi: user_id → o'rin/ball, 60 s keshlanadi (migratsiya 097). null — RPC hali yo'q, chaqiruvchi eski yo'lga o'tadi. */
export const weekRanks = unstable_cache(
  async (): Promise<Record<string, { rank: number; score: number }> | null> => {
    const { data, error } = await createSupabaseAdmin().rpc("leaderboard_ranks", { p_period: "week" });
    if (error) return null;
    return Object.fromEntries(((data ?? []) as { user_id: string; rank: number; score: number }[]).map((r) => [r.user_id, { rank: r.rank, score: Number(r.score) }]));
  },
  ["leaderboard_ranks_week"],
  { revalidate: 60 },
);

/** Doyse tariflari (Premium/VIP + odatiy narxlar) — doyse.uz ommaviy statistikasidan, 10 daqiqa keshlanadi; kelmasa — zaxira */
export const doyseNarx = unstable_cache(
  async (): Promise<DoyseNarx> => {
    try {
      const r = await fetch(`${process.env.DOYSE_API_URL || "https://doyse.uz/api"}?action=stats`, { signal: AbortSignal.timeout(3500) });
      return parseNarx(r.ok ? await r.json() : null);
    } catch {
      return NARX_ZAXIRA;
    }
  },
  ["doyse_narx"],
  { revalidate: 600 },
);
