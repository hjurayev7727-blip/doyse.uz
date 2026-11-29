"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { can, requirePerm, requireUser } from "@/lib/auth";
import { esc } from "@/lib/bot/api";
import { botApi, notifyUser } from "@/lib/bot/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type GroupFormState = { ok: boolean; message: string } | null;
const CODES = ["oy", "imtihon", "uch"] as const;

/** Guruhni boshqara oladimi: «groups» huquqi yoki shu guruh ustozi (cheklangan amallar) */
async function groupAccess(groupId: number) {
  const ctx = await requireUser();
  const { data: g } = await createSupabaseAdmin().from("groups").select("id, name, teacher_id").eq("id", groupId).maybeSingle<{ id: number; name: string; teacher_id: string }>();
  if (!g) throw new Error("Guruh topilmadi");
  const full = can(ctx.profile, "groups");
  if (!full && g.teacher_id !== ctx.userId) throw new Error("Ruxsat yo‘q");
  return { ...ctx, group: g, full };
}

/** Ustozni aniqlash: ro'yxatdan tanlangan id yoki @username/telefon; o'quvchi bo'lsa — ustoz qilinadi */
async function resolveTeacher(form: FormData, actor: string): Promise<{ id: string } | { error: string }> {
  const admin = createSupabaseAdmin();
  const other = String(form.get("teacher_q") ?? "").trim().replace(/^@/, "");
  let id = String(form.get("teacher") ?? "");
  if (other) {
    const digits = other.replace(/\D/g, "");
    const q = admin.from("profiles").select("id").limit(2);
    const { data } = await (digits.length >= 9 ? q.like("phone", `%${digits.slice(-9)}`) : q.ilike("telegram_username", other)).returns<{ id: string }[]>();
    if (!data?.length) return { error: "Bunday foydalanuvchi topilmadi (@username yoki telefon)" };
    if (data.length > 1) return { error: "Bir nechta mos keldi — aniqroq yozing" };
    id = data[0].id;
  }
  if (!z.uuid().safeParse(id).success) return { error: "Ustozni tanlang" };
  const { data: p } = await admin.from("profiles").select("role").eq("id", id).maybeSingle<{ role: string }>();
  if (!p) return { error: "Ustoz topilmadi" };
  if (p.role === "student") {
    await admin.from("profiles").update({ role: "teacher" }).eq("id", id);
    await logAdmin(actor, "role", id, { role: "teacher" });
    await notifyUser(id, "🎓 Sizga Doyse · A+ platformasida <b>ustoz</b> vakolati berildi va guruh biriktirildi.", { text: "👥 Guruhlarim", path: "/ustoz" }, [], "group");
  }
  return { id };
}

function parseGroup(form: FormData) {
  const options = CODES.map((code, i) => ({
    code,
    title: String(form.get(`o${i}_title`) ?? "").trim(),
    price_uzs: Number(String(form.get(`o${i}_price`) ?? "").replace(/\D/g, "")),
    months: Number(form.get(`o${i}_months`) ?? 0),
    list_price_uzs: Number(String(form.get(`o${i}_list`) ?? "").replace(/\D/g, "")) || undefined,
    until: /^\d{4}-\d{2}-\d{2}$/.test(String(form.get(`o${i}_until`) ?? "")) ? String(form.get(`o${i}_until`)) : undefined,
  })).filter((o) => o.title && o.price_uzs >= 1000 && o.months >= 1 && o.months <= 12);
  const seats = String(form.get("seats") ?? "").trim();
  const tg = String(form.get("tg") ?? "");
  const plan = String(form.get("plan") ?? "");
  const share = String(form.get("share") ?? "").trim();
  const bd = Number(form.get("billing_day") ?? "");
  return {
    name: z.string().trim().min(2, "Guruh nomini yozing").max(80).safeParse(form.get("name")),
    seats: seats ? Math.min(1000, Math.max(1, Number(seats) || 0)) : null,
    options: options.length ? options : null,
    tg_chat_id: tg ? Number(tg) : null,
    plan: plan ? Number(plan) : null,
    share: share === "" ? undefined : Math.min(100, Math.max(0, Number(share) || 0)),
    grants_premium: form.get("premium") === "on",
    accepts_requests: form.get("accepts") === "on",
    billing_day: Number.isInteger(bd) && bd >= 1 && bd <= 28 ? bd : null,
  };
}

