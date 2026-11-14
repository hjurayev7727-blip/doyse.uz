import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import type { BotTexts } from "@/lib/bot-texts";

export async function botTexts(): Promise<BotTexts> {
  const { data } = await createSupabaseAdmin().from("app_settings").select("value").eq("key", "bot_texts").maybeSingle<{ value: BotTexts }>();
  return data?.value ?? {};
}
