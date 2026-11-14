"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { notifyAdminsNewPayment } from "@/lib/bot/server";
import { env } from "@/lib/env";
import { submitManualPayment } from "@/lib/payments";
import { paymeCheckoutUrl, paymeEnv } from "@/lib/payme";
import { markCheckout } from "@/lib/payment-nudges";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type PayState = { ok: boolean; message: string } | null;

export async function payManually(_prev: PayState, form: FormData): Promise<PayState> {
  const { userId } = await requireUser();
  await createSupabaseAdmin().rpc("end_expired_sales"); // chegirma muddati o'tgan bo'lsa — asosiy narx
  const plan = z.string().regex(/^[a-z0-9_-]{1,32}$/).safeParse(form.get("plan"));
  if (!plan.success) return { ok: false, message: "Tarifni tanlang" };
  const r = await submitManualPayment(userId, plan.data, form.get("receipt"));
  if (!r.ok) return r;
  await notifyAdminsNewPayment(userId, "sayt orqali");
  revalidatePath("/app/premium");
  return { ok: true, message: "Chek qabul qilindi! Tekshirilgach Premium avtomatik yoqiladi." };
}

/** Payme: buyurtma yaratib, Payme to'lov sahifasiga yo'naltiradi. */
export async function payWithPayme(form: FormData) {
  const { userId } = await requireUser();
  const cfg = paymeEnv();
  const plan = z.string().regex(/^[a-z0-9_-]{1,32}$/).safeParse(form.get("plan"));
  if (!cfg || !plan.success) redirect("/app/premium?payme=xato");

  await createSupabaseAdmin().rpc("end_expired_sales"); // chegirma muddati o'tgan bo'lsa — asosiy narx
  const { data, error } = await createSupabaseAdmin().rpc("create_payme_order", { p_user: userId, p_plan: plan.data });
  const r = data as { ok: boolean; code?: string; amount_uzs?: number } | null;
  if (error || !r?.ok || !r.code || !r.amount_uzs) {
    console.error("create_payme_order", error?.message ?? r);
    redirect("/app/premium?payme=xato");
  }
  await markCheckout(userId, "premium", plan.data, "payme");
  const back = `${env().NEXT_PUBLIC_SITE_URL}/app/premium?payme=${r.code}`;
  redirect(paymeCheckoutUrl(cfg, { code: r.code, amountUzs: r.amount_uzs }, back));
}

/** «Qo'lda to'lov» (karta) oynasi ochildi — to'lov boshlangan hisoblanadi (eslatmalar uchun) */
export async function markCardCheckout(plan: string): Promise<void> {
  const { userId } = await requireUser();
  if (/^[a-z0-9_-]{1,32}$/.test(plan)) await markCheckout(userId, "premium", plan, "card");
}

/** Telegram Stars: Premium tarifi uchun to'lov havolasi */
export async function starsInvoicePlan(plan: string): Promise<{ url: string | null }> {
  const { userId } = await requireUser();
  if (!/^[a-z0-9_-]{1,32}$/.test(plan)) return { url: null };
  const { createStarsInvoice } = await import("@/lib/stars");
  return { url: await createStarsInvoice({ kind: "plan", plan, userId }).catch(() => null) };
}

export type PromoState = { ok: boolean; message: string } | null;

/** Promo-kod: bepul Premium kunlari (har kishi bir marta) */
export async function redeemPromo(_prev: PromoState, form: FormData): Promise<PromoState> {
  const { userId } = await requireUser();
  const code = String(form.get("code") ?? "").trim();
  if (code.length < 3) return { ok: false, message: "Kodni yozing" };
  const { data, error } = await createSupabaseAdmin().rpc("redeem_promo", { p_user: userId, p_code: code });
  const r = data as { ok: boolean; reason?: string; kind?: string; days?: number; pct?: number; scope?: string } | null;
  if (error || !r?.ok) {
    const msg: Record<string, string> = { not_found: "Bunday kod yo‘q", expired: "Kod muddati tugagan", used_up: "Kod limiti tugagan", already: "Siz bu kodni ishlatgansiz" };
    return { ok: false, message: msg[r?.reason ?? ""] ?? "Xatolik, qayta urinib ko‘ring" };
  }
  revalidatePath("/app", "layout");
  if (r.kind === "discount") {
    const where = r.scope === "dars" ? "Dars (guruh)" : r.scope === "premium" ? "Premium" : "Premium va Dars";
    return { ok: true, message: `🎟 −${r.pct}% chegirma faollashdi: ${where} narxlari kamaydi (7 kun, bir marta).` };
  }
  return { ok: true, message: `🎉 +${r.days} kun Premium qo‘shildi!` };
}
