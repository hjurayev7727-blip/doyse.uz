// admin.doyse.uz (apps/admin) → A+ ichki yo'li: POST /api/admin/<amal>  { p: { maydon: qiymat } }
// Kirish: Cloudflare Access JWT (imzo, iss, aud, muddat) → email → Telegram ID (ADMIN_EMAILS) → SAYT_ADMINS → profiles.role = admin.
// Yozuv amallari — A+ ning mavjud server-action'lari (huquq tekshiruvi, logAdmin, bot xabarlari o'zgarishsiz), egasi nomidan.
// Env: CF_ACCESS_TEAM_DOMAIN, CF_ACCESS_AUD_ADMIN, ADMIN_EMAILS, SAYT_ADMINS.
import { type AccessEnv, accessAdmin } from "@doyse/api/access";
import { APLUS_AMALLAR } from "@doyse/api/registry";
import * as bot_matnlar from "@/app/admin/bot-matnlar/actions";
import * as elonlar from "@/app/admin/elonlar/actions";
import * as foydalanuvchilar from "@/app/admin/foydalanuvchilar/actions";
import * as guruhlar from "@/app/admin/guruhlar/actions";
import * as lidlar from "@/app/admin/lidlar/actions";
import * as manbalar from "@/app/admin/manbalar/actions";
import * as musobaqalar from "@/app/admin/musobaqalar/actions";
import * as promo from "@/app/admin/promo/actions";
import * as sozlamalar from "@/app/admin/sozlamalar/actions";
import * as tariflar from "@/app/admin/tariflar/actions";
import * as tolovlar from "@/app/admin/tolovlar/actions";
import * as xabar from "@/app/admin/xabar/actions";
import * as kontent from "@/app/app/kontent/actions";
import { adminAls } from "@/lib/admin-als";
import type { Profile } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { isRedirect, toForm } from "./lib";
import { READS } from "./reads";

export const dynamic = "force-dynamic";

type Fn = (...a: unknown[]) => Promise<unknown>;
const MODS: Record<string, Record<string, unknown>> = { "bot-matnlar": bot_matnlar, elonlar, foydalanuvchilar, guruhlar, lidlar, manbalar, musobaqalar, promo, sozlamalar, tariflar, tolovlar, xabar, kontent };
const PROFILE = "id, full_name, avatar_url, role, goal, region, script, telegram_id, telegram_username, streak_days, streak_best, last_active_on, bot_enabled, notify_morning, notify_evening, leaderboard_visible, diagnostic_at, onboarded_at, created_at, blocked_at, blocked_reason, perms";
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: Request, { params }: { params: Promise<{ amal: string }> }) {
  const { amal } = await params;
  const x = APLUS_AMALLAR.find((a) => a.a === amal);
  if (!x) return json({ err: "unknown" }, 404);
  const adm = await accessAdmin(req.headers.get("cf-access-jwt-assertion"), process.env as AccessEnv);
  if (!adm) return json({ err: "auth" }, 401);
  const sb = createSupabaseAdmin();
  const { data: profile } = await sb.from("profiles").select(PROFILE).eq("telegram_id", adm.tg).maybeSingle<Profile>();
  if (!profile || profile.role !== "admin" || profile.blocked_at) return json({ err: "noadmin" }, 403);
  let p: Record<string, unknown>;
  try { const b = (await req.json()) as { p?: unknown }; p = b?.p && typeof b.p === "object" && !Array.isArray(b.p) ? (b.p as Record<string, unknown>) : {}; } catch { return json({ err: "json" }, 400); }

  const ctx = { supabase: sb, userId: profile.id, email: adm.email, profile };
  return adminAls.run(ctx, async () => {
    try {
      if (x.k === "read") return json({ ok: 1, ...(await READS[amal]!(sb, p, ctx)) });
      const fn = MODS[x.d]?.[amal] as Fn | undefined;
      if (!fn) return json({ err: "unknown" }, 404);
      const fd = toForm(p);
      const r = x.k === "form" ? await fn(fd) : x.k === "prev" ? await fn(undefined, fd) : x.k === "none" ? await fn()
        : x.k === "id" ? await fn(Number(p.id)) : x.k === "idAt" ? await fn(Number(p.id), p.at ? String(p.at) : null) : (() => { throw new Error("call") })();
      return json({ ok: 1, result: r ?? null });
    } catch (e) {
      if (isRedirect(e)) return json({ ok: 1, result: null });
      console.error("api/admin", amal, e);
      return json({ err: e instanceof Error ? e.message.slice(0, 300) : "xato" });
    }
  });
}
