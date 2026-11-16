import "server-only";
// SUPER guruh (groups.personal_care) — «ustoz shaxsiy e'tibori» (12-poll 10.10):
// yozma javoblarga AI izoh qoralamasi va yakshanba hisoboti → ustoz /ustoz/vazifa da tasdiqlaydi → o'quvchiga botda;
// shaxsiy reja (zaif mavzular); ovozli javob uchun savollar. Tick va webhook chaqiradi — hech qachon xato tashlamaydi.
import { reviewWritten } from "@/lib/ai";
import { aiClient, logUsage } from "@/lib/ai-server";
import { esc } from "@/lib/bot/api";
import { notifyUser } from "@/lib/bot/server";
import { weekStart } from "@/lib/dars";
import { env } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { weakFrom, weeklyDraft, writtenDraft, type WrittenItem } from "@/lib/care-text";

const db = () => createSupabaseAdmin();
const BOT = () => env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";
const UZM = ["", "yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const dm = (iso: string) => `${Number(iso.slice(8))}-${UZM[Number(iso.slice(5, 7))]}`;
export const BILIM_TITLE = "Bilim darajasi testi (30 savol)";
const responseText = (r: unknown) => (typeof r === "string" ? r : r && typeof r === "object" && "text" in r ? String((r as { text: unknown }).text ?? "") : "");

/** Gap chegarasida qisqartirish (so'z o'rtasida kesilmasin) */
const firstSentences = (t: string, max: number) => {
  let out = "";
  for (const p of t.replace(/\s+/g, " ").split(/(?<=[.!?»])\s+/)) { if ((out + " " + p).trim().length > max) break; out = (out + " " + p).trim(); }
  return out || `${t.slice(0, max - 1).trimEnd()}…`;
};
type Group = { id: number; name: string; teacher_id: string };
type AnswerRow = { is_correct: boolean | null; questions: { topics: { title: string } | null } | null };

/** Foydalanuvchining zaif mavzulari: so'nggi javoblar (since dan), bo'lmasa — diagnostika */
export async function userWeak(userId: string, since?: string): Promise<{ weak: string[]; strong: string | null }> {
  let q = db().from("attempt_answers").select("is_correct, questions!inner(topics(title)), attempts!inner(user_id)").eq("attempts.user_id", userId).not("is_correct", "is", null);
  if (since) q = q.gte("answered_at", since);
  const { data } = await q.order("answered_at", { ascending: false }).limit(400).returns<AnswerRow[]>();
  return weakFrom((data ?? []).map((a) => ({ topic: a.questions?.topics?.title ?? "", ok: !!a.is_correct })));
}

function planLines(weak: string[]): string[] {
  return weak.length
    ? ["🎯 <b>Shaxsiy rejangiz</b>", `Ko‘proq adashayotgan mavzularingiz: ${weak.map((t, i) => `${i + 1}) ${esc(t)}`).join(", ")}.`, "Har biridan Mashq bo‘limida kuniga 10 tadan savol yeching. Shu mavzularni yopsangiz, natijangiz tez o‘sadi."]
    : ["🎯 <b>Shaxsiy rejangiz</b>", "Zaif mavzularingizni aniqlash uchun hali natija kam. Diagnostikani yeching (7 daqiqa): rejangizni shunga qarab tuzaman."];
}

/** Bilim darajasi testi: guruhdagi topshiriq va aynan o'sha 30 savol (boshqa guruhdagi urinishdan nusxa) bilan urinish ochadi */
export async function ensureBilimAttempt(groupId: number, userId: string): Promise<number | null> {
  const admin = db();
  const { data: asg } = await admin.from("assignments").select("id").eq("group_id", groupId).eq("title", BILIM_TITLE).limit(1).maybeSingle<{ id: number }>();
  if (!asg) return null;
  const { data: mine } = await admin.from("attempts").select("id").eq("user_id", userId).eq("assignment_id", asg.id).limit(1).maybeSingle();
  if (mine) return asg.id;
  const { data: tpl } = await admin.from("attempts").select("question_ids, assignments!inner(title)").eq("assignments.title", BILIM_TITLE).limit(1).maybeSingle<{ question_ids: number[] }>();
  if (!tpl?.question_ids?.length) return null;
  const { error } = await admin.from("attempts").insert({ user_id: userId, mode: "assignment", assignment_id: asg.id, question_ids: tpl.question_ids });
  return error ? null : asg.id;
}

