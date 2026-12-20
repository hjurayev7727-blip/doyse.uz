import "server-only";
// Telegram guruh ↔ platforma guruhi: sinxron va kunlik avtomatika (docs/KURS-REJA.md «Guruh avtomatikasi va sinxron»).
// Har daqiqalik tick (/api/cron/tick, Supabase pg_cron) va bot webhook'i chaqiradi. Hech qachon xato tashlamaydi.
import { esc } from "@/lib/bot/api";
import { botApi, notifyUser } from "@/lib/bot/server";
import { openCourseDay, remindCoursePending } from "@/lib/course-server";
import { dayLabel, dueLabel, quizRanking, uzDate, weekRating, weekStart } from "@/lib/dars";
import { botEnv, env } from "@/lib/env";
import { sendGuideToMember } from "@/lib/group-server";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { dailyCommunityPost } from "@/lib/hamjamiyat";
import { draftWeekly, draftWritten, questionsDigest, wrongTopicByUser } from "@/lib/care";
import { eveningCareLine } from "@/lib/care-text";
import { failed } from "@/lib/ops-log";
import { paused } from "@/lib/bot-pause";
import { withFooter } from "@/lib/channel";
import { BUNDLED_BANK, bankDocs, pickFromBank, type BankItem } from "@/lib/quiz-bank";

export type CourseGroup = { id: number; name: string; tg_chat_id: number; free_code: string; teacher_id: string; quiz_days?: number[] | null; personal_care?: boolean | null };
type TgUser = { id: number; first_name?: string; last_name?: string; username?: string; is_bot?: boolean };

const TZ = "Asia/Tashkent";
const db = () => createSupabaseAdmin();
const nameOf = (u: TgUser) => [u.first_name, u.last_name].filter(Boolean).join(" ").trim().slice(0, 120) || (u.username ? `@${u.username}` : String(u.id));
const mention = (id: number, name: string) => `<a href="tg://user?id=${id}">${esc(name)}</a>`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Postlarda ko'rinadigan ism: emoji/raqamlarsiz, juda uzun bo'lsa — username */
const cleanName = (name: string, username?: string | null) => {
  const base = name.split(/\d/)[0]; // «Shukurova 103-22 huquq» → «Shukurova»
  const c = base.replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s'ʻʼ‘’-]/gu, "").replace(/\s+-?\s*$/, "").replace(/\s+/g, " ").trim();
  // Ism asosan belgi/emoji bo'lsa («🌺Ⓜ️🅰️…», «𒐫𒐫…Muham») — username yaxshiroq
  const ok = c.length >= 2 && c.length <= 40 && c.length >= [...name.trim()].length * 0.5;
  return ok ? c : username ? `@${username}` : c.length >= 2 ? c.slice(0, 40) : "do‘stimiz";
};
const tagOf = (id: number, name: string, username?: string | null) => mention(id, cleanName(name, username));
/** Kunga qarab bir xil bo'lmagan ibora (har kuni boshqacha, lekin bir kunda bir xil) */
import {
  ALL_DONE, DONE_LINE, EVENING_HEAD, LAZY_BODY, LAZY_HEAD, MORNING_GREET, MORNING_PUSH, NOT_STARTED_BODY, NOT_STARTED_HEAD, QUIZ_ABSENT, QUIZ_CALL, QUIZ_HEAD, QUIZ_LOW, QUIZ_MID, QUIZ_NOBODY_TOP, QUIZ_TOP,
  TASK_CLOSE, TASK_HEAD, daysLeft, pick,
} from "@/lib/guruh-matn";
/** O'quvchi hisoblanmaydiganlar: guruh ustozi, Telegram guruh adminlari va app_settings.staff_tg (ustozning boshqa hisoblari) */
async function staffTg(g: CourseGroup): Promise<Set<number>> {
  const [t, admins, { data: st }] = await Promise.all([
    teacherTg(g),
    botApi()?.call<{ user: { id: number } }[]>("getChatAdministrators", { chat_id: g.tg_chat_id }).catch(() => []) ?? [],
    db().from("app_settings").select("value").eq("key", "staff_tg").maybeSingle<{ value: number[] }>(),
  ]);
  return new Set([...t, ...(admins ?? []).map((a) => a.user.id), ...(Array.isArray(st?.value) ? st.value : [])].map(Number));
}
/** Guruh posti boshidagi «hamma @»: Telegram guruhida bot ko'rgan barcha o'quvchilar (ustoz/adminlarsiz) */
async function everyone(g: CourseGroup, staff?: Set<number>): Promise<string> {
  const [{ data }, skip] = await Promise.all([
    db().from("tg_group_members").select("tg_user_id, name, username").eq("chat_id", g.tg_chat_id).eq("status", "member"),
    staff ?? staffTg(g),
  ]);
  const seen = new Set<string>();
  return (data ?? []).filter((r) => !skip.has(Number(r.tg_user_id)))
    .filter((r) => { const k = cleanName(r.name as string, r.username as string | null); return seen.has(k) ? false : (seen.add(k), true); })
    .map((r) => tagOf(Number(r.tg_user_id), r.name as string, r.username as string | null)).join(", ");
}
/** Telegram ID → username (ism asosan emoji bo'lsa @username ko'rsatish uchun) */
async function tgUsernames(g: CourseGroup): Promise<Map<number, string | null>> {
  const { data } = await db().from("tg_group_members").select("tg_user_id, username").eq("chat_id", g.tg_chat_id);
  return new Map((data ?? []).map((r) => [Number(r.tg_user_id), (r.username as string | null) ?? null]));
}
/** Bitta odamning ikki profili (biri Telegram'siz) bo'lsa — Telegram'lisi qoladi */
function dedupe<T extends { full_name: string; telegram_id: number | null }>(rows: T[]): T[] {
  const withTg = new Set(rows.filter((r) => r.telegram_id).map((r) => cleanName(r.full_name)));
  const seen = new Set<string>();
  return rows.filter((r) => {
    const k = r.telegram_id ? `tg:${r.telegram_id}` : `n:${cleanName(r.full_name)}`;
    if (seen.has(k) || (!r.telegram_id && withTg.has(cleanName(r.full_name)))) return false;
    seen.add(k);
    return true;
  });
}

/** Guruh postlaridagi bitta tugma: ilova darhol ochiladi; a'zo bo'lmasa — avtomatik qo'shiladi */
export function appLink(g: Pick<CourseGroup, "free_code">) {
  return `https://t.me/${env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot"}?startapp=q_${g.free_code}`;
}
const appButton = (g: CourseGroup, text = "📖 Bugungi dars") => ({ inline_keyboard: [[{ text, url: appLink(g) }]] });

/** Toshkent vaqti: sana, soat, daqiqa, hafta kuni (0=Yakshanba) */
export function uzNow(d = new Date()) {
  const p = new Date(d.toLocaleString("en-US", { timeZone: TZ }));
  return { day: uzDate(d), h: p.getHours(), m: p.getMinutes(), dow: p.getDay(), mins: p.getHours() * 60 + p.getMinutes() };
}

/** Kechki nazorat soati: A+ BAHOR oqimlari — 21:00, qolgan guruhlar — 20:00 */
export const eveningHour = (g: Pick<CourseGroup, "name">): 20 | 21 => (/bahor/i.test(g.name) ? 21 : 20);
/** Matndagi «20:00» — guruhning nazorat soati bilan */
const soat = (g: Pick<CourseGroup, "name">, t: string) => (eveningHour(g) === 21 ? t.replace(/20:00/g, "21:00") : t);

export async function courseGroups(): Promise<CourseGroup[]> {
  const { data } = await db().from("group_courses").select("groups!inner(id, name, tg_chat_id, free_code, teacher_id, archived_at, quiz_days, personal_care)")
    .returns<{ groups: CourseGroup & { archived_at: string | null } }[]>();
  return (data ?? []).map((r) => r.groups).filter((g) => g.tg_chat_id && !g.archived_at);
}

async function groupByChat(chatId: number) {
  const { data } = await db().from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("tg_chat_id", chatId).is("archived_at", null).limit(1).maybeSingle<CourseGroup>();
  return data;
}

/** Bir martalik belgi: true — birinchi marta (ish bajarilsin), false — avval bajarilgan */
async function once(key: string) {
  const { error } = await db().from("bot_notices").insert({ key });
  return !error;
}

/** Ustozning Telegram ID'si — quiz natijalari va reytingdan chiqariladi */
export async function teacherTg(g: Pick<CourseGroup, "teacher_id">): Promise<number[]> {
  const { data } = await db().from("profiles").select("telegram_id").eq("id", g.teacher_id).maybeSingle<{ telegram_id: number | null }>();
  return data?.telegram_id ? [Number(data.telegram_id)] : [];
}

// ─────────────────────────── Sinxron ───────────────────────────

const seenCache = new Map<string, number>();

/**
 * Bot Telegram guruhida odamni ko'rdi (xabar, quiz javobi, qo'shildi/chiqdi).
 * A'zo bo'lsa va platformada hisobi bo'lsa — platforma guruhiga avtomatik qo'shiladi; chiqsa — chiqariladi.
 */
export async function seeTgMember(chatId: number, u: TgUser, status: "member" | "admin" | "left" | "kicked", source: string): Promise<void> {
  if (u.is_bot) return;
  const key = `${chatId}:${u.id}:${status}`;
  const hit = seenCache.get(key);
  if (status === "member" && hit && Date.now() - hit < 10 * 60_000) return;
  seenCache.set(key, Date.now());
  try {
    const admin = db();
    const gone = status === "left" || status === "kicked";
    await admin.from("tg_group_members").upsert({
      chat_id: chatId, tg_user_id: u.id, name: nameOf(u), username: u.username ?? null, status, source,
      last_seen: new Date().toISOString(), left_at: gone ? new Date().toISOString() : null,
    });
    const g = await groupByChat(chatId);
    if (!g) return;
    const { data: p } = await admin.from("profiles").select("id, full_name").eq("telegram_id", u.id).maybeSingle<{ id: string; full_name: string }>();
    if (!p || p.id === g.teacher_id) return;
    if (gone) {
      const { data: removed } = await admin.from("group_members").delete().eq("group_id", g.id).eq("user_id", p.id).select("user_id");
      if (removed?.length) await notifyUser(g.teacher_id, `👋 <b>${esc(p.full_name)}</b> «${esc(g.name)}» Telegram guruhidan chiqdi — ilovadagi guruhdan ham chiqarildi.`, undefined, [], "group");
      return;
    }
    // Ustoz/admin qo'lda chiqargan hisob (masalan, ustozning ikkinchi akkaunti) — qayta avtomatik qo'shilmaydi
    const { data: excluded } = await admin.from("bot_notices").select("key").eq("key", `noauto:${g.id}:${p.id}`).maybeSingle();
    if (excluded) return;
    const { data: added } = await admin.from("group_members").upsert({ group_id: g.id, user_id: p.id }, { onConflict: "group_id,user_id", ignoreDuplicates: true }).select("user_id");
    if (added?.length) await sendGuideToMember(g.id, p.id);
  } catch (e) {
    console.error("seeTgMember", (e as Error).message);
  }
}

