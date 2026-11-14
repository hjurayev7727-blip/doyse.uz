import "server-only";
// 28.10 (4-poll): hamkor reklamasidan @huquq_juraev kanaliga kelganlar sovg'asiz qolardi — bot botni boshlamagan odamga yozolmaydi.
// Yechim: har hamkorga «so'rov bilan» havola (scripts/kanal-havola.ts). So'rov kelganda bot darhol tasdiqlaydi va
// shaxsiy xabarda sovg'ani yuboradi (so'rov Telegram'da shu odamga 1 marta yozish huquqini beradi).
// Kirgan havola nomi tg_group_members.invite_name ga yoziladi — /admin/manbalar dagi kanal voronkasi uchun.
import { channelGiftDocument, type InviteLink } from "@/lib/bot/handler";
import { botApi } from "@/lib/bot/server";
import { CHANNEL } from "@/lib/channel";
import { channelStatus } from "@/lib/channel-gate";
import { env } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";

type TgUser = { id: number; first_name?: string; last_name?: string; username?: string; is_bot?: boolean };

export const CHANNEL_CHAT_ID = Number(CHANNEL);
const db = () => createSupabaseAdmin();
const nameOf = (u: TgUser) => [u.first_name, u.last_name].filter(Boolean).join(" ").trim().slice(0, 120) || (u.username ? `@${u.username}` : String(u.id));
/** Havola nomi; nomsiz havola — Telegram yashirgan URL, oddiy @username orqali — «ochiq» */
export const inviteName = (i?: InviteLink) => (i ? (i.name?.trim() || i.invite_link).slice(0, 80) : "ochiq");

/** Birinchi tegish: havola nomi faqat bo'sh bo'lsa yoziladi (keyin chiqib-qayta kirsa ham manba o'zgarmaydi) */
async function recordInvite(user: TgUser, invite: InviteLink | undefined, source: string) {
  const admin = db();
  const { data } = await admin.from("tg_group_members").select("invite_name").eq("chat_id", CHANNEL_CHAT_ID).eq("tg_user_id", user.id).maybeSingle<{ invite_name: string | null }>();
  if (data?.invite_name) return;
  if (data) await admin.from("tg_group_members").update({ invite_name: inviteName(invite) }).eq("chat_id", CHANNEL_CHAT_ID).eq("tg_user_id", user.id);
  else await admin.from("tg_group_members").insert({
    chat_id: CHANNEL_CHAT_ID, tg_user_id: user.id, name: nameOf(user), username: user.username ?? null, status: "member", source, invite_name: inviteName(invite),
  });
}

export async function channelJoinRequest(user: TgUser, userChatId: number, invite?: InviteLink): Promise<void> {
  const api = botApi();
  if (!api || user.is_bot) return;
  await api.call("approveChatJoinRequest", { chat_id: CHANNEL, user_id: user.id }).catch(() => {});
  await recordInvite(user, invite, "request").catch((e) => console.error("kanal invite", (e as Error).message));
  // Bir odamga bir marta (bot_notices — bir martalik belgi)
  const { error } = await db().from("bot_notices").insert({ key: `kanal:sovga:${user.id}` });
  if (error) return;
  const { data: p } = await db().from("profiles").select("id").eq("telegram_id", user.id).maybeSingle<{ id: string }>();
  if (p) await channelStatus(p.id, user.id, true).catch(() => null); // A+ foydalanuvchisi: +3 kun darhol
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(/^@/, "") ?? "aplushuquq_bot";
  try {
    await api.call("sendDocument", { chat_id: userChatId, ...channelGiftDocument(env().NEXT_PUBLIC_SITE_URL, bot, !p) });
    await db().from("tg_group_members").update({ gift_sent_at: new Date().toISOString() }).eq("chat_id", CHANNEL_CHAT_ID).eq("tg_user_id", user.id);
  } catch (e) {
    console.error("kanal sovga DM", (e as Error).message);
  }
}

export async function channelJoined(user: TgUser, invite?: InviteLink): Promise<void> {
  if (user.is_bot) return;
  await recordInvite(user, invite, "event").catch((e) => console.error("kanal invite", (e as Error).message));
}
