"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type SaveState = { ok: boolean; message: string } | null;

const PaymentSettings = z.object({
  // Karta raqami: 16 raqam (bo'shliqlar bilan yoki bo'shliqsiz) yoki bo'sh — to'lovni vaqtincha yopish uchun
  card: z.string().trim().regex(/^$|^(\d[ ]?){15}\d$/, "Karta raqami 16 ta raqam bo'lishi kerak"),
  holder: z.string().trim().max(80),
  note: z.string().trim().max(300),
});

export async function savePaymentSettings(_prev: SaveState, form: FormData): Promise<SaveState> {
  const { userId } = await requireRole("admin");
  const parsed = PaymentSettings.safeParse({ card: form.get("card") ?? "", holder: form.get("holder") ?? "", note: form.get("note") ?? "" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Xato ma'lumot" };
  const card = parsed.data.card.replace(/\s/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");
  const { error } = await createSupabaseAdmin()
    .from("app_settings")
    .upsert({ key: "manual_payment", value: { ...parsed.data, card }, updated_at: new Date().toISOString(), updated_by: userId });
  if (error) return { ok: false, message: "Saqlab bo'lmadi" };
  revalidatePath("/admin/sozlamalar");
  revalidatePath("/app/premium");
  return { ok: true, message: card ? "Saqlandi — to'lov formasi ochiq" : "Saqlandi — to'lov formasi yopiq (karta ko'rsatilmagan)" };
}

/** Payme tugmasini talabalarga ko'rsatish/yashirish (kassa Payme'da faollashguncha yashirin turadi). */
export async function savePaymeSetting(_prev: SaveState, form: FormData): Promise<SaveState> {
  const { userId } = await requireRole("admin");
  const enabled = form.get("enabled") === "on";
  const { error } = await createSupabaseAdmin()
    .from("app_settings")
    .upsert({ key: "payme", value: { enabled }, updated_at: new Date().toISOString(), updated_by: userId });
  if (error) return { ok: false, message: "Saqlab bo'lmadi" };
  revalidatePath("/admin/sozlamalar");
  revalidatePath("/app/premium");
  return { ok: true, message: enabled ? "Payme yoqildi — talabalar Payme tugmasini ko'radi" : "Payme o'chirildi" };
}

const PlanInput = z.object({
  code: z.string().regex(/^[a-z0-9_-]{1,32}$/),
  title: z.string().trim().min(1).max(40),
  price_uzs: z.coerce.number().int().min(1000, "Narx kamida 1 000 so'm").max(10_000_000),
  months: z.coerce.number().int().min(1).max(24),
  is_active: z.boolean(),
  // Asosiy (chegirmasiz) narx — bo'sh bo'lsa chegirma ko'rsatilmaydi
  list_price_uzs: z
    .string()
    .regex(/^\d*$/, "Asosiy narx — faqat raqam")
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (v >= 1000 && v <= 10_000_000), "Asosiy narx 1 000 so'mdan 10 mln gacha"),
  // Sana (YYYY-MM-DD) → shu kun oxiri, Toshkent vaqti; bo'sh — oddiy oylik tarif
  ends_on: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/)
    .transform((d) => (d ? `${d}T23:59:59+05:00` : null)),
});

export async function savePlan(_prev: SaveState, form: FormData): Promise<SaveState> {
  await requireRole("admin");
  const parsed = PlanInput.safeParse({
    code: form.get("code"),
    title: form.get("title"),
    price_uzs: String(form.get("price_uzs") ?? "").replace(/\s/g, ""),
    months: form.get("months"),
    is_active: form.get("is_active") === "on",
    ends_on: String(form.get("ends_on") ?? ""),
    list_price_uzs: String(form.get("list_price_uzs") ?? "").replace(/\s/g, ""),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Xato ma'lumot" };
  // Narx o'zgarsa ham, allaqachon yaratilgan to'lovlar o'z summasini saqlaydi (payments.amount_uzs)
  const admin = createSupabaseAdmin();
  if (form.get("new") === "1") {
    const { data: last } = await admin.from("plans").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle<{ sort: number }>();
    const { error } = await admin.from("plans").insert({ ...parsed.data, sort: (last?.sort ?? 0) + 1 });
    if (error) return { ok: false, message: error.code === "23505" ? "Bunday kod bor" : "Saqlab bo'lmadi" };
    revalidatePath("/admin/tariflar");
    revalidatePath("/app/premium");
    return { ok: true, message: "Tarif qo'shildi" };
  }
  const { error } = await admin.from("plans").update(parsed.data).eq("code", parsed.data.code);
  if (error) return { ok: false, message: "Saqlab bo'lmadi" };
  revalidatePath("/admin/tariflar");
  revalidatePath("/admin/sozlamalar");
  revalidatePath("/app/premium");
  return { ok: true, message: "Saqlandi" };
}

/** Dars to'lov nazorati rejimi: test (xabarlar faqat adminga, chiqarish yo'q) yoki real */
export async function setBillingMode(form: FormData) {
  const { userId } = await requireRole("admin");
  const test = form.get("test") === "1";
  await createSupabaseAdmin().from("app_settings").upsert({ key: "billing", value: { test }, updated_by: userId }, { onConflict: "key" });
  const { logAdmin } = await import("@/lib/admin-log");
  await logAdmin(userId, "billing_mode", null, { name: test ? "test" : "real" });
  revalidatePath("/admin/sozlamalar");
}

/** v7: umumiy imtihon sanasi («Imtihongacha N kun» chipi) */
export async function setExamDate(form: FormData) {
  const { userId } = await requireRole("admin");
  const v = String(form.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return;
  await createSupabaseAdmin().from("app_settings").upsert({ key: "exam_date", value: v, updated_by: userId }, { onConflict: "key" });
  const { logAdmin } = await import("@/lib/admin-log");
  await logAdmin(userId, "exam_date", null, { name: v });
  revalidatePath("/admin/sozlamalar");
  revalidatePath("/app");
}

/** v7c: Premium klub — haftalik ustoz maslahati va yopiq musobaqa */
export async function setPremiumKlub(form: FormData) {
  const { userId } = await requireRole("admin");
  const tip = String(form.get("tip") ?? "").trim().slice(0, 2000);
  const cid = Number(form.get("contest_id"));
  await createSupabaseAdmin().from("app_settings").upsert(
    { key: "premium_klub", value: { tip, contest_id: Number.isInteger(cid) && cid > 0 ? cid : null }, updated_by: userId, updated_at: new Date().toISOString() },
    { onConflict: "key" },
  );
  const { logAdmin } = await import("@/lib/admin-log");
  await logAdmin(userId, "premium_klub", null, { name: tip.slice(0, 60) });
  revalidatePath("/admin/sozlamalar");
  revalidatePath("/app/premium/klub");
}
