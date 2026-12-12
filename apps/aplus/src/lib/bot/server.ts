import "server-only";
import { capTake, type MsgKind } from "@/lib/bot/cap";
import { createBotApi, esc, type BotApi, type InlineButton } from "@/lib/bot/api";
import { fakeReceiptText, openApp, referralNoticeTexts, type BotDeps, type BotStats, type PremiumInfo, type ReferralInfo, type ReferralNotice, type SampleQuestion } from "@/lib/bot/handler";
import { formatUzs, submitManualPayment, type ManualPaymentSettings, type Plan } from "@/lib/payments";
import { latestCard } from "@/lib/contest-server";
import { describeAnswer, type Answer, type Payload, type QuestionType } from "@/lib/questions";
import { adminChatId, botEnv, env } from "@/lib/env";
import { askSupport, getSupportMode, leadCallback, messageOperator, operatorReply, setSupportMode, userFromTelegram } from "@/lib/support-server";
import { logAdmin } from "@/lib/admin-log";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { greetNewMember, seeTgMember } from "@/lib/guruh";
import * as hamjamiyat from "@/lib/hamjamiyat";
import { CHANNEL } from "@/lib/channel";
import { htmlToCyrillic, latinToCyrillicSafe } from "@/lib/translit";
import { uzDate } from "@/lib/uz-date";
import { viaDoyse } from "@/lib/doyse-guruh";

let cached: { token: string; api: BotApi } | null = null;
const blockedCache = new Map<number, { blocked: boolean; at: number }>();
const quizCache = new Map<number, { on: boolean; at: number }>();
let samplePool: { at: number; items: SampleQuestion[] } = { at: Date.now(), items: [] };

export function botApi(): BotApi | null {
  const cfg = botEnv();
  if (!cfg) return null;
  if (cached?.token !== cfg.TELEGRAM_BOT_TOKEN) cached = { token: cfg.TELEGRAM_BOT_TOKEN, api: viaDoyse(withUserScript(createBotApi(cfg.TELEGRAM_BOT_TOKEN))) }; // 12.12: guruh/kanal — Doyse boti (lib/doyse-guruh.ts)
  return cached.api;
}

// Foydalanuvchi kirillni tanlagan bo'lsa — shaxsiy chatdagi bot xabarlari ham kirillda (5 daqiqalik kesh)
const scriptCache = new Map<number, { cyr: boolean; at: number }>();
async function isCyrillicChat(chatId: number): Promise<boolean> {
  if (chatId <= 0) return false; // guruh va kanallar — lotinda
  const hit = scriptCache.get(chatId);
  if (hit && Date.now() - hit.at < 300_000) return hit.cyr;
  const { data } = await createSupabaseAdmin().from("profiles").select("script").eq("telegram_id", chatId).maybeSingle<{ script: string }>();
  const cyr = data?.script === "cyrillic";
  scriptCache.set(chatId, { cyr, at: Date.now() });
  return cyr;
}
export function forgetChatScript(chatId: number | null | undefined) {
  if (chatId) scriptCache.delete(Number(chatId));
}
const TEXT_METHODS = new Set(["sendMessage", "editMessageText", "sendPhoto", "sendDocument", "editMessageCaption"]);
function cyrMarkup(m: unknown) {
  const kb = (m as { inline_keyboard?: InlineButton[][] } | undefined)?.inline_keyboard;
  return kb ? { ...(m as object), inline_keyboard: kb.map((row) => row.map((b) => ({ ...b, text: latinToCyrillicSafe(b.text) }))) } : m;
}
function withUserScript(api: BotApi): BotApi {
  const call: BotApi["call"] = async (method, params) => {
    if (TEXT_METHODS.has(method) && typeof params.chat_id === "number" && (await isCyrillicChat(params.chat_id).catch(() => false))) {
      params = {
        ...params,
        ...(typeof params.text === "string" ? { text: htmlToCyrillic(params.text) } : {}),
        ...(typeof params.caption === "string" ? { caption: htmlToCyrillic(params.caption) } : {}),
        ...(params.reply_markup ? { reply_markup: cyrMarkup(params.reply_markup) } : {}),
      };
    }
    return api.call(method, params);
  };
  return {
    call,
    sendMessage: (chatId, html, opts = {}) =>
      call("sendMessage", { chat_id: chatId, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...opts }).then(() => undefined),
  };
}

