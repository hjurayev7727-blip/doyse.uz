import "server-only";
import { toMiniAppLink } from "@/lib/telegram";
import { createBotApi, type BotApi } from "@/lib/bot/api";
import { viaDoyse } from "@/lib/doyse-guruh";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Asosiy kanal @huquq_juraev (marketing postlari). Raqamli id — username o'zgarsa ham ishlaydi */
export const CHANNEL = process.env.TELEGRAM_CHANNEL || "-1003824613070";

/** Pastki qator (egasi tasdig'i 21.10, «B2»): animatsiyali logolar (o'z custom emoji to'plamimiz
 * t.me/addemoji/huquq_juraev_by_aplushuquq_bot) + havola. Kanal, bot ommaviy xabarlari va guruh postlarida bir xil. */
const LOGO = { telegram: ["5388916885293146429", "✈️"], instagram: ["5386384486676077961", "📸"], aplus: ["5388638476923085424", "🅰️"],
  doyse: ["5388872148913805369", "🎓"], ilmiy: ["5388915132946490989", "🔬"] } as const;
const link = (k: keyof typeof LOGO, text: string, url: string) => `<tg-emoji emoji-id="${LOGO[k][0]}">${LOGO[k][1]}</tg-emoji><a href="${url}"><b>${text}</b></a>`;
export const CHANNEL_FOOTER =
  `${link("telegram", "Sulton Juraev", "https://t.me/huquq_jurayev")}   ${link("instagram", "Sulton Juraev", "https://instagram.com/huquq_juraev")}\n` +
  `${link("aplus", "Doyse · A+", "https://t.me/aplushuquq_bot?startapp=kanal")}   ${link("doyse", "Doyse", "https://t.me/doyse_uz_bot?startapp=src_kanal")}   ` +
  link("ilmiy", "Ilmiy agent", "https://t.me/ilmiyagentbot?startapp=kanal");

/** Kanal postlari tagidagi tugmalar (MED-0016, 24.11): tepada keng ko'k SULTON JURAEV, pastda yashil Doyse · Doyse.uz.
 * shortcut: animatsiyali logo (icon_custom_emoji_id) kanalda faqat bot Fragment username olgach ishlaydi — olingach qo'shiladi */
export const CHANNEL_BUTTONS = [
  [{ text: "SULTON JURAEV", url: "https://sultonjuraev.uz", style: "primary" }],
  [
    { text: "Doyse", url: "https://t.me/doyse_uz_bot?startapp=src_kanal", style: "success" },
    { text: "Doyse.uz", url: "https://doyse.uz", style: "success" },
  ],
];

/** Eski imzoni («⚖️ Sulton Juraev», «⚖️ @huquq_…») olib tashlaydi */
export const stripSignature = (html: string) => html.replace(/\n*^[ \t]*⚖️[^\n]*(Sulton Juraev|@huquq_)[^\n]*$/gm, "").trimEnd();

/** Eski imzoni olib, pastki qatorni qo'shadi (bot va guruh xabarlari). Belgi limitidan oshsa — qatorsiz qoldiradi */
export function withFooter(html: string, limit = 1024): string {
  const body = stripSignature(html);
  const out = `${body}\n\n${CHANNEL_FOOTER}`;
  return out.replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot);/g, "&").length <= limit ? out : body;
}

type Post = {
  id: number; chat: string; photo_file_id: string | null; photo_file_ids: string[] | null; video_file_id: string | null; text: string;
  buttons: { text: string; url: string }[][]; poll: { options: string[]; correct: number; explanation?: string } | null;
};

/** Vaqti kelgan kanal postlarini bot nomidan yuboradi (kanal cron’i 12:00/13:00 va eslatma cron’i 08:00/20:00 chaqiradi). */
/** Kanal postlari @sultonjuraev_bot dan (egasi 24.11, MED-0016): CHANNEL_BOT_TOKEN bo'lsa shu bot, bo'lmasa asosiy bot.
 * Diqqat: Telegram file_id har bot uchun alohida — kanal posti rasmini shu bot orqali yuklang (yoki https URL bering). */
