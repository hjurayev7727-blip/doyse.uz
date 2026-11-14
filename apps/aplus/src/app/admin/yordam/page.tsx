import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { can } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, PageHead } from "../_ui/blocks";
import { requireStaff } from "../_ui/data";

export const metadata: Metadata = { title: "Admin · Yordam suhbatlari" };

type Row = {
  id: number; created_at: string; user_id: string | null; telegram_id: number | null; channel: "bot" | "app"; role: "user" | "ai" | "operator" | "system";
  body: string; handoff: boolean; profiles: { full_name: string; telegram_username: string | null } | null;
};
type Thread = { key: string; userId: string | null; telegramId: number | null; name: string; username: string | null; last: string; handoff: boolean; channel: string; rows: Row[] };

const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const ROLE = { user: "👤", ai: "🤖", operator: "🎧", system: "⚙️" } as const;

/** Yordam suhbatlari: so'nggi 300 xabar foydalanuvchi bo'yicha guruhlangan (yangisi tepada) */
export default async function SupportLog({ searchParams }: PageProps<"/admin/yordam">) {
  const { profile } = await requireStaff();
  if (!can(profile, "support")) redirect("/admin");
  const f = String((await searchParams).f ?? "") === "op" ? "op" : "all";
  const { data } = await createSupabaseAdmin().from("support_messages")
    .select("id, created_at, user_id, telegram_id, channel, role, body, handoff, profiles!support_messages_user_id_fkey(full_name, telegram_username)")
    .order("created_at", { ascending: false }).limit(300).returns<Row[]>();

  const threads = new Map<string, Thread>();
  for (const r of data ?? []) {
    const key = r.user_id ? `u:${r.user_id}` : `tg:${r.telegram_id}`;
    let t = threads.get(key);
    if (!t) {
      t = { key, userId: r.user_id, telegramId: r.telegram_id, name: r.profiles?.full_name || (r.telegram_id ? `TG ${r.telegram_id}` : "—"), username: r.profiles?.telegram_username ?? null, last: r.created_at, handoff: false, channel: r.channel, rows: [] };
      threads.set(key, t);
    }
    t.handoff ||= r.handoff;
    if (t.rows.length < 12) t.rows.push(r);
  }
  const all = [...threads.values()];
  const list = f === "op" ? all.filter((t) => t.handoff) : all;

  return (
    <div className="space-y-4">
      <PageHead title="Yordam suhbatlari" sub="AI yordamchi va operatorga yozilganlar. Javob — admin chatida yordam so‘roviga reply qilib." />
      <FilterChips active={f} items={[
        { value: "all", label: "Hammasi", count: all.length, href: "/admin/yordam" },
        { value: "op", label: "Operatorga", count: all.filter((t) => t.handoff).length, href: "/admin/yordam?f=op" },
      ]} />
      {!list.length && <p className="card text-center text-sm text-mute">Hozircha suhbat yo‘q.</p>}
      <ul className="space-y-2.5">
        {list.map((t) => (
          <li key={t.key}>
            <details className="card group p-0!">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[15px]">{t.name}{t.username && <span className="font-normal text-mute"> @{t.username}</span>}</b>
                  <small className="block truncate text-mute">{t.rows[0]?.body}</small>
                </span>
                <span className="shrink-0 text-right">
                  {t.handoff && <span className="block rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-extrabold text-amber">operator</span>}
                  <time className="text-xs text-mute">{fmt(t.last)}</time>
                </span>
              </summary>
              <ol className="space-y-2 border-t border-line px-4 py-3">
                {[...t.rows].reverse().map((r) => (
                  <li key={r.id} className={`rounded-xl px-3 py-2 text-sm ${r.role === "user" ? "bg-bg" : r.role === "operator" ? "bg-ok-soft" : "bg-cyan-soft"}`}>
                    <span aria-hidden>{ROLE[r.role]} </span><span className="whitespace-pre-wrap break-words">{r.body}</span>
                    <small className="mt-0.5 block text-mute">{fmt(r.created_at)} · {r.channel === "bot" ? "bot" : "ilova"}{r.handoff ? " · operatorga yuborildi" : ""}</small>
                  </li>
                ))}
                {t.userId && <li><Link href={`/admin/foydalanuvchilar/${t.userId}`} className="text-sm font-bold text-navy dark:text-gold-text">Profilni ochish →</Link></li>}
              </ol>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