export function botDeps(api: BotApi): BotDeps {
  const admin = createSupabaseAdmin();
  return {
    api,
    async checkStarsPayload(telegramId, payload, stars) {
      return (await import("@/lib/stars")).checkStarsPayload(telegramId, payload, stars);
    },
    async starsPaid(telegramId, payload, chargeId, stars) {
      return (await import("@/lib/stars")).starsPaid(telegramId, payload, chargeId, stars);
    },
    siteUrl: env().NEXT_PUBLIC_SITE_URL,
    botUsername: env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(/^@/, "") ?? "aplushuquq_bot",
    async recordStart(telegramId, source, ref) {
      const { data, error } = await admin.rpc("bot_record_start", { p_telegram: telegramId, p_source: source, p_ref: ref ?? null });
      if (error) throw new Error(`bot_record_start: ${error.message}`);
      const r = data as { new: boolean; referrer_name: string | null };
      return { new: r.new, referrer_name: r.referrer_name || null };
    },
    async referralInfo(telegramId) {
      const { data, error } = await admin.rpc("bot_referral_info", { p_telegram: telegramId });
      if (error) throw new Error(`bot_referral_info: ${error.message}`);
      const r = data as ReferralInfo;
      if (!r.linked) return r;
      // bigint/sum qiymatlari JSON’da son, lekin ehtiyot uchun
      return { ...r, invited: Number(r.invited), mocks: Number(r.mocks), paid: Number(r.paid), days: Number(r.days), accrued: Number(r.accrued), paid_out: Number(r.paid_out) };
    },
    async sampleQuestion() {
      // Har chaqiruvda butun bazani qayta ishlamaslik uchun: xotirada 30 talik pul (30 daqiqa yangilanadi)
      if (Date.now() - samplePool.at > 30 * 60_000) samplePool = { at: Date.now(), items: [] };
      if (samplePool.items.length >= 30) return samplePool.items[Math.floor(Math.random() * samplePool.items.length)];
      const { data } = await admin.rpc("bot_sample_question");
      const q = data as SampleQuestion | null;
      if (!(q && Array.isArray(q.options) && Number.isInteger(q.correct))) return null;
      samplePool.items.push(q);
      return q;
    },
    async trialUsed(telegramId) {
      const { data } = await admin.from("profiles").select("trial_used_at").eq("telegram_id", telegramId).maybeSingle<{ trial_used_at: string | null }>();
      return Boolean(data?.trial_used_at);
    },
    async setPayout(telegramId, mode) {
      const { data } = await admin.rpc("bot_set_payout", { p_telegram: telegramId, p_mode: mode });
      return data === true;
    },
    async becomePartner(telegramId) {
      const { data } = await admin.rpc("bot_become_partner", { p_telegram: telegramId });
      return data === true;
    },
    async stats(telegramId) {
      const { data, error } = await admin.rpc("bot_user_stats", { p_telegram: telegramId });
      if (error) throw new Error(`bot_user_stats: ${error.message}`);
      return data as BotStats;
    },
    async isStaff(telegramId) {
      // 12.12: A+ bot yopilgandan keyin ham xodimlar uchun eskicha (to'lov tasdiqlash, operator javobi)
      const { data } = await admin.from("profiles").select("role").eq("telegram_id", telegramId).maybeSingle<{ role: string }>();
      return ["admin", "reviewer", "teacher"].includes(data?.role ?? "");
    },
    async isBlocked(telegramId) {
      const hit = blockedCache.get(telegramId);
      if (hit && Date.now() - hit.at < 60_000) return hit.blocked;
      const { data } = await admin.from("profiles").select("blocked_at").eq("telegram_id", telegramId).maybeSingle<{ blocked_at: string | null }>();
      const blocked = Boolean(data?.blocked_at);
      blockedCache.set(telegramId, { blocked, at: Date.now() });
      return blocked;
    },
    async billingCallback(telegramId, data) {
      const { billingCallback } = await import("@/lib/billing");
      return billingCallback(telegramId, data);
    },
    async welcomeText() {
      const { botTexts } = await import("@/lib/bot-texts-server");
      const { renderBotText } = await import("@/lib/bot-texts");
      const t = (await botTexts()).welcome;
      return t ? renderBotText(t, { ism: "{ism}" }) : null;
    },
    async channelGift(telegramId) {
      const { data: p } = await admin.from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle<{ id: string }>();
      if (!p) {
        // A+ ni ochmagan: a'zo bo'lsa PDF darhol (nouser), Premium ilova ochilganda
        const r = await botApi()?.call<{ status: string; is_member?: boolean }>("getChatMember", { chat_id: CHANNEL, user_id: telegramId }).catch(() => null);
        if (!r) return "error";
        return ["creator", "administrator", "member"].includes(r.status) || (r.status === "restricted" && r.is_member) ? "nouser" : "notmember";
      }
      const { channelStatus } = await import("@/lib/channel-gate"); // channel-gate → bot/server sikli: dinamik import
      const r = await channelStatus(p.id, telegramId, true);
      return !r ? "error" : !r.member ? "notmember" : r.bonus ? "bonus" : "member";
    },
    async redeemPromo(telegramId, code) {
      const { data: p } = await admin.from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle<{ id: string }>();
      if (!p) return null;
      const { data } = await admin.rpc("redeem_promo", { p_user: p.id, p_code: code });
      const r = data as { ok: boolean; reason?: string; kind?: string; days?: number; pct?: number } | null;
      if (!r?.ok) return ({ not_found: "Bunday promo-kod yo‘q.", expired: "Promo-kod muddati tugagan.", used_up: "Promo-kod limiti tugagan.", already: "Siz bu kodni allaqachon ishlatgansiz." } as Record<string, string>)[r?.reason ?? ""] ?? "Kodni faollashtirib bo‘lmadi.";
      return r.kind === "discount" ? `🎟 <b>−${r.pct}% chegirma</b> faollashdi! 7 kun ichida bir marta ishlatiladi — narxlar avtomatik kamayadi.` : `🎉 Hisobingizga <b>+${r.days} kun Premium</b> qo‘shildi!`;
    },
    async groupPollAnswer(pollId, user, option) {
      if (option === null) {
        await admin.from("group_quiz_answers").delete().eq("poll_id", pollId).eq("tg_user_id", user.id);
        return;
      }
      const { data: p } = await admin.from("group_quiz_polls").select("correct, group_quizzes(chat_id)").eq("poll_id", pollId).maybeSingle<{ correct: number; group_quizzes: { chat_id: number } | null }>();
      if (!p) return;
      if (p.group_quizzes?.chat_id) await seeTgMember(p.group_quizzes.chat_id, user, "member", "quiz");
      const name = [user.first_name, user.last_name].filter(Boolean).join(" ").slice(0, 120);
      await admin.from("group_quiz_answers").upsert({ poll_id: pollId, tg_user_id: user.id, name, username: user.username ?? null, option, is_correct: option === p.correct });
    },
    async groupSeen(chatId, user, status, source) {
      await seeTgMember(chatId, user, status, source);
    },
    async groupReply(chatId, user, replyTo, text, messageId) {
      // care → bot/server sikli: dinamik import
      return (await import("@/lib/care")).collectQuestion(chatId, replyTo, user, text, messageId);
    },
    async greetMember(chatId, user) {
      await greetNewMember(chatId, user);
    },
    async deleteLater(chatId, messageIds, afterMs) {
      const delete_at = new Date(Date.now() + afterMs).toISOString();
      await admin.from("bot_deletions").upsert(messageIds.map((message_id) => ({ chat_id: chatId, message_id, delete_at })));
    },
    community: {
      chatId: hamjamiyat.HAMJAMIYAT_CHAT_ID,
      botUsername: env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot",
      joinRequest: hamjamiyat.communityJoinRequest,
      joined: hamjamiyat.communityJoined,
      greet: hamjamiyat.greetCommunity,
      isNewcomer: hamjamiyat.isNewcomer,
      isForBot: (m) => hamjamiyat.isForAplus(m, env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot"),
      answer: (m) => hamjamiyat.answerMention(m, env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot"),
      approvePending: hamjamiyat.approvePending,
    },
    // channel-join → channel-gate → bot/server sikli: dinamik import
    channel: {
      chatId: Number(CHANNEL),
      joinRequest: async (user, userChatId, invite) => (await import("@/lib/channel-join")).channelJoinRequest(user, userChatId, invite),
      joined: async (user, invite) => (await import("@/lib/channel-join")).channelJoined(user, invite),
    },
    async groupQuizRunning(chatId) {
      const hit = quizCache.get(chatId);
      if (hit && Date.now() - hit.at < 15_000) return hit.on;
      const { count } = await admin.from("group_quizzes").select("id", { count: "exact", head: true }).eq("chat_id", chatId).eq("status", "running");
      const on = (count ?? 0) > 0;
      quizCache.set(chatId, { on, at: Date.now() });
      return on;
    },
    async homeworkAnswer(user, text) {
      const { data: st } = await admin.from("bot_hw_state").select("homework_id, group_homeworks(due_at)").eq("tg_user_id", user.id).maybeSingle<{ homework_id: number; group_homeworks: { due_at: string } | null }>();
      if (!st) return null;
      const late = !!st.group_homeworks && new Date(st.group_homeworks.due_at) < new Date();
      if (text) {
        const name = [user.first_name, user.last_name].filter(Boolean).join(" ").slice(0, 120);
        await admin.from("homework_answers").insert({ homework_id: st.homework_id, tg_user_id: user.id, name, username: user.username ?? null, body: text.slice(0, 4096), late });
      }
      const { count } = await admin.from("homework_answers").select("id", { count: "exact", head: true }).eq("homework_id", st.homework_id).eq("tg_user_id", user.id);
      return { count: count ?? 0, late };
    },
    async homeworkDone(telegramId) {
      const { data: st } = await admin.from("bot_hw_state").delete().eq("tg_user_id", telegramId).select("homework_id").maybeSingle<{ homework_id: number }>();
      if (!st) return null;
      const { count } = await admin.from("homework_answers").select("id", { count: "exact", head: true }).eq("homework_id", st.homework_id).eq("tg_user_id", telegramId);
      return count ?? 0;
    },
    async trackChat(chatId, title, type, status) {
      await admin.from("bot_chats").upsert({ chat_id: chatId, title, type, status, updated_at: new Date().toISOString() });
    },
    async setBotEnabled(telegramId, enabled) {
      // false faqat my_chat_member «kicked» dan keladi — Telegram aytgan aniq blok vaqti
      const patch = enabled ? { bot_enabled: true } : { bot_enabled: false, bot_blocked_at: new Date().toISOString(), bot_blocked_src: "tg_block" };
      const { data } = await admin.from("profiles").update(patch).eq("telegram_id", telegramId).select("id");
      return (data?.length ?? 0) > 0;
    },
    async loginRequest(tokenHash) {
      const { data } = await admin
        .from("bot_logins")
        .select("id")
        .eq("token_hash", tokenHash)
        .is("confirmed_at", null)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle<{ id: string }>();
      return data ?? null;
    },
    async confirmLogin(id, tg) {
      const { data } = await admin
        .from("bot_logins")
        .update({ tg, confirmed_at: new Date().toISOString() })
        .eq("id", id)
        .is("confirmed_at", null)
        .gt("expires_at", new Date().toISOString())
        .select("id");
      return (data?.length ?? 0) > 0;
    },
    async contestCard(telegramId) {
      const { data: p } = await admin.from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle<{ id: string }>();
      return p ? latestCard(p.id) : null;
    },
    async premiumInfo(telegramId): Promise<PremiumInfo> {
      const { data: p } = await admin.from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle<{ id: string }>();
      if (!p) return { linked: false };
      await admin.rpc("end_expired_sales");
      const [{ data: plans }, { data: settings }, { data: subs }, { count: pending }] = await Promise.all([
        admin.from("plans").select("code, title, months, price_uzs, sort, list_price_uzs, sale_until").eq("is_active", true).order("sort").returns<Plan[]>(),
        admin.from("app_settings").select("value").eq("key", "manual_payment").maybeSingle<{ value: ManualPaymentSettings }>(),
        admin.from("subscriptions").select("ends_at").eq("user_id", p.id).gt("ends_at", new Date().toISOString()).order("ends_at", { ascending: false }).limit(1),
        admin.from("payments").select("id", { count: "exact", head: true }).eq("user_id", p.id).eq("status", "pending"),
      ]);
      const visible: Plan[] = [];
      for (const pl of plans ?? []) {
        const { data: ok } = await admin.rpc("plan_available", { p_plan: pl.code, p_user: p.id });
        if (ok) visible.push(pl);
      }
      const { data: gm } = await admin.from("group_members").select("groups!inner(name, grants_premium)").eq("user_id", p.id).eq("groups.grants_premium", true).limit(1)
        .returns<{ groups: { name: string } }[]>();
      const viaGroup = gm?.[0]?.groups?.name ?? null;
      const until = subs?.[0]?.ends_at
        ? uzDate(new Date(subs[0].ends_at), { month: "long", year: "numeric" })
        : null;
      return {
        linked: true,
        plans: viaGroup ? [] : await (async () => {
          // Faol shaxsiy chegirma (promo, sinov oxiri, limit taklifi) — botdagi narx to'lov summasi bilan bir xil bo'lsin
          const { activeDiscount, applyDiscount } = await import("@/lib/discount");
          const d = await activeDiscount(p.id);
          return visible.map(({ code, title, price_uzs, list_price_uzs, sale_until }) => {
            const price = applyDiscount(price_uzs, d, "premium");
            return { code, title, price_uzs: price, list_price_uzs: price < price_uzs ? price_uzs : list_price_uzs, sale_until: price < price_uzs ? null : sale_until };
          });
        })(),
        card: settings?.value?.card?.trim() || null,
        holder: settings?.value?.holder?.trim() || null,
        until,
        pending: (pending ?? 0) > 0,
        viaGroup,
        // Payme — asosiy usul: yoqilgan bo'lsa botda birinchi tugma Mini App'dagi Payme to'loviga
        payme: await (await import("@/lib/payme")).paymeActive().catch(() => false),
        narx: await (await import("@/lib/cached")).doyseNarx(),
      };
    },
    async setPayPlan(telegramId, code) {
      const { data } = await admin.from("profiles").update({ bot_pay_plan: code, bot_pay_at: new Date().toISOString() }).eq("telegram_id", telegramId).select("id");
      // To'lov boshlandi — 1 soat / 24 soatlik eslatmalar shundan hisoblanadi (src/lib/payment-nudges.ts)
      if (data?.[0]) await (await import("@/lib/payment-nudges")).markCheckout(data[0].id as string, "premium", code, "bot");
      return (data?.length ?? 0) > 0;
    },
    async receiveReceipt(telegramId, incoming) {
      const { data: p } = await admin.from("profiles").select("id, full_name, bot_pay_plan, bot_pay_at, bot_pay_file, bot_pay_file_at").eq("telegram_id", telegramId)
        .maybeSingle<{ id: string; full_name: string; bot_pay_plan: string | null; bot_pay_at: string | null; bot_pay_file: string | null; bot_pay_file_at: string | null }>();
      if (!p) return { ok: false, message: "Hisobingiz topilmadi. Avval platformaga kiring (/start), keyin chekni qayta yuboring." };
      const fresh = (t: string | null) => Boolean(t) && Date.now() - Date.parse(t!) < 48 * 3600_000;
      // fileId = null — tarif tanlangach, oldin saqlangan chekni yuborish
      const fileId = incoming ?? (fresh(p.bot_pay_file_at) ? p.bot_pay_file : null);
      if (!fileId) return { ok: false, message: "", noFile: true };
      if (!p.bot_pay_plan || !fresh(p.bot_pay_at)) {
        await admin.from("profiles").update({ bot_pay_file: fileId, bot_pay_file_at: new Date().toISOString() }).eq("id", p.id);
        return { ok: false, needPlan: true, message: "Chek saqlandi. Endi /premium orqali qaysi tarif uchun to‘laganingizni tanlang." };
      }
      const { data: plan } = await admin.from("plans").select("code, title, months, price_uzs, sort").eq("code", p.bot_pay_plan).maybeSingle<Plan>();
      if (!plan) return { ok: false, message: "Tarif topilmadi. /premium dan qayta tanlang." };
      let file: File;
      try {
        const f = await api.call<{ file_path?: string; file_size?: number }>("getFile", { file_id: fileId });
        if (!f.file_path) throw new Error("file_path yo‘q");
        const cfg = botEnv()!;
        const res = await fetch(`https://api.telegram.org/file/bot${cfg.TELEGRAM_BOT_TOKEN}/${f.file_path}`);
        if (!res.ok) throw new Error(`download ${res.status}`);
        file = new File([await res.arrayBuffer()], f.file_path.split("/").pop() ?? "chek");
      } catch (e) {
        console.error("receipt download", (e as Error).message);
        return { ok: false, message: "Faylni yuklab bo‘lmadi. Rasmni qayta yuboring (5 MB gacha)." };
      }
      const r = await submitManualPayment(p.id, plan.code, file);
      if (!r.ok) return r;
      await admin.from("profiles").update({ bot_pay_plan: null, bot_pay_at: null, bot_pay_file: null, bot_pay_file_at: null }).eq("id", p.id);
      await notifyAdminsNewPayment(p.id, "bot orqali");
      return { ok: true, title: plan.title, amount: plan.price_uzs };
    },
    async decideReport(adminTelegramId, reportId, accept) {
      const { data: a } = await admin.from("profiles").select("id, role").eq("telegram_id", adminTelegramId).maybeSingle<{ id: string; role: string }>();
      if (!a || !["admin", "reviewer"].includes(a.role)) return "Bu amal faqat admin uchun.";
      return decideReport(a.id, reportId, accept);
    },
    async awardFlaggedPrize(adminTelegramId, contestId, userId) {
      const { data: a } = await admin.from("profiles").select("id, role").eq("telegram_id", adminTelegramId).maybeSingle<{ id: string; role: string }>();
      if (a?.role !== "admin") return "Bu amal faqat admin uchun.";
      const { data } = await admin.rpc("award_flagged_prize", { p_admin: a.id, p_contest: contestId, p_user: userId });
      const r = data as { ok: boolean; reason?: string } | null;
      if (!r?.ok) return r?.reason === "done" ? "Sovrin allaqachon berilgan." : "Sovrin berilmadi (g‘olib topilmadi).";
      await notifyUser(userId, `🏆 <b>Tabriklaymiz — siz g‘olibsiz!</b>\n\n🎁 Sovrin: <b>1 oylik Premium</b> hisobingizga qo‘shildi.`, { text: "💎 Premium", path: "/app/premium" }, [], "pay");
      return "✅ Sovrin berildi — 1 oylik Premium, g‘olibga xabar ketdi.";
    },
    async markFakePayment(adminTelegramId, paymentId) {
      const { data: a } = await admin.from("profiles").select("id, role").eq("telegram_id", adminTelegramId).maybeSingle<{ id: string; role: string }>();
      if (a?.role !== "admin") return "Bu amal faqat admin uchun.";
      const { data } = await admin.rpc("mark_fake_payment", { p_admin: a.id, p_payment: paymentId });
      const r = data as { ok: boolean; reason?: string; user_id?: string; fakes?: number } | null;
      if (!r?.ok) return r?.reason === "done" ? "Bu chek allaqachon soxta deb belgilangan." : "Belgilab bo‘lmadi (to‘lov topilmadi yoki tasdiqlangan).";
      await logAdmin(a.id, "payment_fake", paymentId, { via: "bot" });
      await notifyUser(r.user_id!, fakeReceiptText(r.fakes ?? 1), undefined, [], "pay");
      return `🚫 #${paymentId} soxta deb belgilandi (foydalanuvchida ${r.fakes} ta)${(r.fakes ?? 0) >= 2 ? " — chek orqali to‘lov bloklandi" : ""}.`;
    },
    async decidePayment(adminTelegramId, paymentId, approve) {
      const { data: a } = await admin.from("profiles").select("id, role, perms").eq("telegram_id", adminTelegramId).maybeSingle<{ id: string; role: string; perms: string[] }>();
      if (!a) return "Bu amal faqat admin uchun.";
      const { data: pay } = await admin.from("payments").select("user_id, months, status").eq("id", paymentId).maybeSingle<{ user_id: string; months: number; status: string }>();
      if (!pay) return "To‘lov topilmadi.";
      if (pay.status !== "pending") return `Bu to‘lov allaqachon ko‘rib chiqilgan (${pay.status}).`;
      const { data: res, error } = approve
        ? await admin.rpc("approve_payment", { p_admin: a.id, p_payment: paymentId })
        : await admin.rpc("reject_payment", { p_admin: a.id, p_payment: paymentId, p_reason: "Chek tasdiqlanmadi" });
      if (error) return `Xatolik: ${error.message}`;
      if ((res as { reason?: string } | null)?.reason === "forbidden") return "Bu to‘lovni tasdiqlashga ruxsatingiz yo‘q.";
      await logAdmin(a.id, approve ? "payment_approve" : "payment_reject", paymentId, { via: "bot" });
      if (approve) {
        const { afterGroupPaymentApproved } = await import("@/lib/group-request");
        if (await afterGroupPaymentApproved(paymentId)) {
          await flushReferralNotices();
          return `✅ #${paymentId} tasdiqlandi — o‘quvchi guruhga qo‘shildi, Premium yoqildi, xabar ketdi.`;
        }
      }
      await notifyUser(
        pay.user_id,
        approve
          ? `✅ To‘lovingiz tasdiqlandi — <b>Premium yoqildi</b>${await untilText(pay.user_id)}. Omad!\n\n🤝 Do‘stlaringizni taklif qiling — har biri uchun bonus Premium: /dost`
          : "To‘lov cheki tasdiqlanmadi. Savol bo‘lsa — @Sulton_Jurayev",
        { text: "💎 Premium", path: "/app/premium" }, [], "pay",
      );
      if (approve) await flushReferralNotices();
      return approve ? `✅ #${paymentId} tasdiqlandi — Premium yoqildi, foydalanuvchiga xabar ketdi.` : `❌ #${paymentId} rad etildi.`;
    },
    support: {
      ask: async (user, text) => askSupport(api, await userFromTelegram(user), text),
      toOperator: async (user, text) => messageOperator(api, await userFromTelegram(user), text),
      operatorReply: async (chatId, fromId, replyTo, text) => {
        // Guruhlarda faqat admin chatidagi reply'lar tekshiriladi (kurs guruhlaridagi oddiy reply'lar uchun bazaga so'rov yo'q)
        if (chatId < 0 && chatId !== adminChatId()) return null;
        return operatorReply(api, chatId, fromId, replyTo, text);
      },
      lead: (fromId, leadId, action) => leadCallback(api, fromId, leadId, action),
      mode: getSupportMode,
      setMode: setSupportMode,
    },
    giper: async (u, t) => (await import("@/lib/giper-server")).giperAnswer(u, t),
    book: {
      order: async (u, b, v) => (await import("@/lib/book-server")).createBookOrder(u, b, v),
      shipInfo: async (u, text) => (await import("@/lib/book-server")).bookShipInfo(u, text),
      receipt: async (u, fileId) => (await import("@/lib/book-server")).bookReceipt(u, fileId),
      confirm: async (op, code) => (await import("@/lib/book-server")).confirmBookCard(op, code),
    },
  };
}

/** Yangi chek haqida adminlarga: Tasdiqlash/Rad etish tugmalari va chekni ko‘rish. Hech qachon xato tashlamaydi. */
export async function notifyAdminsNewPayment(userId: string, via: string) {
  try {
    const api = botApi();
    if (!api) return;
    const admin = createSupabaseAdmin();
    const [{ data: pay }, { data: who }, { data: admins }] = await Promise.all([
      admin.from("payments").select("id, months, amount_uzs, plans(title)").eq("user_id", userId).eq("status", "pending").order("created_at", { ascending: false }).limit(1)
        .maybeSingle<{ id: number; months: number; amount_uzs: number; plans: { title: string } | null }>(),
      admin.from("profiles").select("full_name, telegram_username").eq("id", userId).maybeSingle<{ full_name: string; telegram_username: string | null }>(),
      admin.from("profiles").select("telegram_id").eq("role", "admin").not("telegram_id", "is", null).returns<{ telegram_id: number }[]>(),
    ]);
    if (!pay) return;
    const name = `${who?.full_name ?? "Foydalanuvchi"}${who?.telegram_username ? ` (@${who.telegram_username})` : ""}`;
    for (const a of admins ?? []) {
      await api.sendMessage(Number(a.telegram_id), `🧾 <b>Yangi chek</b> (${esc(via)})\n\n${esc(name)} · ${esc(pay.plans?.title ?? `${pay.months} oy`)} · <b>${formatUzs(pay.amount_uzs)}</b>\nTo‘lov #${pay.id}\n\nKartaga tushganini tekshiring:`, {
        reply_markup: {
          inline_keyboard: [
            [{ text: "✅ Tasdiqlash", callback_data: `pa:${pay.id}` }, { text: "❌ Rad etish", callback_data: `pr:${pay.id}` }],
            [{ text: "🚫 Soxta chek", callback_data: `pf:${pay.id}` }],
            ...openApp(env().NEXT_PUBLIC_SITE_URL, "🧾 Chekni ko‘rish", "/admin/tolovlar"),
          ],
        },
      });
    }
  } catch (e) {
    console.error("notifyAdmins", (e as Error).message);
  }
}

/** Foydalanuvchiga bot orqali xabar (bot yoqilmagan bo‘lsa jim o‘tadi). Hech qachon xato tashlamaydi. */
export async function notifyUser(userId: string, html: string, button?: { text: string; path: string }, extra: InlineButton[][] = [], kind: MsgKind = "info"): Promise<void> {
  try {
    const api = botApi();
    if (!api) return;
    const { data: p } = await createSupabaseAdmin()
      .from("profiles")
      .select("telegram_id, bot_enabled")
      .eq("id", userId)
      .maybeSingle<{ telegram_id: number | null; bot_enabled: boolean }>();
    if (!p?.telegram_id || !p.bot_enabled) return;
    if (!(await capTake(Number(p.telegram_id), kind))) return;
    await api.sendMessage(
      Number(p.telegram_id),
      html,
      button || extra.length
        ? { reply_markup: { inline_keyboard: [...(button ? openApp(env().NEXT_PUBLIC_SITE_URL, button.text, button.path) : []), ...extra] } }
        : undefined,
    );
  } catch (e) {
    console.error("notifyUser", (e as Error).message);
  }
}

/** "Natijamni ulashish" tugmasi: foydalanuvchining referal havolasi bilan (xato bo‘lsa — tugmasiz) */
export async function shareResultButton(userId: string, text: string): Promise<InlineButton[][]> {
  try {
    const { data } = await createSupabaseAdmin().rpc("ensure_ref_code", { p_user: userId });
    if (typeof data !== "string" || !data) return [];
    void text;
    // Inline kartochka (havola tugma ichida) — ochiq uzun havola ishonch uyg‘otmaydi
    return [[{ text: "📤 Do‘stlarga yuborish", switch_inline_query: "" }]];
  } catch {
    return [];
  }
}

export function mockResultMessage(r: { grade: string | null; scaled: number; raw: number; correct: number; total: number }) {
  return [
    `⏱ <b>Sinov imtihoni yakunlandi</b>`,
    ``,
    `Daraja: <b>${esc(r.grade ?? "—")}</b> · ${r.scaled} / 75`,
    `Birlamchi ball: ${r.raw} / 100 · ${r.correct}/${r.total} to‘g‘ri`,
    r.grade ? `` : `Sertifikat darajasi (C) uchun 46 ball kerak — xatolar ustida ishlang 💪`,
  ]
    .filter((l, i, a) => !(l === "" && i === a.length - 1))
    .join("\n");
}

/** Referal mukofotlari haqida bot xabarlari (to‘lov tasdiqlanganda, sinov tugaganda, cron’da). Hech qachon xato tashlamaydi. */
export async function flushReferralNotices(): Promise<number> {
  try {
    const api = botApi();
    if (!api) return 0;
    const admin = createSupabaseAdmin();
    const { data, error } = await admin.rpc("referral_notices");
    if (error) throw new Error(error.message);
    type Row = ReferralNotice & { id: number; referrer_tg: number | null; referrer_bot: boolean; referee_tg: number | null; referee_bot: boolean };
    let sent = 0;
    for (const n of (data ?? []) as Row[]) {
      // Avval belgilaymiz — parallel chaqiruv ikki marta yubormasin
      const { data: claimed } = await admin.from("referral_rewards").update({ notified_at: new Date().toISOString() }).eq("id", n.id).is("notified_at", null).select("id");
      if (!claimed?.length) continue;
      const t = referralNoticeTexts(n);
      for (const [tg, on, html] of [[n.referrer_tg, n.referrer_bot, t.referrer], [n.referee_tg, n.referee_bot, t.referee]] as const) {
        if (!tg || !on || !html) continue;
        try {
          await api.sendMessage(Number(tg), html);
          sent++;
        } catch {
          // bloklagan — muhim emas
        }
      }
    }
    return sent;
  } catch (e) {
    console.error("flushReferralNotices", (e as Error).message);
    return 0;
  }
}

/** " — 24-dekabr 2026 gacha": foydalanuvchining Premium tugash sanasi (topilmasa bo‘sh) */
export async function untilText(userId: string): Promise<string> {
  const { data } = await createSupabaseAdmin().from("subscriptions").select("ends_at").eq("user_id", userId).order("ends_at", { ascending: false }).limit(1)
    .maybeSingle<{ ends_at: string }>();
  if (!data || Date.parse(data.ends_at) < Date.now()) return "";
  return ` — ${uzDate(new Date(data.ends_at), { month: "long", year: "numeric" })} gacha`;
}

/** Savoldagi xato haqida yangi xabar — adminlarga savol, javob va tugmalar bilan. Hech qachon xato tashlamaydi. */
export async function notifyAdminsReport(reportId: number) {
  try {
    const api = botApi();
    if (!api) return;
    const admin = createSupabaseAdmin();
    const { data: r } = await admin.from("reports").select("id, question_id, user_id, message").eq("id", reportId)
      .maybeSingle<{ id: number; question_id: number; user_id: string; message: string }>();
    if (!r) return;
    const [{ data: q }, { data: who }, { data: admins }] = await Promise.all([
      admin.from("questions").select("type, stem, payload, answer").eq("id", r.question_id).maybeSingle<{ type: QuestionType; stem: string; payload: Payload; answer: Answer }>(),
      admin.from("profiles").select("full_name").eq("id", r.user_id).maybeSingle<{ full_name: string }>(),
      admin.from("profiles").select("telegram_id").eq("role", "admin").not("telegram_id", "is", null).returns<{ telegram_id: number }[]>(),
    ]);
    if (!q) return;
    const html = [
      `⚑ <b>Savolda xato — xabar #${r.id}</b>`,
      `${esc(who?.full_name ?? "Foydalanuvchi")}: <i>${esc(r.message.slice(0, 600))}</i>`,
      "",
      `<b>#${r.question_id}.</b> ${esc(q.stem.slice(0, 700))}`,
      `✅ Javob: ${esc(describeAnswer(q.type, q.payload, q.answer).slice(0, 300))}`,
      "",
      "Tasdiqlasangiz — savol muomaladan olinadi, xabar egasiga +3 kun Premium (savol bo‘yicha birinchisiga).",
    ].join("\n");
    for (const a of admins ?? []) {
      await api.sendMessage(Number(a.telegram_id), html, {
        reply_markup: {
          inline_keyboard: [
            [{ text: "✅ Xato bor", callback_data: `ra:${r.id}` }, { text: "❌ Savol to‘g‘ri", callback_data: `rr:${r.id}` }],
            ...openApp(env().NEXT_PUBLIC_SITE_URL, "✏️ Savolni tahrirlash", `/app/kontent/savollar/${r.question_id}`),
          ],
        },
      });
    }
  } catch (e) {
    console.error("notifyAdminsReport", (e as Error).message);
  }
}

/** Xabar bo‘yicha qaror (bot tugmasi yoki kontent paneli) va xabar egasiga javob */
export async function decideReport(adminId: string, reportId: number, accept: boolean): Promise<string> {
  const { data, error } = await createSupabaseAdmin().rpc("decide_report", { p_report: reportId, p_admin: adminId, p_accept: accept });
  if (error) return `Xatolik: ${error.message}`;
  const r = data as { ok: boolean; reason?: string; status?: string; user_id?: string; rewarded?: boolean };
  if (r.ok) await logAdmin(adminId, accept ? "report_accept" : "report_reject", reportId);
  if (!r.ok) return r.reason === "done" ? `Bu xabar allaqachon ko‘rib chiqilgan (${r.status}).` : r.reason === "forbidden" ? "Faqat admin/ekspert uchun." : "Xabar topilmadi.";
  if (r.user_id) {
    await notifyUser(
      r.user_id,
      !accept
        ? "🔎 Savol bo‘yicha xabaringiz tekshirildi — ekspert savolni to‘g‘ri deb topdi. E’tiboringiz uchun rahmat!"
        : r.rewarded
          ? "✅ <b>Xabaringiz tasdiqlandi!</b> Savol tuzatishga yuborildi.\n\n🎁 Rahmat sifatida hisobingizga <b>+3 kun Premium</b> qo‘shildi."
          : "✅ Xabaringiz tasdiqlandi — savol tuzatishga yuborildi. Bu xatoni sizdan oldin boshqa foydalanuvchi ham xabar qilgan edi. Rahmat!", undefined, [], "admin",
    );
  }
  return accept ? `✅ Tasdiqlandi${r.rewarded ? " (+3 kun berildi)" : ""}, savol yashirildi.` : "❌ Rad etildi.";
}
