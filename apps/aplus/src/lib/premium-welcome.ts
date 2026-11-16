import "server-only";
// v7c: Payme orqali Premium to'langach talabaga «👑 Ism, tabriklaymiz» (bir marta — payme_orders.welcomed_at). Dars to'lovi — o'z oqimida.
import { esc } from "@/lib/bot/api";
import { notifyUser } from "@/lib/bot/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export async function welcomePremiumAfterPayme(transactionId: unknown): Promise<void> {
  if (typeof transactionId !== "string" || !transactionId) return;
  const admin = createSupabaseAdmin();
  const { data: tx } = await admin.from("payme_transactions").select("order_code, state").eq("id", transactionId).maybeSingle<{ order_code: string; state: number }>();
  if (!tx || tx.state !== 2) return;
  const { data: claimed } = await admin.from("payme_orders").update({ welcomed_at: new Date().toISOString() })
    .eq("code", tx.order_code).eq("status", "paid").neq("kind", "book").is("welcomed_at", null).select("user_id").returns<{ user_id: string }[]>();
  const userId = claimed?.[0]?.user_id;
  if (!userId) return;
  const [{ data: p }, { data: sub }] = await Promise.all([
    admin.from("profiles").select("full_name").eq("id", userId).maybeSingle<{ full_name: string }>(),
    admin.from("subscriptions").select("ends_at").eq("user_id", userId).order("ends_at", { ascending: false }).limit(1).maybeSingle<{ ends_at: string }>(),
  ]);
  const name = (p?.full_name ?? "").split(" ")[0];
  const until = sub?.ends_at ? new Date(sub.ends_at).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" }) : null;
  await notifyUser(userId,
    `👑 <b>${name ? `${esc(name)}, t` : "T"}abriklaymiz — endi siz Premium a’zosiz!</b>${until ? `\n\n${until} gacha hammasi ochiq:` : "\n\nHammasi ochiq:"}\n✅ Cheksiz mashq\n✅ 10 ta sinov varianti\n✅ Haftalik shaxsiy tahlil\n✅ Premium klub`,
    { text: "👑 Boshlash", path: "/app/premium" }, [], "pay");
}
