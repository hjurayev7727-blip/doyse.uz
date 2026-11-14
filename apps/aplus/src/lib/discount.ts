import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type Discount = { code: string; pct: number; scope: "all" | "premium" | "dars"; until: string; minPrice?: number };

/** Foydalanuvchining faol chegirmasi (promo-kod, bir martalik) */
export async function activeDiscount(userId: string): Promise<Discount | null> {
  const { data } = await createSupabaseAdmin().from("profiles").select("discount_code, discount_pct, discount_scope, discount_until, discount_min_uzs").eq("id", userId)
    .maybeSingle<{ discount_code: string | null; discount_pct: number | null; discount_scope: Discount["scope"] | null; discount_until: string | null; discount_min_uzs: number | null }>();
  if (!data?.discount_code || !data.discount_pct || !data.discount_until || Date.parse(data.discount_until) <= Date.now()) return null;
  return { code: data.discount_code, pct: data.discount_pct, scope: data.discount_scope ?? "all", until: data.discount_until, minPrice: data.discount_min_uzs ?? 0 };
}

/** SQL dagi public.discounted bilan bir xil: 1000 so'mgacha yaxlitlanadi */
export function applyDiscount(price: number, d: Discount | null, scope: "premium" | "dars"): number {
  if (!d || (d.scope !== "all" && d.scope !== scope) || price < (d.minPrice ?? 0)) return price;
  return Math.round((price * (100 - d.pct)) / 100 / 1000) * 1000;
}

/** Guruhga qo'shilishda pulga olingan Premium'ning ishlatilmagan qiymati (so'm) — Dars to'lovidan ayiriladi */
export async function premiumCredit(userId: string): Promise<number> {
  const { data } = await createSupabaseAdmin().rpc("premium_credit", { p_user: userId });
  return Number(data ?? 0);
}

/** Dars narxlari: chegirma va Premium qoldig'i bilan (SQL create_group_request bilan bir xil) */
export function darsPrices<T extends { price_uzs: number; list_price_uzs?: number }>(opts: T[], d: Discount | null, credit: number): T[] {
  return opts.map((o) => {
    const p = Math.max(0, applyDiscount(o.price_uzs, d, "dars") - credit);
    return p < o.price_uzs ? { ...o, price_uzs: p, list_price_uzs: o.list_price_uzs ?? o.price_uzs } : o;
  });
}
