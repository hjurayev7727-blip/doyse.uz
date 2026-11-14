import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { signInTelegramUser } from "@/lib/auth-telegram";
import { env, serverEnv } from "@/lib/env";
import { safeNext } from "@/lib/redirect";
import { isSameOrigin } from "@/lib/supabase/cookies";
import { createSupabase, createSupabaseAdmin } from "@/lib/supabase/server";
import { startAppPath, verifyWebAppInitData } from "@/lib/telegram";
import { parseStartArg } from "@/lib/bot/handler";
import { tgHash, track } from "@/lib/analytics";

const Body = z.object({ initData: z.string().min(10).max(4096), keyin: z.string().max(300).optional() });

/** Telegram Mini App: initData imzosi tekshiriladi va foydalanuvchi tizimga kiritiladi. */
export async function POST(request: NextRequest) {
  // Login CSRF'dan himoya: faqat o'z saytimiz sahifasidan (/tg) kelgan so'rov
  if (!isSameOrigin(request, env().NEXT_PUBLIC_SITE_URL)) {
    return NextResponse.json({ ok: false, error: "origin" }, { status: 403 });
  }

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });

  const tg = verifyWebAppInitData(body.data.initData, serverEnv().TELEGRAM_BOT_TOKEN);
  if (!tg) return NextResponse.json({ ok: false, error: "signature" }, { status: 401 });
  // t.me/bot?startapp=… (asosiy Mini App) — imzolangan start_param bo'yicha sahifa: guruh postidagi bitta tugma darsni ochadi
  const startParam = new URLSearchParams(body.data.initData).get("start_param");
  // Analitika: start_param turi (dars, premium, ref, kanal…) — kodning o'zi (do'st kodi) emas
  const opened = (userId: string | undefined, role?: string | null) =>
    track(userId, "app.opened", { entry: "tg_miniapp", start_kind: startKind(startParam), $set: { tg_hash: tgHash(tg.id), ...(role ? { role } : {}) } });
  const next = startAppPath(startParam) ?? safeNext(body.data.keyin);
  // Mini App to'g'ridan ochilganda ham manba / do'st kodi qayd etiladi (bot /start bilan bir xil; profil yaratilishidan OLDIN —
  // shunda kelgan do'stga −30% avtomatik ochiladi)
  if (startParam) {
    const { source, ref } = parseStartArg(startParam);
    if (source !== "organic") await createSupabaseAdmin().rpc("bot_record_start", { p_telegram: tg.id, p_source: source, p_ref: ref ?? null }).then(() => {}, () => {});
  }

  // Tezkor yo'l: shu brauzerda aynan shu Telegram hisobi bilan allaqachon kirilgan bo'lsa — qayta kirish shart emas
  const supabase = await createSupabase();
  const { data: claims } = await supabase.auth.getClaims();
  const sub = claims?.claims?.sub;
  if (sub) {
    const { data: me } = await supabase.from("profiles").select("telegram_id, role").eq("id", sub).maybeSingle<{ telegram_id: number | null; role: string | null }>();
    if (me?.telegram_id != null && Number(me.telegram_id) === tg.id) {
      opened(sub, me.role);
      return NextResponse.json({ ok: true, next });
    }
  }

  const signed = await signInTelegramUser(supabase, createSupabaseAdmin(), tg);
  if (!signed.ok) {
    console.error(`webapp auth: ${signed.step}`, signed.message);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
  opened(signed.userId);
  if (signed.created) {
    const src = startParam ? parseStartArg(startParam) : null;
    track(signed.userId, "user.signed_up", { source: startParam ? "startapp" : "miniapp", has_ref: Boolean(src?.ref), $set_once: { signed_up_at: new Date().toISOString(), first_start_kind: startKind(startParam) } });
  }
  return NextResponse.json({ ok: true, next });
}

/** start_param → turi: "ref_ABC" → "ref", "src_kanal_3" → "src_kanal", "t_12" → "t" (shaxsiy kod/ID yuborilmaydi) */
function startKind(p: string | null): string {
  if (!p) return "none";
  if (p.startsWith("src_")) return p.split("_").slice(0, 2).join("_");
  return p.split("_")[0].slice(0, 20);
}