/** SUPER'ga yangi a'zo: botda shaxsiy reja + bilim darajasi testi + ochiq topshiriqlar (sendGuideToMember'dan) */
export async function welcomeCare(groupId: number, userId: string): Promise<void> {
  try {
    const admin = db();
    const [{ data: g }, { data: p }] = await Promise.all([
      admin.from("groups").select("name, personal_care").eq("id", groupId).maybeSingle<{ name: string; personal_care: boolean }>(),
      admin.from("profiles").select("full_name").eq("id", userId).maybeSingle<{ full_name: string }>(),
    ]);
    if (!g?.personal_care) return;
    const [{ weak }, bilimId] = await Promise.all([userWeak(userId), ensureBilimAttempt(groupId, userId)]);
    // Bilim testini allaqachon yechgan bo'lsa (masalan, boshqa guruhdan o'tgan) — qayta taklif qilinmaydi
    const { data: bilimDone } = bilimId ? await admin.from("attempts").select("id").eq("user_id", userId).eq("assignment_id", bilimId).not("finished_at", "is", null).limit(1).maybeSingle() : { data: null };
    const bilim = bilimDone ? null : bilimId;
    // Muddati o'tmagan (yoki qarz) kurs topshiriqlari — hali tugatmaganlari
    const { data: open } = await admin.from("assignments").select("id, title, due_at").eq("group_id", groupId).not("course_item_id", "is", null)
      .gte("due_at", new Date(Date.now() - 3 * 86400_000).toISOString()).order("due_at").limit(8).returns<{ id: number; title: string; due_at: string }[]>();
    const { data: fin } = open?.length ? await admin.from("attempts").select("assignment_id").eq("user_id", userId).in("assignment_id", open.map((a) => a.id)).not("finished_at", "is", null) : { data: [] };
    const doneIds = new Set((fin ?? []).map((f) => Number(f.assignment_id)));
    const todo = (open ?? []).filter((a) => !doneIds.has(a.id));
    const first = (p?.full_name ?? "").split(/\s+/)[0] || "Azizim";
    const text = [
      `👋 <b>${esc(first)}, SUPER guruhga xush kelibsiz!</b>`,
      "",
      "Bu guruhda sizni shaxsan kuzataman:",
      "• yozma javoblaringizni o‘zim tekshirib, izoh yozaman;",
      "• har yakshanba kechqurun shaxsiy hisobot yuboraman;",
      "• zaif mavzularingiz bo‘yicha reja tuzaman;",
      "• haftada bir marta savollaringizga ovozli xabarda javob beraman.",
      "",
      ...planLines(weak),
      ...(bilim ? ["", "<b>Birinchi qadam:</b> bilim darajasi testi (30 savol). Kurs oxirida xuddi shu savollar bilan o‘sishingizni o‘lchaymiz."] : []),
      ...(todo.length ? ["", "<b>Hozir ochiq topshiriqlar:</b>", ...todo.map((a) => `• ${esc(a.title)}`)] : []),
    ].join("\n");
    const rows = [
      ...(bilim ? [[{ text: "▶️ Bilim darajasi testi", url: `https://t.me/${BOT()}?startapp=t_${bilim}` }]] : []),
      ...(weak.length ? [] : [[{ text: "🎯 Diagnostika", url: `https://t.me/${BOT()}?startapp=diagnostika` }]]),
    ];
    await notifyUser(userId, text, { text: "📚 Dars bo‘limi", path: "/app/dars" }, rows, "group");
  } catch (e) {
    console.error("welcomeCare", (e as Error).message);
  }
}

// ─────────────────────────── Yozma javoblar: AI qoralama → ustoz tasdiqlaydi ───────────────────────────

