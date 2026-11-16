import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { can, requireUser } from "@/lib/auth";
import { FilterChips, PageHead } from "../_ui/blocks";
import { RowMenu, SheetButton } from "../_ui/menu";
import { groupFormData } from "./form-data";
import { GroupForm } from "./group-form";
import { loadGroups } from "./load";
import { groupMenuItems } from "./menu-items";

export const metadata: Metadata = { title: "Admin · Guruhlar" };

/** Guruhlar: tepada «+ Yangi», har guruhda «…» (tahrir, nusxa, havola, arxiv/o'chirish). Ustoz — o'z guruhlari. */
export default async function AdminGroups({ searchParams }: PageProps<"/admin/guruhlar">) {
  const { profile, userId } = await requireUser();
  const full = can(profile, "groups");
  if (!full && profile.role !== "teacher") redirect("/admin");
  const sp = await searchParams;
  const arxiv = sp.holat === "arxiv";
  const f = await groupFormData();
  const groups = await loadGroups({ archived: arxiv, teacher: full ? undefined : userId }, f.common);
  const blank = { name: "", teacher_id: full ? null : userId, seats: null, options: f.common, tg_chat_id: f.chats[0]?.chat_id ?? null, plan_id: null, share: null, grants_premium: true, accepts_requests: true, billing_day: null };

  return (
    <div className="space-y-4">
      <PageHead title="Guruhlar" sub={full ? `${groups.length} ta · bosing — a’zolar, so‘rovlar, natijalar` : "Sizning guruhlaringiz"}
        action={full ? (
          <SheetButton title="Yangi guruh" className="btn-gold shrink-0 px-3.5! py-2! text-sm!" label={<><Plus size={16} className="mr-1 inline" aria-hidden />Yangi</>}>
            <GroupForm values={blank} teachers={f.teachers} plans={f.plans} chats={f.chats} />
          </SheetButton>
        ) : undefined} />
      {full && <FilterChips active={arxiv ? "arxiv" : "faol"} items={[{ value: "faol", label: "Faol", href: "/admin/guruhlar" }, { value: "arxiv", label: "Arxiv", href: "/admin/guruhlar?holat=arxiv" }]} />}
      <ul className="card divide-y divide-line p-0!">
        {groups.map((g) => (
          <li key={g.id} className="flex items-center gap-2 px-4 py-3">
            <Link href={`/admin/guruhlar/${g.id}`} className="min-w-0 flex-1">
              <b className="block truncate text-[.9375rem]">{g.name}</b>
              <small className="text-mute">{g.teacher_name} · {g.members}{g.seats ? ` / ${g.seats}` : ""} o‘quvchi{g.tg_chat_id ? " · Telegram ✓" : ""}</small>
            </Link>
            {g.archived ? <span className="shrink-0 rounded-full bg-bg px-2 py-0.5 text-[.75rem] font-extrabold text-mute">Arxiv</span>
              : g.accepts_requests ? <span className="shrink-0 rounded-full bg-ok-soft px-2 py-0.5 text-[.75rem] font-extrabold text-ok">Qabul ochiq</span>
              : <span className="shrink-0 rounded-full bg-bg px-2 py-0.5 text-[.75rem] font-extrabold text-mute">Qabul yopiq</span>}
            {full && <RowMenu label={`${g.name}: amallar`} items={groupMenuItems(g, f)} />}
          </li>
        ))}
        {!groups.length && <li className="px-4 py-4 text-sm text-mute">{arxiv ? "Arxiv bo‘sh." : "Hali guruh yo‘q — «+ Yangi» bosing."}</li>}
      </ul>
    </div>
  );
}
