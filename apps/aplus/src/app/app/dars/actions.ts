"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { personalCourseInvite } from "@/lib/course-tg";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { normalizePhone, submitGroupRequest } from "@/lib/group-request";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { darsGroupIds } from "@/lib/dars-roles";

export type RequestState = { ok: boolean; message: string } | null;

/** Guruhga so'rov + to'lov cheki */
export async function requestGroup(_prev: RequestState, form: FormData): Promise<RequestState> {
  const { supabase, userId, profile } = await requireUser();
  const group = z.coerce.number().int().positive().safeParse(form.get("group"));
  if (!group.success) return { ok: false, message: "Guruhni tanlang" };
  const name = z.string().trim().min(2).max(120).safeParse(form.get("full_name") || profile.full_name);
  if (!name.success) return { ok: false, message: "Ism-familiyangizni to'liq yozing" };
  // Telefon bir marta kiritiladi va profilda saqlanadi
  const { data: saved } = await supabase.from("profiles").select("phone").eq("id", userId).maybeSingle<{ phone: string | null }>();
  const phone = saved?.phone ?? normalizePhone(String(form.get("phone") ?? ""));
  if (!phone) return { ok: false, message: "Telefon raqamini to'g'ri kiriting (masalan, 90 123 45 67)" };
  if (!saved?.phone) await createSupabaseAdmin().from("profiles").update({ phone }).eq("id", userId);
  const option = z.string().regex(/^[a-z]{1,20}$/).catch("oy").parse(form.get("option"));
  const r = await submitGroupRequest(userId, group.data, name.data, phone, form.get("receipt"), option);
  if (!r.ok) return r;
  revalidatePath("/app/dars");
  return { ok: true, message: "So'rov va chek qabul qilindi! To'lov tasdiqlangach guruhga avtomatik qo'shilasiz — botda xabar keladi." };
}

/** Guruh a'zosi — yopiq Telegram guruhga bir martalik shaxsiy havola */
export async function joinCourseTelegram(): Promise<void> {
  const { supabase, userId, profile } = await requireUser();
  const { data: member } = await supabase.from("group_members").select("group_id").eq("user_id", userId).limit(1).maybeSingle<{ group_id: number }>();
  if (!member) redirect("/app/dars");
  const { data: g } = await createSupabaseAdmin().from("groups").select("tg_chat_id").eq("id", member.group_id).maybeSingle<{ tg_chat_id: number | null }>();
  const link = await personalCourseInvite(profile.full_name || "A+ o'quvchi", g?.tg_chat_id);
  redirect(link ?? "/app/dars?tg=xato");
}

/** Telegram Stars: guruh tarifi uchun to'lov havolasi (Mini App ichida ochiladi) */
export async function starsInvoiceGroup(option: string, group: number): Promise<{ url: string | null }> {
  const { userId } = await requireUser();
  if (!/^[a-z]{1,20}$/.test(option) || !Number.isSafeInteger(group)) return { url: null };
  const { createStarsInvoice } = await import("@/lib/stars");
  return { url: await createStarsInvoice({ kind: "group", group, option, userId }).catch(() => null) };
}

/** Dars Payme: buyurtma (narx serverda) → Payme to'lov sahifasi havolasi */
export async function paymeGroupUrl(option: string, group: number): Promise<{ url: string | null }> {
  const { userId } = await requireUser();
  if (!/^[a-z]{1,20}$/.test(option) || !Number.isSafeInteger(group) || group <= 0) return { url: null };
  const { paymeCheckoutUrl, paymeEnv } = await import("@/lib/payme");
  const cfg = paymeEnv();
  if (!cfg) return { url: null };
  const admin = createSupabaseAdmin();
  await admin.rpc("end_expired_sales");
  const { data, error } = await admin.rpc("create_payme_group_order", { p_user: userId, p_group: group, p_option: option });
  const r = data as { ok: boolean; code?: string; amount_uzs?: number } | null;
  if (error || !r?.ok || !r.code || !r.amount_uzs) {
    console.error("create_payme_group_order", error?.message ?? r);
    return { url: null };
  }
  const { markCheckout } = await import("@/lib/payment-nudges");
  await markCheckout(userId, "dars", `${group}:${option}`, "payme");
  const { env } = await import("@/lib/env");
  return { url: paymeCheckoutUrl(cfg, { code: r.code, amountUzs: r.amount_uzs }, `${env().NEXT_PUBLIC_SITE_URL}/app/dars?payme=${r.code}`) };
}

/** Dars «Qo'lda to'lov» (karta) oynasi ochildi — to'lov boshlangan hisoblanadi (eslatmalar uchun) */
export async function markGroupCardCheckout(option: string, group: number): Promise<void> {
  const { userId } = await requireUser();
  if (!/^[a-z]{1,20}$/.test(option) || !Number.isSafeInteger(group) || group <= 0) return;
  const { markCheckout } = await import("@/lib/payment-nudges");
  await markCheckout(userId, "dars", `${group}:${option}`, "card");
}

/** «O'qidim»: kun materiali o'qilgan deb belgilanadi (1-qadam) */
export async function markRead(form: FormData): Promise<void> {
  const { userId } = await requireUser();
  const id = z.coerce.number().int().positive().safeParse(form.get("id"));
  if (!id.success) redirect("/app/dars");
  const admin = createSupabaseAdmin();
  const { data: hw } = await admin.from("group_homeworks").select("group_id").eq("id", id.data).maybeSingle<{ group_id: number | null }>();
  if (hw?.group_id && (await darsGroupIds(userId)).includes(hw.group_id)) {
    await admin.from("dars_reads").upsert({ user_id: userId, homework_id: id.data });
  }
  revalidatePath("/app/dars");
  redirect("/app/dars");
}

/** Kurs to'lovi 3 kundan ortiq kechikkan: ustozga muddat so'rovi */
export async function askTeacher(form: FormData): Promise<void> {
  const { userId } = await requireUser();
  const group = z.coerce.number().int().positive().parse(form.get("group"));
  const { requestExtension } = await import("@/lib/billing");
  await requestExtension(group, userId);
  revalidatePath("/app/dars");
}
