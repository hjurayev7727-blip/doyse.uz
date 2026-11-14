import "server-only";
import { esc } from "@/lib/bot/api";
import { notifyUser } from "@/lib/bot/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Bepul limitga birinchi marta yetgan foydalanuvchiga bir martalik shaxsiy taklif:
 * 24 soatlik −20% (Premium) — boshqa faol chegirmasi bo'lmasa. 08.10 qarori.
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
  const { data: plans } = await admin.from("plans").select("title, price_uzs").eq("is_active", true).is("offer_until", null).order("sort")
    .returns<{ title: string; price_uzs: number }[]>();
  const sum = (n: number) => new Intl.NumberFormat("ru-RU").format(n).replace(/ /g, " ");
  const lines = (plans ?? []).map((pl) => hasDiscount
    ? `💎 ${esc(pl.title.split(" (")[0])} — <b>${sum(pl.price_uzs)} so‘m</b>`
    : `💎 ${esc(pl.title.split(" (")[0])} — <b>${sum(Math.round((pl.price_uzs * 0.8) / 1000) * 1000)} so‘m</b> (<s>${sum(pl.price_uzs)}</s>)`).join("\n");
  const name = esc(p.full_name.split(" ")[0] || "do‘st");
  await notifyUser(userId,
    `📚 ${name}, bugun <b>${usedToday} ta savol</b> yechdingiz — zo‘r sur’at!\nBepul limit tugadi. Imtihonga tayyorlanayotganlar kuniga 40–60 savol yechadi.\n\n` +
    (hasDiscount ? `Premium bilan to‘xtamasdan davom eting:\n${lines}` : `🎁 Faqat siz uchun, 24 soat — <b>−20%</b>:\n${lines}\n\nMuddat o‘tgach narx odatiy holiga qaytadi.`),
    { text: "💎 Premium", path: "/app/premium" });
}
