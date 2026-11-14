import "server-only";
import { esc, type BotApi } from "@/lib/bot/api";
import { appUrl } from "@/lib/bot/handler";
import { notifyUser } from "@/lib/bot/server";
import { CHANNEL, withFooter } from "@/lib/channel";
import { cardCaption, interimText, type CardInfo } from "@/lib/contest-card";
import { gradeResponse, type Answer, type Payload, type QuestionType, type Response } from "@/lib/questions";
import { createSupabaseAdmin } from "@/lib/supabase/server";

type Q = { id: number; type: QuestionType; payload: Payload; answer: Answer };

/**
 * Urinish javoblarini baholaydi — faqat musobaqa tugagach (SQL ham tekshiradi). Qayta chaqirish xavfsiz.
 * Muddatidan oldin tugatish uchun — close_contest_attempt (baholamaydi, natija sizib chiqmasin).
 */
export async function gradeContestAttempt(attemptId: string): Promise<boolean> {
  const admin = createSupabaseAdmin();
  const { data: a } = await admin.from("attempts").select("id, question_ids, mode").eq("id", attemptId).eq("mode", "contest")
    .maybeSingle<{ id: string; question_ids: number[] }>();
  if (!a) return false;
  const [{ data: questions }, { data: answers }] = await Promise.all([
    admin.from("questions").select("id, type, payload, answer").in("id", a.question_ids.map(Number)).returns<Q[]>(),
    admin.from("attempt_answers").select("question_id, response").eq("attempt_id", attemptId).returns<{ question_id: number; response: Response }[]>(),
  ]);
  const byId = new Map((questions ?? []).map((q) => [Number(q.id), q]));
  const results = (answers ?? []).map((ans) => {
    const q = byId.get(Number(ans.question_id));
    return { q: Number(ans.question_id), correct: Boolean(q && gradeResponse(q.type, q.payload, q.answer, ans.response).correct) };
  });
  const { data, error } = await admin.rpc("finish_contest_attempt", { p_attempt: attemptId, p_results: results });
  return !error && Boolean((data as { ok: boolean } | null)?.ok);
}

/**
 * Musobaqa tugagan bo‘lsa: yakunlanmagan urinishlarni baholaydi, o‘rinlarni hisoblaydi, top-3 ga nishon beradi.
 * Natijalar sahifasi ochilganda chaqiriladi — idempotent.
 */
export async function finalizeIfEnded(contestId: number): Promise<void> {
  const admin = createSupabaseAdmin();
  const { data: c } = await admin.from("contests").select("id, title, ends_at, finalized").eq("id", contestId)
    .maybeSingle<{ id: number; title: string; ends_at: string; finalized: boolean }>();
  if (!c || c.finalized || Date.parse(c.ends_at) > Date.now()) return;

  const { data: ungraded } = await admin.from("contest_entries").select("attempt_id").eq("contest_id", contestId)
    .is("correct", null).returns<{ attempt_id: string }[]>();
  for (const e of ungraded ?? []) await gradeContestAttempt(e.attempt_id);

  const { data } = await admin.rpc("finalize_contest", { p_contest: contestId });
  if (!(data as { ok: boolean; already?: boolean } | null)?.ok || (data as { already?: boolean }).already) return;

  const { data: top } = await admin.from("contest_entries").select("user_id, rank, correct").eq("contest_id", contestId).lte("rank", 3)
    .returns<{ user_id: string; rank: number; correct: number }[]>();
  for (const t of top ?? []) {
    await awardBadges(t.user_id);
    await notifyUser(t.user_id, `🏆 <b>${esc(c.title)}</b>\n\nSiz <b>${t.rank}-o‘rin</b>ni egalladingiz (${t.correct} ta to‘g‘ri javob)!`, {
      text: "Natijalar",
      path: `/app/musobaqa/${contestId}`,
    });
  }
}

