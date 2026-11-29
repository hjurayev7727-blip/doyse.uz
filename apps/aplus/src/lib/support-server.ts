import "server-only";
// Yordam: AI javobi (kunlik limit), suhbat jurnali, operatorga yuborish va operator javobini foydalanuvchiga qaytarish.
// Bot (lib/bot/server.ts → BotDeps.support) va Mini App (/api/yordam) shu yerdan foydalanadi. Bot API tashqaridan beriladi.
import { esc, type BotApi } from "@/lib/bot/api";
import { appUrl } from "@/lib/bot/handler";
import { aiClient } from "@/lib/ai-server";
import { env } from "@/lib/env";
import { leadCardHtml, leadCtaKb, leadKb, leadTriage, type LeadCta } from "@/lib/lead";
import { operatorProfile, staffChats } from "@/lib/admin-chat";
import { groupCourseSettings } from "@/lib/group-request";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { daysUntil } from "@/lib/dates";
import { doyseNarx } from "@/lib/cached";
import { examDate } from "@/lib/exam-date";
import { readiness } from "@/lib/readiness";
import { topicStats } from "@/lib/weekly";
import {
  discountAlertHtml, FALLBACK_REPLY, OPERATOR_DAILY_LIMIT, type ActiveDiscount, SUPPORT_DAILY_LIMIT, SUPPORT_MODE_MIN, operatorAnswerHtml, relayHtml, supportReply,
  type RelayWho, type SupportKnowledge, type SupportPlan, type SupportSeat, type SupportTurn,
} from "@/lib/support";

const db = () => createSupabaseAdmin();

/** Kim yozyapti: profil bo'lsa — user_id (limit bot va ilovada umumiy), aks holda faqat Telegram ID */
export type SupportUser = { userId: string | null; telegramId: number | null; name: string; username?: string | null; channel: "bot" | "app" };

export type AskResult = { answer: string; handoff: boolean; relayed: boolean; limited?: boolean };

/** Telegram foydalanuvchisi → SupportUser (profil bo'lsa bog'lanadi) */
export async function userFromTelegram(u: { id: number; first_name?: string; last_name?: string; username?: string }): Promise<SupportUser> {
  const { data } = await db().from("profiles").select("id, full_name").eq("telegram_id", u.id).maybeSingle<{ id: string; full_name: string }>();
  const tgName = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
  return { userId: data?.id ?? null, telegramId: u.id, name: data?.full_name || tgName || String(u.id), username: u.username ?? null, channel: "bot" };
}

/** Mini App foydalanuvchisi → SupportUser */
export async function userFromProfile(userId: string): Promise<SupportUser> {
  const { data } = await db().from("profiles").select("full_name, telegram_id, telegram_username").eq("id", userId)
    .maybeSingle<{ full_name: string; telegram_id: number | null; telegram_username: string | null }>();
  return { userId, telegramId: data?.telegram_id ? Number(data.telegram_id) : null, name: data?.full_name || "Foydalanuvchi", username: data?.telegram_username ?? null, channel: "app" };
}

const quotaKey = (kind: "ai" | "op", u: SupportUser) => `${kind}:${u.userId ? `u:${u.userId}` : `tg:${u.telegramId}`}`;

async function hitQuota(key: string, limit: number): Promise<boolean> {
  const { data, error } = await db().rpc("support_quota_hit", { p_key: key, p_limit: limit });
  if (error) {
    console.error("support_quota_hit", error.message);
    return true; // limit jadvali ishlamasa — foydalanuvchini to'xtatmaymiz
  }
  return Boolean(data);
}

async function log(u: SupportUser, role: "user" | "ai" | "operator" | "system", body: string, extra: { handoff?: boolean; operatorId?: string } = {}) {
  const text = body.trim().slice(0, 4000);
  if (!text) return;
  const { error } = await db().from("support_messages").insert({
    user_id: u.userId, telegram_id: u.telegramId, channel: u.channel, role, body: text, handoff: extra.handoff ?? false, operator_id: extra.operatorId ?? null,
  });
  if (error) console.error("support log", error.message);
}

