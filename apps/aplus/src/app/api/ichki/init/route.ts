// 13.12: Doyse API (doyse.uz) A+ bot Mini App'idan kelgan initData ni shu yerda tekshirtiradi — A+ bot tokeni faqat shu workerda.
// Faqat server-server: Doyse Worker DOYSE_SSO_SECRET (Doyse'da APLUS_SSO_SECRET) bilan, service binding orqali chaqiradi. Javob: imzo to'g'ri bo'lsa foydalanuvchi.
import { NextResponse, type NextRequest } from "next/server";
import { botEnv } from "@/lib/env";
import { secretEquals } from "@/lib/secure-compare";
import { verifyWebAppInitData } from "@/lib/telegram";

export async function POST(request: NextRequest) {
  const sir = process.env.DOYSE_SSO_SECRET ?? "";
  const h = request.headers.get("x-doyse-secret");
  if (sir.length < 32 || !h || !secretEquals(h, sir)) return NextResponse.json({ ok: false }, { status: 403 });
  const cfg = botEnv();
  if (!cfg) return NextResponse.json({ ok: false }, { status: 503 });
  let init = "";
  try {
    init = String(((await request.json()) as { init?: unknown }).init ?? "");
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!init || init.length > 4096) return NextResponse.json({ ok: false }, { status: 400 });
  const user = verifyWebAppInitData(init, cfg.TELEGRAM_BOT_TOKEN);
  return user ? NextResponse.json({ ok: true, user }) : NextResponse.json({ ok: false });
}
