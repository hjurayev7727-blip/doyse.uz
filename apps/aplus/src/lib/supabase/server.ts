import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, serverEnv } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookies";
import { d1Client, d1UserClient, dbMode } from "@/lib/d1";

/** So'rov egasi nomidan ishlaydigan klient (RLS amal qiladi). Har so'rovda yangisi yaratiladi. */
export async function createSupabase() {
  const cookieStore = await cookies();
  // DB=d1: Telegram ID sessiyasi (imzolangan cookie) + RLS siyosatlarining D1 nusxasi (src/lib/d1/rls.ts)
  if (dbMode() === "d1")
    return (await d1UserClient(cookieStore, sessionCookieOptions(env().NEXT_PUBLIC_SITE_URL) as Record<string, unknown>)) as unknown as ReturnType<typeof supabaseUserClient>;
  return supabaseUserClient(cookieStore);
}

function supabaseUserClient(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SITE_URL } = env();
  return createServerClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookieOptions(NEXT_PUBLIC_SITE_URL),
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component ichida cookie yozib bo'lmaydi — sessiyani proxy.ts yangilaydi.
        }
      },
    },
  });
}

/**
 * RLS'ni chetlab o'tadigan admin klient (maxfiy kalit). FAQAT server kodida,
 * foydalanuvchi huquqi oldindan tekshirilgandan keyin ishlatilsin.
 */
export function createSupabaseAdmin() {
  // DB=d1: xuddi shu API (from/rpc) D1 ustida — o'tish faqat sozlama (src/lib/d1)
  if (dbMode() === "d1") return d1Client() as unknown as ReturnType<typeof supabaseAdminClient>;
  return supabaseAdminClient();
}

function supabaseAdminClient() {
  const { NEXT_PUBLIC_SUPABASE_URL } = env();
  return createClient(NEXT_PUBLIC_SUPABASE_URL, serverEnv().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
