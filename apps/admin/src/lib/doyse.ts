// Doyse Worker gateway (POST /api/admin/call) — faqat serverda. Access JWT so'rovdan olib uzatiladi; Worker uni o'zi tekshiradi.
// Prod: Service Binding (env.DOYSE) — internetga chiqmaydi. Lokal: DOYSE_API_URL (lokal Worker, DEV_ROLES=1) yoki ADMIN_MOCK=1.
import { headers } from "next/headers";
import * as mock from "./mock.ts";
import { requireAdmin } from "./session.ts";

export type J = { before?: unknown; after?: unknown; n?: number; sample?: string };
type Res = Record<string, unknown> & { err?: string };

export const useMock = () => process.env.ADMIN_MOCK === "1" && process.env.NODE_ENV !== "production";

async function binding(): Promise<{ fetch: typeof fetch } | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    return ((await getCloudflareContext({ async: true })).env as { DOYSE?: { fetch: typeof fetch } }).DOYSE ?? null;
  } catch {
    return null;
  }
}

export async function doyse(a: string, p: Record<string, unknown> = {}, j?: J): Promise<Res> {
  const admin = await requireAdmin();
  if (useMock()) return mock.doyseCall(a, p);
  const h = await headers();
  const init: RequestInit = {
    method: "POST",
    headers: { "content-type": "application/json", "cf-access-jwt-assertion": h.get("cf-access-jwt-assertion") ?? "", ...(admin.dev ? { "x-admin-dev": "1" } : {}) },
    body: JSON.stringify({ a, p, j }),
    cache: "no-store",
  };
  const url = process.env.DOYSE_API_URL;
  const b = url ? null : await binding();
  if (!url && !b) throw new Error("Doyse ulanmagan (DOYSE_API_URL yoki Doyse service binding)");
  const r = url ? await fetch(new URL("/api/admin/call", url), init) : await b!.fetch(new Request("https://doyse.uz/api/admin/call", init));
  if (!r.ok) throw new Error(`Doyse: HTTP ${r.status}`);
  return (await r.json()) as Res;
}
