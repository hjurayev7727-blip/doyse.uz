// Cloudflare Workers kirish nuqtasi: OpenNext (fetch) + Vercel Cron o'rnini bosuvchi scheduled.
// .open-next/worker.js build vaqtida yaratiladi — fayl tsconfig'dan chiqarilgan, wrangler bundle qiladi
import handler from "./.open-next/worker.js";
import { CRONS } from "./cf-crons";
import { oldHostRedirect } from "./cf-redirect";
import { huquqRedirect } from "./src/lib/doyse-ulash";

type Env = { CRON_SECRET?: string; NEXT_PUBLIC_SITE_URL?: string; DB?: string; MAINT?: string; DOYSE_ULASH?: string };

const worker = {
  // 12.12 (B2): DOYSE_ULASH=1 — huquq.doyse.uz ochiq sahifalari doyse.uz ga 301 (/api, /tg, /admin va Doyse'da hali yo'q sahifalar qoladi)
  fetch: ((req, env, ctx) => oldHostRedirect(req) ?? huquqRedirect(req, (env as Env).DOYSE_ULASH === "1") ?? handler.fetch(req, env, ctx)) as typeof handler.fetch,
  async scheduled(event: { cron: string }, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    if (env.MAINT === "1") return; // baza ko'chirish: cron yozuvsiz yarim ishlab, xabarni ikki marta yubormasin
    const path = CRONS[event.cron];
    if (!path) throw new Error(`cron uchun yo'l yo'q: ${event.cron}`);
    const tick = path === "/api/cron/tick";
    if (tick && env.DB !== "d1") return; // Supabase rejimida tickni pg_cron yurgizadi
    const base = env.NEXT_PUBLIC_SITE_URL;
    if (!base || !env.CRON_SECRET) throw new Error("NEXT_PUBLIC_SITE_URL yoki CRON_SECRET sozlanmagan");
    const req = new Request(new URL(path, base), { method: tick ? "POST" : "GET", headers: { authorization: `Bearer ${env.CRON_SECRET}` } });
    const res = await handler.fetch(req, env, ctx);
    if (!res.ok) throw new Error(`cron ${event.cron} ${path}: ${res.status}`);
  },
};
export default worker;

// OpenNext Durable Object'lari (kesh navbati) — worker.js eksport qiladi
export * from "./.open-next/worker.js";
