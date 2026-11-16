"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { esc } from "@/lib/bot/api";
import { broadcast } from "@/lib/bot/broadcast";
import { openApp } from "@/lib/bot/handler";
import { botApi, notifyUser } from "@/lib/bot/server";
import { markBotBlocked } from "@/lib/bot-blocked";
import { logAdmin } from "@/lib/admin-log";
import { requireRole } from "@/lib/auth";
import { fmtWhen } from "@/lib/dates";
import { env } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const Input = z.object({
  title: z.string().trim().min(3).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  duration: z.coerce.number().int().min(5).max(180),
  count: z.coerce.number().int().min(5).max(50),
  topic: z.string().regex(/^[a-z0-9-]{0,80}$/),
  premium: z.boolean(),
  announce: z.boolean(),
});

export async function createContest(form: FormData) {
  await requireRole("admin");
  const parsed = Input.safeParse({
    title: form.get("title"),
    date: form.get("date"),
    time: form.get("time"),
    duration: form.get("duration"),
    count: form.get("count"),
    topic: form.get("topic") ?? "",
    premium: form.get("premium") === "on",
    announce: form.get("announce") === "on",
  });
  if (!parsed.success) redirect(`/admin/musobaqalar?xato=${encodeURIComponent(parsed.error.issues[0]?.message ?? "forma")}`);
  const d = parsed.data;
  const admin = createSupabaseAdmin();

  const startsAt = new Date(`${d.date}T${d.time}:00+05:00`); // Toshkent vaqti
  const endsAt = new Date(startsAt.getTime() + d.duration * 60_000);
  let topicId: number | null = null;
  if (d.topic) {
    const { data: t } = await admin.from("topics").select("id").eq("slug", d.topic).maybeSingle<{ id: number }>();
    topicId = t?.id ?? null;
  }
  const { data: ids } = await admin.rpc("contest_pick", { p_n: d.count, p_topic: topicId });
  if (!(ids as number[] | null)?.length) redirect("/admin/musobaqalar?xato=savol");

  const { data: c, error } = await admin
    .from("contests")
    .insert({ title: d.title, question_ids: ids, starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(), is_premium: d.premium, topic_id: topicId })
    .select("id")
    .single<{ id: number }>();
  if (error || !c) redirect("/admin/musobaqalar?xato=server");

  let sent = 0;
  const api = botApi();
  if (d.announce && api) {
    const { data: rec } = await admin.from("profiles").select("telegram_id").eq("bot_enabled", true).not("telegram_id", "is", null)
      .returns<{ telegram_id: number }[]>();
    const site = env().NEXT_PUBLIC_SITE_URL;
    const res = await broadcast(api, (rec ?? []).map((r) => ({ telegram_id: Number(r.telegram_id) })), () => ({
      html: `🏁 <b>Yangi musobaqa: ${esc(d.title)}</b>\n\n🗓 ${esc(fmtWhen(startsAt.toISOString()))}, ${d.duration} daqiqa · ${ids!.length} savol${d.premium ? " · Premium" : ""}\nG'oliblar nishon oladi 🥇`,
      opts: { reply_markup: { inline_keyboard: openApp(site, "Batafsil", `/app/musobaqa/${c.id}`) } },
    }));
    sent = res.sent;
    await markBotBlocked(res.blocked, "contest");
  }
  revalidatePath("/admin/musobaqalar");
  redirect(`/admin/musobaqalar?yaratildi=${c.id}&yuborildi=${sent}`);
}

/** Hali boshlanmagan musobaqani tahrirlash: nomi, vaqti, davomiyligi */
export async function updateContest(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const d = z.object({ title: z.string().trim().min(3).max(80), date: Input.shape.date, time: Input.shape.time, duration: Input.shape.duration })
    .parse({ title: form.get("title"), date: form.get("date"), time: form.get("time"), duration: form.get("duration") });
  const admin = createSupabaseAdmin();
  const { data: c } = await admin.from("contests").select("starts_at").eq("id", id).maybeSingle<{ starts_at: string }>();
  if (!c || Date.parse(c.starts_at) <= Date.now()) redirect("/admin/musobaqalar?xato=Boshlangan musobaqani tahrirlab bo‘lmaydi");
  const starts = new Date(`${d.date}T${d.time}:00+05:00`);
  await admin.from("contests").update({ title: d.title, starts_at: starts.toISOString(), ends_at: new Date(starts.getTime() + d.duration * 60_000).toISOString() }).eq("id", id);
  await logAdmin(userId, "contest_update", id, { name: d.title });
  revalidatePath("/admin/musobaqalar");
}

