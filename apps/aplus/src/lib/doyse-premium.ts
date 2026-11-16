// DOYSE → A+ Premium ko'prigi (16.11, egasi): DOYSE da berilgan Premium / VIP / sinov A+ da ham (migratsiya 116, doyse_premium_set).
// Faqat server-server: DOYSE Worker (apps/api/src/apsync.mjs) tanani DOYSE_SSO_SECRET bilan imzolaydi —
// x-ap-ts + x-ap-sig = hex(HMAC-SHA256(sir, ts + "." + tana)), ±5 daqiqa (A+ → DOYSE hamyon ko'prigi bilan bir xil usul).
import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const SIG_WIN = 300_000;

async function hmacHex(secret: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}
const same = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

/** Imzo to'g'rimi: sir ≥ 32 belgi, vaqt ±5 daqiqa, HMAC mos */
export async function doyseSigOk(raw: string, ts: string | null, sig: string | null, secret = process.env.DOYSE_SSO_SECRET, at = Date.now()): Promise<boolean> {
  if (!secret || secret.length < 32 || !ts || !sig || !/^\d{10,16}$/.test(ts) || Math.abs(at - Number(ts)) > SIG_WIN) return false;
  return same(await hmacHex(secret, `${ts}.${raw}`), sig.toLowerCase());
}

export type PremiumSync = { tg: number; until: number; kind: "premium" | "vip" | "trial"; ref: string | null; cut: boolean };

/** Tana tekshiruvi: tg — musbat butun, until — ms, kind — ro'yxatdan */
export function parsePremiumSync(b: Record<string, unknown>): PremiumSync | null {
  const tg = Number(b.tg), until = Number(b.until), kind = String(b.kind ?? "premium");
  if (!Number.isSafeInteger(tg) || tg <= 0 || !Number.isSafeInteger(until) || until < 0 || !["premium", "vip", "trial"].includes(kind)) return null;
  return { tg, until, kind: kind as PremiumSync["kind"], ref: typeof b.ref === "string" ? b.ref.slice(0, 60) : null, cut: b.cut === true || b.cut === 1 };
}

export async function applyPremiumSync(s: PremiumSync) {
  const { data, error } = await createSupabaseAdmin().rpc("doyse_premium_set", {
    p_tg: s.tg, p_until: new Date(s.until).toISOString(), p_plan: s.kind, p_ref: s.ref, p_cut: s.cut,
  });
  return error ? { err: "server" as const } : { ok: 1 as const, ...(data as Record<string, unknown>) };
}