/** Platforma a'zosi Telegram guruhida bormi (getChatMember) — bor bo'lsa ro'yxatga yoziladi */
export async function inTgGroup(chatId: number, tgId: number): Promise<boolean | null> {
  const api = botApi();
  if (!api) return null;
  try {
    const r = await api.call<{ status: string; user: TgUser }>("getChatMember", { chat_id: chatId, user_id: tgId });
    const member = ["member", "administrator", "creator", "restricted"].includes(r.status);
    if (member) await seeTgMember(chatId, r.user, r.status === "administrator" || r.status === "creator" ? "admin" : "member", "check");
    else {
      // Faqat avval guruhda ko'rilgan odam «chiqdi» deb yoziladi (hech qachon bo'lmaganlar platformadan chiqarilmaydi)
      const { data: was } = await db().from("tg_group_members").select("status").eq("chat_id", chatId).eq("tg_user_id", tgId).maybeSingle<{ status: string }>();
      if (was && (was.status === "member" || was.status === "admin")) await seeTgMember(chatId, r.user, r.status === "kicked" ? "kicked" : "left", "check");
    }
    return member;
  } catch {
    return null;
  }
}

/**
 * Platforma → Telegram: guruh a'zosi Telegram guruhida bo'lmasa, bot shaxsiy bir martalik havola yuboradi
 * (24 soatda kirmasa — yana bir marta). Kuniga bir marta (12:00) va yangi a'zo qo'shilganda.
 */
export async function inviteMissing(g: CourseGroup): Promise<number> {
  const admin = db();
  const { data: mem } = await admin.from("group_members").select("user_id, joined_at, profiles!inner(full_name, telegram_id)").eq("group_id", g.id)
    .returns<{ user_id: string; joined_at: string; profiles: { full_name: string; telegram_id: number | null } }[]>();
  const { data: known } = await admin.from("tg_group_members").select("tg_user_id").eq("chat_id", g.tg_chat_id).in("status", ["member", "admin"]);
  const inTg = new Set((known ?? []).map((k) => Number(k.tg_user_id)));
  let sent = 0;
  for (const m of mem ?? []) {
    const tg = m.profiles.telegram_id ? Number(m.profiles.telegram_id) : null;
    if (!tg || inTg.has(tg) || (await inTgGroup(g.tg_chat_id, tg)) !== false) continue;
    // 1-havola darhol; 24 soatdan keyin ham kirmagan bo'lsa — yana bir marta
    const first = await once(`invite1:${g.id}:${m.user_id}`);
    if (!first && !(Date.now() - Date.parse(m.joined_at) > 86400_000 && (await once(`invite2:${g.id}:${m.user_id}`)))) continue;
    const api = botApi();
    const link = await api?.call<{ invite_link: string }>("createChatInviteLink", {
      chat_id: g.tg_chat_id, member_limit: 1, expire_date: Math.floor(Date.now() / 1000) + 3 * 86400, name: m.profiles.full_name.slice(0, 32),
    }).then((r) => r.invite_link).catch(() => null);
    if (!link) continue;
    await notifyUser(m.user_id, `💬 <b>${esc(g.name)}</b> Telegram guruhiga qo‘shiling: kunlik post, 21:00 jonli quiz va reyting shu yerda.\n\nHavola faqat siz uchun, 3 kun amal qiladi.`, undefined, [[{ text: "➕ Guruhga qo‘shilish", url: link }]], "group");
    sent++;
  }
  return sent;
}

// ─────────────────────────── 06:00 kun posti ───────────────────────────

type Keyboard = { text: string; url: string }[][];
export async function postAndPin(g: CourseGroup, day: string, kind: string, text: string, pin: boolean, button?: string, url?: string, keyboard?: Keyboard): Promise<number | null> {
  const admin = db();
  const { error } = await admin.from("group_posts").insert({ group_id: g.id, day, kind });
  if (error) return null; // allaqachon yuborilgan
  const api = botApi();
  if (!api) return null;
  try {
    const msg = await api.call<{ message_id: number }>("sendMessage", { chat_id: g.tg_chat_id, text: withFooter(text, 4096), parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: keyboard ? { inline_keyboard: keyboard } : url ? { inline_keyboard: [[{ text: button ?? "▶️ Boshlash", url }]] } : appButton(g, button) });
    await admin.from("group_posts").update({ message_id: msg.message_id }).eq("group_id", g.id).eq("day", day).eq("kind", kind);
    if (pin) {
      const { data: prev } = await admin.from("group_posts").select("message_id").eq("group_id", g.id).eq("kind", kind).lt("day", day).order("day", { ascending: false }).limit(1).maybeSingle<{ message_id: number | null }>();
      if (prev?.message_id) await api.call("unpinChatMessage", { chat_id: g.tg_chat_id, message_id: prev.message_id }).catch(() => {});
      await api.call("pinChatMessage", { chat_id: g.tg_chat_id, message_id: msg.message_id, disable_notification: true }).catch(() => {});
    }
    return msg.message_id;
  } catch (e) {
    console.error("group post", kind, (e as Error).message);
    await admin.from("group_posts").delete().eq("group_id", g.id).eq("day", day).eq("kind", kind);
    return null;
  }
}

/** Telegram guruhida ko'rilgan, lekin ilovadagi guruhga ulanmaganlar */
export async function unlinked(g: CourseGroup) {
  const admin = db();
  const [{ data: tg }, { data: mem }] = await Promise.all([
    admin.from("tg_group_members").select("tg_user_id, name, username").eq("chat_id", g.tg_chat_id).eq("status", "member"),
    admin.from("group_members").select("profiles!inner(telegram_id)").eq("group_id", g.id).returns<{ profiles: { telegram_id: number | null } }[]>(),
  ]);
  const linked = new Set((mem ?? []).map((m) => Number(m.profiles.telegram_id)));
  return (tg ?? []).filter((t) => !linked.has(Number(t.tg_user_id))).map((t) => ({ id: Number(t.tg_user_id), name: t.name as string }));
}

/** guide — ustozcha batafsil tushuntirish (HTML, egasi tasdiqlagan); bo'lsa qisqa qadamlar o'rniga chiqadi */
type DayTask = { id: number; kind: string; title: string; due_at: string; question_count: number; written_count: number; guide?: string | null; course_item_id?: number | null };
type Material = { path: string; title: string };
async function dayTasks(groupId: number, day: string): Promise<{ topic: string | null; tasks: DayTask[]; pdf: boolean; materials: Material[] }> {
  const admin = db();
  const [{ data: rows }, { data: mat }] = await Promise.all([
    admin.from("assignments").select("id, kind, title, due_at, question_count, written_count, guide, course_item_id, course_items!inner(day)").eq("group_id", groupId).eq("course_items.day", day).returns<DayTask[]>(),
    admin.from("group_homeworks").select("topic, materials").eq("group_id", groupId).eq("day", day).limit(1).maybeSingle<{ topic: string | null; materials: Material[] | null }>(),
  ]);
  let materials = mat?.materials ?? [];
  // Bir kalendardagi guruhlar (MAGIC/SUPER): tushuntirish bir marta yoziladi — boshqa guruhdagi o'sha topshiriqdan olinadi
  const bare = (rows ?? []).filter((t) => !t.guide && t.course_item_id);
  if (bare.length) {
    const { data: sib } = await admin.from("assignments").select("course_item_id, guide").in("course_item_id", bare.map((t) => t.course_item_id!)).not("guide", "is", null);
    const by = new Map((sib ?? []).map((x) => [Number(x.course_item_id), x.guide as string]));
    for (const t of bare) t.guide = by.get(Number(t.course_item_id)) ?? null;
  }
  // Kun yozuvi bo'lmasa ham mavzu ko'rinsin — topshiriq nomidan («Kunlik test: №12 …» → «№12 …»)
  const fallback = (rows ?? []).find((t) => t.kind === "quiz" || t.kind === "vazifa")?.title.replace(/^[^:]*:\s*/, "") ?? null;
  const topic = mat?.topic ?? fallback;
  // PDF yozilmagan bo'lsa — o'sha mavzuning boshqa guruhdagi tayyor PDF'i (1-GROUP qatorlari jim uzilib qolgan: 22.10, 04.11)
  if (!materials.length && topic && rows?.length) {
    const { data: sib } = await admin.from("group_homeworks").select("materials").eq("topic", topic).neq("group_id", groupId).limit(10).returns<{ materials: Material[] | null }[]>();
    materials = (sib ?? []).find((s) => s.materials?.length)?.materials ?? [];
  }
  return { topic, tasks: rows ?? [], pdf: materials.length > 0, materials };
}

/**
 * Kunning o'qish PDF'larini guruhga fayl qilib tashlaydi (ertalabki postdan keyin). JSON API fayl yuklay olmaydi — multipart.
 * Har fayl bir marta (once) va `deadline` gacha: 17–19 PDF'li kunlarda 60 s tick tugasa, qolganini keyingi tick davom ettiradi.
 */
