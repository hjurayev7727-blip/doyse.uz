import { trackPayment } from "@/lib/analytics";
import "server-only";
import { esc } from "@/lib/bot/api";
import { botApi, notifyUser } from "@/lib/bot/server";
import { groupOptions } from "@/lib/group-request";
import { activeDiscount, applyDiscount, premiumCredit } from "@/lib/discount";
import { formatUzs } from "@/lib/payments";
import { starsFor } from "@/lib/stars-price";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Payload: guruh — "g:<groupId>:<option>:<userId>", Premium — "p:<planCode>:<userId>" (≤ 128 bayt) */
export type StarsTarget = { kind: "group"; group: number; option: string; userId: string } | { kind: "plan"; plan: string; userId: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function encodeStars(t: StarsTarget): string {
  return t.kind === "group" ? `g:${t.group}:${t.option}:${t.userId}` : `p:${t.plan}:${t.userId}`;
}
export function decodeStars(payload: string): StarsTarget | null {
  const p = payload.split(":");
  if (p[0] === "g" && p.length === 4 && /^\d+$/.test(p[1]) && /^[a-z]{1,20}$/.test(p[2]) && UUID.test(p[3])) return { kind: "group", group: Number(p[1]), option: p[2], userId: p[3] };
  if (p[0] === "p" && p.length === 3 && /^[a-z0-9_-]{1,32}$/.test(p[1]) && UUID.test(p[2])) return { kind: "plan", plan: p[1], userId: p[2] };
  return null;
}

/** Narx va nom — serverdagi joriy tarifdan (mijoz yuborgan raqamga ishonilmaydi) */
async function priceOf(t: StarsTarget): Promise<{ title: string; priceUzs: number } | null> {
  const d = await activeDiscount(t.userId);
  if (t.kind === "group") {
    const o = (await groupOptions(t.group)).find((x) => x.code === t.option);
    const credit = await premiumCredit(t.userId);
    return o ? { title: `Guruh darsi · ${o.title}`, priceUzs: Math.max(0, applyDiscount(o.price_uzs, d, "dars") - credit) } : null;
  }
  const { data } = await createSupabaseAdmin().rpc("plan_available", { p_plan: t.plan, p_user: t.userId });
  if (!data) return null;
  const { data: pl } = await createSupabaseAdmin().from("plans").select("title, price_uzs").eq("code", t.plan).maybeSingle<{ title: string; price_uzs: number }>();
  return pl ? { title: `Premium · ${pl.title}`, priceUzs: applyDiscount(pl.price_uzs, d, "premium") } : null;
}

/** Mini App'da ochiladigan Stars to'lov havolasi */
export async function createStarsInvoice(t: StarsTarget): Promise<string | null> {
  const api = botApi();
  const price = await priceOf(t);
  if (!api || !price) return null;
  const stars = starsFor(price.priceUzs);
  // To'lov boshlandi — to'lanmasa 1 soat / 24 soatda eslatma (src/lib/payment-nudges.ts)
  const { markCheckout } = await import("@/lib/payment-nudges");
  await markCheckout(t.userId, t.kind === "group" ? "dars" : "premium", t.kind === "group" ? `${t.group}:${t.option}` : t.plan, "stars");
  const r = await api.call<string>("createInvoiceLink", {
    title: `Doyse · A+ — ${price.title}`.slice(0, 32),
    description: `${price.title} · ${formatUzs(price.priceUzs)} o‘rniga ${stars}⭐`.slice(0, 255),
    payload: encodeStars(t),
    currency: "XTR",
    prices: [{ label: price.title.slice(0, 32), amount: stars }],
  });
  return r;
}

/** pre_checkout_query: to'lovchi — payload egasi, summa — joriy narx */
export async function checkStarsPayload(telegramId: number, payload: string, stars: number): Promise<boolean> {
  const t = decodeStars(payload);
  if (!t) return false;
  const { data: p } = await createSupabaseAdmin().from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle<{ id: string }>();
  if (p?.id !== t.userId) return false;
  const price = await priceOf(t);
  return Boolean(price) && starsFor(price!.priceUzs) === stars;
}

/** successful_payment: qayd + guruh/Premium + xabarlar (takroriy charge — jim o'tadi) */
export async function starsPaid(telegramId: number, payload: string, chargeId: string, stars: number): Promise<void> {
  const t = decodeStars(payload);
  if (!t) return;
  const admin = createSupabaseAdmin();
  const { data, error } = await admin.rpc("record_stars_payment", {
    p_user: t.userId, p_kind: t.kind, p_ref: t.kind === "group" ? t.option : t.plan, p_group: t.kind === "group" ? t.group : null, p_charge: chargeId, p_stars: stars,
  });
  const r = data as { ok: boolean; already?: boolean; payment_id?: number; reason?: string } | null;
  if (error || !r?.ok) {
    console.error("stars record", error?.message ?? r?.reason, chargeId);
    return;
  }
  if (r.already) return;
  if (r.payment_id) await trackPayment({ id: r.payment_id });

  if (t.kind === "group") {
    const { afterGroupPaymentApproved } = await import("@/lib/group-request");
    await afterGroupPaymentApproved(r.payment_id!);
  } else {
    await notifyUser(t.userId, `⭐ To‘lov qabul qilindi — <b>Premium yoqildi</b>. Omad!`, { text: "💎 Premium", path: "/app/premium" }, [], "pay");
  }

  // Adminlarga xabar (tasdiqlash shart emas)
  const api = botApi();
  if (!api) return;
  const [{ data: who }, { data: admins }] = await Promise.all([
    admin.from("profiles").select("full_name, telegram_username").eq("id", t.userId).maybeSingle<{ full_name: string; telegram_username: string | null }>(),
    admin.from("profiles").select("telegram_id").eq("role", "admin").not("telegram_id", "is", null).returns<{ telegram_id: number }[]>(),
  ]);
  const name = `${who?.full_name ?? "Foydalanuvchi"}${who?.telegram_username ? ` (@${who.telegram_username})` : ""}`;
  const what = t.kind === "group" ? `Guruh darsi (${t.option})` : `Premium (${t.plan})`;
  for (const a of admins ?? []) {
    await api.sendMessage(Number(a.telegram_id), `⭐ <b>Stars to‘lovi</b> — avtomatik tasdiqlandi\n\n${esc(name)} · ${esc(what)} · <b>${stars}⭐</b>\nTo‘lov #${r.payment_id}`).catch(() => {});
  }
}