/** Oxirgi suhbat (eskidan yangiga) */
export async function supportHistory(u: Pick<SupportUser, "userId" | "telegramId">, limit = 6): Promise<SupportTurn[]> {
  if (!u.userId && !u.telegramId) return [];
  let q = db().from("support_messages").select("role, body").in("role", ["user", "ai", "operator"])
    .gte("created_at", new Date(Date.now() - 2 * 86400_000).toISOString());
  q = u.userId ? q.eq("user_id", u.userId) : q.eq("telegram_id", u.telegramId!);
  const { data } = await q.order("created_at", { ascending: false }).limit(limit).returns<SupportTurn[]>();
  return (data ?? []).reverse();
}

/** Bilim bazasi: faol Premium tariflari va Dars umumiy tariflari — har doim bazadan */
export async function supportKnowledge(userId?: string | null): Promise<SupportKnowledge> {
  // 16.11 (9-poll): A+ tariflari ko'rinmaydi — Premium/VIP Doyse narxida (odatiy narx — list_price_uzs sifatida)
  const [n, course, { data: seats }, me] = await Promise.all([
    doyseNarx(),
    groupCourseSettings().catch(() => null),
    db().rpc("dars_free_seats"),
    userId ? studentFacts(userId).catch(() => []) : Promise.resolve([] as string[]),
  ]);
  return {
    plans: [{ title: "Premium (Doyse, oylik)", months: 1, price_uzs: n.m, list_price_uzs: n.mw }, { title: "VIP (Doyse, 30 kun)", months: 1, price_uzs: n.v, list_price_uzs: n.vw }] satisfies SupportPlan[], dars: (course?.options ?? []).map((o) => ({ title: o.title, price_uzs: o.price_uzs, months: o.months })),
    seats: (seats ?? []) as SupportSeat[], me,
  };
}

/** v7 AI sotuvchi: talaba haqida faktlar — tarif, aniqlik, zaif mavzu, imtihongacha kunlar, faol chegirma, bepul sinov */
async function studentFacts(userId: string): Promise<string[]> {
  const [{ data: p }, { data: prem }, { data: until }, { stats, all }, exam] = await Promise.all([
    db().from("profiles").select("trial_used_at, discount_code, discount_pct, discount_until, discount_scope, created_at").eq("id", userId)
      .maybeSingle<{ trial_used_at: string | null; discount_code: string | null; discount_pct: number | null; discount_until: string | null; discount_scope: string | null; created_at: string }>(),
    db().rpc("user_is_premium", { p_user: userId }),
    db().from("subscriptions").select("ends_at").eq("user_id", userId).order("ends_at", { ascending: false }).limit(1).maybeSingle<{ ends_at: string }>(),
    topicStats(userId, new Date(Date.now() - 60 * 86_400_000).toISOString()),
    examDate(),
  ]);
  const r = readiness(all);
  const weak = [...stats].sort((a, b) => a.pct - b.pct)[0];
  const facts = [
    prem ? `Tarif: Premium${until?.ends_at ? `, ${until.ends_at.slice(0, 10)} gacha` : ""}` : "Tarif: bepul",
    r ? `So‘nggi 60 kun aniqligi: ${r.pct}% (taxminiy ball ${r.score}/75${r.next ? `, ${r.next.label} gacha ${r.next.gap} ball` : ""})` : "Natija: hali 20 tadan kam javob",
    weak ? `Eng zaif mavzu: ${weak.title} (${weak.pct}%)` : "",
    `Imtihongacha: ${daysUntil(exam)} kun`,
    p?.trial_used_at ? "3 kunlik bepul sinov: allaqachon olingan" : "3 kunlik bepul sinov: hali olinmagan",
    p?.discount_code && p.discount_pct && p.discount_until && Date.parse(p.discount_until) > Date.now()
      ? `Faol shaxsiy chegirma: −${p.discount_pct}% (${p.discount_code}, ${p.discount_scope === "dars" ? "Dars" : "Premium"}), ${p.discount_until.slice(0, 16).replace("T", " ")} gacha` : "Faol chegirma: yo‘q",
  ];
  return facts.filter(Boolean);
}