export async function sendMaterials(g: CourseGroup, day: string, topic: string | null, materials: Material[], replyTo: number, deadline: number): Promise<void> {
  const token = botEnv()?.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  for (const [i, m] of materials.entries()) {
    if (Date.now() > deadline) return;
    if (!(await once(`mat:${g.id}:${day}:${i}`))) continue;
    const { data: file, error } = await db().storage.from("materials").download(m.path);
    if (error || !file) { console.error("material", m.path, error?.message); continue; }
    const fd = new FormData();
    fd.append("chat_id", String(g.tg_chat_id));
    fd.append("reply_to_message_id", String(replyTo));
    fd.append("parse_mode", "HTML");
    fd.append("caption", `📄 <b>O‘qish materiali</b>${topic ? ` — ${esc(topic)}` : ""}\nAvval shu PDF'ni o‘qing, keyin testni yeching.`);
    fd.append("document", file, materials.length > 1 ? `O‘qish materiali ${i + 1}.pdf` : "O‘qish materiali.pdf");
    const res = (await (await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: fd })).json().catch(() => ({}))) as { ok?: boolean; description?: string };
    if (!res.ok) console.error("material send", m.path, res.description);
  }
}

const TASK_LINE: Record<string, (t: DayTask) => string> = {
  quiz: (t) => `Kunlik test, ${dueLabel(t.due_at)} gacha`,
  vazifa: (t) => `Uy vazifasi${t.written_count ? " (test + yozma)" : ""}, ${dueLabel(t.due_at)} gacha`,
  haftalik: () => "Haftalik test (sertifikat formatida)",
  modul: () => "Modul yakuniy testi (sertifikat formatida)",
};
const ORDER = ["modul", "haftalik", "quiz", "vazifa"];

export async function morningPost(g: CourseGroup, day: string, deadline = Date.now() + 40_000): Promise<void> {
  const { topic, tasks, pdf, materials } = await dayTasks(g.id, day);
  // 22.12 kabi yengil kun: topshiriq yo'q, faqat memorika — post baribir chiqadi (04.11 polli)
  if (!tasks.length && !materials.length) return;
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay();
  const quiz = quizDay(g, dow);
  const staff = await staffTg(g);
  const [missAll, all] = await Promise.all([unlinked(g), everyone(g, staff)]);
  const miss = missAll.filter((m) => !staff.has(m.id));
  const left = daysLeft(day);
  const greet = `☀️ <b>${pick(day, MORNING_GREET)}</b>`;
  const push = soat(g, pick(`${day}p`, MORNING_PUSH(left)));
  const head = `<b>${dayLabel(day)}${topic ? ` · ${esc(topic)}` : ""}</b>`;
  const list = [
    ...(pdf ? ["1. O‘qish materiali (PDF — pastda)"] : []),
    ...tasks.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)).map((t, i) => `${i + (pdf ? 2 : 1)}. ${TASK_LINE[t.kind]?.(t) ?? esc(t.title)}`),
    ...(quiz ? [`${tasks.length + (pdf ? 2 : 1)}. 21:00 da shu guruhda jonli quiz`] : []),
  ];
  // Tuzilma ham kunma-kun almashadi (16-poll 04.11): salom → mavzu / mavzu → salom / sanoq → salom → mavzu
  const layout = pick(`${day}m`, [0, 1, 2]);
  const lines = [
    ...(layout === 2 ? [`⏳ <b>Imtihonga ${left} kun qoldi</b>`, ""] : []),
    ...(layout === 1 ? [`📚 ${head}`, ...list, "", greet, ...(all ? [all] : [])] : [greet, ...(all ? [all] : []), "", head, ...list]),
    "",
    push,
    ...(miss.length ? ["", `Ilovaga hali kirmaganlar: ${miss.slice(0, 25).map((m) => mention(m.id, cleanName(m.name))).join(", ")}. Pastdagi tugmani bir marta bosing, bo‘ldi.`] : []),
  ];
  const msgId = (await postAndPin(g, day, "morning", lines.join("\n"), true))
    ?? (await db().from("group_posts").select("message_id").eq("group_id", g.id).eq("day", day).eq("kind", "morning").maybeSingle<{ message_id: number | null }>()).data?.message_id;
  if (msgId && materials.length) await sendMaterials(g, day, topic, materials, msgId, deadline).catch(failed("morning pdf"));
}

// ─────────────────────────── Har bir topshiriq posti (kun davomida) ───────────────────────────

/** Topshiriq turi → guruhga chiqadigan soat (Toshkent) */
export const TASK_HOUR: Record<string, number> = { quiz: 9, modul: 10, haftalik: 10, vazifa: 14 };
// 25.11 (egasi): GIPER (8) guruhiga 09:00/10:00 vazifa postlari chiqmaydi — u yerda o'z quiz to'lqinlari; topshiriqlar platformada qoladi.
// shortcut: guruh id kodda, bunday guruh ko'paysa groups jadvaliga ustun qo'shilsin
const TASK_POSTS_OFF = new Set([8]);
export const taskPostsOn = (groupId: number) => !TASK_POSTS_OFF.has(groupId);
const TASK_NAME: Record<string, string> = { quiz: "Kunlik test", vazifa: "Uy vazifasi", modul: "Modul yakuniy testi", haftalik: "Haftalik test" };

/** Aynan shu topshiriqni bitta bosishda ochadigan Mini App havolasi */
export const taskLink = (id: number) => `https://t.me/${env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot"}?startapp=t_${id}`;

function taskSteps(t: DayTask): string[] {
  const n = t.question_count, w = t.written_count;
  if (t.kind === "modul" || t.kind === "haftalik") return [
    "1. Pastdagi tugmani bosing, test darhol ochiladi",
    `2. ${n} ta test${w ? ` va ${w} ta yozma savol` : ""}, xuddi sertifikat imtihonidagidek`,
    "3. 90 daqiqa vaqt bor. Boshladingizmi, oxirigacha chalg‘imang",
    ...(w ? ["4. Yozma savollarga qisqa javob yozasiz (a/b bandlari bilan)"] : []),
  ];
  if (t.kind === "vazifa") return [
    "1. Avval bugungi o‘qish materialini ko‘zdan kechiring",
    `2. Pastdagi tugmani bosing: ${n} ta test${w ? ` va ${w} ta yozma savol` : ""} ochiladi`,
    "3. Shoshmang: har bir savolni o‘qib, o‘ylab belgilang",
    ...(w ? ["4. Yozma savollarga qisqa, aniq javob yozing"] : []),
  ];
  return [
    "1. Pastdagi tugmani bosing, test darhol ochiladi",
    `2. ${n} ta savol, har biriga javob bering`,
    "3. Xato qilsangiz, izohini o‘qing: keyingi safar adashmaysiz",
  ];
}

export async function taskPost(g: CourseGroup, day: string, t: DayTask): Promise<boolean> {
  const dueDay = uzDate(new Date(t.due_at));
  const WEEK = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
  const due = dueDay === day ? "Bugun 23:59 gacha" : `${WEEK[new Date(`${dueDay}T12:00:00Z`).getUTCDay()]}, ${dueLabel(t.due_at)} gacha`;
  const close = t.kind === "modul"
    ? "Bu modulning yakuni, jiddiy yondashing!"
    : soat(g, pick(`${day}${t.kind}`, TASK_CLOSE));
  const text = [
    `${pick(`${day}e${t.kind}`, ["☝️", "📌", "🔔", "⚡️", "📝"])} <b>${pick(`${day}${t.kind}h`, TASK_HEAD)}</b>`,
    ...[await everyone(g)].filter(Boolean),
    "",
    `<b>Navbatdagi vazifa: ${TASK_NAME[t.kind] ?? esc(t.title)}</b>`,
    ...(t.kind === "modul" || t.kind === "haftalik" ? [] : [esc(t.title.replace(/^(Uy vazifasi|Kunlik test)\s*[:·—-]\s*/i, ""))]),
    ...(t.guide ? ["", t.guide] : ["U quyidagicha ishlanadi:", ...taskSteps(t)]),
    "",
    `<b>${due}.</b> ${close}`,
  ].join("\n");
  const start = t.kind === "modul" || t.kind === "haftalik" ? "▶️ Testni boshlash" : "▶️ Vazifani boshlash";
  // 10.10 qarori: 4 tugma — boshlash · material · savol · natija (hammasi Mini App'da)
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";
  const keyboard: Keyboard = [
    [{ text: start, url: taskLink(t.id) }],
    [{ text: "📖 O‘qish materiali", url: `https://t.me/${bot}?startapp=oqish` }, { text: "❓ Savol berish", url: `https://t.me/${bot}?startapp=yordam` }],
    [{ text: "📊 Natijam", url: `https://t.me/${bot}?startapp=natijalar` }],
  ];
  return (await postAndPin(g, day, `task_${t.id}`, text, false, undefined, undefined, keyboard)) !== null;
}

/** Soati kelgan topshiriqlar posti (har biri bir marta — group_posts) */
export async function taskPosts(g: CourseGroup, day: string, hour: number): Promise<void> {
  if (!taskPostsOn(g.id)) return;
  const { tasks } = await dayTasks(g.id, day);
  // Bir soatga ikki topshiriq tushsa — bittadan, keyingisi keyingi tickda (postlar birdaniga chiqmasin)
  for (const t of tasks.filter((x) => TASK_HOUR[x.kind] === hour)) if (await taskPost(g, day, t)) return;
}

// ─────────────────────────── 20:00 bajarmaganlar ───────────────────────────

