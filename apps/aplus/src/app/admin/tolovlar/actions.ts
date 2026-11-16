"use server";
import { trackPayment } from "@/lib/analytics";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { requireUser } from "@/lib/auth";
import { esc } from "@/lib/bot/api";
import { flushReferralNotices, notifyUser, untilText } from "@/lib/bot/server";
import { afterGroupPaymentApproved } from "@/lib/group-request";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export async function approvePayment(form: FormData) {
  const { userId } = await requireUser();
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  // Huquq approve_payment ichida tekshiriladi: admin, «payments» huquqi yoki shu guruh ustozi
  const { data, error } = await createSupabaseAdmin().rpc("approve_payment", { p_admin: userId, p_payment: id });
  if (error) throw new Error(error.message);
  const r = data as { ok: boolean; already?: boolean; reason?: string };
  if (!r.ok) throw new Error(r.reason === "forbidden" ? "Ruxsat yo‘q" : "Tasdiqlab bo‘lmadi");
  if (r.already) return;
  await logAdmin(userId, "payment_approve", id);
  await trackPayment({ id });
  if (await afterGroupPaymentApproved(id)) {
    await flushReferralNotices();
    revalidatePath("/admin", "layout");
    return;
  }
  await notifyPayer(id, async (p) => `✅ To‘lovingiz tasdiqlandi — <b>Premium yoqildi</b>${await untilText(p.user_id)}. Omad!\n\n🤝 Do‘stlaringizni taklif qiling — har biri uchun bonus Premium: /dost`);
  await flushReferralNotices();
  revalidatePath("/admin", "layout");
}

export async function rejectPayment(form: FormData) {
  const { userId } = await requireUser();
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const reason = z.string().trim().min(3).max(500).catch("Chek tasdiqlanmadi").parse(form.get("reason"));
  const { data, error } = await createSupabaseAdmin().rpc("reject_payment", { p_admin: userId, p_payment: id, p_reason: reason });
  if (error) throw new Error(error.message);
  if (!(data as { ok: boolean }).ok) throw new Error("Rad etib bo‘lmadi");
  await logAdmin(userId, "payment_reject", id, { reason });
  await notifyPayer(id, () => `To‘lov cheki tasdiqlanmadi.\nSabab: ${esc(reason)}\n\nSavol bo‘lsa — @Sulton_Jurayev`);
  revalidatePath("/admin", "layout");
}

/** To'lovni qaytarish: Premium va guruh a'zoligi bekor, foydalanuvchiga sabab bilan xabar */
export async function refundPayment(form: FormData) {
  const { userId } = await requireUser();
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const reason = z.string().trim().min(3).max(500).catch("To‘lov qaytarildi").parse(form.get("reason"));
  const { data, error } = await createSupabaseAdmin().rpc("refund_payment", { p_admin: userId, p_payment: id, p_reason: reason });
  if (error) throw new Error(error.message);
  if (!(data as { ok: boolean }).ok) throw new Error("Qaytarib bo‘lmadi");
  await logAdmin(userId, "payment_refund", id, { reason });
  await notifyPayer(id, () => `↩️ To‘lovingiz (#${id}) qaytarildi — unga bog‘liq Premium/guruh a’zoligi to‘xtatildi.
Sabab: ${esc(reason)}`);
  revalidatePath("/admin", "layout");
}

/** To‘lovchiga bot orqali natijani bildiradi (bot bog‘lanmagan bo‘lsa — jim) */
async function notifyPayer(paymentId: number, text: (p: { user_id: string }) => string | Promise<string>) {
  const { data: p } = await createSupabaseAdmin().from("payments").select("user_id").eq("id", paymentId).maybeSingle<{ user_id: string }>();
  if (p) await notifyUser(p.user_id, await text(p), { text: "💎 Premium", path: "/app/premium" }, [], "pay");
}
