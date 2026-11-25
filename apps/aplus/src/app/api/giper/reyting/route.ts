import { NextResponse, type NextRequest } from "next/server";
import { cronSecret } from "@/lib/env";
import { giperReyting } from "@/lib/giper-server";
import { variantOf } from "@/lib/giper-test";
import { secretEquals } from "@/lib/secure-compare";

/** GIPER 22:30 reytingi (Mac'dagi quiz_yubor.py kalit bilan guruhga chiqaradi). Faqat CRON_SECRET bilan. */
export async function GET(request: NextRequest) {
  const secret = cronSecret();
  if (!secret) return new NextResponse("sozlanmagan", { status: 503 });
  if (!secretEquals(request.headers.get("authorization")?.replace(/^Bearer /, ""), secret)) return new NextResponse("forbidden", { status: 403 });
  const v = variantOf(request.nextUrl.searchParams.get("v") ?? "");
  if (!v) return new NextResponse("variant yo'q", { status: 400 });
  return NextResponse.json({ variant: v, ...(await giperReyting(v)) });
}
