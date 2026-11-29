"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { can, requirePerm, requireRole, requireUser, type Perm } from "@/lib/auth";
import { esc } from "@/lib/bot/api";
import { notifyUser, untilText } from "@/lib/bot/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const ROLES = ["student", "teacher", "author", "reviewer", "admin"] as const;
const ROLE_UZ: Record<string, string> = { student: "o‘quvchi", teacher: "ustoz", author: "muallif", reviewer: "ekspert", admin: "admin" };
const uuid = (f: FormData, k = "user") => z.uuid().parse(f.get(k));
const reasonOf = (f: FormData, fallback: string) => z.string().trim().min(2).max(300).catch(fallback).parse(f.get("reason"));
const done = (user?: string) => {
  revalidatePath("/admin", "layout");
  if (user) revalidatePath(`/admin/foydalanuvchilar/${user}`);
};

export async function setRole(form: FormData) {
  const { userId } = await requireRole("admin");
  const user = uuid(form);
  const role = z.enum(ROLES).parse(form.get("role"));
  // admin_set_role ichida ham admin tekshiriladi; o'zini admin'likdan tushira olmaydi
  const { data } = await createSupabaseAdmin().rpc("admin_set_role", { p_admin: userId, p_user: user, p_role: role });
  if (!data) throw new Error("Rolni o‘zgartirib bo‘lmadi");
  await logAdmin(userId, "role", user, { role });
  if (role !== "student") await notifyUser(user, `🎓 Sizga Doyse · A+ platformasida <b>${ROLE_UZ[role]}</b> vakolati berildi. Boshqaruv paneli ilovaning yuqori qismida.`, { text: "🛡 Panel", path: "/admin" }, [], "admin");
  done(user);
}

/** Premium qo'shish: N kun yoki N oy */
export async function grantPremium(form: FormData) {
  const { userId } = await requirePerm("premium");
  const user = uuid(form);
  const amount = z.coerce.number().int().min(1).max(365).parse(form.get("amount") ?? form.get("months"));
  const unit = z.enum(["kun", "oy"]).catch("oy").parse(form.get("unit"));
  const days = unit === "oy" ? amount * 30 : amount;
  const { error } = await createSupabaseAdmin().rpc("add_premium_days", { p_user: user, p_days: days, p_source: "promo" });
  if (error) throw new Error(error.message);
  await logAdmin(userId, "premium_grant", user, { [unit]: amount });
  await notifyUser(user, `🎁 Hisobingizga <b>+${amount} ${unit} Premium</b> qo‘shildi${await untilText(user)}. Omad!`, { text: "💎 Premium", path: "/app/premium" }, [], "pay");
  done(user);
}

/** Premium'ni olib qo'yish (faol va kelajakdagi obunalar), sabab bilan xabar */
export async function revokePremium(form: FormData) {
  const { userId } = await requirePerm("premium");
  const user = uuid(form);
  const reason = reasonOf(form, "Admin qarori");
  const admin = createSupabaseAdmin();
  const now = new Date().toISOString();
  await admin.from("subscriptions").delete().eq("user_id", user).gt("starts_at", now);
  await admin.from("subscriptions").update({ ends_at: now }).eq("user_id", user).gt("ends_at", now);
  await logAdmin(userId, "premium_revoke", user, { reason });
  await notifyUser(user, `Premium obunangiz to‘xtatildi.\nSabab: ${esc(reason)}\n\nSavol bo‘lsa — @Sulton_Jurayev`, undefined, [], "pay");
  done(user);
}