/** Tugatilgan, hali qoralamasi yo'q urinishlardan ko'pi bilan `limit` tasiga izoh qoralamasi; yangilari bo'lsa ustozga xabar */
export async function draftWritten(g: Group, staffUsers: Set<string>, limit = 1): Promise<number> {
  const admin = db();
  const { data: asg } = await admin.from("assignments").select("id, title").eq("group_id", g.id).gt("written_count", 0).returns<{ id: number; title: string }[]>();
  if (!asg?.length) return 0;
  const title = new Map(asg.map((a) => [a.id, a.title]));
  const { data: atts } = await admin.from("attempts").select("id, user_id, assignment_id").in("assignment_id", asg.map((a) => a.id)).not("finished_at", "is", null)
    .order("finished_at", { ascending: false }).limit(500).returns<{ id: string; user_id: string; assignment_id: number }[]>();
  const { data: mem } = await admin.from("group_members").select("user_id").eq("group_id", g.id);
  const members = new Set((mem ?? []).map((m) => m.user_id as string));
  const cand = (atts ?? []).filter((a) => members.has(a.user_id) && !staffUsers.has(a.user_id));
  if (!cand.length) return 0;
  const { data: seen } = await admin.from("care_reviews").select("ref").eq("kind", "yozma").in("ref", cand.map((a) => a.id));
  const done = new Set((seen ?? []).map((s) => s.ref as string));
  let made = 0;
  for (const a of cand.filter((x) => !done.has(x.id)).slice(0, limit)) {
    const { data: ans } = await admin.from("attempt_answers").select("question_id, response, is_correct, questions!inner(type, stem, answer, explanation)").eq("attempt_id", a.id).eq("questions.type", "open")
      .returns<{ question_id: number; response: unknown; is_correct: boolean | null; questions: { stem: string; answer: { show?: string; accepted?: string[] }; explanation: string | null } }[]>();
    const items: (WrittenItem & { show: string; explanation: string | null })[] = (ans ?? []).map((r, i) => ({
      n: i + 1, stem: r.questions.stem, answer: responseText(r.response), auto: r.is_correct, show: r.questions.answer?.show ?? (r.questions.answer?.accepted ?? []).join(" / "), explanation: r.questions.explanation,
    }));
    const head = { group_id: g.id, user_id: a.user_id, kind: "yozma", ref: a.id, title: `Yozma javoblaringiz: ${title.get(a.assignment_id) ?? "uy vazifasi"}` };
    if (!items.length) {
      await admin.from("care_reviews").insert({ ...head, draft: "", status: "skipped" });
      continue;
    }
    let summary: string | null = null;
    const c = aiClient();
    if (c) {
      const r = await reviewWritten(c, items.map(({ n, stem, show, explanation, answer, auto }) => ({ n, stem, show, explanation, answer, auto })));
      if (r.ok) {
        await logUsage(a.user_id, "care_review", r.usage).catch(() => {});
        const by = new Map(r.data.items.map((x) => [x.n, x.comment]));
        for (const it of items) it.comment = by.get(it.n);
        summary = r.data.summary;
      }
    }
    // AI yo'q yoki javob bermadi: xato javoblarga to'g'ri javob va qisqa izoh (ustoz o'z so'zi bilan to'ldiradi)
    if (summary === null) for (const it of items) if (!it.auto && it.show) it.comment = `To‘g‘ri javob: ${it.show}.${it.explanation ? ` ${firstSentences(it.explanation, 260)}` : ""}`;
    const { error } = await admin.from("care_reviews").insert({ ...head, draft: writtenDraft(items, summary) });
    if (!error) made++;
  }
  if (made) {
    const { count } = await admin.from("care_reviews").select("id", { count: "exact", head: true }).eq("group_id", g.id).eq("status", "draft");
    await notifyUser(g.teacher_id, `✍️ <b>${esc(g.name)}: yozma javoblarga izoh qoralamasi tayyor</b>\n\nTasdiqingizni kutayotganlar: ${count ?? made} ta. Ko‘rib chiqing, kerak bo‘lsa tuzating va yuboring.`, { text: "✍️ Tekshirish", path: `/ustoz/vazifa?g=${g.id}` }, [], "group");
  }
  return made;
}

// ─────────────────────────── Yakshanba: haftalik shaxsiy hisobot qoralamasi ───────────────────────────

