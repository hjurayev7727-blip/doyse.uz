// «Yangiliklar» (migratsiya 099): A+ tabidagi karusel va lenta. Jadval hali yo'q bo'lsa — bo'sh ro'yxat.
import type { SupabaseClient } from "@supabase/supabase-js";
import { startAppPath } from "@/lib/telegram";

export type NewsTag = "yangilik" | "musobaqa" | "aksiya" | "hamkor";
export type NewsColor = "gold" | "blue" | "green" | "purple" | "red" | "navy";
export type News = {
  id: number; title: string; body: string; tag: NewsTag; buttonText: string | null; action: string | null;
  color: NewsColor; carousel: boolean; startsAt: string; unread: boolean;
};
export const TAG_LABEL: Record<NewsTag, string> = { yangilik: "Yangilik", musobaqa: "Musobaqa", aksiya: "Aksiya", hamkor: "Hamkor" };
export const COLORS: Record<NewsColor, string> = { gold: "#FFC94D", blue: "#706C62", green: "#12B76A", purple: "#6D685E", red: "#E5394B", navy: "#1C1B19" };

/** Hamkor Mini App'lar — faqat Telegram ichida (startapp), sayt havolasi emas */
export const PARTNERS = [
  { key: "doyse", logo: "D", bg: "#1C1B19", title: "DOYSE", text: "Seminar va quiz platformasi — guruh bilan o‘ynab o‘rganing", action: "tg:doyse_uz_bot?startapp=src_aplus" },
  { key: "ilmiy", logo: "IA", bg: "#3E3C36", title: "Ilmiy agent", text: "Ilmiy maqola yozish yordamchisi", action: "tg:ilmiyagentbot?startapp=src_aplus" },
] as const;

/** Amal → ilova ichidagi yo'l yoki Telegram Mini App havolasi */
export function resolveAction(action: string | null): { href: string } | { tg: string } | null {
  if (!action) return null;
  if (action.startsWith("/app")) return { href: action };
  const own = /^startapp=([A-Za-z0-9_-]{1,64})$/.exec(action);
  if (own) {
    const path = startAppPath(own[1]);
    return path ? { href: path } : null;
  }
  const tg = /^tg:([A-Za-z0-9_]{5,32})(?:\?startapp=([A-Za-z0-9_-]{1,64}))?$/.exec(action);
  if (tg) return { tg: `https://t.me/${tg[1]}?startapp${tg[2] ? `=${tg[2]}` : ""}` };
  return null;
}

type Row = { id: number; title: string; body: string; tag: NewsTag; button_text: string | null; action: string | null; color: NewsColor; carousel: boolean; starts_at: string };

export async function loadNews(supabase: SupabaseClient, userId: string, limit = 12): Promise<News[]> {
  const { data, error } = await supabase.from("announcements")
    .select("id, title, body, tag, button_text, action, color, carousel, starts_at")
    .eq("status", "active").order("starts_at", { ascending: false }).limit(limit).returns<Row[]>();
  if (error || !data?.length) return [];
  const { data: seen } = await supabase.from("announcement_seen").select("announcement_id").eq("user_id", userId)
    .in("announcement_id", data.map((r) => r.id)).returns<{ announcement_id: number }[]>();
  const s = new Set((seen ?? []).map((r) => Number(r.announcement_id)));
  return data.map((r) => ({
    id: Number(r.id), title: r.title, body: r.body, tag: r.tag, buttonText: r.button_text, action: r.action,
    color: r.color, carousel: r.carousel, startsAt: r.starts_at, unread: !s.has(Number(r.id)),
  }));
}

/** «bugun · 09:00», «kecha · 18:40», «8-okt» */
export function newsWhen(iso: string, now = Date.now()): string {
  const d = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const time = new Date(iso).toLocaleTimeString("uz-UZ", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit", hour12: false });
  const at = Date.parse(iso);
  if (d(at) === d(now)) return `bugun · ${time}`;
  if (d(at) === d(now - 86_400_000)) return `kecha · ${time}`;
  return new Date(iso).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short" });
}