async function activeDiscount(u: SupportUser): Promise<ActiveDiscount | null> {
  if (!u.userId && !u.telegramId) return null;
  const q = db().from("profiles").select("code:discount_code, pct:discount_pct, until:discount_until");
  const { data } = await (u.userId ? q.eq("id", u.userId) : q.eq("telegram_id", u.telegramId!)).maybeSingle<ActiveDiscount>();
  return data ?? null;
}

/** Operatorlarga yuborish (admin chati yoki xodimlar); javob manzili support_relay'da xabar id'si bo'yicha saqlanadi */
export async function relayToOperators(api: BotApi, u: SupportUser, question: string, history: SupportTurn[], reason: "user" | "ai"): Promise<boolean> {
  const chats = await staffChats("support");
  // Lid kartasi (AI xulosa + harorat + qoralama, «✅ Yuborish» tugmasi); AI yoki jadval ishlamasa — oddiy relay xabari
  const [lead, disc] = await Promise.all([createLead(u, question, history), activeDiscount(u)]);
  const body = lead?.html ?? relayHtml({ name: u.name, username: u.username, telegramId: u.telegramId, channel: u.channel } satisfies RelayWho, question, history, reason);
  const alert = discountAlertHtml(disc);
  const html = alert ? `${alert}\n\n${body}` : body;
  let ok = false;
  for (const chat of chats) {
    try {
      const sent = await api.call<{ message_id?: number }>("sendMessage", {
        chat_id: chat, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...(lead ? { reply_markup: { inline_keyboard: lead.kb } } : {}),
      });
      if (typeof sent?.message_id !== "number") continue;
      const { error } = await db().from("support_relay").upsert({ admin_chat_id: chat, admin_message_id: sent.message_id, telegram_id: u.telegramId, user_id: u.userId });
      if (!error) ok = true;
    } catch (e) {
      console.error("support relay", (e as Error).message);
    }
  }
  return ok;
}

/** AI savoli: limit → tarix → Claude → jurnal → kerak bo'lsa operatorga */
export async function askSupport(api: BotApi | null, u: SupportUser, question: string): Promise<AskResult> {
  const q = question.trim().slice(0, 1000);
  if (!q) return { answer: "Savolingizni yozing.", handoff: false, relayed: false };
  if (!(await hitQuota(quotaKey("ai", u), SUPPORT_DAILY_LIMIT))) {
    await log(u, "user", q);
    return {
      answer: `Bugungi ${SUPPORT_DAILY_LIMIT} ta savol limiti tugadi. Ertaga yana yozing yoki savolingizni operatorga yuboring.`,
      handoff: false, relayed: false, limited: true,
    };
  }
  const [history, knowledge] = await Promise.all([supportHistory(u), supportKnowledge(u.userId)]);
  await log(u, "user", q);
  const client = aiClient();
  const r = client ? await supportReply(client, { question: q, history, knowledge }) : null;
  if (r?.ok) {
    await db().from("ai_usage").insert({ user_id: u.userId, purpose: "support", model: r.usage.model, input_tokens: r.usage.input_tokens, output_tokens: r.usage.output_tokens })
      .then(({ error }) => error && console.error("ai_usage", error.message));
  }
  const reply = r?.ok ? r.data : FALLBACK_REPLY;
  // Operatorga ham kunlik limit (spam bo'lmasin); limit tugagan bo'lsa — faqat AI javobi
  const relayed = reply.handoff && api && (await hitQuota(quotaKey("op", u), OPERATOR_DAILY_LIMIT))
    ? await relayToOperators(api, u, q, history, "ai")
    : false;
  await log(u, "ai", reply.answer, { handoff: relayed });
  const answer = reply === FALLBACK_REPLY && !relayed ? "Hozir yordamchi javob bera olmayapti. Birozdan keyin qayta yozing." : reply.answer;
  return { answer, handoff: reply.handoff, relayed };
}

/** Foydalanuvchi to'g'ridan operatorga yozdi */
export async function messageOperator(api: BotApi | null, u: SupportUser, text: string): Promise<"ok" | "limit" | "off"> {
  const t = text.trim().slice(0, 3000);
  if (!t || !api) return "off";
  if (!(await hitQuota(quotaKey("op", u), OPERATOR_DAILY_LIMIT))) return "limit";
  const history = await supportHistory(u);
  await log(u, "user", t, { handoff: true });
  return (await relayToOperators(api, u, t, history, "user")) ? "ok" : "off";
}

