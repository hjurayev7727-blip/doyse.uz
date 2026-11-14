// Ma'lumot qatlami: har funksiya avval adminni tekshiradi, keyin DOYSE (Worker API) va A+ (Supabase) dan o'qiydi.
// Faqat o'qish. Javoblar zod bilan tekshiriladi; bir tomon xato bersa — ikkinchisi baribir ko'rinadi.
import {
  AplusOverview, AplusStats, AplusUserHit, AplusUserStatus, DoyseOverview, DoyseUserHit, DoyseUserStatus, type Side, type UserQuery,
} from "@doyse/api";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { doyse, useMock } from "./doyse.ts";
import * as mock from "./mock.ts";
import { requireAdmin } from "./session.ts";

const env = process.env;

async function side<T>(f: () => Promise<T>): Promise<Side<T>> {
  try {
    return { ok: true, data: await f() };
  } catch (e) {
    console.error("[admin]", e);
    return { ok: false, error: e instanceof Error ? e.message : "xato" };
  }
}

// ── DOYSE: gateway (/api/admin/call) ──
async function dy<T extends z.ZodType>(a: string, p: Record<string, unknown>, pick: (r: Record<string, unknown>) => unknown, schema: T): Promise<z.infer<T>> {
  const r = await doyse(a, p);
  if (r.err) throw new Error(`DOYSE ${a}: ${r.err}`);
  return schema.parse(pick(r));
}

// ── A+: Supabase, service role (RLS chetlab o'tiladi — shuning uchun faqat server tomonda) ──
function sb() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY sozlanmagan");
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
const must = <T,>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(`A+: ${r.error.message}`);
  return r.data;
};
// PostgREST `or=` filtrida maxsus belgilar bo'lmasin
const like = (s: string) => `%${s.replace(/[%_,()*\\]/g, " ").trim()}%`;

type ProfileRow = { id: string; telegram_id: number | null; full_name: string | null; telegram_username: string | null };
const toHit = (p: ProfileRow) => AplusUserHit.parse({ id: p.id, tg: p.telegram_id, name: p.full_name ?? "", username: p.telegram_username });

export async function overview() {
  await requireAdmin();
  if (useMock()) return { doyse: { ok: true, data: mock.doyseOverview }, aplus: { ok: true, data: mock.aplusOverview } } as const;
  const [d, a] = await Promise.all([
    side(() => dy("adm.overview", {}, (r) => r, DoyseOverview)),
    side(async () => {
      const c = sb();
      const [stats, groups] = await Promise.all([
        c.rpc("admin_stats"),
        c.from("groups").select("id", { count: "exact", head: true }).is("archived_at", null),
      ]);
      if (groups.error) throw new Error(`A+: ${groups.error.message}`);
      return AplusOverview.parse({ ...AplusStats.parse(must(stats)), groups_active: groups.count ?? 0 });
    }),
  ]);
  return { doyse: d, aplus: a };
}

export async function search(q: UserQuery) {
  await requireAdmin();
  if (useMock()) return { doyse: { ok: true, data: mock.doyseSearch(q) }, aplus: { ok: true, data: mock.aplusSearch(q) } } as const;
  const [d, a] = await Promise.all([
    side(() => dy("adm.users", "tg" in q ? { tg: q.tg } : { q: q.name }, (r) => r.list, z.array(DoyseUserHit))),
    side(async () => {
      let r = sb().from("profiles").select("id, telegram_id, full_name, telegram_username").limit(20);
      r = "tg" in q ? r.eq("telegram_id", q.tg) : r.or(`full_name.ilike.${like(q.name)},telegram_username.ilike.${like(q.name)}`);
      return (must(await r) as ProfileRow[]).map(toHit);
    }),
  ]);
  return { doyse: d, aplus: a };
}

export async function userByTg(tg: number) {
  await requireAdmin();
  if (useMock()) return { doyse: { ok: true, data: mock.doyseUser(tg) }, aplus: { ok: true, data: mock.aplusUser(tg) } } as const;
  const [d, a] = await Promise.all([
    side(() => dy("adm.user", { tg }, (r) => r.user, DoyseUserStatus.nullable())),
    side(async () => {
      const c = sb();
      const p = must(await c.from("profiles").select("id, telegram_id, full_name, telegram_username, role, blocked_at, created_at").eq("telegram_id", tg).maybeSingle()) as
        (ProfileRow & { role: string; blocked_at: string | null; created_at: string }) | null;
      if (!p) return null;
      const now = new Date().toISOString();
      const [sub, pays, mem] = await Promise.all([
        c.from("subscriptions").select("ends_at").eq("user_id", p.id).lte("starts_at", now).gt("ends_at", now).order("ends_at", { ascending: false }).limit(1),
        c.from("payments").select("id, amount_uzs, status, provider, created_at").eq("user_id", p.id).order("created_at", { ascending: false }).limit(10),
        c.from("group_members").select("paid_until, groups(id, name)").eq("user_id", p.id),
      ]);
      const groups = (must(mem) as unknown as { paid_until: string | null; groups: { id: number; name: string } | null }[])
        .filter((m) => m.groups).map((m) => ({ id: m.groups!.id, name: m.groups!.name, paid_until: m.paid_until }));
      return AplusUserStatus.parse({
        ...toHit(p), role: p.role, blocked: !!p.blocked_at, created_at: p.created_at,
        premium_until: (must(sub) as { ends_at: string }[])[0]?.ends_at ?? null,
        payments: must(pays), groups,
      });
    }),
  ]);
  return { doyse: d, aplus: a };
}