async function applyExtras(groupId: number, teacherId: string, g: ReturnType<typeof parseGroup>) {
  const admin = createSupabaseAdmin();
  if (g.tg_chat_id) {
    const { data: c } = await admin.from("bot_chats").select("title").eq("chat_id", g.tg_chat_id).maybeSingle<{ title: string | null }>();
    await admin.from("groups").update({ tg_title: c?.title ?? null }).eq("id", groupId);
  }
  if (g.plan) await admin.from("group_courses").upsert({ group_id: groupId, plan_id: g.plan }, { onConflict: "group_id" });
  else await admin.from("group_courses").delete().eq("group_id", groupId);
  if (g.share !== undefined) await admin.from("profiles").update({ teacher_share: g.share }).eq("id", teacherId);
}

export async function createGroup(_prev: GroupFormState, form: FormData): Promise<GroupFormState> {
  const { userId } = await requirePerm("groups");
  const g = parseGroup(form);
  if (!g.name.success) return { ok: false, message: g.name.error.issues[0].message };
  const t = await resolveTeacher(form, userId);
  if ("error" in t) return { ok: false, message: t.error };
  const { data, error } = await createSupabaseAdmin().from("groups").insert({
    name: g.name.data, teacher_id: t.id, seats: g.seats, options: g.options, tg_chat_id: g.tg_chat_id,
    grants_premium: g.grants_premium, accepts_requests: g.accepts_requests, billing_day: g.billing_day,
  }).select("id").single<{ id: number }>();
  if (error) return { ok: false, message: error.message };
  await applyExtras(data.id, t.id, g);
  await logAdmin(userId, "group_create", data.id, { name: g.name.data });
  await notifyUser(t.id, `👥 Sizga yangi guruh biriktirildi: <b>${esc(g.name.data)}</b>`, { text: "👥 Guruh", path: `/ustoz/guruh?g=${data.id}` }, [], "group");
  revalidatePath("/admin/guruhlar");
  redirect(`/admin/guruhlar/${data.id}`);
}