/** Bekor qilish: ishtirokchisiz — o'chiriladi; ketayotgan bo'lsa — hozir yakunlanadi */
export async function cancelContest(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const admin = createSupabaseAdmin();
  const { count } = await admin.from("contest_entries").select("*", { count: "exact", head: true }).eq("contest_id", id);
  if (!count) await admin.from("contests").delete().eq("id", id);
  else await admin.from("contests").update({ ends_at: new Date().toISOString() }).eq("id", id).gt("ends_at", new Date().toISOString());
  await logAdmin(userId, count ? "contest_end" : "contest_delete", id);
  revalidatePath("/admin/musobaqalar");
}

/** G'olib(lar)ga (1-o'rin) qo'lda sovrin: N kun Premium + xabar */
export async function giftWinners(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const days = z.coerce.number().int().min(1).max(90).parse(form.get("days"));
  const admin = createSupabaseAdmin();
  const { data: c } = await admin.from("contests").select("title").eq("id", id).maybeSingle<{ title: string }>();
  const { data: w } = await admin.from("contest_entries").select("user_id").eq("contest_id", id).eq("rank", 1).returns<{ user_id: string }[]>();
  for (const x of w ?? []) {
    await admin.rpc("add_premium_days", { p_user: x.user_id, p_days: days, p_source: "prize" });
    await notifyUser(x.user_id, `🏆 <b>«${esc(c?.title ?? "Musobaqa")}» g‘olibi — tabriklaymiz!</b>\n\n🎁 Sovrin: <b>+${days} kun Premium</b> hisobingizga qo‘shildi.`, { text: "💎 Premium", path: "/app/premium" }, [], "pay");
  }
  await logAdmin(userId, "contest_prize", id, { days, sent: w?.length ?? 0 });
  revalidatePath("/admin/musobaqalar");
}

/** Nusxa: shu sozlamalar bilan keyingi haftaga (savollar yangidan tanlanadi, e'lonsiz) */
export async function duplicateContest(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const admin = createSupabaseAdmin();
  const { data: c } = await admin.from("contests").select("title, starts_at, ends_at, is_premium, topic_id, question_ids")
    .eq("id", id).maybeSingle<{ title: string; starts_at: string; ends_at: string; is_premium: boolean; topic_id: number | null; question_ids: number[] }>();
  if (!c) return;
  const week = 7 * 86400_000;
  let st = Date.parse(c.starts_at) + week;
  while (st < Date.now()) st += week;
  const dur = Date.parse(c.ends_at) - Date.parse(c.starts_at);
  const { data: ids } = await admin.rpc("contest_pick", { p_n: c.question_ids.length || 20, p_topic: c.topic_id });
  const { data: n } = await admin.from("contests").insert({
    title: c.title.replace(/ \(nusxa\)$/, ""), question_ids: ids, starts_at: new Date(st).toISOString(), ends_at: new Date(st + dur).toISOString(), is_premium: c.is_premium, topic_id: c.topic_id,
  }).select("id").single<{ id: number }>();
  await logAdmin(userId, "contest_copy", n?.id ?? id, { from: id });
  revalidatePath("/admin/musobaqalar");
}

/** Boshlanmagan musobaqada bitta savolni boshqasiga almashtirish */
export async function replaceContestQuestion(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const qid = z.coerce.number().int().positive().parse(form.get("q"));
  const admin = createSupabaseAdmin();
  const { data: c } = await admin.from("contests").select("starts_at, topic_id, question_ids").eq("id", id)
    .maybeSingle<{ starts_at: string; topic_id: number | null; question_ids: number[] }>();
  if (!c || Date.parse(c.starts_at) <= Date.now()) return;
  for (let i = 0; i < 5; i++) {
    const { data } = await admin.rpc("contest_pick", { p_n: 5, p_topic: c.topic_id });
    const fresh = ((data ?? []) as number[]).find((x) => !c.question_ids.includes(Number(x)));
    if (fresh) {
      await admin.from("contests").update({ question_ids: c.question_ids.map((x) => (Number(x) === qid ? Number(fresh) : x)) }).eq("id", id);
      await logAdmin(userId, "contest_question", id, { from: qid, to: fresh });
      break;
    }
  }
  revalidatePath("/admin/musobaqalar");
}
