import "server-only";
// 18.10: app_settings.bot_pause = {"paused": ["daily", ...]} — bot o'zi boshlaydigan xabarlarni to'xtatadi.
// Foydalanuvchi so'roviga javoblar, guruh/kanal/to'lov tasdiqlari ta'sirlanmaydi. Qayta yoqish: "paused" ni bo'shatish.
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type PauseKind = "daily" | "diag" | "payNudge" | "ads" | "reengage" | "care" | "contest";

// shortcut: 30 soniya kesh va baza xatosida to'xtatmaslik, qat'iy kafolat kerak bo'lsa — env zaxira qo'shing
let cache: { at: number; set: Set<string> } | null = null;

export async function paused(kind: PauseKind): Promise<boolean> {
  if (!cache || Date.now() - cache.at > 30_000) {
    const { data } = await createSupabaseAdmin().from("app_settings").select("value").eq("key", "bot_pause")
      .maybeSingle<{ value: { paused?: string[] } }>();
    cache = { at: Date.now(), set: new Set(data?.value?.paused ?? []) };
  }
  return cache.set.has(kind);
}
