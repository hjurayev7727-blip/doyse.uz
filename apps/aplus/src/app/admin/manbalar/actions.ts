"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { botApi } from "@/lib/bot/server";
import { sendEbooks } from "@/lib/book-server";

/** Hamkor (20% komissiya) belgisini yoqish/o'chirish */
export async function setPartner(form: FormData) {
  const { userId } = await requireRole("admin");
  const user = z.uuid().parse(form.get("user"));
  // admin_set_partner ichida ham admin tekshiriladi
  const { error } = await createSupabaseAdmin().rpc("admin_set_partner", { p_admin: userId, p_user: user, p_on: form.get("on") === "1" });
  if (error) throw new Error(error.message);
  await logAdmin(userId, "partner", user, { on: form.get("on") === "1" });
  revalidatePath("/admin/manbalar");
  revalidatePath("/admin/foydalanuvchilar");
}

/** Hamkorga komissiya to'landi — hisoblangan summa "to'langan"ga o'tadi */
export async function payoutPartner(form: FormData) {
  const { userId } = await requireRole("admin");
  const user = z.uuid().parse(form.get("user"));
  const { error } = await createSupabaseAdmin().rpc("admin_payout_partner", { p_admin: userId, p_user: user });
  if (error) throw new Error(error.message);
  await logAdmin(userId, "partner_payout", user);
  revalidatePath("/admin/manbalar");
}

/** 10.10 (Ads voronka): reklama xarajati (so'mda) — manba bo'yicha «1 to'lov narxi» shundan hisoblanadi */
export async function addSpend(form: FormData) {
  const { userId } = await requireRole("admin");
  const source = z.string().regex(/^[a-z0-9_]{1,40}$/).parse(String(form.get("source") ?? "").trim().toLowerCase().replace(/^src_/, ""));
  const amount = z.coerce.number().int().positive().max(1_000_000_000).parse(String(form.get("amount") ?? "").replace(/\s/g, ""));
  const note = z.string().trim().max(200).parse(form.get("note") ?? "") || null;
  const { error } = await createSupabaseAdmin().from("ads_spend").insert({ source, amount_uzs: amount, note });
  if (error) throw new Error(error.message);
  await logAdmin(userId, "ads_spend", source, { amount, note });
  revalidatePath("/admin/manbalar");
}

/** 25.10 Huquq oilasi: bosqich sovg'asi. 5 — elektron kitoblar darhol yuboriladi; 10 — manzil so'raladi (bosma kitob + sertifikat qo'lda) */
export async function decideMilestone(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const status = z.enum(["approved", "sent", "rejected"]).parse(form.get("status"));
  const admin = createSupabaseAdmin();
  const { data, error } = await admin.rpc("admin_decide_milestone", { p_admin: userId, p_id: id, p_status: status });
  if (error) throw new Error(error.message);
  const m = (data as { user_id: string; telegram_id: number | null; full_name: string; level: number }[] | null)?.[0];
  if (m?.telegram_id && status === "approved") {
    const api = botApi();
    if (m.level === 5) {
      const ok = await sendEbooks(Number(m.telegram_id), ["qt", "dha"], m.full_name);
      await api?.sendMessage(Number(m.telegram_id), "📚 <b>Huquq oilasidan sovg‘a!</b>\n\n5 ta do‘stingizni olib kelganingiz uchun rahmat — elektron kitoblar yuqorida. Endi 10 taga: «Huquq oilasi elchisi» sertifikati va bosma kitob 🎓\n\n/dost").catch(() => null);
      if (ok) await admin.rpc("admin_decide_milestone", { p_admin: userId, p_id: id, p_status: "sent" });
    } else {
      await api?.sendMessage(Number(m.telegram_id), "🎓 <b>Tabriklaymiz, siz Huquq oilasi elchisisiz!</b>\n\n10 ta faol do‘st — bu katta ish. Sertifikat va bosma kitobni yuborishimiz uchun shu chatga <b>ism-familiya, telefon va manzilingizni</b> yozing.").catch(() => null);
    }
  }
  await logAdmin(userId, "milestone", String(id), { status, level: m?.level });
  revalidatePath("/admin/manbalar");
}
