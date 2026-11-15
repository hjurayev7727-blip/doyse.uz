import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { channelStatus } from "@/lib/channel-gate";
import { fmtWhen, serverNow } from "@/lib/dates";
import { loadLeague, TIER_NAMES } from "@/lib/league";
import { loadNews } from "@/lib/news";
import { APlusView } from "./view";

export const metadata: Metadata = { title: { absolute: "DOYSE" } };

/** A+ (v6g) — sinov variantlari, musobaqa, haftalik liga va «Yangiliklar» */
export default async function APlus() {
  const { supabase, userId, profile } = await requireUser();
  const now = new Date().toISOString();
  const [{ data: next }, { count: variants }, league, news] = await Promise.all([
    supabase.from("contests").select("id, title, starts_at, ends_at").gt("ends_at", now).order("starts_at").limit(1)
      .maybeSingle<{ id: number; title: string; starts_at: string; ends_at: string }>(),
    supabase.from("mock_variants").select("number", { count: "exact", head: true }),
    loadLeague(supabase),
    loadNews(supabase, userId),
  ]);
  const ch = await channelStatus(userId, profile.telegram_id).catch(() => null);
  const liga = league.kind === "league" ? { tier: league.tier, text: league.myRank ? `${league.myRank}-o‘rin · ${TIER_NAMES[league.tier]}` : TIER_NAMES[league.tier] }
    : league.kind === "waiting" ? { tier: league.tier, text: TIER_NAMES[league.tier] }
    : { tier: 0, text: league.myRank ? `${league.myRank}-o‘rin` : "reyting" };

  return (
    <APlusView d={{
      variants: variants ?? 10,
      contest: next ? { id: next.id, title: next.title, when: fmtWhen(next.starts_at), soon: Date.parse(next.starts_at) - serverNow() < 7 * 86_400_000, startsAt: next.starts_at } : null,
      rows: league.kind === "waiting" ? [] : league.rows,
      liga, news, channelMember: ch ? ch.member : null,
    }} />
  );
}
