import "server-only";
// 23.10: blok aniqlanganda sana + manba. Faqat hali yoqiq profillar — birinchi aniqlash vaqti saqlanadi.
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type BlockSrc = "tg_block" | "daily" | "trial" | "contest" | "payNudge" | "broadcast";

export async function markBotBlocked(telegramIds: number[], src: BlockSrc): Promise<void> {
  if (!telegramIds.length) return;
  await createSupabaseAdmin().from("profiles")
    .update({ bot_enabled: false, bot_blocked_at: new Date().toISOString(), bot_blocked_src: src })
    .in("telegram_id", telegramIds).eq("bot_enabled", true);
}