/** To'lovsiz guruhga qo'shish (ixtiyoriy muddat — oy) */
export async function addToGroup(form: FormData) {
  const { userId } = await requirePerm("groups");
  const user = uuid(form);
  const group = z.coerce.number().int().positive().parse(form.get("group"));
  const months = z.coerce.number().int().min(0).max(12).catch(0).parse(form.get("months"));
  const admin = createSupabaseAdmin();
  const { data: g } = await admin.from("groups").select("name, grants_premium").eq("id", group).maybeSingle<{ name: string; grants_premium: boolean }>();
  if (!g) throw new Error("Guruh topilmadi");
  const paid_until = months ? new Date(Date.now() + months * 30 * 86400_000).toISOString() : null;
  const { error } = await admin.from("group_members").upsert({ group_id: group, user_id: user, paid_until, expiry_notified_at: null }, { onConflict: "group_id,user_id" });
  if (error) throw new Error(error.message);
  if (months && !g.grants_premium) await admin.rpc("add_premium_days", { p_user: user, p_days: months * 30, p_source: "group" });
  await logAdmin(userId, "group_add", user, { group, months });
  await notifyUser(user, `👥 Siz <b>${esc(g.name)}</b> guruhiga qo‘shildingiz. Vazifalar «Dars» bo‘limida chiqadi.`, { text: "📚 Dars", path: "/app/dars" }, [], "group");
  done(user);
  revalidatePath(`/admin/guruhlar/${group}`);
}

/** Botdan shaxsiy xabar (admin yoki «Ommaviy xabar» huquqi) */
export async function messageUser(form: FormData): Promise<void> {
  const { userId, profile } = await requireUser();
  if (!can(profile, "broadcast")) throw new Error("Ruxsat yo‘q");
  const user = uuid(form);
  const text = z.string().trim().min(1).max(3000).parse(form.get("text"));
  await notifyUser(user, `✉️ <b>Doyse · A+ ma’muriyati</b>\n\n${esc(text)}`, undefined, [], "admin");
  await logAdmin(userId, "message", user, { text: text.slice(0, 80) });
  done(user);
}

export async function blockUser(form: FormData) {
  const { userId } = await requireRole("admin");
  const user = uuid(form);
  if (user === userId) throw new Error("O‘zingizni bloklay olmaysiz");
  const reason = reasonOf(form, "Qoidalar buzilgan");
  const admin = createSupabaseAdmin();
  const { data: p } = await admin.from("profiles").select("role").eq("id", user).maybeSingle<{ role: string }>();
  if (p?.role === "admin") throw new Error("Adminni bloklab bo‘lmaydi");
  await notifyUser(user, `⛔️ Hisobingiz vaqtincha cheklandi.\nSabab: ${esc(reason)}\n\nMurojaat: @Sulton_Jurayev`, undefined, [], "admin");
  await admin.from("profiles").update({ blocked_at: new Date().toISOString(), blocked_reason: reason }).eq("id", user);
  await logAdmin(userId, "block", user, { reason });
  done(user);
}

export async function unblockUser(form: FormData) {
  const { userId } = await requireRole("admin");
  const user = uuid(form);
  await createSupabaseAdmin().from("profiles").update({ blocked_at: null, blocked_reason: null }).eq("id", user);
  await logAdmin(userId, "unblock", user);
  await notifyUser(user, "✅ Hisobingizdagi cheklov olib tashlandi. Xush kelibsiz!", { text: "📚 Ochish", path: "/app" }, [], "admin");
  done(user);
}

/** Xodim huquqlari va ustoz ulushi (faqat admin) */
export async function setStaff(form: FormData) {
  const { userId } = await requireRole("admin");
  const user = uuid(form);
  const perms = form.getAll("perms").map(String).filter((p): p is Perm => ["payments", "groups", "broadcast", "premium", "support"].includes(p));
  const shareRaw = String(form.get("share") ?? "").trim();
  const share = shareRaw === "" ? null : z.coerce.number().int().min(0).max(100).parse(shareRaw);
  await createSupabaseAdmin().from("profiles").update({ perms, teacher_share: share }).eq("id", user);
  await logAdmin(userId, "perms", user, { perms: perms.join(",") || "—", share: share ?? "—" });
  done(user);
  revalidatePath("/admin/xodimlar");
}