export async function updateGroup(_prev: GroupFormState, form: FormData): Promise<GroupFormState> {
  const { userId } = await requirePerm("groups");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const g = parseGroup(form);
  if (!g.name.success) return { ok: false, message: g.name.error.issues[0].message };
  const t = await resolveTeacher(form, userId);
  if ("error" in t) return { ok: false, message: t.error };
  const admin = createSupabaseAdmin();
  const { data: old } = await admin.from("groups").select("teacher_id").eq("id", id).maybeSingle<{ teacher_id: string }>();
  const { error } = await admin.from("groups").update({
    name: g.name.data, teacher_id: t.id, seats: g.seats, options: g.options, tg_chat_id: g.tg_chat_id,
    grants_premium: g.grants_premium, accepts_requests: g.accepts_requests, billing_day: g.billing_day,
  }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  await applyExtras(id, t.id, g);
  await logAdmin(userId, "group_update", id, old?.teacher_id !== t.id ? { teacher: "almashtirildi" } : {});
  if (old && old.teacher_id !== t.id) {
    await notifyUser(t.id, `👥 Sizga guruh biriktirildi: <b>${esc(g.name.data)}</b>`, { text: "👥 Guruh", path: `/ustoz/guruh?g=${id}` }, [], "group");
    await notifyUser(old.teacher_id, `«${esc(g.name.data)}» guruhi boshqa ustozga o‘tkazildi.`, undefined, [], "group");
  }
  revalidatePath(`/admin/guruhlar/${id}`);
  revalidatePath("/admin/guruhlar");
  return { ok: true, message: "Saqlandi" };
}

export async function archiveGroup(form: FormData) {
  const { userId } = await requirePerm("groups");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const on = form.get("on") === "1";
  await createSupabaseAdmin().from("groups").update({ archived_at: on ? new Date().toISOString() : null, ...(on ? { accepts_requests: false } : {}) }).eq("id", id);
  await logAdmin(userId, on ? "group_archive" : "group_unarchive", id);
  revalidatePath(`/admin/guruhlar/${id}`);
  revalidatePath("/admin/guruhlar");
}

/** A'zoni chiqarish (ustoz ham o'z guruhida) */
export async function removeMember(form: FormData) {
  const id = z.coerce.number().int().positive().parse(form.get("group"));
  const user = z.uuid().parse(form.get("user"));
  const { userId, group } = await groupAccess(id);
  await createSupabaseAdmin().from("group_members").delete().eq("group_id", id).eq("user_id", user);
  await logAdmin(userId, "group_remove", user, { group: id });
  await notifyUser(user, `Siz «${esc(group.name)}» guruhidan chiqarildingiz. Savol bo‘lsa — ustozingizga yoki @Sulton_Jurayev ga yozing.`, undefined, [], "group");
  revalidatePath(`/admin/guruhlar/${id}`);
}

/** Boshqa guruhga ko'chirish (muddat saqlanadi) */
export async function moveMember(form: FormData) {
  const { userId } = await requirePerm("groups");
  const from = z.coerce.number().int().positive().parse(form.get("group"));
  const to = z.coerce.number().int().positive().parse(form.get("to"));
  const user = z.uuid().parse(form.get("user"));
  if (from === to) return;
  const admin = createSupabaseAdmin();
  const { data: m } = await admin.from("group_members").select("paid_until").eq("group_id", from).eq("user_id", user).maybeSingle<{ paid_until: string | null }>();
  const { data: g } = await admin.from("groups").select("name").eq("id", to).maybeSingle<{ name: string }>();
  if (!m || !g) throw new Error("Topilmadi");
  await admin.from("group_members").upsert({ group_id: to, user_id: user, paid_until: m.paid_until }, { onConflict: "group_id,user_id" });
  await admin.from("group_members").delete().eq("group_id", from).eq("user_id", user);
  await logAdmin(userId, "group_move", user, { from, to });
  await notifyUser(user, `👥 Siz <b>${esc(g.name)}</b> guruhiga o‘tkazildingiz.`, { text: "📚 Dars", path: "/app/dars" }, [], "group");
  revalidatePath(`/admin/guruhlar/${from}`);
}

/** A'zo qo'shish: @username yoki telefon bo'yicha (to'lovsiz) */
export async function addMember(_prev: GroupFormState, form: FormData): Promise<GroupFormState> {
  const { userId } = await requirePerm("groups");
  const id = z.coerce.number().int().positive().parse(form.get("group"));
  const q = String(form.get("q") ?? "").trim().replace(/^@/, "");
  const months = z.coerce.number().int().min(0).max(12).catch(0).parse(form.get("months"));
  if (!q) return { ok: false, message: "@username yoki telefon yozing" };
  const admin = createSupabaseAdmin();
  const digits = q.replace(/\D/g, "");
  const base = admin.from("profiles").select("id, full_name").limit(2);
  const { data } = await (digits.length >= 9 ? base.like("phone", `%${digits.slice(-9)}`) : base.ilike("telegram_username", q)).returns<{ id: string; full_name: string }[]>();
  if (!data?.length) return { ok: false, message: "Topilmadi — o‘quvchi avval botga /start bossin" };
  if (data.length > 1) return { ok: false, message: "Bir nechta mos keldi — aniqroq yozing" };
  const { data: g } = await admin.from("groups").select("name, grants_premium").eq("id", id).maybeSingle<{ name: string; grants_premium: boolean }>();
  const paid_until = months ? new Date(Date.now() + months * 30 * 86400_000).toISOString() : null;
  await admin.from("group_members").upsert({ group_id: id, user_id: data[0].id, paid_until }, { onConflict: "group_id,user_id" });
  if (months && !g?.grants_premium) await admin.rpc("add_premium_days", { p_user: data[0].id, p_days: months * 30, p_source: "group" });
  await logAdmin(userId, "group_add", data[0].id, { group: id, months });
  await notifyUser(data[0].id, `👥 Siz <b>${esc(g?.name ?? "guruh")}</b> guruhiga qo‘shildingiz. Vazifalar «Dars» bo‘limida chiqadi.`, { text: "📚 Dars", path: "/app/dars" }, [], "group");
  revalidatePath(`/admin/guruhlar/${id}`);
  return { ok: true, message: `${data[0].full_name} qo‘shildi` };
}

/** Guruh a'zolariga bot orqali xabar (ustoz ham o'z guruhiga) */
export async function messageGroup(_prev: GroupFormState, form: FormData): Promise<GroupFormState> {
  const id = z.coerce.number().int().positive().parse(form.get("group"));
  const text = z.string().trim().min(1).max(3000).safeParse(form.get("text"));
  if (!text.success) return { ok: false, message: "Matn yozing" };
  const { userId, group, profile } = await groupAccess(id);
  const api = botApi();
  if (!api) return { ok: false, message: "Bot sozlanmagan" };
  const admin = createSupabaseAdmin();
  const { data: m } = await admin.from("group_members").select("profiles(telegram_id, bot_enabled)").eq("group_id", id)
    .returns<{ profiles: { telegram_id: number | null; bot_enabled: boolean } | null }[]>();
  const ids = (m ?? []).map((x) => x.profiles).filter((p) => p?.telegram_id && p.bot_enabled).map((p) => Number(p!.telegram_id));
  let sent = 0;
  for (let i = 0; i < ids.length; i++) {
    try { await api.sendMessage(ids[i], `👥 <b>${esc(group.name)}</b> · ${esc(profile.full_name || "Ustoz")}\n\n${esc(text.data)}`); sent++; } catch { /* bloklagan */ }
    if ((i + 1) % 25 === 0) await new Promise((r) => setTimeout(r, 1000));
  }
  await logAdmin(userId, "group_message", id, { sent });
  return { ok: true, message: `${sent} kishiga yuborildi` };
}

/** O'chirish: faqat a'zosiz guruh (a'zoli guruh — arxivlanadi) */
export async function deleteGroup(form: FormData) {
  const { userId } = await requirePerm("groups");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const admin = createSupabaseAdmin();
  const { count } = await admin.from("group_members").select("*", { count: "exact", head: true }).eq("group_id", id);
  if (count) {
    await admin.from("groups").update({ archived_at: new Date().toISOString(), accepts_requests: false }).eq("id", id);
    await logAdmin(userId, "group_archive", id);
  } else {
    const { data: g } = await admin.from("groups").select("name").eq("id", id).maybeSingle<{ name: string }>();
    await admin.from("groups").delete().eq("id", id);
    await logAdmin(userId, "group_delete", id, { name: g?.name ?? "" });
  }
  revalidatePath("/admin/guruhlar");
  redirect("/admin/guruhlar");
}

/** Nusxa: sozlamalar ko'chiriladi (a'zolarsiz), yangi guruhga o'tiladi */
export async function duplicateGroup(form: FormData) {
  const { userId } = await requirePerm("groups");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const admin = createSupabaseAdmin();
  const { data: g } = await admin.from("groups").select("name, teacher_id, seats, options, tg_chat_id, tg_title, grants_premium, accepts_requests, group_courses(plan_id)")
    .eq("id", id).maybeSingle<{ name: string; teacher_id: string; seats: number | null; options: unknown; tg_chat_id: number | null; tg_title: string | null; grants_premium: boolean; accepts_requests: boolean; group_courses: { plan_id: number } | null }>();
  if (!g) throw new Error("Guruh topilmadi");
  const { group_courses, name, ...rest } = g;
  const { data } = await admin.from("groups").insert({ ...rest, name: `${name} (nusxa)`.slice(0, 80) }).select("id").single<{ id: number }>();
  if (!data) throw new Error("Nusxa olinmadi");
  if (group_courses?.plan_id) await admin.from("group_courses").insert({ group_id: data.id, plan_id: group_courses.plan_id });
  await logAdmin(userId, "group_create", data.id, { name: `${name} (nusxa)` });
  revalidatePath("/admin/guruhlar");
  redirect(`/admin/guruhlar/${data.id}`);
}

/** Ustoz/admin: to'lov muddatini uzaytirish (+3/+7/+14 kun) yoki shu oyni bepul qilish */
export async function extendMember(form: FormData) {
  const id = z.coerce.number().int().positive().parse(form.get("group"));
  const user = z.uuid().parse(form.get("user"));
  const act = z.enum(["3", "7", "14", "free"]).parse(form.get("act"));
  const { userId } = await groupAccess(id);
  const { decideExtension } = await import("@/lib/billing");
  await decideExtension(userId, id, user, act);
  revalidatePath(`/admin/guruhlar/${id}`);
}
