import { NextResponse, type NextRequest } from "next/server";
import { dbMode } from "@/lib/d1/mode";
import { safeNext } from "@/lib/redirect";

/** DB=d1: Google ga yo'naltirish (state + PKCE cookie). Supabase rejimida bu yo'l ishlatilmaydi. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  if (dbMode() !== "d1") return NextResponse.redirect(new URL("/kirish?google=1", url.origin));
  const { GOOGLE_COOKIE, GOOGLE_COOKIE_TTL_SEC, googleStart } = await import("@/lib/d1/google");
  try {
    const { url: to, cookie } = await googleStart(url.origin, safeNext(url.searchParams.get("keyin")));
    const res = NextResponse.redirect(to);
    // Google dan qaytish — yuqori darajadagi GET, Lax yetadi
    res.cookies.set(GOOGLE_COOKIE, cookie, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/auth", maxAge: GOOGLE_COOKIE_TTL_SEC });
    return res;
  } catch (e) {
    console.error("google start", (e as Error).message);
    return NextResponse.redirect(new URL("/kirish?xato=google", url.origin));
  }
}
