import "server-only";
// v7 (14.10, 5-poll): @huquq_juraev kanaliga a'zolik — mashq tugagach darvoza (16.11, 2c: 3-savolda emas), Bosh/A+/natija/onboarding kartalari.
// Bot kanalda admin → getChatMember. Natija profilda 6 soat keshlanadi; chiqib ketsa darvoza qayta yoqiladi.
// Birinchi tasdiqlangan a'zolikda +3 kun Premium (bir marta). Premium a'zoga darvoza yo'q.
import { botApi } from "@/lib/bot/server";
import { CHANNEL } from "@/lib/channel";
import { track } from "@/lib/analytics";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export const CHANNEL_URL = "https://t.me/huquq_juraev";
const TTL_MS = 6 * 3600_000;
const MEMBER = new Set(["creator", "administrator", "member"]);

export type ChannelState = { member: boolean; bonus: boolean } | null;

/** null — tekshirib bo'lmaydi (Telegram'siz kirgan yoki bot xatosi): darvoza qo'yilmaydi */
export async function channelStatus(userId: string, telegramId: number | null, fresh = false): Promise<ChannelState> {
  if (!telegramId) return null;
  const admin = createSupabaseAdmin();
  const { data: p } = await admin.from("profiles").select("channel_member, channel_checked_at, channel_bonus_at").eq("id", userId)
    .maybeSingle<{ channel_member: boolean | null; channel_checked_at: string | null; channel_bonus_at: string | null }>();
  if (!fresh && p?.channel_checked_at && p.channel_member != null && Date.now() - Date.parse(p.channel_checked_at) < TTL_MS) {
    return { member: p.channel_member, bonus: false };
  }
  const api = botApi();
  if (!api) return null;
  let member: boolean;
  try {
    const r = await api.call<{ status: string; is_member?: boolean }>("getChatMember", { chat_id: CHANNEL, user_id: telegramId });
    member = MEMBER.has(r.status) || (r.status === "restricted" && Boolean(r.is_member));
  } catch {
    return p?.channel_member != null ? { member: p.channel_member, bonus: false } : null;
  }
  const bonus = member && !p?.channel_bonus_at;
  await admin.from("profiles").update({
    channel_member: member, channel_checked_at: new Date().toISOString(), ...(bonus ? { channel_bonus_at: new Date().toISOString() } : {}),
  }).eq("id", userId);
  if (bonus) {
    await admin.rpc("add_premium_days", { p_user: userId, p_days: 3, p_source: "channel" });
    track(userId, "channel.joined", { bonus_days: 3 }, `channel:${userId}`);
  }
  return { member, bonus };
}

/** Darvoza kerakmi: Premium emas va a'zoligi aniq «yo'q». Premiumda ham tekshiriladi (6 soat kesh) —
 * kanaldan kelib A+ ni birinchi ochgan (sinov Premiumi bor) odamga +3 kun shu yerda qo'shiladi (28.10 poll) */
export async function needsChannelGate(userId: string, telegramId: number | null, premium: boolean): Promise<boolean> {
  const s = await channelStatus(userId, telegramId);
  return !premium && s ? !s.member : false;
}
