"use client";
import { useConfirm } from "@/components/confirm";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { SheetSelect } from "@/components/sheet-select";
import { Sheet } from "../_ui/menu";
import { bulkAddGroup, bulkMessage, bulkPremium, type BulkState } from "./actions";

type Row = { id: string; full_name: string; telegram_username: string | null; role: string; region: string | null; created_at: string; blocked_at: string | null; fake_receipts: number };
const ROLE: Record<string, string> = { student: "O‘quvchi", teacher: "Ustoz", author: "Muallif", reviewer: "Ekspert", admin: "Admin" };
const field = "w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm font-semibold outline-none focus:border-cyan";
const Status = ({ s }: { s: BulkState }) => s && <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${s.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{s.message}</p>;

/** Ro'yxat: belgilash (checkbox) + pastda ommaviy amallar paneli */
export function UserList({ rows, groups, can, excel }: {
  rows: Row[]; groups: { id: number; name: string }[];
  can: { broadcast: boolean; premium: boolean; groups: boolean }; excel: string;
}) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<"msg" | "prem" | "grp" | null>(null);
  const cf = useConfirm();
  const [msg, msgAction, msgP] = useActionState(bulkMessage, null);
  const [prem, premAction, premP] = useActionState(bulkPremium, null);
  const [grp, grpAction, grpP] = useActionState(bulkAddGroup, null);
  const ids = [...sel].join(",");
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const all = rows.length > 0 && rows.every((r) => sel.has(r.id));

  return (
    <>
      {cf.node}
      <div className="flex items-center justify-between px-1 text-sm">
        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" checked={all} onChange={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} className="h-4 w-4 accent-amber-600" />
          Hammasini belgilash
        </label>
        <a href={sel.size ? `${excel.split("?")[0]}?ids=${ids}` : excel} className="font-bold text-navy ">Excel{sel.size ? ` (${sel.size})` : ""}</a>
      </div>
      <ul className="card divide-y divide-line p-0!">
        {rows.map((u) => (
          <li key={u.id} className="flex items-center gap-2 px-3 py-2.5">
            <input type="checkbox" checked={sel.has(u.id)} onChange={() => toggle(u.id)} aria-label={`${u.full_name} ni belgilash`} className="h-4 w-4 shrink-0 accent-amber-600" />
            <Link href={`/admin/foydalanuvchilar/${u.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-soft font-bold text-gold-text">{(u.full_name || "?").charAt(0).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[.9062rem]">{u.full_name || "Ismsiz"}</b>
                <small className="block truncate text-mute">{u.telegram_username ? `@${u.telegram_username} · ` : ""}{u.region ?? "hudud yo‘q"} · {new Date(u.created_at).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" })}</small>
              </span>
              {u.blocked_at ? <span className="rounded-full bg-no-soft px-2 py-0.5 text-[.75rem] font-extrabold text-no">Blok</span>
                : u.role !== "student" ? <span className="rounded-full bg-navy px-2 py-0.5 text-[.75rem] font-extrabold text-white">{ROLE[u.role]}</span>
                : u.fake_receipts > 0 ? <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[.75rem] font-extrabold text-amber">Soxta chek</span> : null}
              <ChevronRight size={18} className="shrink-0 text-mute" aria-hidden />
            </Link>
          </li>
        ))}
        {!rows.length && <li className="px-4 py-4 text-sm text-mute">Topilmadi.</li>}
      </ul>

      {sel.size > 0 && (
        <div className="fixed inset-x-3 bottom-[76px] z-30 flex items-center gap-2 rounded-2xl bg-navy p-2 text-white shadow-2xl lg:bottom-6 lg:left-auto lg:right-8 lg:w-[520px]">
          <b className="px-2 text-sm">{sel.size} ta</b>
          <div className="flex flex-1 justify-end gap-1.5">
            {can.broadcast && <button type="button" onClick={() => setOpen("msg")} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">Xabar</button>}
            {can.premium && <button type="button" onClick={() => setOpen("prem")} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">Premium</button>}
            {can.groups && <button type="button" onClick={() => setOpen("grp")} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">Guruhga</button>}
            <button type="button" onClick={() => setSel(new Set())} className="rounded-xl px-2 py-2 text-xs text-slate-300">Bekor</button>
          </div>
        </div>
      )}

      <Sheet open={open === "msg"} onClose={() => setOpen(null)} title={`${sel.size} kishiga xabar`}>
        <form action={msgAction} className="space-y-2">
          <input type="hidden" name="ids" value={ids} />
          <textarea name="text" required rows={5} maxLength={3000} placeholder="Bot orqali boradi" className={`${field} font-normal`} />
          <button className="btn-primary w-full" disabled={msgP}>{msgP ? "Yuborilmoqda…" : "Yuborish"}</button>
          <Status s={msg} />
        </form>
      </Sheet>
      <Sheet open={open === "prem"} onClose={() => setOpen(null)} title={`${sel.size} kishiga Premium`}>
        <form action={premAction} onSubmit={cf.guard({ text: `${sel.size} kishiga Premium berilsinmi?`, yes: "Premium berish" })} className="space-y-2">
          <input type="hidden" name="ids" value={ids} />
          <SheetSelect name="days" label="Muddat" defaultValue="7" className={field} options={[3, 7, 14, 30, 90].map((d) => ({ value: String(d), label: `+${d} kun` }))} />
          <button className="btn-gold w-full" disabled={premP} >{premP ? "…" : "Berish"}</button>
          <Status s={prem} />
        </form>
      </Sheet>
      <Sheet open={open === "grp"} onClose={() => setOpen(null)} title={`${sel.size} kishini guruhga`}>
        <form action={grpAction} className="space-y-2">
          <input type="hidden" name="ids" value={ids} />
          <SheetSelect name="group" label="Guruh" required className={field} options={groups.map((g) => ({ value: String(g.id), label: g.name }))} />
          <button className="btn-primary w-full" disabled={grpP}>{grpP ? "…" : "Qo‘shish (to‘lovsiz)"}</button>
          <Status s={grp} />
        </form>
      </Sheet>
    </>
  );
}