export async function setGroupPremium(form: FormData) {
  const { userId } = await requirePerm("groups");
  const group = z.coerce.number().int().positive().parse(form.get("group"));
  const on = form.get("on") === "1";
  await createSupabaseAdmin().from("groups").update({ grants_premium: on }).eq("id", group);
  await logAdmin(userId, "group_premium", group, { on });
  revalidatePath("/admin/guruhlar");
}

export type BulkState = { ok: boolean; message: string } | null;
const idsOf = (f: FormData) => z.array(z.uuid()).min(1).max(500).parse(String(f.get("ids") ?? "").split(",").filter(Boolean));

/** Ommaviy: belgilanganlarga bot xabari */
export async function bulkMessage(_p: BulkState, form: FormData): Promise<BulkState> {
  const { userId, profile } = await requireUser();
  if (!can(profile, "broadcast")) return { ok: false, message: "Ruxsat yo‘q" };
  const ids = idsOf(form);
  const text = z.string().trim().min(1).max(3000).safeParse(form.get("text"));
  if (!text.success) return { ok: false, message: "Matn yozing" };
  for (let i = 0; i < ids.length; i++) {
    await notifyUser(ids[i], `✉️ <b>Doyse · A+ ma’muriyati</b>\n\n${esc(text.data)}`, undefined, [], "admin");
    if ((i + 1) % 25 === 0) await new Promise((r) => setTimeout(r, 1000));
  }
  await logAdmin(userId, "message", `${ids.length} kishi`, { text: text.data.slice(0, 80) });
  return { ok: true, message: `${ids.length} kishiga yuborildi` };
}

/** Ommaviy: belgilanganlarga N kun Premium */
export async function bulkPremium(_p: BulkState, form: FormData): Promise<BulkState> {
  const { userId, profile } = await requireUser();
  if (!can(profile, "premium")) return { ok: false, message: "Ruxsat yo‘q" };
  const ids = idsOf(form);
  const days = z.coerce.number().int().min(1).max(365).safeParse(form.get("days"));
  if (!days.success) return { ok: false, message: "Kun: 1–365" };
  const admin = createSupabaseAdmin();
  for (const id of ids) {
    await admin.rpc("add_premium_days", { p_user: id, p_days: days.data, p_source: "promo" });
    await notifyUser(id, `🎁 Hisobingizga <b>+${days.data} kun Premium</b> qo‘shildi. Omad!`, { text: "💎 Premium", path: "/app/premium" }, [], "pay");
  }
  await logAdmin(userId, "premium_grant", `${ids.length} kishi`, { kun: days.data });
  done();
  return { ok: true, message: `${ids.length} kishiga +${days.data} kun berildi` };
}

/** Ommaviy: belgilanganlarni guruhga (to'lovsiz) */
export async function bulkAddGroup(_p: BulkState, form: FormData): Promise<BulkState> {
  const { userId, profile } = await requireUser();
  if (!can(profile, "groups")) return { ok: false, message: "Ruxsat yo‘q" };
  const ids = idsOf(form);
  const group = z.coerce.number().int().positive().parse(form.get("group"));
  const admin = createSupabaseAdmin();
  const { data: g } = await admin.from("groups").select("name").eq("id", group).maybeSingle<{ name: string }>();
  if (!g) return { ok: false, message: "Guruh topilmadi" };
  await admin.from("group_members").upsert(ids.map((u) => ({ group_id: group, user_id: u })), { onConflict: "group_id,user_id", ignoreDuplicates: true });
  for (const id of ids) await notifyUser(id, `👥 Siz <b>${esc(g.name)}</b> guruhiga qo‘shildingiz. Vazifalar «Dars» bo‘limida chiqadi.`, { text: "📚 Dars", path: "/app/dars" }, [], "group");
  await logAdmin(userId, "group_add", `${ids.length} kishi`, { group });
  revalidatePath(`/admin/guruhlar/${group}`);
  return { ok: true, message: `${ids.length} kishi «${g.name}» guruhiga qo‘shildi` };
}
