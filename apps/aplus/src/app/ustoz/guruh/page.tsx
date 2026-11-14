import { Link2, Megaphone, RefreshCw, Users } from "lucide-react";
import type { Metadata } from "next";
import { serverNow } from "@/lib/dates";
import { env } from "@/lib/env";
import { fmtWhen } from "@/lib/dates";
import { groupReport } from "@/app/admin/guruhlar/report";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { loadTeacherPanel } from "@/lib/ustoz-panel";
import { AnnounceForm, PanelButton } from "../../app/dars/panel-forms";
import { announce, syncGroup } from "../../app/dars/ustoz-actions";
import { regenerateFreeCode, regenerateInvite, removeMember, sendGroupGuide } from "../actions";
import { CopyLink } from "../copy-link";
import { ustozContext, type UstozSP } from "../data";
import { Section, short, TEAL, UstozHead } from "../parts";

export const metadata: Metadata = { title: "Ustoz · Guruh" };
const REQ: Record<string, string> = { pending: "Chek admin tekshiruvida", joined: "Qo‘shildi", rejected: "Rad etildi" };
const dd = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short" });
const ago = (day: string | null) => {
  if (!day) return "hali faol emas";
  const n = Math.round((Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })) - Date.parse(day)) / 86400_000);
  return n <= 0 ? "bugun faol" : n === 1 ? "kecha faol" : `${n} kun oldin`;
};

/** Ustoz «Guruh»: a'zolar, Telegram ↔ ilova, havolalar, so'rovlar (docs/ROLLAR.md #6, #10, #11) */
export default async function UstozGuruh({ searchParams }: { searchParams: UstozSP }) {
  const { g, groups, sp } = await ustozContext(searchParams);
  const admin = createSupabaseAdmin();
  const [d, report, { data: grp }, { data: requests }] = await Promise.all([
    loadTeacherPanel(g),
    groupReport(g.id),
    admin.from("groups").select("invite_code, free_code").eq("id", g.id).maybeSingle<{ invite_code: string; free_code: string }>(),
    admin.from("group_requests").select("id, full_name, phone, status, created_at").eq("group_id", g.id).order("created_at", { ascending: false }).limit(15)
      .returns<{ id: number; full_name: string; phone: string; status: string; created_at: string }[]>(),
  ]);
  const site = env().NEXT_PUBLIC_SITE_URL;
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";
  const now = serverNow();

  return (
    <div className="space-y-3">
      <UstozHead title="Guruh" g={g} groups={groups} path="/ustoz/guruh" sub={`${report.members.length} a’zo`} />
      {sp.yuborildi && <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">Qo‘llanma {String(sp.yuborildi)} ta o‘quvchiga yuborildi.</p>}

      <Section icon={<RefreshCw size={17} aria-hidden />} title="Telegram ↔ ilova">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-ok-soft p-2"><b className="block text-xl text-ok">{report.members.length - d.onlyApp.length}</b><small className="text-mute">ikkalasida</small></div>
          <div className="rounded-xl bg-gold-soft p-2"><b className="block text-xl text-gold-text">{d.onlyTg.length}</b><small className="text-mute">faqat Telegram</small></div>
          <div className="rounded-xl bg-no-soft p-2"><b className="block text-xl text-no">{d.onlyApp.length}</b><small className="text-mute">faqat ilova</small></div>
        </div>
        {d.onlyTg.length > 0 && <p className="text-sm"><b>Ilovaga ulanmagan:</b> <span className="text-mute [overflow-wrap:anywhere]">{d.onlyTg.map((t) => short(t.name)).join(", ")}</span> — 06:00 postida eslatiladi.</p>}
        {d.onlyApp.length > 0 && <p className="text-sm"><b>Telegram guruhda ko‘rinmagan:</b> <span className="text-mute [overflow-wrap:anywhere]">{d.onlyApp.map((s) => `${short(s.name)}${s.noTg ? " (Telegram bog‘lanmagan)" : ""}`).join(", ")}</span> — bot shaxsiy havola yuboradi.</p>}
        <PanelButton action={syncGroup} group={g.id}><RefreshCw size={14} className="mr-1 inline" aria-hidden />Hozir solishtirish</PanelButton>
      </Section>

      <Section icon={<Users size={17} aria-hidden />} title={`A’zolar · ${report.members.length}`} right={<a href={`/admin/guruhlar/${g.id}/excel`} className="text-xs font-bold" style={{ color: TEAL }}>⬇ Excel</a>}>
        <ul className="divide-y divide-line">
          {report.members.map((m) => {
            const left = m.paid_until ? Math.ceil((Date.parse(m.paid_until) - now) / 86400_000) : null;
            return (
              <li key={m.user_id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <b className="block truncate">{m.name}{m.username && <span className="font-normal text-mute"> @{m.username}</span>}</b>
                  <small className={left != null && left <= 3 ? "font-semibold text-no" : "text-mute"}>
                    {m.paid_until ? (left! <= 0 ? "to‘lov muddati o‘tgan" : `${dd(m.paid_until)} gacha${left! <= 3 ? ` · ${left} kun qoldi` : ""}`) : "to‘lovsiz"} · {ago(m.last_day)}
                  </small>
                </span>
                <form action={removeMember}>
                  <input type="hidden" name="group" value={g.id} />
                  <input type="hidden" name="user" value={m.user_id} />
                  <button className="text-xs font-bold text-mute hover:text-no" aria-label={`${m.name} ni guruhdan chiqarish`}>Chiqarish</button>
                </form>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section icon={<Link2 size={17} aria-hidden />} title="Taklif havolalari">
        <p className="text-sm font-semibold">Telegram guruh postlari uchun (bir bosishda ilova, to‘lovsiz)</p>
        {grp && <CopyLink url={`https://t.me/${bot}?startapp=q_${grp.free_code}`} />}
        <form action={regenerateFreeCode}><input type="hidden" name="group" value={g.id} /><button className="text-xs font-bold text-mute hover:text-no">Yangilash (begona qo‘lga tushgan bo‘lsa)</button></form>
        <p className="pt-2 text-sm font-semibold">To‘lov bilan (yangi o‘quvchi chek yuboradi, admin tasdiqlaydi)</p>
        {grp && <CopyLink url={`${site}/app/qoshilish/${grp.invite_code}`} />}
        <form action={regenerateInvite}><input type="hidden" name="group" value={g.id} /><button className="text-xs font-bold text-mute hover:text-no">Yangilash</button></form>
      </Section>

      <Section title={`So‘rovlar · ${(requests ?? []).filter((r) => r.status === "pending").length} kutilmoqda`} right={<span className="text-xs text-mute">chekni admin tasdiqlaydi</span>}>
        {!(requests ?? []).length ? <p className="text-sm text-mute">So‘rov yo‘q.</p> : (
          <ul className="divide-y divide-line text-sm">
            {requests!.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0"><b className="block truncate">{r.full_name}</b><small className="text-mute">{r.phone} · {fmtWhen(r.created_at)}</small></span>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${r.status === "joined" ? "bg-ok-soft text-ok" : r.status === "rejected" ? "bg-no-soft text-no" : "bg-gold-soft text-gold-text"}`}>{REQ[r.status] ?? r.status}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={<Megaphone size={17} aria-hidden />} title="Guruhga e’lon">
        <AnnounceForm action={announce} group={g.id} />
        <form action={sendGroupGuide}><input type="hidden" name="group" value={g.id} /><button className="text-xs font-bold" style={{ color: TEAL }}>Qo‘llanmani hammaga shaxsan qayta yuborish</button></form>
      </Section>
    </div>
  );
}