export async function sendDueChannelPosts(mainApi: BotApi): Promise<{ sent: number; due: number }> {
  const channelApi = process.env.CHANNEL_BOT_TOKEN ? viaDoyse(createBotApi(process.env.CHANNEL_BOT_TOKEN)) : mainApi; // 12.12: kanal — Doyse boti
  const admin = createSupabaseAdmin();
  const { data } = await admin.from("channel_posts").select("id, chat, photo_file_id, photo_file_ids, video_file_id, text, buttons, poll")
    .is("sent_at", null).lte("send_at", new Date().toISOString()).order("send_at").limit(10).returns<Post[]>();
  let sent = 0;
  for (const p of data ?? []) {
    // Avval "egallaymiz" — ikki cron bir vaqtda ishlasa, post ikki marta chiqmasin
    const { data: claimed } = await admin.from("channel_posts").update({ sent_at: new Date().toISOString() }).eq("id", p.id).is("sent_at", null).select("id");
    if (!claimed?.length) continue;
    // «Mini App 1-o'rinda»: eski ?start= havolalari ?startapp= ga — bosilganda to'g'ridan Mini App ochiladi
    const own = p.chat === CHANNEL; // 3 tugma va kanal boti faqat kanalga (guruh postlariga emas)
    const api = own ? channelApi : mainApi;
    const buttons = [...p.buttons.map((row) => row.map((b) => ({ ...b, url: toMiniAppLink(b.url) }))), ...(own ? CHANNEL_BUTTONS : [])];
    const markup = buttons.length ? { reply_markup: { inline_keyboard: buttons } } : {};
    // Karusel (Bot API sendRichMessage): matn «<tg-slideshow» bilan boshlansa — rich HTML; qator oxirgi </p> ichiga qo'shiladi
    const rich = p.text.trimStart().startsWith("<tg-slideshow");
    const cap = own ? stripSignature(p.text) : p.text;
    try {
      if (rich) {
        await api.call("sendRichMessage", { chat_id: p.chat, rich_message: { html: p.text }, ...markup });
      } else if (p.poll) {
        await api.call("sendPoll", {
          chat_id: p.chat,
          question: p.text,
          options: p.poll.options.map((text) => ({ text })),
          type: "quiz",
          correct_option_id: p.poll.correct,
          ...(p.poll.explanation ? { explanation: p.poll.explanation.slice(0, 200) } : {}),
          ...markup,
        });
      } else if (p.photo_file_ids?.length) {
        // Albomga tugma qo‘shib bo‘lmaydi (Telegram cheklovi) — tugmalar alohida post bo‘ladi
        await api.call("sendMediaGroup", {
          chat_id: p.chat,
          media: p.photo_file_ids.map((id, i) => ({ type: "photo", media: id, ...(i === 0 ? { caption: cap, parse_mode: "HTML" } : {}) })),
        });
      } else if (p.video_file_id) await api.call("sendVideo", { chat_id: p.chat, video: p.video_file_id, caption: cap, parse_mode: "HTML", supports_streaming: true, ...markup });
      else if (p.photo_file_id) await api.call("sendPhoto", { chat_id: p.chat, photo: p.photo_file_id, caption: cap, parse_mode: "HTML", ...markup });
      else await api.call("sendMessage", { chat_id: p.chat, text: cap, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...markup });
      await admin.from("channel_posts").update({ error: null }).eq("id", p.id);
      sent++;
    } catch (e) {
      // Yuborilmadi — keyingi cron qayta urinadi
      await admin.from("channel_posts").update({ sent_at: null, error: (e as Error).message.slice(0, 500) }).eq("id", p.id);
    }
  }
  return { sent, due: data?.length ?? 0 };
}