/** Yangi nishonlarni beradi va botga xabar yuboradi. Hech qachon xato tashlamaydi. */
export async function awardBadges(userId: string): Promise<void> {
  try {
    const admin = createSupabaseAdmin();
    const { data } = await admin.rpc("award_badges", { p_user: userId });
    const codes = (data ?? []) as string[];
    if (!codes.length) return;
    const { data: badges } = await admin.from("badges").select("code, title, icon").in("code", codes).returns<{ code: string; title: string; icon: string }[]>();
    const lines = (badges ?? []).map((b) => `${b.icon} <b>${esc(b.title)}</b>`).join("\n");
    await notifyUser(userId, `Yangi nishon${codes.length > 1 ? "lar" : ""}! 🎉\n\n${lines}`, { text: "Nishonlarim", path: "/app/profil" });
  } catch (e) {
    console.error("awardBadges", (e as Error).message);
  }
}

const SHARE_INLINE = "natija";

/** Yakunlangan musobaqa: har bir ishtirokchiga botdan natija kartochkasi (rasm) va ulashish tugmasi. Bir marta. */
export async function sendContestCards(api: BotApi, siteUrl: string): Promise<number> {
  const admin = createSupabaseAdmin();
  const { data: contests } = await admin.from("contests").select("id, title").eq("finalized", true).is("cards_sent_at", null)
    .gt("ends_at", new Date(Date.now() - 2 * 864e5).toISOString()).returns<{ id: number; title: string }[]>();
  let sent = 0;
  for (const c of contests ?? []) {
    const { data: claimed } = await admin.from("contests").update({ cards_sent_at: new Date().toISOString() }).eq("id", c.id).is("cards_sent_at", null).select("id");
    if (!claimed?.length) continue;
    const { data: entries } = await admin.from("contest_entries").select("user_id, attempt_id, rank, correct").eq("contest_id", c.id).not("rank", "is", null)
      .returns<{ user_id: string; attempt_id: string; rank: number; correct: number | null }[]>();
    const list = entries ?? [];
    if (!list.length) continue;
    const [{ data: profs }, { data: atts }] = await Promise.all([
      admin.from("profiles").select("id, telegram_id, bot_enabled").in("id", list.map((e) => e.user_id)).returns<{ id: string; telegram_id: number | null; bot_enabled: boolean }[]>(),
      admin.from("attempts").select("id, question_ids").in("id", list.map((e) => e.attempt_id)).returns<{ id: string; question_ids: number[] }[]>(),
    ]);
    for (const e of list) {
      const p = profs?.find((x) => x.id === e.user_id);
      if (!p?.telegram_id || !p.bot_enabled) continue;
      const info: CardInfo = { attempt_id: e.attempt_id, title: c.title, rank: e.rank, correct: e.correct ?? 0, total: atts?.find((a) => a.id === e.attempt_id)?.question_ids.length ?? 45, participants: list.length };
      try {
        await api.call("sendPhoto", {
          chat_id: Number(p.telegram_id),
          photo: `${siteUrl}/karta/${e.attempt_id}.png`,
          caption: cardCaption(info),
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [
            [{ text: "📤 Do‘stlarga yuborish", switch_inline_query: SHARE_INLINE }],
            [{ text: "📊 Natijalar jadvali", web_app: { url: appUrl(siteUrl, `/app/musobaqa/${c.id}`) } }],
          ] },
        });
        sent++;
      } catch (err) {
        console.error("sendContestCards", e.attempt_id, (err as Error).message);
      }
    }
  }
  return sent;
}

/** Foydalanuvchining eng so‘nggi yakunlangan musobaqa kartochkasi (inline ulashish uchun) */
export async function latestCard(userId: string): Promise<CardInfo | null> {
  return contestCardFor(userId);
}

/** Musobaqa kartochkasi: aniq musobaqa (Mini App «Natijani ulashish») yoki eng so‘nggisi; o‘rin hali yo‘q bo‘lsa — null */
export async function contestCardFor(userId: string, contestId?: number): Promise<CardInfo | null> {
  const admin = createSupabaseAdmin();
  let q = admin.from("contest_entries").select("contest_id, attempt_id, rank, correct").eq("user_id", userId).not("rank", "is", null);
  if (contestId != null) q = q.eq("contest_id", contestId);
  const { data: rows } = await q.order("contest_id", { ascending: false }).limit(1)
    .returns<{ contest_id: number; attempt_id: string; rank: number; correct: number | null }[]>();
  const e = rows?.[0];
  if (!e) return null;
  const [{ data: c }, { data: a }, { count }] = await Promise.all([
    admin.from("contests").select("title").eq("id", e.contest_id).maybeSingle<{ title: string }>(),
    admin.from("attempts").select("question_ids").eq("id", e.attempt_id).maybeSingle<{ question_ids: number[] }>(),
    admin.from("contest_entries").select("*", { count: "exact", head: true }).eq("contest_id", e.contest_id).not("rank", "is", null),
  ]);
  return { attempt_id: e.attempt_id, title: c?.title ?? "Musobaqa", rank: e.rank, correct: e.correct ?? 0, total: a?.question_ids.length ?? 45, participants: count ?? 0 };
}