export async function eveningPost(g: CourseGroup, day: string): Promise<void> {
  const { data } = await db().rpc("group_day_status", { p_group: g.id, p_day: day });
  const staff = await staffTg(g);
  const rows = dedupe(((data ?? []) as { user_id: string; full_name: string; telegram_id: number | null; total: number; done: number; answered: number }[]).filter((r) => r.total > 0 && !staff.has(Number(r.telegram_id))));
  if (!rows.length) return;
  // Muddati bugun tugaydigan vazifa bo'lsa — qattiq; hammasi ertaga bo'lsa — yumshoqroq eslatma
  const { tasks } = await dayTasks(g.id, day);
  const dueToday = tasks.some((t) => uzDate(new Date(t.due_at)) <= day);
  // Shanba/yakshanba kabi quizsiz kunlarda «21:00 da quiz» deb yozilmasin
  const quiz = quizDay(g, new Date(`${day}T00:00:00Z`).getUTCDay());
  // Ochiq hisob (08.10 qarori): bajarganlar maqtovi va bajarmaganlar ismi bilan; foiz/ball yo'q
  const done = rows.filter((r) => r.done >= r.total);
  const lazy = rows.filter((r) => r.done < r.total);
  const users = await tgUsernames(g);
  const name = (r: (typeof rows)[number]) => (r.telegram_id ? mention(Number(r.telegram_id), cleanName(r.full_name, users.get(Number(r.telegram_id)))) : esc(cleanName(r.full_name)));
  const hero = await dayHero(tasks.map((t) => t.id), done.map((r) => r.user_id));
  const heroRow = hero && done.find((r) => r.user_id === hero.userId);
  const heroLine = heroRow ? [`🥇 <b>Bugungi kun qahramoni: ${name(heroRow)}.</b> Hamma topshiriqni birinchi bo‘lib, ${hero.time} da yopdi.`, ""] : [];
  if (heroRow) await db().from("user_badges").upsert({ user_id: heroRow.user_id, badge_code: "day_hero" }, { onConflict: "user_id,badge_code", ignoreDuplicates: true });
  // SUPER: har kimga bir og'iz shaxsiy izoh (12-poll 10.10)
  const wrong = g.personal_care ? await wrongTopicByUser(tasks.map((t) => t.id)) : null;
  const careAll = wrong ? ["", "<b>Har biringizga bir og‘iz:</b>", ...rows.map((r) => eveningCareLine(name(r), { ...r, wrongTopic: wrong.get(r.user_id) ?? null }, esc))] : [];
  const left = daysLeft(day);
  const lazyBlock = dueToday
    ? [`<b>${pick(`${day}lh`, LAZY_HEAD)}:</b> ${lazy.map(name).join(", ")}`, pick(`${day}lb`, LAZY_BODY(left))]
    : [`<b>${pick(`${day}nh`, NOT_STARTED_HEAD)}:</b> ${lazy.map(name).join(", ")}`, pick(`${day}nb`, NOT_STARTED_BODY)];
  const doneBlock = done.length ? [pick(`${day}d`, DONE_LINE(done.map(name).join(", "), done.length))] : [];
  // Tuzilma kunma-kun almashadi (16-poll 04.11): maqtov → qarzdorlar / qarzdorlar → maqtov / sanoq sarlavha bilan
  const layout = pick(`${day}el`, [0, 1, 2]);
  const blocks = layout === 1 ? [lazyBlock, doneBlock] : [doneBlock, lazyBlock];
  const base = (!lazy.length
    ? `${pick(`${day}a`, ALL_DONE(done.map(name).join(", "), left))}${heroLine.length ? `\n\n${heroLine[0]}` : ""}${quiz ? "\n\n21:00 da quizda ko‘rishamiz." : ""}`
    : [
        layout === 2 ? `⏳ <b>Imtihonga ${left} kun. ${eveningHour(g)}:00 hisobi:</b>` : pick(`${day}eh`, EVENING_HEAD),
        ...(heroLine.length && layout !== 2 ? ["", heroLine[0]] : []),
        ...blocks.filter((b) => b.length).flatMap((b) => ["", ...b]),
        ...(heroLine.length && layout === 2 ? ["", heroLine[0]] : []),
      ].join("\n"));
  // Telegram chegarasi 4096 belgi: shaxsiy qatorlar sig'masa — qo'shilmaydi (asosiy hisob baribir chiqadi)
  const care = careAll.length && base.length + careAll.join("\n").length < 3900 ? `\n${careAll.join("\n")}` : "";
  await postAndPin(g, day, "evening", base + care, false, "📖 Hozir bajarish");
}

/** Qarz: 2 kun → shaxsiy eslatma, 3 kun → ustozga xabar (har biri bir marta) */
export async function debtReminders(g: CourseGroup): Promise<void> {
  const { data } = await db().rpc("group_debts", { p_group: g.id });
  const rows = (data ?? []) as { user_id: string; full_name: string; assignment_id: number; title: string; due_at: string }[];
  const now = Date.now();
  const toTeacher = new Map<string, string[]>();
  for (const r of rows) {
    const late = now - Date.parse(r.due_at);
    if (late >= 2 * 86400_000 && (await once(`debt2:${r.user_id}:${r.assignment_id}`))) {
      await notifyUser(r.user_id, `⚠️ <b>Qarz 2 kundan beri yopilmagan</b>\n\n• ${esc(r.title)}\n\nHali ham topshirsa bo‘ladi — ball 50% yoziladi.`, { text: "📚 Qarzni yopish", path: "/app/dars" }, [], "group");
    }
    if (late >= 3 * 86400_000 && (await once(`debt3:${r.user_id}:${r.assignment_id}`))) toTeacher.set(r.full_name, [...(toTeacher.get(r.full_name) ?? []), r.title]);
  }
  if (toTeacher.size) {
    await notifyUser(g.teacher_id, [`📋 <b>${esc(g.name)}: 3 kundan ortiq qarzlar</b>`, "", ...[...toTeacher].map(([n, t]) => `• <b>${esc(n)}</b> — ${t.length} ta: ${t.map(esc).join("; ")}`)].join("\n"), { text: "👥 Guruh nazorati", path: `/ustoz/natija?g=${g.id}` }, [], "group");
  }
}

// ─────────────────────────── 21:00 jonli quiz ───────────────────────────

type QuizItem = { question: string; options: string[]; correct: number; explanation: string | null };
const QUIZ_N = 30; // 04.11: kamida 30 savol (foydalanuvchi talabi), 45 soniyadan
const period = (q: QuizItem) => { const n = q.question.length + q.options.join("").length; return n <= 380 ? 45 : 60; }; // 09.10: kamida 45 soniya (imtihon formatidagi savollar)

/** Jonli quiz shu guruhda bugun bormi (1-GROUP Du–Pa, MAGIC Du–Ju — groups.quiz_days) */
export const quizDay = (g: Pick<CourseGroup, "quiz_days">, dow: number) => (g.quiz_days?.length ? g.quiz_days : [1, 2, 3, 4]).includes(dow);

/** Guruh kalendaridagi kun → asl kurs kuni (o'z kalendaridagi guruh uchun course_items.source_day; aks holda o'sha kun) */
async function sourceDay(groupId: number | null, day: string): Promise<string> {
  if (!groupId) return day;
  const { data: gc } = await db().from("group_courses").select("plan_id, shift_days").eq("group_id", groupId).maybeSingle<{ plan_id: number; shift_days: number }>();
  if (!gc) return day;
  const planDay = new Date(Date.parse(`${day}T00:00:00Z`) - gc.shift_days * 86400_000).toISOString().slice(0, 10);
  const { data } = await db().from("course_items").select("source_day").eq("plan_id", gc.plan_id).eq("day", planDay).not("source_day", "is", null).limit(1).maybeSingle<{ source_day: string }>();
  return data?.source_day ?? day;
}

/**
 * Hujjat banki (04.11 polli): guruhning shu kungi reja hujjatlari bo'yicha 20 ta qiyin savol; test kuni — test hujjatlari aralash;
 * sertifikat sinovi kuni (52 hujjat) — quiz yo'q ([]). Bankda 10 tadan kam bo'lsa null → eski kun fayli.
 */
// Savol banki Storage'da (materials/quiz/bank.json): yangi hafta savollari deploysiz qo'shiladi — scripts/guruh/quiz-bank-upload.mjs.
// Fayl yo'q yoki buzuq bo'lsa — kod ichidagi JSON. Bitta ishlov davomida 5 daqiqa keshlanadi.
let bankCache: { at: number; items: BankItem[] } | null = null;
async function quizBank(): Promise<BankItem[]> {
  if (bankCache && Date.now() - bankCache.at < 300_000) return bankCache.items;
  let items = BUNDLED_BANK;
  try {
    const { data } = await db().storage.from("materials").download("quiz/bank.json");
    const j: unknown = data ? JSON.parse(await data.text()) : null;
    if (Array.isArray(j) && j.length && j.every((q) => typeof q?.question === "string" && Array.isArray(q?.docs) && q?.options?.length === 4)) items = j;
  } catch {}
  bankCache = { at: Date.now(), items };
  return items;
}

async function bankQuiz(groupId: number, day: string): Promise<QuizItem[] | null> {
  const admin = db();
  const { data: gc } = await admin.from("group_courses").select("plan_id, shift_days").eq("group_id", groupId).maybeSingle<{ plan_id: number; shift_days: number }>();
  if (!gc) return null;
  const planDay = new Date(Date.parse(`${day}T00:00:00Z`) - gc.shift_days * 86400_000).toISOString().slice(0, 10);
  const { data: items } = await admin.from("course_items").select("kind, doc_numbers").eq("plan_id", gc.plan_id).eq("day", planDay).returns<{ kind: string; doc_numbers: number[] | null }[]>();
  const test = (items ?? []).filter((i) => i.kind === "haftalik" || i.kind === "modul");
  const docs = [...new Set((test.length ? test : items ?? []).flatMap((i) => i.doc_numbers ?? []))];
  if (docs.length >= 52) return [];
  if (!docs.length) return null;
  const { data: past } = await admin.from("group_quiz_polls").select("question, group_quizzes!inner(group_id, day)").eq("group_quizzes.group_id", groupId).lt("group_quizzes.day", day).returns<{ question: string }[]>();
  const asked = new Set((past ?? []).map((p) => p.question));
  // 70% bugungi materialdan, 30% shu haftada oldin o'qilganlaridan (8-poll 04.11); haftadan yetmasa — bugungidan to'ldiriladi
  const { data: week } = await admin.from("course_items").select("doc_numbers").eq("plan_id", gc.plan_id).gte("day", weekStart(planDay)).lt("day", planDay).in("kind", ["quiz", "vazifa"]).returns<{ doc_numbers: number[] | null }[]>();
  const weekDocs = [...new Set((week ?? []).flatMap((i) => i.doc_numbers ?? []))].filter((d) => !docs.includes(d));
  const key = `${groupId}:${day}`;
  const pool = await quizBank();
  const main = pickFromBank(docs, asked, key, Math.round(QUIZ_N * 0.7), pool);
  const back = pickFromBank(weekDocs, new Set([...asked, ...main.map((q) => q.question)]), key, QUIZ_N - Math.round(QUIZ_N * 0.7), pool);
  const fill = pickFromBank(docs, new Set([...asked, ...main.map((q) => q.question)]), key, QUIZ_N - main.length - back.length, pool);
  const got = [...main, ...back, ...fill];
  return got.length >= 10 ? got.map(({ question, options, correct, explanation }) => ({ question, options, correct, explanation })) : null;
}

