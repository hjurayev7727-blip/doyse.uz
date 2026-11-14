"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { requirePerm } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type PromoState = { ok: boolean; message: string } | null;

function parse(form: FormData) {
  const kind = form.get("kind") === "discount" ? "discount" : "days";
  const value = z.coerce.number().int().min(1).max(kind === "days" ? 365 : 90).safeParse(form.get("value"));
  const maxRaw = String(form.get("max") ?? "").trim();
  const expRaw = String(form.get("exp") ?? "").trim();
  return {
    kind, value,
    row: {
      kind,
      days: kind === "days" && value.success ? value.data : null,
      pct: kind === "discount" && value.success ? value.data : null,
      scope: z.enum(["all", "premium", "dars"]).catch("all").parse(form.get("scope")),
      max_uses: maxRaw ? Math.max(1, Number(maxRaw) || 1) : null,
      expires_at: expRaw ? new Date(`${expRaw}T23:59:59+05:00`).toISOString() : null,
      note: String(form.get("note") ?? "").trim().slice(0, 120) || null,
    },
  };
}

export async function createPromo(_prev: PromoState, form: FormData): Promise<PromoState> {
  const { userId } = await requirePerm("premium");
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code)) return { ok: false, message: "Kod: 3–32 belgi — katta lotin harf, raqam, - yoki _" };
  const p = parse(form);
  if (!p.value.success) return { ok: false, message: p.kind === "days" ? "Kun: 1–365" : "Chegirma: 1–90 %" };
  const { error } = await createSupabaseAdmin().from("promo_codes").insert({ code, ...p.row, created_by: userId });
  if (error) return { ok: false, message: error.code === "23505" ? "Bunday kod bor" : error.message };
  await logAdmin(userId, "promo_create", code, p.kind === "days" ? { days: p.row.days } : { pct: p.row.pct });
  revalidatePath("/admin/promo");
  return { ok: true, message: `${code} yaratildi` };
}

export async function updatePromo(_prev: PromoState, form: FormData): Promise<PromoState> {
  const { userId } = await requirePerm("premium");
  const code = String(form.get("code") ?? "");
  const p = parse(form);
  if (!p.value.success) return { ok: false, message: p.kind === "days" ? "Kun: 1–365" : "Chegirma: 1–90 %" };
  const { error } = await createSupabaseAdmin().from("promo_codes").update({ ...p.row, active: form.get("active") === "on" }).eq("code", code);
  if (error) return { ok: false, message: error.message };
  await logAdmin(userId, "promo_update", code);
  revalidatePath("/admin/promo");
  return { ok: true, message: "Saqlandi" };
}

/** Ishlatilmagan kod — o'chiriladi; ishlatilgan — o'chirib qo'yiladi (tarix saqlanadi) */
export async function deletePromo(form: FormData) {
  const { userId } = await requirePerm("premium");
  const code = String(form.get("code") ?? "");
  const admin = createSupabaseAdmin();
  const { data } = await admin.from("promo_codes").select("used").eq("code", code).maybeSingle<{ used: number }>();
  if (data?.used) await admin.from("promo_codes").update({ active: false }).eq("code", code);
  else await admin.from("promo_codes").delete().eq("code", code);
  await logAdmin(userId, data?.used ? "promo_toggle" : "promo_delete", code, data?.used ? { on: false } : {});
  revalidatePath("/admin/promo");
}

export async function togglePromo(form: FormData) {
  const { userId } = await requirePerm("premium");
  const code = String(form.get("code") ?? "");
  const on = form.get("on") === "1";
  await createSupabaseAdmin().from("promo_codes").update({ active: on }).eq("code", code);
  await logAdmin(userId, "promo_toggle", code, { on });
  revalidatePath("/admin/promo");
}
