"use client";
import { useConfirm } from "@/components/confirm";
import { Ban, Crown, GraduationCap, MessageCircle, ShieldCheck, Unlock, UserPlus, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { SheetSelect } from "@/components/sheet-select";
import { addToGroup, blockUser, grantPremium, messageUser, revokePremium, setRole, unblockUser } from "../actions";

const field = "w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm font-semibold outline-none focus:border-cyan";
const ROLES: [string, string][] = [["student", "O‘quvchi"], ["teacher", "Ustoz"], ["author", "Muallif"], ["reviewer", "Ekspert"], ["admin", "Admin"]];
type Key = "premium" | "group" | "msg" | "teacher" | "role" | "block";

/** Profil amallari: tugma bosilsa — ostida kichik forma ochiladi */
export function ActionPanel({ user, role, blocked, premium, groups, can }: {
  user: string; role: string; blocked: boolean; premium: boolean;
  groups: { id: number; name: string }[];
  can: { premium: boolean; groups: boolean; broadcast: boolean; admin: boolean };
}) {
  const [open, setOpen] = useState<Key | null>(null);
  const cf = useConfirm();
  const confirm = (text: string, yes: string, danger = false) => cf.guard({ text, yes, danger });
  const btn = (key: Key, Icon: LucideIcon, label: string, show: boolean, danger = false) => show && (
    <button type="button" onClick={() => setOpen(open === key ? null : key)} aria-expanded={open === key}
      className={`flex flex-col items-center gap-1.5 rounded-[16px] border px-2 py-3 text-[.75rem] font-bold transition ${open === key ? "border-navy bg-card shadow" : danger ? "border-no/30 bg-card text-no" : "border-line bg-card"}`}>
      <Icon size={20} className={danger ? "" : "text-gold-text"} aria-hidden />{label}
    </button>
  );
  const hidden = <input type="hidden" name="user" value={user} />;

  return (
    <div className="space-y-2">
      {cf.node}
      <div className="grid grid-cols-3 gap-2">
        {btn("premium", Crown, "Premium", can.premium)}
        {btn("group", UserPlus, "Guruhga", can.groups)}
        {btn("msg", MessageCircle, "Xabar", can.broadcast)}
        {btn("teacher", GraduationCap, role === "teacher" ? "Ustoz ✓" : "Ustoz qilish", can.admin && role === "student")}
        {btn("role", ShieldCheck, "Rol", can.admin)}
        {btn("block", blocked ? Unlock : Ban, blocked ? "Blokdan chiqarish" : "Bloklash", can.admin, !blocked)}
      </div>

      {open === "premium" && (
        <div className="card space-y-3 p-4!">
          <form action={grantPremium} className="flex gap-2">
            {hidden}
            <input name="amount" type="number" min={1} max={365} defaultValue={7} className={`${field} w-20!`} aria-label="Miqdor" />
            <SheetSelect name="unit" label="Birlik" defaultValue="kun" className={`${field} w-24!`} options={[{ value: "kun", label: "kun" }, { value: "oy", label: "oy" }]} />
            <button className="btn-primary flex-1 py-2! text-sm!">+ Qo‘shish</button>
          </form>
          {premium && (
            <form action={revokePremium} onSubmit={confirm("Bu foydalanuvchining Premium obunasi olib qo‘yilsinmi?", "Premiumni olish", true)} className="flex gap-2 border-t border-line pt-3">
              {hidden}
              <input name="reason" required minLength={2} placeholder="Olib qo‘yish sababi" className={field} />
              <button className="btn-ghost shrink-0 py-2! text-sm! text-no!">Olib qo‘yish</button>
            </form>
          )}
        </div>
      )}
      {open === "group" && (
        <form action={addToGroup} className="card space-y-2 p-4!">
          {hidden}
          <SheetSelect name="group" label="Guruh" required className={field} options={groups.map((g) => ({ value: String(g.id), label: g.name }))} />
          <div className="flex gap-2">
            <SheetSelect name="months" label="Muddat" defaultValue="1" className={field} options={[
              { value: "0", label: "Standart (+1 oy sinov)" },
              ...[1, 2, 3, 6].map((m) => ({ value: String(m), label: `${m} oy (Premium bilan)` })),
            ]} />
            <button className="btn-primary shrink-0 py-2! text-sm!">Qo‘shish</button>
          </div>
          <p className="text-xs text-mute">To‘lovsiz qo‘shiladi; o‘quvchiga bot orqali xabar boradi.</p>
        </form>
      )}
      {open === "msg" && (
        <form action={messageUser} onSubmit={() => setTimeout(() => setOpen(null), 50)} className="card space-y-2 p-4!">
          {hidden}
          <textarea name="text" required rows={4} maxLength={3000} placeholder="Xabar matni — bot orqali boradi" className={`${field} font-normal`} />
          <button className="btn-primary w-full py-2.5! text-sm!">Yuborish</button>
        </form>
      )}
      {open === "teacher" && (
        <form action={setRole} onSubmit={confirm("Bu foydalanuvchiga ustoz vakolati berilsinmi?", "Ustoz qilish")} className="card space-y-2 p-4!">
          {hidden}<input type="hidden" name="role" value="teacher" />
          <p className="text-sm">Ustoz guruh ocha oladi, o‘z guruhi so‘rovlarini tasdiqlaydi, o‘quvchilarga vazifa beradi. Ulushini «Xodimlar» bo‘limida belgilang.</p>
          <button className="btn-gold w-full py-2.5! text-sm!">Ustoz qilish</button>
        </form>
      )}
      {open === "role" && (
        <form action={setRole} onSubmit={confirm("Foydalanuvchi roli o‘zgartirilsinmi?", "Rolni o‘zgartirish")} className="card flex gap-2 p-4!">
          {hidden}
          <SheetSelect name="role" label="Rol" defaultValue={role} className={field} options={ROLES.map(([value, label]) => ({ value, label }))} />
          <button className="btn-primary shrink-0 py-2! text-sm!">Saqlash</button>
        </form>
      )}
      {open === "block" && (blocked ? (
        <form action={unblockUser} className="card p-4!">
          {hidden}
          <button className="btn-primary w-full py-2.5! text-sm!">Blokdan chiqarish</button>
        </form>
      ) : (
        <form action={blockUser} onSubmit={confirm("Foydalanuvchi bloklansinmi? Ilova va bot unga yopiladi.", "Bloklash", true)} className="card space-y-2 p-4!">
          {hidden}
          <input name="reason" required minLength={2} placeholder="Sabab (foydalanuvchiga ko‘rinadi)" className={field} />
          <button className="w-full rounded-xl bg-no py-2.5 text-sm font-bold text-white">Bloklash</button>
        </form>
      ))}
    </div>
  );
}