/** Kun savollari; kun fayli bo'lmasa (takrorlash kuni) — shu haftaning oldingi kunlaridan aralash */
export async function quizItems(day: string, groupId: number | null = null): Promise<QuizItem[]> {
  const admin = db();
  if (groupId) {
    const banked = await bankQuiz(groupId, day);
    if (banked) return banked;
    // 24.11 (GIPER): kursi hali boshlanmagan guruhga boshqa guruhlarning kun fayllari quiz bo'lib ketmasin
    const { data: gc } = await admin.from("group_courses").select("plan_id, shift_days").eq("group_id", groupId).maybeSingle<{ plan_id: number; shift_days: number }>();
    if (gc) {
      const planDay = new Date(Date.parse(`${day}T00:00:00Z`) - gc.shift_days * 86400_000).toISOString().slice(0, 10);
      const { count } = await admin.from("course_items").select("id", { count: "exact", head: true }).eq("plan_id", gc.plan_id).lte("day", planDay);
      if (!count) return [];
    }
  }
  const src = await sourceDay(groupId, day);
  let { data } = await admin.from("day_quiz_items").select("question, options, correct, explanation").eq("day", src).order("idx").returns<QuizItem[]>();
  if (!data?.length) {
    ({ data } = await admin.from("day_quiz_items").select("question, options, correct, explanation").gte("day", weekStart(src)).lt("day", src).order("day").order("idx").returns<QuizItem[]>());
  }
  if (!data?.length) {
    // Kirish kuni (o'zidan oldin savol yo'q) — keyingi 7 kun savollaridan
    const to = new Date(Date.parse(`${src}T00:00:00Z`) + 7 * 86400_000).toISOString().slice(0, 10);
    ({ data } = await admin.from("day_quiz_items").select("question, options, correct, explanation").gt("day", src).lte("day", to).order("day").order("idx").returns<QuizItem[]>());
  }
  const all = data ?? [];
  if (!all.length && groupId) return backupQuiz(groupId, day);
  const n = Math.min(QUIZ_N, all.length);
  return Array.from({ length: n }, (_, i) => all[Math.floor((i * all.length) / n)]);
}

/**
 * 24.11 (4-poll): kun hujjatlari bankda yo'q va kun fayli ham yo'q — quiz o'tmay qolmasin: guruh oxirgi 3 haftada o'qigan
 * hujjatlar bo'yicha bank savollaridan takroriy quiz (yetmasa — butun bankdan). ops ertangi kun uchun buni oldindan ogohlantiradi.
 */
async function backupQuiz(groupId: number, day: string): Promise<QuizItem[]> {
  const { data: gc } = await db().from("group_courses").select("plan_id, shift_days").eq("group_id", groupId).maybeSingle<{ plan_id: number; shift_days: number }>();
  if (!gc) return [];
  const planDay = new Date(Date.parse(`${day}T00:00:00Z`) - gc.shift_days * 86400_000).toISOString().slice(0, 10);
  const from = new Date(Date.parse(`${planDay}T00:00:00Z`) - 21 * 86400_000).toISOString().slice(0, 10);
  const { data: recent } = await db().from("course_items").select("doc_numbers").eq("plan_id", gc.plan_id).gte("day", from).lt("day", planDay).returns<{ doc_numbers: number[] | null }[]>();
  const { data: past } = await db().from("group_quiz_polls").select("question, group_quizzes!inner(group_id, day)").eq("group_quizzes.group_id", groupId).lt("group_quizzes.day", day).returns<{ question: string }[]>();
  const asked = new Set((past ?? []).map((p) => p.question));
  const pool = await quizBank();
  const key = `backup:${groupId}:${day}`;
  let got = pickFromBank([...new Set((recent ?? []).flatMap((i) => i.doc_numbers ?? []))], asked, key, QUIZ_N, pool);
  if (got.length < 10) got = pickFromBank([...new Set(pool.flatMap((q) => q.docs))], asked, key, QUIZ_N, pool);
  return got.map(({ question, options, correct, explanation }) => ({ question, options, correct, explanation }));
}

/** ops uchun: shu kun quizi o'z savollari bilanmi (bank yoki kun fayli), yoki zaxira/bo'sh */
export async function quizHasOwnItems(day: string, groupId: number): Promise<boolean> {
  if (await bankQuiz(groupId, day)) return true;
  const src = await sourceDay(groupId, day);
  const { count } = await db().from("day_quiz_items").select("idx", { count: "exact", head: true }).eq("day", src);
  return !!count;
}

export async function startQuiz(g: CourseGroup, day: string) {
  const items = await quizItems(day, g.id);
  if (!items.length) return null;
  const { topic } = await dayTasks(g.id, day);
  const title = `${dayLabel(day)} jonli quiz${topic ? ` · ${topic}` : ""}`.slice(0, 200);
  const { data: q, error } = await db().from("group_quizzes").insert({ chat_id: g.tg_chat_id, group_id: g.id, day, title, total: items.length, status: "running", next_idx: 0, next_at: new Date(Date.now() + 6000).toISOString() }).select("id").single();
  if (error) return null;
  await botApi()?.call("sendMessage", {
    chat_id: g.tg_chat_id, parse_mode: "HTML",
    text: `🧠 <b>Quiz boshlandi, ishtirokchilar!</b>\n${await everyone(g)}\n\n${items.length} savol, javobni bir marta tanlaysiz, keyin o‘zgartirib bo‘lmaydi. ${pick(day, ["Telefonni qo‘lga oling, choyni keyin ichasiz 🙂", "Hamma joyida bo‘lsin, chetda qolmang!", "Qani, kim bugun birinchi bo‘ladi?"])}`,
  }).catch(() => {});
  return q.id as number;
}

/** Har daqiqada: kerakli savollarni yuboradi (bitta chaqiruvda ~45 soniya), oxirida natija */
export async function quizTick(g: CourseGroup, now: ReturnType<typeof uzNow>, budgetMs = 45_000): Promise<void> {
  const t0 = Date.now();
  const admin = db();
  const api = botApi();
  if (!api) return;
  if (quizDay(g, now.dow) && now.mins >= 20 * 60 + 50 && now.mins < 20 * 60 + 55 && (await quizItems(now.day, g.id)).length) await quizCall(g, now.day).catch(failed("quiz call"));
  if (quizDay(g, now.dow) && now.mins >= 20 * 60 + 55 && now.mins < 21 * 60) {
    const items = await quizItems(now.day, g.id);
    if (items.length && (await once(`quizpre:${g.id}:${now.day}`))) {
      await api.call("sendMessage", { chat_id: g.tg_chat_id, parse_mode: "HTML", text: `⏰ <b>5 daqiqadan keyin jonli quiz!</b>\n\n${items.length} savol. Tayyorlaning: konspekt yopiq, telefon zaryadda 🙂` }).catch(() => {});
    }
  }
  let { data: q } = await admin.from("group_quizzes").select("id, total, next_idx, next_at, status, day").eq("group_id", g.id).eq("day", now.day).maybeSingle<{ id: number; total: number; next_idx: number; next_at: string | null; status: string; day: string }>();
  if (!q && quizDay(g, now.dow) && now.mins >= 21 * 60 && now.mins < 21 * 60 + 30) {
    const id = await startQuiz(g, now.day);
    if (id) ({ data: q } = await admin.from("group_quizzes").select("id, total, next_idx, next_at, status, day").eq("id", id).maybeSingle());
  }
  if (!q || q.status !== "running") return;
  const { data: claimed } = await admin.rpc("claim_group_quiz", { p_id: q.id, p_secs: 58 });
  if (!claimed) return;
  const items = await quizItems(q.day, g.id);
  let idx = q.next_idx;
  let nextAt = q.next_at ? Date.parse(q.next_at) : Date.now();
  while (idx < q.total && idx < items.length) {
    const wait = nextAt - Date.now();
    if (Date.now() - t0 + Math.max(0, wait) > budgetMs) break;
    if (wait > 0) await sleep(wait);
    const it = items[idx];
    const p = period(it);
    try {
      const msg = await api.call<{ message_id: number; poll: { id: string } }>("sendPoll", {
        chat_id: g.tg_chat_id, question: `[${idx + 1}/${q.total}] ${it.question}`.slice(0, 300), options: it.options.map((o) => ({ text: o.slice(0, 100) })),
        type: "quiz", correct_option_id: it.correct, is_anonymous: false, open_period: p, ...(it.explanation ? { explanation: it.explanation.slice(0, 200) } : {}),
      });
      await admin.from("group_quiz_polls").insert({ poll_id: msg.poll.id, quiz_id: q.id, idx: idx + 1, correct: it.correct, message_id: msg.message_id, question: it.question, options: it.options, explanation: it.explanation });
    } catch (e) {
      console.error("quiz poll", (e as Error).message);
    }
    idx++;
    nextAt = Date.now() + (p + 3) * 1000;
    await admin.from("group_quizzes").update({ next_idx: idx, next_at: new Date(nextAt).toISOString() }).eq("id", q.id);
  }
  // Oxirgi savol yopilib, javoblar yetib kelgach — yakun
  if (idx >= q.total && Date.now() > nextAt + 8000) await finishQuiz(g, q.id);
  await admin.from("group_quizzes").update({ lock_until: null }).eq("id", q.id);
}

