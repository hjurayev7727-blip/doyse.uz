import "server-only";
// admin.doyse.uz uchun A+ o'qish amallari (faqat o'qish). Mavjud loaderlar qayta ishlatiladi; qolganlari — sahifalardagi so'rovlarning o'zi.
import { adminCounts } from "@/app/admin/_ui/data";
import { groupFormData } from "@/app/admin/guruhlar/form-data";
import { loadGroups } from "@/app/admin/guruhlar/load";
import { groupReport } from "@/app/admin/guruhlar/report";
import { receiptSignedUrl } from "@/lib/payments";
import type { createSupabaseAdmin } from "@/lib/supabase/server";
import type { Profile } from "@/lib/auth";

type Sb = ReturnType<typeof createSupabaseAdmin>;
type P = Record<string, unknown>;
type Ctx = { userId: string; profile: Profile };
const s = (v: unknown, n = 64) => String(v ?? "").trim().slice(0, n);
const int = (v: unknown, d = 0) => (Number.isSafeInteger(Number(v)) ? Number(v) : d);
const must = <T,>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
const PAGE = 50;

export const READS: Record<string, (sb: Sb, p: P, c: Ctx) => Promise<P>> = {
  "r.counts": async (_sb, _p, c) => ({ ...(await adminCounts(c.profile, c.userId)) }),
  "r.stats": async (sb) => ({ stats: must(await sb.rpc("admin_stats")) }),
  "r.users": async (sb, p) => ({ list: must(await sb.rpc("admin_users", { p_filter: s(p.filter) || "all", p_q: s(p.q).replace(/[%_\\]/g, ""), p_offset: int(p.offset), p_limit: PAGE })) }),
  "r.export": async (sb, p) => {
    const rows = must(await sb.rpc("admin_users", { p_filter: s(p.filter) || "all", p_q: s(p.q).replace(/[%_\\]/g, ""), p_offset: 0, p_limit: 1000 })) as { id: string }[];
    const ph = must(await sb.from("profiles").select("id, phone").in("id", rows.map((r) => r.id))) as { id: string; phone: string | null }[];
    const m = new Map(ph.map((x) => [x.id, x.phone]));
    return { list: rows.map((r) => ({ ...r, phone: m.get(r.id) ?? null })) };
  },
  "r.user": async (sb, p) => {
    const id = s(p.id, 36);
    const [profile, subs, pays, groups] = await Promise.all([
      sb.from("profiles").select("id, full_name, role, telegram_id, telegram_username, phone, region, perms, blocked_at, blocked_reason, created_at, onboarded_at, last_active_on").eq("id", id).maybeSingle(),
      sb.from("subscriptions").select("starts_at, ends_at, source").eq("user_id", id).order("ends_at", { ascending: false }).limit(10),
      sb.from("payments").select("id, provider, amount_uzs, status, plan_code, created_at, paid_at").eq("user_id", id).order("created_at", { ascending: false }).limit(20),
      sb.from("group_members").select("paid_until, joined_at, groups(id, name)").eq("user_id", id),
    ]);
    return { profile: must(profile), subscriptions: must(subs), payments: must(pays), groups: must(groups) };
  },
  // admin.doyse.uz bosh sahifasi: Telegram ID yoki ism bo'yicha qidiruv va bitta odamning holati (packages/api admin.ts sxemalari)
  "r.find": async (sb, p) => {
    const tg = int(p.tg), q = s(p.q).replace(/[%_,()*\\]/g, " ").trim();
    let r = sb.from("profiles").select("id, telegram_id, full_name, telegram_username").limit(20);
    r = tg > 0 ? r.eq("telegram_id", tg) : r.or(`full_name.ilike.%${q}%,telegram_username.ilike.%${q}%`);
    return { list: q.length < 2 && !(tg > 0) ? [] : ((must(await r) ?? []) as { id: string; telegram_id: number | null; full_name: string | null; telegram_username: string | null }[]).map((x) => ({ id: x.id, tg: x.telegram_id, name: x.full_name ?? "", username: x.telegram_username })) };
  },
  "r.bytg": async (sb, p) => {
    const pr = must(await sb.from("profiles").select("id, telegram_id, full_name, telegram_username, role, blocked_at, created_at").eq("telegram_id", int(p.tg)).maybeSingle()) as
      { id: string; telegram_id: number; full_name: string | null; telegram_username: string | null; role: string; blocked_at: string | null; created_at: string } | null;
    if (!pr) return { user: null };
    const now = new Date().toISOString();
    const [sub, pays, mem] = await Promise.all([
      sb.from("subscriptions").select("ends_at").eq("user_id", pr.id).lte("starts_at", now).gt("ends_at", now).order("ends_at", { ascending: false }).limit(1),
      sb.from("payments").select("id, amount_uzs, status, provider, created_at").eq("user_id", pr.id).order("created_at", { ascending: false }).limit(10),
      sb.from("group_members").select("paid_until, groups(id, name)").eq("user_id", pr.id),
    ]);
    const groups = ((must(mem) ?? []) as unknown as { paid_until: string | null; groups: { id: number; name: string } | null }[]).filter((m) => m.groups).map((m) => ({ id: m.groups!.id, name: m.groups!.name, paid_until: m.paid_until }));
    return { user: { id: pr.id, tg: pr.telegram_id, name: pr.full_name ?? "", username: pr.telegram_username, role: pr.role, blocked: !!pr.blocked_at, created_at: pr.created_at,
      premium_until: ((must(sub) ?? []) as { ends_at: string }[])[0]?.ends_at ?? null, payments: (must(pays) ?? []).map((x) => ({ ...x, id: String(x.id) })), groups } };
  },
  "r.overview": async (sb) => {
    const [stats, groups] = await Promise.all([sb.rpc("admin_stats"), sb.from("groups").select("id", { count: "exact", head: true }).is("archived_at", null)]);
    if (groups.error) throw new Error(groups.error.message);
    return { ...(must(stats) as P), groups_active: groups.count ?? 0 };
  },
  "r.staff": async (sb) => ({ list: must(await sb.from("profiles").select("id, full_name, telegram_username, role, perms, teacher_share").or("role.neq.student,perms.neq.{}").order("role")) }),
  "r.payments": async (sb, p) => ({ list: must(await sb.from("payments").select("id, user_id, provider, amount_uzs, months, status, plan_code, promo_code, group_request_id, reject_reason, receipt_path, created_at, paid_at, profiles!payments_user_id_fkey(full_name, telegram_username, telegram_id, fake_receipts)").eq("status", s(p.status) || "pending").order("created_at", { ascending: false }).limit(200)) }),
  "r.requests": async (sb, p) => ({ list: must(await sb.from("group_requests").select("id, user_id, group_id, full_name, status, option_code, payment_id, created_at, decided_at, groups(name)").eq("status", s(p.status) || "pending").order("created_at", { ascending: false }).limit(200)) }),
  "r.groups": async (_sb, p) => ({ list: await loadGroups({ archived: s(p.archived) === "1" }, (await groupFormData()).common) }),
  "r.group": async (_sb, p) => ({ ...(await groupReport(int(p.id))) }),
  "r.reports": async (sb, p) => ({ list: must(await sb.from("reports").select("id, message, status, rewarded, created_at, question_id, profiles!reports_user_id_fkey(full_name, telegram_username)").eq("status", s(p.status) || "open").order("created_at", { ascending: false }).limit(200)) }),
  "r.leads": async (sb) => ({ list: must(await sb.from("support_leads").select("id, created_at, name, channel, question, summary, temp, reason, draft, cta, status, sent_text").order("created_at", { ascending: false }).limit(200)) }),
  "r.support": async (sb) => ({ list: must(await sb.from("support_messages").select("id, created_at, user_id, telegram_id, channel, role, body, handoff, profiles!support_messages_user_id_fkey(full_name, telegram_username)").order("created_at", { ascending: false }).limit(300)) }),
  "r.broadcasts": async (sb) => ({ list: must(await sb.from("broadcasts").select("*").order("id", { ascending: false }).limit(50)) }),
  "r.announcements": async (sb) => ({ list: must(await sb.from("announcements").select("*").order("id", { ascending: false }).limit(100)) }),
  "r.contests": async (sb) => ({ list: must(await sb.from("contests").select("*").order("id", { ascending: false }).limit(100)) }),
  "r.promo": async (sb) => ({ list: must(await sb.from("promo_codes").select("*").limit(300)) }),
  "r.plans": async (sb) => ({ list: must(await sb.from("plans").select("*").order("sort")) }),
  "r.settings": async (sb) => ({ list: must(await sb.from("app_settings").select("key, value, updated_at").neq("key", "bot_texts")) }),
  "r.bottexts": async (sb) => ({ texts: (must(await sb.from("app_settings").select("value").eq("key", "bot_texts").maybeSingle()) as { value: unknown } | null)?.value ?? {} }),
  "r.partners": async (sb, _p, c) => ({ sources: must(await sb.rpc("admin_source_stats", { p_admin: c.userId, p_days: 30 })), referrers: must(await sb.rpc("admin_referrers", { p_admin: c.userId })), spend: must(await sb.from("ads_spend").select("source, amount_uzs")) }),
  "r.shares": async (sb, p) => {
    const m = /^\d{4}-\d{2}$/.test(s(p.month)) ? s(p.month) : new Date().toISOString().slice(0, 7);
    const from = `${m}-01`, to = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 1)).toISOString().slice(0, 10);
    return { month: m, list: must(await sb.from("payments").select("amount_uzs, paid_at, group_requests!payments_group_request_id_fkey(groups(name, teacher_id))").eq("status", "paid").not("group_request_id", "is", null).gte("paid_at", from).lt("paid_at", to)) };
  },
  // admin.doyse.uz v2: chek rasmi (10 daqiqalik imzolangan havola) va 14 kunlik tushum (Toshkent kuni bo'yicha)
  "r.receipt": async (sb, p) => {
    const r = must(await sb.from("payments").select("receipt_path").eq("id", int(p.id)).maybeSingle()) as { receipt_path: string | null } | null;
    return { url: r?.receipt_path ? await receiptSignedUrl(r.receipt_path) : null, pdf: !!r?.receipt_path?.endsWith(".pdf") };
  },
  "r.daily": async (sb) => {
    const day = (t: number | string) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
    const days = Array.from({ length: 14 }, (_, i) => day(Date.now() - (13 - i) * 864e5));
    const rows = must(await sb.from("payments").select("amount_uzs, paid_at").eq("status", "paid").gte("paid_at", new Date(Date.parse(days[0] + "T00:00:00+05:00")).toISOString()).limit(5000)) as { amount_uzs: number; paid_at: string }[];
    const by: Record<string, number> = {};
    for (const r of rows) by[day(r.paid_at)] = (by[day(r.paid_at)] ?? 0) + (Number(r.amount_uzs) || 0);
    return { rev14: days.map((d) => ({ d, s: by[d] ?? 0 })) };
  },
  "r.log": async (sb, p) => {
    let q = sb.from("admin_log").select("*").order("id", { ascending: false }).limit(100);
    if (int(p.before)) q = q.lt("id", int(p.before));
    return { list: must(await q) };
  },
};
