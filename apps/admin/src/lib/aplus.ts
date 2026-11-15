// A+ ichki yo'li (POST /api/admin/<amal>, apps/aplus/src/app/api/admin) — faqat serverda. Access JWT uzatiladi; A+ o'zi tekshiradi.
// Prod: Service Binding (env.APLUS). Lokal: APLUS_API_URL yoki ADMIN_MOCK=1. Supabase kaliti bu ilovada YO'Q.
import { headers } from "next/headers";
import { useMock } from "./doyse.ts";
import * as mock from "./mock.ts";
import { requireAdmin } from "./session.ts";

type Res = Record<string, unknown> & { err?: string };

async function binding(): Promise<{ fetch: typeof fetch } | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    return ((await getCloudflareContext({ async: true })).env as { APLUS?: { fetch: typeof fetch } }).APLUS ?? null;
  } catch {
    return null;
  }
}

// Sinov paneli (admin-sinov): A+ ning sinov muhiti yo'q — prod A+ ga hech qanday so'rov ketmasin (o'qish ham, yozuv ham)
export const aplusOff = () => process.env.ADMIN_APLUS_OFF === "1";
export const APLUS_OFF_MSG = "A+ sinovda ulanmagan (sinov muhiti yo'q — prod A+ ga so'rov yuborilmaydi)";

export async function aplus(amal: string, p: Record<string, unknown> = {}): Promise<Res> {
  if (aplusOff()) return { err: APLUS_OFF_MSG };   // requireAdmin'dan oldin ham xavfsiz: hech narsa o'qilmaydi
  await requireAdmin();
  if (useMock()) return mock.aplusCall(amal, p);
  const init: RequestInit = {
    method: "POST",
    headers: { "content-type": "application/json", "cf-access-jwt-assertion": (await headers()).get("cf-access-jwt-assertion") ?? "" },
    body: JSON.stringify({ p }),
    cache: "no-store",
  };
  const url = process.env.APLUS_API_URL, b = url ? null : await binding();
  if (!url && !b) throw new Error("A+ ulanmagan (APLUS_API_URL yoki APLUS service binding)");
  const path = `/api/admin/${encodeURIComponent(amal)}`;
  const r = url ? await fetch(new URL(path, url), init) : await b!.fetch(new Request(`https://aplus${path}`, init));
  const body = (await r.json().catch(() => ({ err: `HTTP ${r.status}` }))) as Res;
  return r.ok || body.err ? body : { err: `A+: HTTP ${r.status}` };
}