export async function finishQuiz(g: CourseGroup, quizId: number): Promise<void> {
  const admin = db();
  const { data: upd } = await admin.from("group_quizzes").update({ status: "done", ended_at: new Date().toISOString() }).eq("id", quizId).eq("status", "running").select("id, total, title");
  const q = upd?.[0] as { id: number; total: number; title: string } | undefined;
  if (!q) return;
  const staff = await staffTg(g);
  const ranking = await quizRanking(q.id, [...staff]);
  const half = q.total / 2;
  const { data: mem } = await admin.from("group_members").select("profiles!inner(id, full_name, telegram_id)").eq("group_id", g.id).returns<{ profiles: { id: string; full_name: string; telegram_id: number | null } }[]>();
  const came = new Set(ranking.map((r) => Number(r.tgId)));
  const absent = dedupe((mem ?? []).map((m) => m.profiles)).filter((p) => p.telegram_id && !came.has(Number(p.telegram_id)) && !staff.has(Number(p.telegram_id)));
  const users = await tgUsernames(g);
  const who = (tg: number, name: string) => mention(tg, cleanName(name, users.get(tg)));
  // 8-poll 04.11: maqtov faqat 90%+; 60–89% — «yetarli emas»; 60% dan past — ismi bilan qattiq; matn va tuzilma har kuni boshqa
  const top = ranking.filter((r) => r.ok >= q.total * 0.9), mid = ranking.filter((r) => r.ok >= q.total * 0.6 && r.ok < q.total * 0.9), low = ranking.filter((r) => r.ok < q.total * 0.6);
  const key = `${q.title}${g.id}`;
  const table = ranking.slice(0, 10).map((r, i) => `${i + 1}. ${esc(cleanName(r.name))}: <b>${r.ok}/${q.total}</b>`).join("\n");
  const blocks = [
    top.length ? pick(`${key}t`, QUIZ_TOP(top.map((r) => who(r.tgId, r.name)).join(", "), top[0].ok, q.total)) : ranking.length ? pick(`${key}n`, QUIZ_NOBODY_TOP(ranking[0].ok, q.total)) : "",
    mid.length ? pick(`${key}m`, QUIZ_MID(mid.map((r) => who(r.tgId, r.name)).join(", "))) : "",
    low.length ? pick(`${key}l`, QUIZ_LOW(low.map((r) => who(r.tgId, r.name)).join(", "))) : "",
    absent.length ? pick(`${key}a`, QUIZ_ABSENT(absent.map((p) => who(Number(p.telegram_id), p.full_name)).join(", "))) : "",
  ].filter(Boolean);
  const layout = pick(`${key}x`, [0, 1, 2]);
  const head = `<b>${pick(key, QUIZ_HEAD)}</b>`;
  const lines = layout === 1 ? [head, "", ...blocks.flatMap((b) => [b, ""]), table || "Bugun hech kim javob bermadi."]
    : layout === 2 ? [head, "", table || "Bugun hech kim javob bermadi.", "", ...[...blocks].reverse().flatMap((b) => [b, ""])]
    : [head, "", table || "Bugun hech kim javob bermadi.", "", ...blocks.flatMap((b) => [b, ""])];
  await botApi()?.call("sendMessage", {
    chat_id: g.tg_chat_id, parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: "📈 Natijam va xatolarim", url: appLink(g) }]] },
    text: lines.join("\n").trim(),
  }).catch(failed("tick quiz result"));
  // Ketma-ket 3 quizga kelmaganlar — ustozga (bir kunda bir marta)
  const { data: last } = await admin.from("group_quizzes").select("id").eq("group_id", g.id).eq("status", "done").order("day", { ascending: false }).limit(3);
  if (absent.length && (last ?? []).length === 3) {
    const { data: ans } = await admin.from("group_quiz_answers").select("tg_user_id, group_quiz_polls!inner(quiz_id)").in("group_quiz_polls.quiz_id", (last ?? []).map((x) => x.id)).returns<{ tg_user_id: number }[]>();
    const seen = new Set((ans ?? []).map((x) => Number(x.tg_user_id)));
    const gone = absent.filter((p) => !seen.has(Number(p.telegram_id)));
    if (gone.length && (await once(`quizabs3:${g.id}:${q.id}`))) await notifyUser(g.teacher_id, `🚨 <b>${esc(g.name)}</b>: ketma-ket 3 ta jonli quizga kelmaganlar — ${gone.map((p) => esc(cleanName(p.full_name))).join(", ")}.`, undefined, [], "group");
  }
  // Har ishtirokchiga shaxsan: baho, o'rin, xato qilgan hujjatlari va ertangi quizgacha vazifa
  const { data: profs } = await admin.from("profiles").select("id, telegram_id").in("telegram_id", ranking.map((r) => r.tgId));
  const byTg = new Map((profs ?? []).map((p) => [Number(p.telegram_id), p.id as string]));
  const { data: wrong } = await admin.from("group_quiz_answers").select("tg_user_id, group_quiz_polls!inner(quiz_id, question)").eq("group_quiz_polls.quiz_id", q.id).eq("is_correct", false)
    .returns<{ tg_user_id: number; group_quiz_polls: { question: string } }[]>();
  const docName = await docTitles();
  const pool = await quizBank();
  for (const [i, r] of ranking.entries()) {
    const pct = r.ok / q.total;
    const grade = pct >= 0.9 ? "a’lo" : pct >= 0.6 ? "yetarli emas" : "yomon natija";
    const docs = [...new Set((wrong ?? []).filter((w) => Number(w.tg_user_id) === r.tgId).flatMap((w) => bankDocs(w.group_quiz_polls.question, pool)))].map((d) => `№${d} ${docName.get(d) ?? ""}`.trim());
    const text = [
      `🧠 <b>Jonli quiz: ${r.ok}/${q.total} — ${grade}</b>`,
      `${i + 1}-o‘rin (${ranking.length} kishi). ${r.n >= half ? "Davomat hisoblandi." : `Davomat hisoblanmadi: ${r.n}/${q.total} javob.`}`,
      ...(docs.length ? ["", `Xato qilgan mavzularingiz: ${docs.join("; ")}. Shu hujjatlarning o‘qish materialini qayta o‘qing.`] : []),
      ...(pct < 1 ? ["", "Ertangi quizgacha vazifa: xato savollarni ilovada ochib, izohini o‘qing va qayta yeching."] : []),
    ].join("\n");
    const uid = byTg.get(r.tgId);
    if (uid) await notifyUser(uid, text, { text: "❌ Xatolarni ko‘rish", path: `/app/dars/quiz/${q.id}` }, [], "group");
  }
}

let docCache: Map<number, string> | null = null;
async function docTitles(): Promise<Map<number, string>> {
  if (docCache) return docCache;
  const { data } = await db().from("documents").select("number, short_title");
  return (docCache = new Map((data ?? []).map((d) => [Number(d.number), d.short_title as string])));
}

/** 20:50 — har a'zoga shaxsan «10 daqiqadan keyin quiz» (8-poll 04.11: kichik guruhlarda qatnashish yo'q edi) */
async function quizCall(g: CourseGroup, day: string): Promise<void> {
  if (!(await once(`quizcall:${g.id}:${day}`))) return;
  const staff = await staffTg(g);
  const chat = `https://t.me/c/${String(g.tg_chat_id).replace(/^-100/, "")}`;
  for (const s of await students(g, staff)) await notifyUser(s.user_id, pick(`${day}${g.id}`, QUIZ_CALL), undefined, [[{ text: "👥 Guruhga o‘tish", url: chat }]], "group").catch(() => {});
}

// ─────────────────────────── Juma reytingi ───────────────────────────

export async function fridayRating(g: CourseGroup, day: string): Promise<void> {
  const [all, { data: debts }, staff, users] = await Promise.all([weekRating(g.id, weekStart(day)), db().rpc("group_debts", { p_group: g.id }), staffTg(g), tgUsernames(g)]);
  const debtRows = (debts ?? []) as { user_id: string; full_name: string }[];
  const ids = [...new Set([...all.map((r) => r.userId), ...debtRows.map((r) => r.user_id)])];
  const { data: profs } = ids.length ? await db().from("profiles").select("id, telegram_id").in("id", ids) : { data: [] };
  const tgOf = new Map((profs ?? []).map((p) => [p.id as string, p.telegram_id ? Number(p.telegram_id) : null]));
  const isStaff = (uid: string) => staff.has(Number(tgOf.get(uid)));
  const nm = (uid: string, full: string) => cleanName(full, users.get(Number(tgOf.get(uid))));
  const rows = all.filter((r) => r.total > 0 && !isStaff(r.userId));
  const medal = ["🥇", "🥈", "🥉"];
  const top = rows.slice(0, 3);
  const debtors = [...new Set(debtRows.filter((r) => !isStaff(r.user_id)).map((r) => nm(r.user_id, r.full_name)))];
  // Ball/foiz yo'q (08.10): faqat yulduzlar, qolganlarga da'vat, qarzi borlar ismi bilan
  const text = [
    "⭐ <b>Haftaning yulduzlari</b>",
    "",
    ...(top.length ? top.map((r, i) => `${medal[i]} ${esc(nm(r.userId, r.name))}`) : ["Bu hafta hali natija yo‘q."]),
    ...(top.length ? ["", `${top.length === 1 ? "Unga" : top.length === 2 ? "Ikkalasiga" : "Uchalasiga"} «Hafta yulduzi» nishoni berildi. Talabalar, kelasi hafta bu ro‘yxatda sizni ko‘rmoqchimiz!`] : []),
    ...(debtors.length ? ["", `<b>Qarzi borlar:</b> ${debtors.map(esc).join(", ")}. Dam olish kunlarida albatta yopib qo‘ying!`] : []),
  ].join("\n");
  const sent = await postAndPin(g, day, "rating", text, false);
  if (sent) {
    await db().from("user_badges").upsert(top.map((r) => ({ user_id: r.userId, badge_code: "week_star" })), { onConflict: "user_id,badge_code", ignoreDuplicates: true });
  }
}

