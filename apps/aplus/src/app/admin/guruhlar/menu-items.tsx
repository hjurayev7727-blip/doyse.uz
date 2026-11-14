import type { MenuItem } from "../_ui/menu";
import { env } from "@/lib/env";
import { archiveGroup, deleteGroup, duplicateGroup } from "./actions";
import { GroupForm, type GroupValues } from "./group-form";
import type { groupFormData } from "./form-data";

export type GroupForMenu = GroupValues & { id: number; invite_code: string; free_code: string; members: number; archived: boolean };

/** Guruh «…» menyusi: tahrir (sheet), nusxa, havolalar, arxiv/o'chirish — ro'yxatda va guruh sahifasida bir xil */
export function groupMenuItems(g: GroupForMenu, f: Awaited<ReturnType<typeof groupFormData>>): MenuItem[] {
  const site = env().NEXT_PUBLIC_SITE_URL;
  const items: MenuItem[] = [
    { label: "Tahrirlash", title: "Guruhni tahrirlash", sheet: <GroupForm values={g} teachers={f.teachers} plans={f.plans} chats={f.chats} /> },
    { label: "Nusxa olish", action: duplicateGroup, fields: { id: g.id } },
    { label: "Havola: to‘lov bilan", copy: `${site}/app/qoshilish/${g.invite_code}` },
    { label: "Havola: bepul (ustoz)", copy: `${site}/app/qoshilish/${g.free_code}` },
    g.archived
      ? { label: "Arxivdan qaytarish", action: archiveGroup, fields: { id: g.id, on: "0" } }
      : g.members > 0
        ? { label: "Arxivlash", action: archiveGroup, fields: { id: g.id, on: "1" }, confirm: "Guruh arxivlanadi: qabul yopiladi, a’zolar saqlanadi. Rostdan ham?", danger: true }
        : { label: "O‘chirish", action: deleteGroup, fields: { id: g.id }, confirm: "Bo‘sh guruh butunlay o‘chiriladi. Rostdan ham?", danger: true },
  ];
  if (g.archived && g.members === 0) items.push({ label: "Butunlay o‘chirish", action: deleteGroup, fields: { id: g.id }, confirm: "Guruh butunlay o‘chiriladi. Rostdan ham?", danger: true });
  return items;
}
