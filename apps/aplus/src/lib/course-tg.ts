import "server-only";
import { botApi } from "@/lib/bot/server";

/** «A+ Huquq · Kurs» — to'lovi tasdiqlangan o'quvchilar uchun yopiq Telegram guruh (bot admin). */
export const COURSE_TG_CHAT = Number(process.env.COURSE_TG_CHAT_ID ?? -5597674331);

/** Bir kishilik, 3 kun amal qiladigan taklif havolasi. Bot yoki guruh mavjud bo'lmasa — null. */
export async function personalCourseInvite(name: string, chatId?: number | null): Promise<string | null> {
  const api = botApi();
  if (!api) return null;
  try {
    const r = await api.call<{ invite_link: string }>("createChatInviteLink", {
      chat_id: chatId ?? COURSE_TG_CHAT,
      member_limit: 1,
      expire_date: Math.floor(Date.now() / 1000) + 3 * 86400,
      name: name.slice(0, 32),
    });
    return r.invite_link;
  } catch (e) {
    console.error("course invite", (e as Error).message);
    return null;
  }
}