/** Kunning barcha topshiriqlarini birinchi yopgan o'quvchi (oxirgi topshiriqni tugatgan vaqti bo'yicha) */
async function dayHero(taskIds: number[], doneUserIds: string[]): Promise<{ userId: string; time: string } | null> {
  if (!taskIds.length || !doneUserIds.length) return null;
  const { data } = await db().from("attempts").select("user_id, assignment_id, finished_at").in("assignment_id", taskIds).in("user_id", doneUserIds).not("finished_at", "is", null);
  const first = new Map<string, number>(); // user|task → eng erta tugatgan vaqt
  for (const a of data ?? []) {
    const k = `${a.user_id}|${a.assignment_id}`, t = Date.parse(a.finished_at as string);
    if (!first.has(k) || t < first.get(k)!) first.set(k, t);
  }
  let best: { userId: string; at: number } | null = null;
  for (const u of doneUserIds) {
    const times = taskIds.map((id) => first.get(`${u}|${id}`));
    if (times.some((t) => t === undefined)) continue;
    const at = Math.max(...(times as number[]));
    if (!best || at < best.at) best = { userId: u, at };
  }
  return best && { userId: best.userId, time: new Date(best.at).toLocaleTimeString("ru-RU", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" }) };
}

// ─────────────────────────── Dam olish kuni (topshiriqsiz kun): 10:00 savol · 19:00 reja ───────────────────────────

/** Guruh o'quvchilari (ustoz/adminlarsiz, takrorlarsiz) */
async function students(g: CourseGroup, staff: Set<number>) {
  const { data } = await db().from("group_members").select("user_id, profiles!inner(full_name, telegram_id)").eq("group_id", g.id)
    .returns<{ user_id: string; profiles: { full_name: string; telegram_id: number | null } }[]>();
  return dedupe((data ?? []).map((m) => ({ user_id: m.user_id, full_name: m.profiles.full_name, telegram_id: m.profiles.telegram_id }))).filter((r) => !staff.has(Number(r.telegram_id)));
}

/** Izohni Telegram quiz chegarasiga (200 belgi) gap oxirida qisqartirish */
function shortExplain(s: string, max = 200): string {
  const parts = s.replace(/\s+/g, " ").split(/(?<=[.!?»])\s+/);
  let out = "";
  for (const p of parts) { if ((out + " " + p).trim().length > max) break; out = (out + " " + p).trim(); }
  return out || s.slice(0, max - 1) + "…";
}

/** 10:00 — so'nggi hafta mavzularidan bitta savol (quiz poll), bir guruhda takrorlanmaydi */
export async function weekendQuiz(g: CourseGroup, day: string): Promise<void> {
  const since = new Date(Date.parse(`${day}T00:00:00Z`) - 7 * 86400_000).toISOString().slice(0, 10);
  const { data: asg } = await db().from("assignments").select("doc_numbers, course_items!inner(day)").eq("group_id", g.id).gte("course_items.day", since).lte("course_items.day", day)
    .returns<{ doc_numbers: number[] | null }[]>();
  const docs = [...new Set((asg ?? []).flatMap((a) => a.doc_numbers ?? []))];
  if (!docs.length) return;
  const { data: qs } = await db().from("questions").select("id, stem, payload, answer, explanation, documents!inner(number)").in("documents.number", docs)
    .eq("type", "single").eq("status", "published").limit(200)
    .returns<{ id: number; stem: string; payload: { options?: string[]; statements?: string[] }; answer: { index?: number }; explanation: string | null }[]>();
  const pool = (qs ?? []).filter((q) => !q.payload.statements && q.payload.options?.length && q.payload.options.length <= 10 && q.payload.options.every((o) => o.length <= 100)
    && q.stem.length <= 300 && typeof q.answer.index === "number" && q.explanation);
  pool.sort((a, b) => ((a.id * 7919 + day.length * 31 + [...day].reduce((s, c) => s + c.charCodeAt(0), 0)) % 997) - ((b.id * 7919 + day.length * 31 + [...day].reduce((s, c) => s + c.charCodeAt(0), 0)) % 997));
  let q: (typeof pool)[number] | undefined;
  for (const c of pool) if (await once(`wkq:${g.id}:${c.id}`)) { q = c; break; }
  if (!q) return;
  const api = botApi();
  if (!api) return;
  const { error } = await db().from("group_posts").insert({ group_id: g.id, day, kind: "weekend_quiz" });
  if (error) return;
  const head = [
    `☕ <b>${pick(day, ["Dam olish kuni savoli, A+ chilarim!", "Bitta savol, azizlarim!", "Choy bilan bitta savol!"])}</b>`,
    await everyone(g),
    "",
    "O‘tgan darslardan. Javobni pastdagi so‘rovnomada belgilang, izoh javobdan keyin ochiladi.",
  ].join("\n");
  try {
    await api.call("sendMessage", { chat_id: g.tg_chat_id, text: head, parse_mode: "HTML", link_preview_options: { is_disabled: true } });
    const m = await api.call<{ message_id: number }>("sendPoll", {
      chat_id: g.tg_chat_id, question: q.stem, options: q.payload.options!.map((text) => ({ text })), type: "quiz", is_anonymous: false,
      correct_option_id: q.answer.index, explanation: shortExplain(q.explanation!),
    });
    await db().from("group_posts").update({ message_id: m.message_id }).eq("group_id", g.id).eq("day", day).eq("kind", "weekend_quiz");
  } catch (e) {
    console.error("weekend quiz", (e as Error).message);
    await db().from("group_posts").delete().eq("group_id", g.id).eq("day", day).eq("kind", "weekend_quiz");
  }
}

/** 19:00 — ertangi dars mavzusi, bugun muddati tugaydiganlar va qarzlar (ismi bilan) */
export async function weekendPlan(g: CourseGroup, day: string): Promise<void> {
  const admin = db();
  const { data: gc } = await admin.from("group_courses").select("plan_id, shift_days").eq("group_id", g.id).maybeSingle<{ plan_id: number; shift_days: number }>();
  if (!gc) return;
  const shifted = (d: string, k: number) => new Date(Date.parse(`${d}T00:00:00Z`) + k * gc.shift_days * 86400_000).toISOString().slice(0, 10);
  const { data: next } = await admin.from("course_items").select("day, title").eq("plan_id", gc.plan_id).gt("day", shifted(day, -1)).order("day").limit(3)
    .returns<{ day: string; title: string }[]>();
  const nextDay = next?.[0]?.day;
  if (!nextDay) return; // reja tugagan (imtihon arafasi) — «ertaga 06:00 da dars» deyilmasin
  const topic = next?.find((i) => i.day === nextDay && /^(Kunlik test|Uy vazifasi):/.test(i.title))?.title.replace(/^(Kunlik test|Uy vazifasi):\s*/, "") ?? next?.[0]?.title;
  const staff = await staffTg(g);
  const users = await tgUsernames(g);
  const studs = await students(g, staff);
  const who = (r: (typeof studs)[number]) => (r.telegram_id ? mention(Number(r.telegram_id), cleanName(r.full_name, users.get(Number(r.telegram_id)))) : esc(cleanName(r.full_name)));
  // Bugun 23:59 da muddati tugaydigan topshiriqlar — hali yopmaganlar
  const { data: dueToday } = await admin.from("assignments").select("id, title").eq("group_id", g.id)
    .gte("due_at", `${day}T00:00:00+05:00`).lte("due_at", `${day}T23:59:59+05:00`).returns<{ id: number; title: string }[]>();
  const open: string[] = [];
  let firstDue: number | null = null;
  for (const a of dueToday ?? []) {
    const { data: fin } = await admin.from("attempts").select("user_id").eq("assignment_id", a.id).not("finished_at", "is", null);
    const doneSet = new Set((fin ?? []).map((f) => f.user_id as string));
    const miss = studs.filter((r) => !doneSet.has(r.user_id));
    if (miss.length) { open.push(`${esc(a.title.replace(/^(Uy vazifasi|Kunlik test)\s*[:·—-]\s*/i, ""))}: ${miss.map(who).join(", ")}`); firstDue ??= a.id; }
  }
  const { data: debts } = await admin.rpc("group_debts", { p_group: g.id });
  const debtIds = new Set(((debts ?? []) as { user_id: string }[]).map((d) => d.user_id));
  const debtors = studs.filter((r) => debtIds.has(r.user_id));
  if (!topic && !open.length && !debtors.length) return;
  const text = [
    `🗓 <b>${nextDay ? `${dayLabel(nextDay)}: yangi dars` : "Ertangi reja"}</b>`,
    await everyone(g, staff),
    "",
    ...(topic ? [`Mavzu: ${esc(topic)}. Materialni bugun bir ko‘rib qo‘ysangiz, ertaga oson bo‘ladi.`] : []),
    ...(open.length ? ["", "<b>Bugun 23:59 gacha yopilsin:</b>", ...open] : []),
    ...(debtors.length ? ["", `<b>Qarzi borlar:</b> ${debtors.map(who).join(", ")}. Dam olish kuni eng qulay vaqt, yopib qo‘ying.`] : []),
    "",
    pick(day, ["Dam olishingiz yaxshi o‘tsin, ertaga 06:00 da ko‘rishamiz.", "Yaxshi dam oling, ertaga yangi kuch bilan boshlaymiz.", "Ertaga 06:00 da dars posti chiqadi, kutib turing."]),
  ].join("\n");
  await postAndPin(g, day, "weekend_plan", text, false, firstDue ? "▶️ Topshiriqni ochish" : "📖 Dars", firstDue ? taskLink(firstDue) : appLink(g));
}

// ─────────────────────────── SUPER: ustoz shaxsiy e'tibori (lib/care.ts) ───────────────────────────

/** Juma 19:00 — «Ustozga savol»: shu postga reply qilingan savollar yig'iladi, yakshanba ovozli javob */
export async function careAskPost(g: CourseGroup, day: string): Promise<void> {
  const text = [
    "🎙 <b>Ustozga savol: haftalik ovozli javob</b>",
    await everyone(g),
    "",
    "Hafta davomida tushunmay qolgan joyingiz bo‘ldimi? Qaysi modda, qaysi savol, qaysi yozma javob, farqi yo‘q.",
    "<b>Shu xabarga javob (reply) qilib yozing.</b> Hammasini yig‘ib, dam olish kuni ovozli xabarda javob beraman.",
  ].join("\n");
  await postAndPin(g, day, "care_ask", text, false, "📖 Dars");
}

/** Har tick: SUPER guruhlari uchun qoralamalar va eslatmalar (vaqtga qarab) */
async function careTick(groups: CourseGroup[], now: ReturnType<typeof uzNow>, out: Record<string, unknown>): Promise<void> {
  const care = groups.filter((g) => g.personal_care);
  if (!care.length) return;
  // Yozma javob qoralamasi: har 10 daqiqalik oraliqda bir marta, 1 tadan (AI), 07:00–20:50 va 22:00–23:59 (21:00 quiz vaqtini band qilmaydi)
  if (now.h >= 7 && !(now.mins >= 20 * 60 + 50 && now.mins < 22 * 60)) {
    for (const g of care) {
      if (!(await once(`carew:${g.id}:${now.day}:${now.h}:${Math.floor(now.m / 10)}`))) continue;
      const staff = await staffTg(g);
      const { data: ps } = staff.size ? await db().from("profiles").select("id").in("telegram_id", [...staff]) : { data: [] };
      out.careWritten = await draftWritten(g, new Set((ps ?? []).map((p) => p.id as string))).catch(failed("care written"));
    }
  }
  // Yakshanba 17:00 — haftalik hisobot qoralamalari (18:00 gacha ustoz tasdiqlaydi)
  if (now.dow === 0 && now.mins >= 17 * 60 && now.mins < 17 * 60 + 30) {
    for (const g of care) out.careWeekly = await draftWeekly(g, now.day, await students(g, await staffTg(g))).catch(failed("care weekly"));
  }
  // Yakshanba 18:00 — hisobotlar hali yuborilmagan bo'lsa, ustozga eslatma
  if (now.dow === 0 && now.mins >= 18 * 60 && now.mins < 18 * 60 + 30) {
    for (const g of care) {
      if (!(await once(`carewk18:${g.id}:${now.day}`))) continue;
      const { count } = await db().from("care_reviews").select("id", { count: "exact", head: true }).eq("group_id", g.id).eq("kind", "hafta").eq("status", "draft");
      if (count) await notifyUser(g.teacher_id, `⏰ <b>${esc(g.name)}: ${count} ta haftalik hisobot hali yuborilmagan</b>\n\nO‘quvchilar kutyapti, ko‘rib chiqib yuboring.`, { text: "📊 Hisobotlar", path: `/ustoz/vazifa?g=${g.id}` }, [], "group");
    }
  }
  // Juma 19:00 — «Ustozga savol» posti; shanba 12:00 — savollar ustozga; yakshanba 12:00 — javob berilmagan bo'lsa eslatma
  if (now.dow === 5 && now.mins >= 19 * 60 && now.mins < 19 * 60 + 30) for (const g of care) await careAskPost(g, now.day).catch(failed("care ask"));
  if ((now.dow === 6 || now.dow === 0) && now.mins >= 12 * 60 && now.mins < 12 * 60 + 30) {
    for (const g of care) if (await once(`careq:${g.id}:${now.day}`)) await questionsDigest(g, now.dow === 0).catch(failed("care digest"));
  }
}

// ─────────────────────────── Yordamchi ───────────────────────────

/** Muddati kelgan bot xabarlarini o'chirish (yangi a'zoga salom) */
export async function processDeletions(): Promise<void> {
  const admin = db();
  const { data } = await admin.from("bot_deletions").select("chat_id, message_id").lte("delete_at", new Date().toISOString()).limit(50);
  for (const d of data ?? []) {
    await botApi()?.call("deleteMessage", { chat_id: d.chat_id, message_id: d.message_id }).catch(() => {});
    await admin.from("bot_deletions").delete().eq("chat_id", d.chat_id).eq("message_id", d.message_id);
  }
}

/** Yangi a'zoga qisqa salom + tugma; 1 daqiqadan keyin o'chiriladi */
export async function greetNewMember(chatId: number, u: TgUser): Promise<void> {
  const g = await groupByChat(chatId);
  const api = botApi();
  if (!g || !api || u.is_bot) return;
  try {
    // 09.10: salom guruhda qoladi (o'chmaydi) + bot shaxsan yozadi
    await api.call("sendMessage", {
      chat_id: chatId, parse_mode: "HTML", reply_markup: appButton(g),
      text: `👋 <b>Xush kelibsiz, ${mention(u.id, cleanName(nameOf(u), u.username))}!</b>\n\nTanishtiruv guruh tepasida qadalgan postda. Bugungi dars va topshiriqlar pastdagi tugmada 👇`,
    });
    const { data: p } = await db().from("profiles").select("id").eq("telegram_id", u.id).maybeSingle<{ id: string }>();
    if (p) await notifyUser(p.id, `👋 <b>${esc(cleanName(nameOf(u), u.username))}, «${esc(g.name)}» guruhiga xush kelibsiz!</b>\n\nKunlik tartib: ${eveningHour(g) === 21 ? "06:00 dars · 09:00 test · 14:00 vazifa · 21:00 nazorat" : "06:00 dars · 09:00 test · 14:00 vazifa · 20:00 hisob · 21:00 quiz"}.\nBoshlash uchun bugungi darsni oching 👇`, { text: "📖 Bugungi dars", path: "/app/dars" }, [], "group");
  } catch (e) {
    console.error("greet", (e as Error).message);
  }
}

/** Har daqiqalik tick: vaqtga qarab barcha kurs guruhlari uchun ishlar */
export async function runTick(d = new Date()): Promise<Record<string, unknown>> {
  const now = uzNow(d);
  const out: Record<string, unknown> = { at: `${now.day} ${now.h}:${String(now.m).padStart(2, "0")}` };
  await processDeletions().catch(() => {});
  const groups = await courseGroups();
  // 06:00 — topshiriqlar ochiladi (idempotent), keyin guruh posti
  if (now.mins >= 6 * 60 && now.mins < 6 * 60 + 30) {
    if (await once(`open:${now.day}`)) out.opened = await openCourseDay();
    const deadline = Date.now() + 40_000;
    for (const g of groups) await morningPost(g, now.day, deadline).catch(failed("tick morning"));
  }
  // 09:00 kunlik test · 10:00 modul/haftalik · 14:00 uy vazifasi — har biri alohida post, aynan shu topshiriq havolasi bilan
  for (const hour of [...new Set(Object.values(TASK_HOUR))]) {
    if (now.mins >= hour * 60 && now.mins < hour * 60 + 30) for (const g of groups) await taskPosts(g, now.day, hour).catch(failed("tick task post"));
  }
  // 12:00 — Telegram guruhida yo'q platforma a'zolariga shaxsiy havola
  if (now.mins >= 12 * 60 && now.mins < 12 * 60 + 10 && (await once(`invite:${now.day}`))) {
    for (const g of groups) out.invited = await inviteMissing(g).catch(() => 0);
  }
  // 20:00 — guruhda bajarmaganlar, shaxsiy eslatma, qarzlar; juma — reyting.
  // 20.12 (Sultan, 31-poll): A+ BAHOR oqimlarida nazorat 21:00 da (shaxsiy eslatma 20:00 da qoladi — nazoratdan 1 soat oldin)
  if (now.mins >= 20 * 60 && now.mins < 20 * 60 + 30) {
    for (const g of groups.filter((x) => eveningHour(x) === 20)) await eveningPost(g, now.day).catch(failed("tick evening"));
    if (await once(`pending:${now.day}`)) {
      out.pending = await remindCoursePending();
      for (const g of groups.filter((x) => eveningHour(x) === 20)) await debtReminders(g).catch(failed("tick debts"));
    }
  }
  if (now.mins >= 21 * 60 && now.mins < 21 * 60 + 30) {
    const late = groups.filter((x) => eveningHour(x) === 21);
    for (const g of late) await eveningPost(g, now.day).catch(failed("tick evening 21"));
    if (late.length && (await once(`pending21:${now.day}`))) for (const g of late) await debtReminders(g).catch(failed("tick debts 21"));
  }
  // Juma 20:20 — reyting (20:00 hisobidan alohida, keyin)
  if (now.dow === 5 && now.mins >= 20 * 60 + 20 && now.mins < 20 * 60 + 50) for (const g of groups) await fridayRating(g, now.day).catch(failed("tick rating"));
  // Topshiriqsiz kun (dam olish): 10:00 savol, 19:00 ertangi reja va qarzlar
  if ((now.mins >= 10 * 60 && now.mins < 10 * 60 + 30) || (now.mins >= 19 * 60 && now.mins < 19 * 60 + 30)) {
    for (const g of groups) {
      if ((await dayTasks(g.id, now.day)).tasks.length) continue;
      await (now.h === 10 ? weekendQuiz(g, now.day) : weekendPlan(g, now.day)).catch(failed("tick weekend"));
    }
  }
  if (!(await paused("care"))) await careTick(groups, now, out).catch(failed("care tick"));
  // 10:00 — Hamjamiyat guruhida kun savoli (bir marta)
  if (now.mins >= 10 * 60 && now.mins < 10 * 60 + 30) out.community = await dailyCommunityPost(now.day).catch(() => false);
  // 20:55–21:59 — jonli quiz
  if (now.mins >= 20 * 60 + 55 && now.mins < 22 * 60) {
    for (const g of groups) await quizTick(g, now).catch(failed("tick quiz"));
  } else {
    // Ustoz paneldan qo'lda boshlagan quiz — istalgan vaqtda davom etadi
    const { data: running } = await db().from("group_quizzes").select("group_id").eq("status", "running").eq("day", now.day).not("group_id", "is", null);
    const ids = new Set((running ?? []).map((r) => Number(r.group_id)));
    for (const g of groups.filter((x) => ids.has(x.id))) await quizTick(g, now).catch(failed("tick quiz"));
  }
  return out;
}

/**
 * To'liq solishtirish (ustoz tugmasi / boshlang'ich sinxron): platformadagi hamma Telegram hisoblarini guruhda tekshiradi —
 * TG guruhda bo'lganlar platforma guruhiga qo'shiladi, platforma a'zosi TG'da bo'lmasa — shaxsiy havola.
 */
export async function fullSync(groupId: number, scanAll = false): Promise<{ checked: number; added: number; invited: number }> {
  const admin = db();
  const { data: g } = await admin.from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("id", groupId).maybeSingle<CourseGroup>();
  if (!g?.tg_chat_id) return { checked: 0, added: 0, invited: 0 };
  const before = (await admin.from("group_members").select("user_id", { count: "exact", head: true }).eq("group_id", g.id)).count ?? 0;
  let checked = 0;
  if (scanAll) {
    // Butun platforma: kim shu Telegram guruhida (getChatMember ~25/s)
    for (let from = 0; ; from += 1000) {
      const { data } = await admin.from("profiles").select("telegram_id").not("telegram_id", "is", null).range(from, from + 999);
      for (const p of data ?? []) {
        await inTgGroup(g.tg_chat_id, Number(p.telegram_id));
        checked++;
        await sleep(40);
      }
      if (!data || data.length < 1000) break;
    }
  } else {
    // Ko'rilgan TG a'zolari va platforma a'zolari
    const { data: tg } = await admin.from("tg_group_members").select("tg_user_id").eq("chat_id", g.tg_chat_id).in("status", ["member", "admin"]);
    for (const t of tg ?? []) {
      await inTgGroup(g.tg_chat_id, Number(t.tg_user_id));
      checked++;
    }
  }
  const invited = await inviteMissing(g);
  const after = (await admin.from("group_members").select("user_id", { count: "exact", head: true }).eq("group_id", g.id)).count ?? 0;
  return { checked, added: after - before, invited };
}