/**
 * Operator javobi: admin chatida (yoki xodim shaxsiy chatida) relay xabariga reply.
 * Manzil faqat support_relay'dan (chat + xabar id) olinadi — matn ichidagi ID'ga ishonilmaydi; javob beruvchi admin yoki «support» huquqli bo'lishi shart.
 * null — bu relay xabariga reply emas (boshqa ishlovchilarga o'tadi).
 */
export async function operatorReply(api: BotApi, chatId: number, fromTelegramId: number, replyToMessageId: number, text: string): Promise<string | null> {
  const { data: relay } = await db().from("support_relay").select("telegram_id, user_id").eq("admin_chat_id", chatId).eq("admin_message_id", replyToMessageId)
    .maybeSingle<{ telegram_id: number | null; user_id: string | null }>();
  if (!relay) return null;
  const op = await operatorProfile(fromTelegramId);
  if (!op) return "✗ Javob berish uchun admin yoki «Yordam» huquqi kerak.";
  const body = text.trim();
  if (!body) return "✗ Bo‘sh javob yuborilmadi.";
  let tg = relay.telegram_id ? Number(relay.telegram_id) : null;
  if (!tg && relay.user_id) {
    const { data } = await db().from("profiles").select("telegram_id").eq("id", relay.user_id).maybeSingle<{ telegram_id: number | null }>();
    tg = data?.telegram_id ? Number(data.telegram_id) : null;
  }
  const u: SupportUser = { userId: relay.user_id, telegramId: tg, name: "", channel: "bot" };
  await log(u, "operator", body, { operatorId: op.id });
  await closePendingLeads(u, op.id, body);
  if (!tg) return "✓ Saqlandi — foydalanuvchida Telegram yo‘q, javob ilovadagi «Yordam» sahifasida ko‘rinadi.";
  try {
    await api.sendMessage(tg, operatorAnswerHtml(body));
    return `✓ Yuborildi (${esc(op.full_name || "operator")})`;
  } catch (e) {
    return `✗ Yuborilmadi: ${esc((e as Error).message)}`;
  }
}

// ─────────────────────── Botdagi yordam rejimi ───────────────────────

export async function getSupportMode(telegramId: number): Promise<"ai" | "op" | null> {
  const { data } = await db().from("support_sessions").select("mode, until").eq("telegram_id", telegramId).maybeSingle<{ mode: "ai" | "op"; until: string }>();
  return data && Date.parse(data.until) > Date.now() ? data.mode : null;
}

export async function setSupportMode(telegramId: number, mode: "ai" | "op" | null): Promise<void> {
  if (!mode) {
    await db().from("support_sessions").delete().eq("telegram_id", telegramId);
    return;
  }
  await db().from("support_sessions").upsert({ telegram_id: telegramId, mode, until: new Date(Date.now() + SUPPORT_MODE_MIN * 60_000).toISOString() });
}

// ─────────────────────── Lid oqimi: AI qoralama → inson tasdig'i → yuborish ───────────────────────

/** AI triaj → support_leads. null — AI o'chiq/xato yoki jadval yo'q (oddiy relay ishlatiladi) */
async function createLead(u: SupportUser, question: string, history: SupportTurn[]) {
  const client = aiClient();
  if (!client) return null;
  const r = await leadTriage(client, { question, history, knowledge: await supportKnowledge(u.userId) });
  if (!r.ok) return null;
  await db().from("ai_usage").insert({ user_id: u.userId, purpose: "lead", model: r.usage.model, input_tokens: r.usage.input_tokens, output_tokens: r.usage.output_tokens })
    .then(({ error }) => error && console.error("ai_usage", error.message));
  const { data, error } = await db().from("support_leads").insert({
    user_id: u.userId, telegram_id: u.telegramId, channel: u.channel, name: u.name.slice(0, 200), question: question.slice(0, 3000), ...r.data,
  }).select("id").single<{ id: number }>();
  if (error || !data) {
    console.error("support_leads", error?.message);
    return null;
  }
  return { id: data.id, html: leadCardHtml({ id: data.id, name: u.name, username: u.username, telegramId: u.telegramId, channel: u.channel, question, ...r.data }), kb: leadKb(data.id) };
}

