import "server-only";
// Rejimlar: Talaba · Ustoz · Admin (docs/ROLLAR.md). Har rolga bitta joy: /app, /ustoz, /admin.
import { cookies } from "next/headers";
import { cache } from "react";
import type { Profile } from "@/lib/auth";
import { teacherGroups } from "@/lib/dars-roles";

export type Mode = "talaba" | "ustoz" | "admin";
export const MODE_COOKIE = "rejim";
export const MODE_HOME: Record<Mode, string> = { talaba: "/app?rejim=talaba", ustoz: "/ustoz", admin: "/admin" };

/** Admin rejimi: admin, muallif, ekspert yoki kamida bitta qo'shimcha huquq (ustoz admin panelga kirmaydi) */
export function hasAdminMode(p: Pick<Profile, "role" | "perms">) {
  return ["admin", "author", "reviewer"].includes(p.role) || (p.perms ?? []).length > 0;
}

/** Foydalanuvchining rejimlari: talaba — hamma; ustoz — guruh biriktirilgan yoki ustoz roli; admin — xodim */
export const availableModes = cache(async (p: Pick<Profile, "id" | "role" | "perms">): Promise<Mode[]> => {
  const taught = await teacherGroups(p.id);
  return [
    "talaba",
    ...(taught.length || p.role === "teacher" ? (["ustoz"] as const) : []),
    ...(hasAdminMode(p) ? (["admin"] as const) : []),
  ];
});

/** Ilova ochilganda: oxirgi tanlangan rejim; birinchi marta — eng asosiy roli (ustoz, keyin admin) */
export async function entryMode(modes: Mode[]): Promise<Mode> {
  const last = (await cookies()).get(MODE_COOKIE)?.value as Mode | undefined;
  if (last && modes.includes(last)) return last;
  return modes.includes("ustoz") ? "ustoz" : modes.includes("admin") ? "admin" : "talaba";
}
