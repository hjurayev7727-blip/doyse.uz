// Haftalik liga (migratsiya 098, my_league). Migratsiya hali qo'llanmagan bo'lsa — eski haftalik reyting (leaderboard) ko'rinadi.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TierKey } from "@/components/v6/ui";

export const TIER_KEYS: TierKey[] = ["bronza", "kumush", "oltin", "aplus"];
export const TIER_NAMES = ["Bronza", "Kumush", "Oltin", "A+ ligasi"];

export type LeagueRow = { rank: number; name: string; score: number; isMe: boolean; premium?: boolean };
export type League =
  | { kind: "league"; tier: number; rows: LeagueRow[]; myRank: number | null; last: { rank: number | null; moved: number | null } | null }
  | { kind: "waiting"; tier: number; last: { rank: number | null; moved: number | null } | null }
  | { kind: "fallback"; rows: LeagueRow[]; myRank: number | null };

type Rpc = { joined: boolean; tier?: number; rows?: { rank: number; name: string; score: number; is_me: boolean; prm?: boolean }[]; my_rank?: number | null; last?: { rank: number | null; moved: number | null } | null };

export async function loadLeague(supabase: SupabaseClient): Promise<League> {
  const { data, error } = await supabase.rpc("my_league");
  if (!error && data) {
    const d = data as Rpc;
    if (!d.joined) return { kind: "waiting", tier: d.tier ?? 0, last: d.last ?? null };
    return {
      kind: "league", tier: d.tier ?? 0, myRank: d.my_rank ?? null, last: d.last ?? null,
      rows: (d.rows ?? []).map((r) => ({ rank: r.rank, name: r.name, score: Number(r.score), isMe: r.is_me, premium: Boolean(r.prm) })),
    };
  }
  // migratsiya 098 yo'q — haftalik reyting (top 10 + o'zim)
  const { data: lb } = await supabase.rpc("leaderboard", { p_period: "week", p_region: null, p_limit: 10 });
  const rows = ((lb ?? []) as { rank: number; name: string; score: number; is_me: boolean; is_premium?: boolean }[])
    .map((r) => ({ rank: r.rank, name: r.is_me ? "Siz" : r.name, score: Number(r.score), isMe: r.is_me, premium: Boolean(r.is_premium) }));
  return { kind: "fallback", rows, myRank: rows.find((r) => r.isMe)?.rank ?? null };
}

/** Qator zonasi: top 3 — ko'tarilish, oxirgi 3 — tushish (guruhda kamida 4 kishi; Bronzada tushish yo'q) */
export function zoneOf(rank: number, size: number, tier: number): "u" | "d" | "" {
  if (rank <= 3 && tier < 3) return "u";
  if (size >= 4 && rank > size - 3 && rank > 3 && tier > 0) return "d";
  return "";
}

/** Ko'tarilish zonasigacha yana nechta to'g'ri javob (3-o'rindan bitta ko'p); allaqachon zonada — 0 */
export function toPromote(rows: LeagueRow[]): number {
  const me = rows.find((r) => r.isMe);
  const third = rows.find((r) => r.rank === 3);
  if (!me || me.rank <= 3 || !third) return 0;
  return third.score - me.score + 1;
}

/** Keyingi dushanba 00:00 (Toshkent) gacha: «2 kun 14 soat» */
export function untilReset(now = Date.now()): string {
  const tz = 5 * 3600_000;
  const local = new Date(now + tz);
  const dow = (local.getUTCDay() + 6) % 7; // 0 = dushanba
  const next = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + (7 - dow)) - tz;
  const h = Math.max(0, Math.floor((next - now) / 3600_000));
  return h >= 24 ? `${Math.floor(h / 24)} kun ${h % 24} soat` : `${h} soat`;
}