/** Operator qo'lda reply qilib javob berdi — shu foydalanuvchining kutayotgan lidlari «edited» bo'ladi (qoralama endi yuborilmaydi) */
async function closePendingLeads(u: SupportUser, opId: string, text: string) {
  let q = db().from("support_leads").select("id").eq("status", "pending");
  q = u.userId ? q.eq("user_id", u.userId) : q.eq("telegram_id", u.telegramId!);
  const { data } = await q.returns<{ id: number }[]>();
  for (const l of data ?? []) await db().rpc("lead_decide", { p_lead: l.id, p_by: opId, p_status: "edited", p_text: text });
}

type DecidedLead = { id: number; user_id: string | null; telegram_id: number | null; channel: "bot" | "app"; cta: LeadCta; sent_text: string | null; kind?: string };

/**
 * Lid bo'yicha qaror (bot tugmasi yoki admin panel). Yuborish faqat shu yerda va faqat lead_decide atomik o'tkazgandan keyin:
 * ikki operator bir vaqtda bossa ham foydalanuvchiga bitta javob ketadi. text — tahrirlangan matn (bo'lmasa qoralama).
 */
export async function decideLead(api: BotApi, leadId: number, op: { id: string; full_name: string }, action: "send" | "reject", text?: string): Promise<{ ok: boolean; msg: string }> {
  const status = action === "reject" ? "rejected" : text?.trim() ? "edited" : "sent";
  const { data, error } = await db().rpc("lead_decide", { p_lead: leadId, p_by: op.id, p_status: status, p_text: text ?? null });
  if (error) return { ok: false, msg: `✗ ${error.message}` };
  const lead = data as DecidedLead | null;
  if (!lead) return { ok: false, msg: "Bu lid allaqachon hal qilingan." };
  const who = op.full_name || "operator";
  if (status === "rejected") return { ok: true, msg: `✖ Rad etildi (${who}) — foydalanuvchiga hech narsa yuborilmadi.` };
  const body = lead.sent_text ?? "";
  let tg = lead.telegram_id ? Number(lead.telegram_id) : null;
  if (!tg && lead.user_id) {
    const { data: p } = await db().from("profiles").select("telegram_id").eq("id", lead.user_id).maybeSingle<{ telegram_id: number | null }>();
    tg = p?.telegram_id ? Number(p.telegram_id) : null;
  }
  await log({ userId: lead.user_id, telegramId: tg, name: "", channel: lead.channel }, "operator", body, { operatorId: op.id });
  if (!tg) return { ok: true, msg: "✓ Saqlandi — foydalanuvchida Telegram yo‘q, javob ilovadagi «Yordam» sahifasida ko‘rinadi." };
  try {
    const kb = leadCtaKb(lead.cta, (path) => appUrl(env().NEXT_PUBLIC_SITE_URL, path));
    // Qaytarish xabari — ustozning shaxsiy xabaridek (operator sarlavhasisiz)
    const html = lead.kind?.startsWith("reengage") ? esc(body) : operatorAnswerHtml(body);
    await api.sendMessage(tg, html, kb ? { reply_markup: { inline_keyboard: kb } } : undefined);
    return { ok: true, msg: `✅ Yuborildi (${who})` };
  } catch (e) {
    return { ok: false, msg: `✗ Yuborilmadi: ${(e as Error).message}` };
  }
}

/** Bot tugmasi «✅ Yuborish» / «✖ Rad etish»: faqat admin yoki «support» huquqli xodim */
export async function leadCallback(api: BotApi, fromTelegramId: number, leadId: number, action: "send" | "reject") {
  const op = await operatorProfile(fromTelegramId);
  if (!op) return { ok: false, msg: "✗ Admin yoki «Yordam» huquqi kerak." };
  return decideLead(api, leadId, op, action);
}
