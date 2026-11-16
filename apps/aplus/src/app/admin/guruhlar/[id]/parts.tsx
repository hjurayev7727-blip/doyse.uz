"use client";
import { useConfirm } from "@/components/confirm";
import { MoreHorizontal, Send, UserPlus } from "lucide-react";
import { useActionState, useState } from "react";
import { SheetSelect } from "@/components/sheet-select";
import { addMember, extendMember, messageGroup, moveMember, removeMember, type GroupFormState } from "../actions";

const field = "w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm font-semibold outline-none focus:border-cyan";
const Status = ({ s }: { s: GroupFormState }) => s && <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${s.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{s.message}</p>;

/** A'zo menyusi: chiqarish (tasdiq bilan), boshqa guruhga ko'chirish */
export function MemberMenu({ group, user, name, groups, full }: { group: number; user: string; name: string; groups: { id: number; name: string }[]; full: boolean }) {
  const [open, setOpen] = useState(false);
  const cf = useConfirm();
  return (
    <div className="relative">
      {cf.node}
      <button type="button" onClick={() => setOpen(!open)} aria-label={`${name}: amallar`} aria-expanded={open} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-bg">
        <MoreHorizontal size={18} aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 z-10 mt-1 w-64 space-y-2 rounded-xl border border-line bg-card p-3 shadow-lg">
          {full && groups.length > 0 && (
            <form action={moveMember} className="flex gap-1.5">
              <input type="hidden" name="group" value={group} /><input type="hidden" name="user" value={user} />
              <SheetSelect name="to" label="Qaysi guruhga" className={`${field} py-1.5! text-xs!`} options={groups.map((g) => ({ value: String(g.id), label: g.name }))} />
              <button className="btn-ghost shrink-0 px-2! py-1.5! text-xs!">Ko‘chirish</button>
            </form>
          )}
          <form action={extendMember} className="flex gap-1.5">
            <input type="hidden" name="group" value={group} /><input type="hidden" name="user" value={user} />
            <SheetSelect name="act" label="To‘lov muddati" defaultValue="7" className={`${field} py-1.5! text-xs!`} options={[
              { value: "3", label: "+3 kun" }, { value: "7", label: "+7 kun" }, { value: "14", label: "+14 kun" }, { value: "free", label: "Shu oy bepul" },
            ]} />
            <button className="btn-ghost shrink-0 px-2! py-1.5! text-xs!">Muddat</button>
          </form>
          <form action={removeMember} onSubmit={cf.guard({ text: `${name} guruhdan chiqarilsinmi?`, yes: "Guruhdan chiqarish", danger: true })}>
            <input type="hidden" name="group" value={group} /><input type="hidden" name="user" value={user} />
            <button className="w-full rounded-lg border border-no/30 py-1.5 text-xs font-bold text-no">Guruhdan chiqarish</button>
          </form>
        </div>
      )}
    </div>
  );
}

/** Tepadagi amallar: o'quvchi qo'shish (admin), guruhga xabar */
export function GroupTools({ group, full, excel }: { group: number; full: boolean; excel: string }) {
  const [open, setOpen] = useState<"add" | "msg" | null>(null);
  const [addState, addAction, adding] = useActionState(addMember, null);
  const [msgState, msgAction, sending] = useActionState(messageGroup, null);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {full && <button type="button" onClick={() => setOpen(open === "add" ? null : "add")} className="btn-primary flex-1 py-2.5! text-sm!"><UserPlus size={16} className="mr-1 inline" aria-hidden />Qo‘shish</button>}
        <button type="button" onClick={() => setOpen(open === "msg" ? null : "msg")} className="btn-ghost flex-1 py-2.5! text-sm!"><Send size={15} className="mr-1 inline" aria-hidden />Xabar</button>
        <a href={excel} className="btn-ghost py-2.5! text-sm!">Excel</a>
      </div>
      {open === "add" && (
        <form action={addAction} className="card space-y-2 p-4!">
          <input type="hidden" name="group" value={group} />
          <input name="q" required placeholder="@username yoki telefon" className={field} />
          <div className="flex gap-2">
            <SheetSelect name="months" label="Muddat" defaultValue="0" className={field} options={[
              { value: "0", label: "Standart (+1 oy sinov)" },
              ...[1, 2, 3, 6].map((m) => ({ value: String(m), label: `${m} oy (Premium bilan)` })),
            ]} />
            <button className="btn-primary shrink-0 py-2! text-sm!" disabled={adding}>{adding ? "…" : "Qo‘shish"}</button>
          </div>
          <Status s={addState} />
        </form>
      )}
      {open === "msg" && (
        <form action={msgAction} className="card space-y-2 p-4!">
          <input type="hidden" name="group" value={group} />
          <textarea name="text" required rows={4} maxLength={3000} placeholder="Guruh a’zolariga bot orqali xabar" className={`${field} font-normal`} />
          <button className="btn-primary w-full py-2.5! text-sm!" disabled={sending}>{sending ? "Yuborilmoqda…" : "Hammaga yuborish"}</button>
          <Status s={msgState} />
        </form>
      )}
    </div>
  );
}
