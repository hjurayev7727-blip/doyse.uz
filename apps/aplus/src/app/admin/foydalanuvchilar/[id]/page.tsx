import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { z } from "zod";
import { can, requirePerm } from "@/lib/auth";
import { formatUzs } from "@/lib/payments";
import { serverNow } from "@/lib/dates";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { ActionPanel } from "./panel";

export const metadata: Metadata = { title: "Admin · Foydalanuvchi" };

type P = {
  id: string; full_name: string; telegram_username: string | null; telegram_id: number | null; phone: string | null; region: string | null; role: string;
  created_at: string; blocked_at: string | null; blocked_reason: string | null; streak_days: number; streak_best: number; fake_receipts: number; perms: string[]; teacher_share: number | null;
};
const ROLE: Record<string, string> = { student: "O‘quvchi", teacher: "Ustoz", author: "Muallif", reviewer: "Ekspert", admin: "Admin" };
const PROVIDER: Record<string, string> = { manual: "qo‘lda", stars: "Stars", payme: "Payme" };
const STATUS: Record<string, string> = { paid: "text-ok", pending: "text-amber", rejected: "text-no", refunded: "text-no" };
const d = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "2-digit" });
const Chip = ({ children, tone }: { children: React.ReactNode; tone: string }) => <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ${tone}`}>{children}</span>;

function Section({ title, count, open = false, children }: { title: string; count?: number; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="card group p-0!">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3.5">
        <b>{title}</b>
        <span className="flex items-center gap-2">{count != null && <Chip tone="bg-bg text-mute">{count}</Chip>}<ChevronRight size={18} className="text-mute transition group-open:rotate-90" aria-hidden /></span>
      </summary>
      <div className="border-t border-line p-4">{children}</div>
    </details>
  );
}

export default async function AdminUser({ params }: PageProps<"/admin/foydalanuvchilar/[id]">) {
  const now = serverNow();
  const { profile: me } = await requirePerm("premium");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const admin = createSupabaseAdmin();
  const { data: u } = await admin.from("profiles")
    .select("id, full_name, telegram_username, telegram_id, phone, region, role, created_at, blocked_at, blocked_reason, streak_days, streak_best, fake_receipts, perms, teacher_share")
    .eq("id", id.data).maybeSingle<P>();
  if (!u) notFound();

  const nowIso = new Date().toISOString();
  const [{ data: subs }, { data: pays }, { data: member }, { data: lastDay }, { data: tests }, { data: skills }, { data: docs }, { data: groups }] = await Promise.all([
    admin.from("subscriptions").select("starts_at, ends_at, source, plan").eq("user_id", u.id).order("starts_at", { ascending: false }).limit(20)
      .returns<{ starts_at: string; ends_at: string; source: string; plan: string }[]>(),
    admin.from("payments").select("id, amount_uzs, status, provider, plan_code, group_request_id, created_at").eq("user_id", u.id).order("created_at", { ascending: false }).limit(20)
      .returns<{ id: number; amount_uzs: number; status: string; provider: string; plan_code: string | null; group_request_id: number | null; created_at: string }[]>(),
    admin.from("group_members").select("group_id, paid_until, groups(name, profiles!groups_teacher_id_fkey(full_name))").eq("user_id", u.id)
      .returns<{ group_id: number; paid_until: string | null; groups: { name: string; profiles: { full_name: string } | null } | null }[]>(),
    admin.from("daily_usage").select("day").eq("user_id", u.id).gt("questions", 0).order("day", { ascending: false }).limit(1).maybeSingle<{ day: string }>(),
    admin.from("attempts").select("mode, scaled_score, correct_count, finished_at").eq("user_id", u.id).not("finished_at", "is", null)
      .returns<{ mode: string; scaled_score: number | null; correct_count: number | null; finished_at: string }[]>(),
    admin.from("topic_skill").select("unit, answered, correct").eq("user_id", u.id).gte("answered", 3).returns<{ unit: string; answered: number; correct: number }[]>(),
    admin.from("documents").select("number, short_title, title").returns<{ number: number; short_title: string | null; title: string }[]>(),
    admin.from("groups").select("id, name").is("archived_at", null).order("name").returns<{ id: number; name: string }[]>(),
  ]);

  const activeUntil = (subs ?? []).filter((s) => s.starts_at <= nowIso && s.ends_at > nowIso).map((s) => s.ends_at).sort().at(-1);
  const mocks = (tests ?? []).filter((t) => t.scaled_score != null);
  const avg = mocks.length ? Math.round(mocks.reduce((a, t) => a + Number(t.scaled_score), 0) / mocks.length) : null;
  const docName = new Map((docs ?? []).map((x) => [`d${x.number}`, x.short_title ?? x.title]));
  const ranked = (skills ?? []).map((s) => ({ name: docName.get(s.unit) ?? s.unit, pct: Math.round((100 * s.correct) / s.answered) })).sort((a, b) => a.pct - b.pct);
  const weak = ranked.slice(0, 2).filter((s) => s.pct < 70);

  return (
    <div className="space-y-4">
      <Link href="/admin/foydalanuvchilar" className="text-sm font-bold text-mute">← Foydalanuvchilar</Link>
      <div className="card space-y-3">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold-grad font-display text-xl font-bold text-navy">{(u.full_name || "?").charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[17px]">{u.full_name || "Ismsiz"}</b>
            <small className="block text-mute">
              {u.telegram_username ? <a href={`https://t.me/${u.telegram_username}`} className="font-semibold text-navy dark:text-gold-text">@{u.telegram_username}</a> : "Telegram username yo‘q"}
              {u.phone && <> · <a href={`tel:${u.phone}`}>{u.phone}</a></>}{u.region && ` · ${u.region}`}
            </small>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Chip tone="bg-navy text-white">{ROLE[u.role] ?? u.role}</Chip>
              {activeUntil ? <Chip tone="bg-ok-soft text-ok">Premium · {d(activeUntil)} gacha</Chip> : <Chip tone="bg-bg text-mute">Bepul</Chip>}
              {u.blocked_at && <Chip tone="bg-no-soft text-no">Bloklangan</Chip>}
              {u.fake_receipts > 0 && <Chip tone="bg-amber-soft text-amber">Soxta chek: {u.fake_receipts}</Chip>}
            </div>
          </div>
        </div>
        {u.blocked_reason && <p className="rounded-xl bg-no-soft px-3 py-2 text-sm text-no">Blok sababi: {u.blocked_reason}</p>}
        <p className="rounded-xl bg-bg px-3 py-2 text-[13px]">
          📊 {tests?.length ?? 0} test · o‘rtacha {avg ?? "—"} ball · streak {u.streak_days} kun{weak.length > 0 && ` · zaif: ${weak.map((w) => `${w.name} ${w.pct}%`).join(", ")}`}
        </p>
        <p className="text-xs text-mute">
          Ro‘yxatdan: {d(u.created_at)} · Oxirgi faollik: {lastDay?.day ? d(lastDay.day) : "hali yo‘q"} · {u.telegram_id ? "Telegram bog‘langan" : "Telegram bog‘lanmagan"}
        </p>
      </div>

      <ActionPanel user={u.id} role={u.role} blocked={Boolean(u.blocked_at)} premium={Boolean(activeUntil)} groups={groups ?? []}
        can={{ premium: can(me, "premium"), groups: can(me, "groups"), broadcast: can(me, "broadcast"), admin: me.role === "admin" }} />

      <Section title="To‘lovlar" count={pays?.length ?? 0}>
        {!pays?.length ? <p className="text-sm text-mute">To‘lov yo‘q.</p> : (
          <ul className="space-y-2 text-sm">
            {pays.map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <Link href={`/admin/tolovlar?holat=${p.status === "refunded" ? "refunded" : p.status}&q=%23${p.id}`}>#{p.id} · {p.group_request_id ? "Dars" : `Premium ${p.plan_code ?? ""}`} · {PROVIDER[p.provider] ?? p.provider} · {d(p.created_at)}</Link>
                <b className={`shrink-0 tabular-nums ${STATUS[p.status] ?? ""}`}>{formatUzs(p.amount_uzs)}</b>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Guruhlari" count={member?.length ?? 0}>
        {!member?.length ? <p className="text-sm text-mute">Guruhda emas.</p> : (
          <ul className="space-y-2 text-sm">
            {member.map((m) => {
              const left = m.paid_until ? Math.ceil((Date.parse(m.paid_until) - now) / 86400_000) : null;
              return (
                <li key={m.group_id} className="flex items-center justify-between gap-2">
                  <Link href={`/admin/guruhlar/${m.group_id}`}>{m.groups?.name} <small className="text-mute">({m.groups?.profiles?.full_name})</small></Link>
                  {left == null ? <Chip tone="bg-bg text-mute">muddatsiz</Chip> : <Chip tone={left <= 3 ? "bg-no-soft text-no" : "bg-ok-soft text-ok"}>{left > 0 ? `${d(m.paid_until!)} gacha` : "muddati o‘tgan"}</Chip>}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {(u.role !== "student" || u.perms.length > 0) && (
        <Section title="Vakolat">
          <p className="text-sm">Qo‘shimcha huquqlar: {u.perms.length ? u.perms.join(", ") : "yo‘q"}{u.teacher_share != null && ` · ustoz ulushi ${u.teacher_share}%`}</p>
          {me.role === "admin" && <Link href="/admin/xodimlar" className="mt-2 inline-block text-sm font-bold text-navy dark:text-gold-text">Huquqlarni o‘zgartirish →</Link>}
        </Section>
      )}
    </div>
  );
}
