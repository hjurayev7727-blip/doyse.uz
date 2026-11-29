import "server-only";
// PostHog (EU) mahsulot analitikasi — faqat serverdan: klient SDK, cookie, CSP o'zgarishi yo'q. Reja: ../docs/ANALITIKA-REJA.md
// Maxfiylik: ism, telefon, chek yuborilmaydi; distinct_id — Supabase uuid; Telegram ID faqat HMAC (tg_hash) ko'rinishida.
// POSTHOG_KEY bo'lmasa — hech narsa yuborilmaydi (lokal/test). Hech qachon xato tashlamaydi va javobni kechiktirmaydi.
import { createHash, createHmac } from "node:crypto";
import { after } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

type Props = Record<string, unknown>;

// PostHog loyiha kaliti ochiq (phc_, brauzerga ham beriladi) — Vercel env yo'q bo'lsa prodda shu ishlatiladi (14.10: env API'ga kirish yo'q)
const PUBLIC_KEY = "phc_v4uPGDoQPrmjmVqFLNzBSGAwfqxQ2egtS3R7kgFT7YxQ";
const phKey = () => process.env.POSTHOG_KEY?.trim() || (process.env.NODE_ENV === "production" ? PUBLIC_KEY : "");

/** Telegram ID → 16 belgili HMAC (Doyse bilan bir xil tuz — bitta talabani ikki loyihada solishtirish uchun) */
export function tgHash(telegramId: number | string | null | undefined): string | undefined {
  const salt = process.env.ANALYTICS_SALT;
  if (!salt || telegramId == null) return undefined;
  return createHmac("sha256", salt).update(String(telegramId)).digest("hex").slice(0, 16);
}

/** Bir xil kalit → bir xil UUID: PostHog takroriy hodisani (Payme qayta yuborishi) bitta deb hisoblaydi */
function stableUuid(key: string): string {
  const h = createHash("sha256").update(key).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function track(distinctId: string | null | undefined, event: string, properties: Props = {}, dedupeKey?: string): void {
  const key = phKey();
  if (!key || !distinctId) return;
  const host = (process.env.POSTHOG_HOST?.trim() || "https://eu.i.posthog.com").replace(/\/$/, "");
  const send = () =>
    fetch(`${host}/i/v0/e/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        event,
        distinct_id: distinctId,
        properties: { app: "aplus", $lib: "aplus-server", $process_person_profile: true, ...properties },
        timestamp: new Date().toISOString(),
        ...(dedupeKey ? { uuid: stableUuid(dedupeKey) } : {}),
      }),
      signal: AbortSignal.timeout(3000),
    }).then((r) => { if (!r.ok) console.error("posthog", event, r.status); }, () => {});
  try {
    after(send);
  } catch {
    void send(); // so'rov kontekstidan tashqari (cron/skript)
  }
}

/** payment.succeeded — Payme, Stars va qo'lda tasdiq bitta joydan (payments qatori bo'yicha; takror — bitta hodisa) */
export async function trackPayment(where: { id: number } | { paymeTx: string }): Promise<void> {
  if (!phKey()) return;
  let q = createSupabaseAdmin().from("payments").select("id, user_id, provider, amount_uzs, months, plan_code, group_request_id, status");
  q = "id" in where ? q.eq("id", where.id) : q.eq("provider", "payme").eq("external_id", where.paymeTx);
  const { data: p } = await q.maybeSingle<{ id: number; user_id: string; provider: string; amount_uzs: number; months: number; plan_code: string | null; group_request_id: number | null; status: string }>();
  if (p?.status !== "paid") return;
  const product = p.group_request_id ? "dars" : "premium";
  track(p.user_id, "payment.succeeded", {
    product,
    plan: p.plan_code ?? `${p.months}m`,
    method: p.provider === "manual" ? "card" : p.provider,
    amount_uzs: p.amount_uzs,
    ...(product === "premium" ? { $set: { plan_status: "premium" } } : {}),
  }, `payment:${p.id}`);
}
