import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminAls } from "@/lib/admin-als";
import { createSupabase } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: "student" | "teacher" | "author" | "reviewer" | "admin";
  goal: "abituriyent" | "oqituvchi" | "boshqa" | null;
  region: string | null;
  script: "latin" | "cyrillic";
  telegram_id: number | null;
  telegram_username: string | null;
  streak_days: number;
  streak_best: number;
  last_active_on: string | null;
  bot_enabled: boolean;
  notify_morning: boolean;
  notify_evening: boolean;
  leaderboard_visible: boolean;
  diagnostic_at: string | null;
  onboarded_at: string | null;
  created_at: string;
  blocked_at: string | null;
  blocked_reason: string | null;
  perms: string[];
};

/**
 * Joriy foydalanuvchi va profili. Kirmagan bo'lsa /kirish ga yo'naltiradi.
 * proxy.ts dagi tekshiruv optimistik — haqiqiy tekshiruv shu yerda (JWT imzosi bilan).
 */
export const requireUser = cache(async () => {
  const gw = adminAls.getStore();   // admin.doyse.uz ichki route'i (src/app/api/admin) — Access JWT bilan tekshirilgan egasi
  if (gw) return gw as { supabase: Awaited<ReturnType<typeof createSupabase>>; userId: string; email: string | null; profile: Profile };
  const supabase = await createSupabase();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/kirish");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, role, goal, region, script, telegram_id, telegram_username, streak_days, streak_best, last_active_on, bot_enabled, notify_morning, notify_evening, leaderboard_visible, diagnostic_at, onboarded_at, created_at, blocked_at, blocked_reason, perms")
    .eq("id", userId)
    .single<Profile>();
  if (error || !profile) throw new Error(`Profil topilmadi: ${error?.message ?? userId}`);
  if (profile.blocked_at) redirect("/bloklangan");

  return { supabase, userId, email: (data.claims.email as string | undefined) ?? null, profile };
});

export async function requireRole(...roles: Profile["role"][]) {
  const ctx = await requireUser();
  if (!roles.includes(ctx.profile.role)) redirect("/app");
  return ctx;
}

/** Xodim huquqlari: admin — hammasi; boshqalarga alohida beriladi (profiles.perms) */
export const PERMS = {
  payments: "To‘lovlarni tasdiqlash",
  groups: "Guruh va ustoz boshqaruvi",
  broadcast: "Ommaviy xabar",
  premium: "Premium berish",
  support: "Yordam chatiga javob berish",
} as const;
export type Perm = keyof typeof PERMS;

export function can(profile: Pick<Profile, "role" | "perms">, perm: Perm): boolean {
  return profile.role === "admin" || (profile.perms ?? []).includes(perm);
}

/** Sahifa/amal uchun: huquq bo'lmasa — /admin ga */
export async function requirePerm(perm: Perm) {
  const ctx = await requireUser();
  if (!can(ctx.profile, perm)) redirect("/admin");
  return ctx;
}
