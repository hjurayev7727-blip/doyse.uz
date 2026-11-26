import { NextResponse, type NextRequest } from "next/server";
import { cronSecret } from "@/lib/env";
import { giperNatija, giperQuizPolls } from "@/lib/giper-server";
import { secretEquals } from "@/lib/secure-compare";

const ok = (r: NextRequest) => {
  const s = cronSecret();
  return s && secretEquals(r.headers.get("authorization")?.replace(/^Bearer /, ""), s);
};

/** GIPER quiz: POST — yuborilgan pollarni yozish, GET — natija va reyting uchun ma'lumot. Faqat CRON_SECRET bilan (Mac'dagi quiz_yubor.py). */
export async function POST(request: NextRequest) {
  if (!ok(request)) return new NextResponse("forbidden", { status: 403 });
  const b = (await request.json().catch(() => null)) as { day?: string; polls?: unknown[] } | null;
  if (!b?.day || !/^\d{4}-\d{2}-\d{2}$/.test(b.day) || !Array.isArray(b.polls)) return new NextResponse("day/polls kerak", { status: 400 });
  const polls = b.polls.filter((p): p is Parameters<typeof giperQuizPolls>[1][number] => {
    const x = p as Record<string, unknown>;
    return typeof x?.poll_id === "string" && Number.isInteger(x.idx) && Number.isInteger(x.correct) && Array.isArray(x.options);
  });
  return NextResponse.json({ quiz_id: await giperQuizPolls(b.day, polls), saved: polls.length });
}

export async function GET(request: NextRequest) {
  if (!ok(request)) return new NextResponse("forbidden", { status: 403 });
  return NextResponse.json(await giperNatija());
}
