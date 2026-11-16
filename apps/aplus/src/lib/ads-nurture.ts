import "server-only";
import { capTake } from "@/lib/bot/cap";
import { openApp } from "@/lib/bot/handler";
import { botApi } from "@/lib/bot/server";
import { env } from "@/lib/env";
import { isQuietHour } from "@/lib/payment-nudge-text";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { ADS_PROMO, nextStep, nurtureText, type NurtureCtx } from "@/lib/ads-nurture-text";

type Due = { user_id: string; telegram_id: number; full_name: string; day: number; sent: string[]; diag_done: boolean; premium_active: boolean; has_discount: boolean };

/**
 * 10.10 (Ads voronka): reklama/hamkor kogortasiga 10 kunlik isitish. Tick'dan har 10 daqiqada (08–22), bir ishga ko'pi bilan 30 xabar.
 * Kuniga bitta sotuv xabari — ads_nurture_due boshqa eslatmalar bilan 20 soat oraliqni tekshiradi.
 */
export async function sendAdsNurture(): Promise<number> {
  if (isQuietHour()) return 0;
  const api = botApi();
  if (!api) return 0;
  const admin = createSupabaseAdmin();
  const data = (await admin.rpc("ads_nurture_due", { p_limit: 60 })).data as Due[] | null;
  if (!data?.length) return 0;
  const [mocks, high, seats, plans] = await Promise.all([
    admin.from("attempts").select("*", { count: "exact", head: true }).eq("mode", "mock").not("finished_at", "is", null),
    admin.from("attempts").select("*", { count: "exact", head: true }).eq("mode", "mock").not("finished_at", "is", null).gte("scaled_score", 45),
    admin.rpc("dars_free_seats"),
    admin.from("plans").select("title, price_uzs").eq("is_active", true).is("offer_until", null).order("sort").returns<{ title: string; price_uzs: number }[]>(),
  ]);
  const base = {
    proof: { mocks: mocks.count ?? 0, high: high.count ?? 0 }, seats: (seats.data ?? []) as NurtureCtx["seats"],
    premiumPrices: (plans.data ?? []).map((p) => ({ title: p.title, price: p.price_uzs })),
  };
  const site = env().NEXT_PUBLIC_SITE_URL;
  let sent = 0;
  for (const u of data) {
    if (sent >= 30) break;
    const next = nextStep(u.day, u.sent);
    if (!next) continue;
    const ctx: NurtureCtx = { ...base, name: u.full_name, diagDone: u.diag_done, premiumActive: u.premium_active, hasDiscount: u.has_discount };
    const msg = next.skip ? null : nurtureText(next.step, ctx);
    if (msg && !(await capTake(Number(u.telegram_id)))) continue;   // kunlik me'yor — keyingi tickda
    const { data: won } = await admin.rpc("claim_nurture", { p_user: u.user_id, p_step: next.step, p_status: msg ? "sent" : "skipped" });
    if (!won || !msg) continue;
    if (msg.promo) {
      await admin.from("profiles").update({
        discount_code: ADS_PROMO.code, discount_pct: ADS_PROMO.pct, discount_scope: "premium",
        discount_until: new Date(Date.now() + ADS_PROMO.hours * 3600_000).toISOString(),
      }).eq("id", u.user_id).or(`discount_until.is.null,discount_until.lt.${new Date().toISOString()}`);
    }
    await api.sendMessage(Number(u.telegram_id), msg.html, { reply_markup: { inline_keyboard: openApp(site, msg.button, msg.path) } }).catch(() => {});
    sent++;
  }
  return sent;
}

/** Kunlik admin hisobotiga qator: reklama/hamkor manbalari, oxirgi 7 kun (start → ro'yxat → to'lov) va butun davr xarajati/1 to'lov narxi */
export async function adsReportLine(): Promise<string> {
  const admin = createSupabaseAdmin();
  const { data: admins } = await admin.from("profiles").select("id").eq("role", "admin").limit(1).maybeSingle<{ id: string }>();
  if (!admins) return "";
  const [w, all, sp] = await Promise.all([
    admin.rpc("admin_source_stats", { p_admin: admins.id, p_days: 7 }),
    admin.rpc("admin_source_stats", { p_admin: admins.id, p_days: null }),
    admin.from("ads_spend").select("amount_uzs").returns<{ amount_uzs: number }[]>(),
  ]);
  const isAds = (s: string) => /^(ads[0-9]+[a-z]?|h_[a-z0-9_]+)$/.test(s);
  type S = { source: string; starts: number; users: number; paid_users: number };
  const agg = (rows: S[] | null) => (rows ?? []).filter((r) => isAds(r.source))
    .reduce((a, r) => ({ starts: a.starts + Number(r.starts), users: a.users + Number(r.users), paid: a.paid + Number(r.paid_users) }), { starts: 0, users: 0, paid: 0 });
  const wk = agg(w.data as S[] | null), tot = agg(all.data as S[] | null);
  const cost = (sp.data ?? []).reduce((a, r) => a + Number(r.amount_uzs), 0);
  const fmt = (n: number) => new Intl.NumberFormat("ru-RU").format(n).replace(/\s/g, " ");
  return `\n\n📣 <b>Ads + hamkor</b> (7 kun): ${wk.starts} start → ${wk.users} ro‘yxat → ${wk.paid} to‘lov` +
    (cost ? `\nJami xarajat ${fmt(cost)} so‘m · 1 to‘lov ${tot.paid ? `${fmt(Math.round(cost / tot.paid))} so‘m` : "— hali yo‘q"}` : "");
}