export async function draftWeekly(g: Group, day: string, students: { user_id: string; full_name: string; telegram_id: number | null }[]): Promise<number> {
  const admin = db();
  const from = weekStart(day);
  const range = `${dm(from)} – ${dm(day)}`;
  const { data: asg } = await admin.from("assignments").select("id, title").eq("group_id", g.id).not("course_item_id", "is", null)
    .gte("due_at", `${from}T00:00:00+05:00`).lte("due_at", `${day}T23:59:59+05:00`).returns<{ id: number; title: string }[]>();
  const ids = (asg ?? []).map((a) => a.id);
  const { data: fin } = ids.length ? await admin.from("attempts").select("user_id, assignment_id").in("assignment_id", ids).not("finished_at", "is", null) : { data: [] };
  const finished = new Set((fin ?? []).map((f) => `${f.user_id}|${f.assignment_id}`));
  // Jonli quiz: shu hafta guruh quizlari, kim qaysi kunida javob berdi
  const { data: quizzes } = await admin.from("group_quizzes").select("id, day").eq("group_id", g.id).gte("day", from).lte("day", day);
  const qDay = new Map((quizzes ?? []).map((q) => [Number(q.id), q.day as string]));
  const { data: polls } = qDay.size ? await admin.from("group_quiz_polls").select("poll_id, quiz_id").in("quiz_id", [...qDay.keys()]) : { data: [] };
  const pollDay = new Map((polls ?? []).map((p) => [p.poll_id as string, qDay.get(Number(p.quiz_id))!]));
  const { data: qa } = pollDay.size ? await admin.from("group_quiz_answers").select("tg_user_id, poll_id").in("poll_id", [...pollDay.keys()]).limit(5000) : { data: [] };
  const attended = new Map<number, Set<string>>();
  for (const r of qa ?? []) attended.set(Number(r.tg_user_id), (attended.get(Number(r.tg_user_id)) ?? new Set()).add(pollDay.get(r.poll_id as string)!));
  let made = 0;
  // Qayta chaqirilsa (tick 17:00–17:30 oralig'ida) — allaqachon tayyorlanganlar o'tkazib yuboriladi
  const { data: had } = await admin.from("care_reviews").select("user_id").eq("group_id", g.id).eq("kind", "hafta").eq("ref", from);
  const skip = new Set((had ?? []).map((h) => h.user_id as string));
  for (const s of students.filter((x) => !skip.has(x.user_id))) {
    const missed = (asg ?? []).filter((a) => !finished.has(`${s.user_id}|${a.id}`)).map((a) => a.title);
    const missedUniq = [...new Set(missed)];
    const { weak, strong } = await userWeak(s.user_id, `${from}T00:00:00+05:00`);
    const draft = weeklyDraft({
      name: s.full_name, range, done: ids.length - missed.length, total: ids.length, missed: missedUniq,
      quizDays: s.telegram_id ? (attended.get(Number(s.telegram_id))?.size ?? 0) : 0, quizPlanned: qDay.size, strong, weak,
    });
    const first = s.full_name.split(/\s+/)[0] || "Azizim";
    const { error } = await admin.from("care_reviews").insert({ group_id: g.id, user_id: s.user_id, kind: "hafta", ref: from, title: `${first}, haftalik hisobotingiz`, draft });
    if (!error) made++;
  }
  if (made) await notifyUser(g.teacher_id, `📊 <b>${esc(g.name)}: ${made} ta haftalik hisobot qoralamasi tayyor</b>\n\nO‘quvchilarga 18:00 da borishi kerak. Ko‘rib chiqing va yuboring (bittalab yoki hammasini).`, { text: "📊 Hisobotlar", path: `/ustoz/vazifa?g=${g.id}` }, [], "group");
  return made;
}

/** Tasdiqlangan izoh/hisobotni o'quvchiga yuboradi (ustoz paneli) */
export async function sendCareReview(id: number, groupId: number, text: string | null): Promise<boolean> {
  const admin = db();
  const { data: r } = await admin.from("care_reviews").select("id, user_id, kind, title, draft, status").eq("id", id).eq("group_id", groupId).maybeSingle<{ id: number; user_id: string; kind: string; title: string; draft: string; status: string }>();
  if (!r || r.status !== "draft") return false;
  const body = (text ?? r.draft).trim();
  if (!body) return false;
  // Avval holat (ikki marta bosilsa ikki marta ketmasin), keyin xabar
  const { data: upd } = await admin.from("care_reviews").update({ status: "sent", final: body, decided_at: new Date().toISOString() }).eq("id", id).eq("status", "draft").select("id");
  if (!upd?.length) return false;
  const icon = r.kind === "hafta" ? "📊" : "✍️";
  const weak = r.kind === "hafta" ? (await userWeak(r.user_id, new Date(Date.now() - 14 * 86400_000).toISOString())).weak : [];
  const plan = weak.length ? `\n\n${planLines(weak).join("\n")}` : "";
  await notifyUser(r.user_id, `${icon} <b>${esc(r.title)}</b>\n\n${esc(body)}${plan}`, r.kind === "hafta" ? { text: "🎯 Mashq", path: "/app/mashq" } : { text: "📖 Javoblarim", path: "/app/dars" }, [], "group");
  return true;
}

