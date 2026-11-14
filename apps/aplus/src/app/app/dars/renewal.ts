import "server-only";
import { activeDiscount, applyDiscount, darsPrices, premiumCredit, type Discount } from "@/lib/discount";
import { groupOptions } from "@/lib/group-request";
import type { ManualPaymentSettings } from "@/lib/payments";
import { paymeActive } from "@/lib/payme";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Chegirma (promo-kod) bo'lsa — Dars narxlari kamaytirilgan holda */
export const withDiscount = <T extends { price_uzs: number; list_price_uzs?: number }>(opts: T[], d: Discount | null): T[] =>
  d ? opts.map((o) => { const p = applyDiscount(o.price_uzs, d, "dars"); return p < o.price_uzs ? { ...o, price_uzs: p, list_price_uzs: o.list_price_uzs ?? o.price_uzs } : o; }) : opts;

/** A'zo uchun Dars to'lovi / uzaytirish formasi: o'z guruhi tariflari, karta; telefon saqlangan bo'lsa — so'ralmaydi */
export async function renewalForm(userId: string, groupId: number, name: string) {
  const admin = createSupabaseAdmin();
  const [{ data: pay }, { data: me }, raw, disc, credit, payme] = await Promise.all([
    admin.from("app_settings").select("value").eq("key", "manual_payment").maybeSingle<{ value: ManualPaymentSettings }>(),
    admin.from("profiles").select("phone").eq("id", userId).maybeSingle<{ phone: string | null }>(),
    groupOptions(groupId),
    activeDiscount(userId),
    premiumCredit(userId),
    paymeActive(),
  ]);
  const options = darsPrices(raw, disc, credit);
  // Payme yoqilgan bo'lsa karta sozlanmagan holda ham to'lov ochiq (Payme — asosiy usul)
  const cardNo = pay?.value?.card?.trim();
  if (!cardNo && !payme) return null;
  return { groups: [{ id: groupId, name, teacher_name: "" }], options, card: cardNo ? { number: cardNo, holder: pay!.value.holder } : null, defaultGroup: groupId, hasPhone: Boolean(me?.phone), credit, payme };
}
