import "server-only";
import { esc } from "@/lib/bot/api";
import { notifyUser } from "@/lib/bot/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { doyseNarx } from "@/lib/cached";
import { narxQatorlar } from "@/lib/bugungi-narx";

/**
 * Bepul limitga birinchi marta yetgan foydalanuvchiga bir martalik shaxsiy taklif:
 * 24 soatlik −20% (Premium) — boshqa faol chegirmasi bo'lmasa. 08.10 qarori. 16.11 dan xabar matnida Doyse narxlari.
 */
export async function limitOffer(userId: string, usedToday: number): Promise<void> {
  const admin = createSupabaseAdmin();
  const { data: p } = await admin.from("profiles").update({ limit_offer_at: new Date().toISOString() })
    .eq("id", userId).is("limit_offer_at", null).select("full_name, discount_until").maybeSingle<{ full_name: string; discount_until: string | null }>();
  if (!p) return; // allaqachon taklif qilingan
  const until = new Date(Date.now() + 24 * 3600_000);
  const hasDiscount = p.discount_until && Date.parse(p.discount_until) > Date.now();
  if (!hasDiscount) {
    await admin.from("profiles").update({ discount_code: "LIMIT20", discount_pct: 20, discount_scope: "premium", discount_until: until.toISOString() }).eq("id", userId);
  }
  // 16.11 (9-poll): A+ tariflari ko'rinmaydi — xabarda Doyse «bugungi narx» (LIMIT20 chegirmasi eski A+ to'lov oqimi uchun yoziladi)
  const name = esc(p.full_name.split(" ")[0] || "do‘st");
  await notifyUser(userId,
    `📚 ${name}, bugun <b>${usedToday} ta savol</b> yechdingiz — zo‘r sur’at!\nBugungi bepul savollar tugadi — ertaga yana ochiladi.\n\n` +
    `Premium bilan to‘xtamasdan davom eting:\n${narxQatorlar(await doyseNarx())}`,
    { text: "💎 Premium", path: "/app/premium" });
}
