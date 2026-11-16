import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** So'rovchi IP (Cloudflare) — tezlik chegarasi kaliti uchun */
export const clientIp = (req: Request) => req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";

/** true — ruxsat. Baza javob bermasa ham ruxsat (diagnostika/kirish to'xtab qolmasin). Migratsiya 115. */
export async function rateTake(key: string, max: number, windowSec = 60): Promise<boolean> {
  const { data, error } = await createSupabaseAdmin().rpc("rate_take", { p_key: key, p_max: max, p_window_sec: windowSec });
  return error ? true : data !== false;
}