/** Davom etayotgan musobaqa: boshlanganiga 20+ daqiqa, tugashiga 15+ daqiqa — kanalga oraliq natija (bir marta) */
export async function postInterim(api: BotApi): Promise<number> {
  const admin = createSupabaseAdmin();
  const now = Date.now();
  const { data: contests } = await admin.from("contests").select("id, title, ends_at, kind").is("interim_posted_at", null)
    .lte("starts_at", new Date(now - 20 * 60_000).toISOString()).gte("ends_at", new Date(now + 15 * 60_000).toISOString())
    .returns<{ id: number; title: string; ends_at: string; kind: string | null }[]>();
  let posted = 0;
  for (const c of contests ?? []) {
    const { data: entries } = await admin.from("contest_entries").select("attempt_id").eq("contest_id", c.id).returns<{ attempt_id: string | null }[]>();
    const ids = (entries ?? []).map((e) => e.attempt_id).filter((x): x is string => Boolean(x));
    if (ids.length < 3) continue; // juda kam — keyingi safar
    const { data: claimed } = await admin.from("contests").update({ interim_posted_at: new Date().toISOString() }).eq("id", c.id).is("interim_posted_at", null).select("id");
    if (!claimed?.length) continue;
    const [{ data: atts }, { data: answers }] = await Promise.all([
      admin.from("attempts").select("id, question_ids").in("id", ids).returns<{ id: string; question_ids: number[] }[]>(),
      admin.from("attempt_answers").select("attempt_id, question_id, response").in("attempt_id", ids).returns<{ attempt_id: string; question_id: number; response: Response }[]>(),
    ]);
    const qids = [...new Set((answers ?? []).map((a) => Number(a.question_id)))];
    const { data: qs } = qids.length ? await admin.from("questions").select("id, type, payload, answer").in("id", qids).returns<Q[]>() : { data: [] as Q[] };
    const byId = new Map((qs ?? []).map((q) => [Number(q.id), q]));
    const correct = new Map<string, number>();
    for (const a of answers ?? []) {
      const q = byId.get(Number(a.question_id));
      if (q && gradeResponse(q.type, q.payload, q.answer, a.response).correct) correct.set(a.attempt_id, (correct.get(a.attempt_id) ?? 0) + 1);
    }
    const best = Math.max(0, ...correct.values());
    const ends = new Date(c.ends_at).toLocaleTimeString("uz-UZ", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" });
    const share = `https://t.me/share/url?url=${encodeURIComponent("https://t.me/aplushuquq_bot?startapp=musobaqa")}&text=${encodeURIComponent(`🏁 Huquqdan «${c.title}» musobaqasi ketyapti — ${ends} gacha! Kim ko‘p topadi, bellashamizmi?`)}`;
    try {
      await api.call("sendMessage", {
        chat_id: CHANNEL,
        text: withFooter(interimText({ title: c.title, participants: ids.length, best, total: atts?.[0]?.question_ids.length ?? 45, ends, prize: c.kind === "weekly" }), 4096),
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        reply_markup: { inline_keyboard: [
          [{ text: "🏁 Musobaqani boshlash", url: "https://t.me/aplushuquq_bot?startapp=musobaqa" }],
          [{ text: "⚔️ Do‘stni bellashuvga chorlash", url: share }],
        ] },
      });
      posted++;
    } catch (err) {
      await admin.from("contests").update({ interim_posted_at: null }).eq("id", c.id);
      console.error("postInterim", (err as Error).message);
    }
  }
  return posted;
}