export async function skipCareReview(id: number, groupId: number): Promise<boolean> {
  const { data } = await db().from("care_reviews").update({ status: "skipped", decided_at: new Date().toISOString() }).eq("id", id).eq("group_id", groupId).eq("status", "draft").select("id");
  return !!data?.length;
}

// ─────────────────────────── Ovozli javob uchun savollar ───────────────────────────

/** Guruhdagi «Ustozga savol» postiga reply — savol saqlanadi, 👍 bilan belgilanadi. true — shu post edi */
export async function collectQuestion(chatId: number, replyTo: number, user: { id: number; first_name?: string; last_name?: string; username?: string }, text: string, messageId: number): Promise<boolean> {
  const admin = db();
  const { data: post } = await admin.from("group_posts").select("group_id, groups!inner(tg_chat_id, personal_care)").eq("kind", "care_ask").eq("message_id", replyTo)
    .eq("groups.tg_chat_id", chatId).limit(1).maybeSingle<{ group_id: number }>();
  if (!post) return false;
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ").slice(0, 120) || (user.username ? `@${user.username}` : String(user.id));
  // Webhook qayta yetkazsa ham bitta savol (group_id, message_id)
  const { error } = await admin.from("care_questions").upsert({ group_id: post.group_id, tg_user_id: user.id, name, body: text.slice(0, 2000), message_id: messageId }, { onConflict: "group_id,message_id", ignoreDuplicates: true });
  return !error;
}

/** Ustozga: javob kutayotgan savollar ro'yxati va ovozli xabar eslatmasi */
export async function questionsDigest(g: Group, reminder: boolean): Promise<number> {
  const { data } = await db().from("care_questions").select("name, body").eq("group_id", g.id).is("answered_at", null).order("created_at").limit(30);
  const qs = data ?? [];
  if (!qs.length && reminder) return 0;
  const text = qs.length
    ? [`🎙 <b>${esc(g.name)}: ovozli javob uchun ${qs.length} ta savol</b>`, "", ...qs.map((q, i) => `${i + 1}. <b>${esc(q.name)}</b>: ${esc(q.body.slice(0, 300))}`), "", reminder ? "Bugun guruhga ovozli xabar tashlashni unutmang. Javob berib bo‘lgach panelda «Javob berildi»ni bosing." : "Hafta davomida vaqti kelganda guruhga bitta ovozli xabar tashlang."]
    : [`🎙 <b>${esc(g.name)}: bu hafta savol kelmadi</b>`, "", "Baribir haftalik ovozli xabar tashlab qo‘ying: hafta xulosasi, eng ko‘p uchragan xato, bitta maslahat."];
  await notifyUser(g.teacher_id, text.join("\n"), { text: "✅ Panel", path: `/ustoz/vazifa?g=${g.id}` }, [], "group");
  return qs.length;
}

/** 20:00 shaxsiy qatorlar uchun: bugungi topshiriqlarda har o'quvchi eng ko'p adashgan mavzu */
export async function wrongTopicByUser(taskIds: number[]): Promise<Map<string, string>> {
  if (!taskIds.length) return new Map();
  const { data } = await db().from("attempt_answers").select("attempts!inner(user_id, assignment_id), questions!inner(topics(title))").in("attempts.assignment_id", taskIds).eq("is_correct", false).limit(3000)
    .returns<{ attempts: { user_id: string }; questions: { topics: { title: string } | null } }[]>();
  const count = new Map<string, Map<string, number>>();
  for (const r of data ?? []) {
    const t = r.questions.topics?.title;
    if (!t || /^[\d§]/.test(t)) continue;
    const m = count.get(r.attempts.user_id) ?? new Map<string, number>();
    m.set(t, (m.get(t) ?? 0) + 1);
    count.set(r.attempts.user_id, m);
  }
  return new Map([...count].map(([u, m]) => [u, [...m].sort((a, b) => b[1] - a[1])[0][0]]));
}
