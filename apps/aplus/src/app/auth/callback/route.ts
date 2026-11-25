import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/redirect";
import { createSupabase } from "@/lib/supabase/server";
import { dbMode } from "@/lib/d1/mode";
import { env } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookies";

/** Google OAuth (PKCE) qaytish manzili: kodni sessiyaga almashtiradi. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("keyin"));
  if (dbMode() === "d1") return d1Google(request);

  if (code) {
    const supabase = await createSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    console.error("oauth callback", error.message);
  }
  return NextResponse.redirect(new URL("/kirish?xato=google", url.origin));
}

/** DB=d1: state tekshiruvi → kod almashuvi → email bo'yicha foydalanuvchi → ap_s sessiyasi */
async function d1Google(request: NextRequest) {
  const url = request.nextUrl;
  const fail = () => NextResponse.redirect(new URL("/kirish?xato=google", url.origin));
  const g = await import("@/lib/d1/google");
  const { d1RawSql } = await import("@/lib/d1");
  const { SESSION_COOKIE } = await import("@/lib/d1/session");
  const st = g.googleCheckState(request.cookies.get(g.GOOGLE_COOKIE)?.value, url.searchParams.get("state"));
  const code = url.searchParams.get("code");
  if (!st || !code) return fail();
  try {
    const p = await g.googleExchange(code, st.verifier, url.origin);
    const s = p && (await g.googleSession(d1RawSql(), p));
    if (!s) return fail();
    const res = NextResponse.redirect(new URL(safeNext(st.next), url.origin));
    res.cookies.set(SESSION_COOKIE, s.value, { ...sessionCookieOptions(env().NEXT_PUBLIC_SITE_URL), httpOnly: true, path: "/", maxAge: s.maxAge });
    res.cookies.set(g.GOOGLE_COOKIE, "", { path: "/auth", maxAge: 0 });
    return res;
  } catch (e) {
    console.error("google callback", (e as Error).message);
    return fail();
  }
}
