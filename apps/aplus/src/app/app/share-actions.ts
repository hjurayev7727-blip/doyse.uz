"use server";
// Mini App'dan ulashish: Bot API savePreparedInlineMessage — inline rejimdagi aynan o'sha kartochka (lib/share-cards.ts),
// tugmasi Mini App'ni ochadi (t.me/<bot>?startapp=ref_<kod>). Mijoz WebApp.shareMessage(preparedId) bilan yuboradi;
// tayyorlab bo'lmasa (bot yo'q, Telegram bog'lanmagan) — preparedId null, mijoz zaxira yo'lni tanlaydi.
import { track } from "@/lib/analytics";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { refLink } from "@/lib/bot/handler";
import { botApi } from "@/lib/bot/server";
import { contestCardFor } from "@/lib/contest-server";
import { env } from "@/lib/env";
import { contestResult, diagResult, mockCaption, mockResult, plainText, referralResult, REFERRAL_CARD, diagCaption, type InlineResult } from "@/lib/share-cards";
import { cardShareCaption } from "@/lib/contest-card";
import { startAppLink } from "@/lib/telegram";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type ShareKind = "contest" | "diag" | "dost" | "mock";
export type SharePayload = { preparedId: string | null; link: string; text: string; /** Inline rejim zaxirasi uchun so‘rov (null — inline’da bu kartochka yo‘q, t.me/share ishlatiladi) */ inlineQuery: string | null };
export type ShareResult = { ok: true; data: SharePayload } | { ok: false; message: string };

const Kind = z.enum(["contest", "diag", "dost", "mock"]);

export async function prepareShare(kind: ShareKind, ref?: string | number): Promise<ShareResult> {
  const k = Kind.safeParse(kind);
  if (!k.success) return { ok: false, message: "Noma’lum kartochka." };
  const { userId, profile } = await requireUser();
  const admin = createSupabaseAdmin();
  const siteUrl = env().NEXT_PUBLIC_SITE_URL;
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(/^@/, "") ?? "aplushuquq_bot";

  // Havola — referal kod bilan (do‘st kelsa, ikkalasiga bonus); kod bo‘lmasa — oddiy Mini App havolasi
  const { data: code } = await admin.rpc("ensure_ref_code", { p_user: userId });
  track(userId, "referral.link_shared", { share_kind: k.data });
  const fallbackParam = k.data === "contest" ? "musobaqa" : k.data === "diag" ? "diag" : k.data === "mock" ? "sinov" : "app";
  const link = typeof code === "string" && code ? refLink(bot, code) : startAppLink(bot, fallbackParam);

  let result: InlineResult;
  let text: string;
  let inlineQuery: string | null = null;
  if (k.data === "contest") {
    const id = z.coerce.number().int().positive().safeParse(ref);
    if (!id.success) return { ok: false, message: "Musobaqa topilmadi." };
    const card = await contestCardFor(userId, id.data);
    if (!card) return { ok: false, message: "Natija hali e’lon qilinmagan." };
    result = contestResult(card, siteUrl, link);
    text = plainText(cardShareCaption(card));
    inlineQuery = "natija";
  } else if (k.data === "diag") {
    const id = z.uuid().safeParse(ref);
    if (!id.success) return { ok: false, message: "Natija topilmadi." };
    const { data: a } = await admin.from("attempts").select("id, question_ids, correct_count, finished_at, label").eq("id", id.data).eq("user_id", userId)
      .maybeSingle<{ id: string; question_ids: number[]; correct_count: number | null; finished_at: string | null; label: string | null }>();
    if (!a?.finished_at || a.label !== "diagnostic") return { ok: false, message: "Natija topilmadi." };
    const info = { attempt_id: a.id, correct: a.correct_count ?? 0, total: a.question_ids.length };
    result = diagResult(info, siteUrl, link);
    text = plainText(diagCaption(info));
  } else if (k.data === "mock") {   // 09.10: sinov imtihoni bali
    const id = z.uuid().safeParse(ref);
    if (!id.success) return { ok: false, message: "Natija topilmadi." };
    const { data: a } = await admin.from("attempts").select("id, mode, finished_at, scaled_score, grade, flagged, exam_templates(scale_max)").eq("id", id.data).eq("user_id", userId)
      .maybeSingle<{ id: string; mode: string; finished_at: string | null; scaled_score: number | null; grade: string | null; flagged: boolean | null; exam_templates: { scale_max: number } | null }>();
    if (!a?.finished_at || a.mode !== "mock" || a.flagged) return { ok: false, message: "Natija topilmadi." };
    const info = { attempt_id: a.id, scaled: Math.round(Number(a.scaled_score ?? 0) * 10) / 10, max: a.exam_templates?.scale_max ?? 75, grade: a.grade };
    result = mockResult(info, siteUrl, link);
    text = plainText(mockCaption(info));
  } else {
    result = referralResult(siteUrl, link);
    text = plainText(REFERRAL_CARD.caption);
    inlineQuery = "dost";
  }

  let preparedId: string | null = null;
  const api = botApi();
  if (api && profile.telegram_id) {
    try {
      const r = await api.call<{ id: string }>("savePreparedInlineMessage", {
        user_id: Number(profile.telegram_id),
        result,
        allow_user_chats: true,
        allow_group_chats: true,
        allow_channel_chats: false,
        allow_bot_chats: false,
      });
      preparedId = r?.id ?? null;
    } catch (e) {
      console.error("savePreparedInlineMessage", (e as Error).message);
    }
  }
  return { ok: true, data: { preparedId, link, text, inlineQuery } };
}
