// Bitta duel (v8 2-bosqich): holat, ulashish havolasi (yaratuvchi), qabul qilish (raqib), natija.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Alobek } from "@/components/v6/alobek";
import { ShareLink } from "@/components/v8/client";
import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { duelWinner, shortName, type DuelRow } from "@/lib/social";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { startAppLink } from "@/lib/telegram";
import { acceptDuel } from "../../v8-actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Duel" };

export default async function DuelOne({ params, searchParams }: PageProps<"/app/duel/[id]">) {
  const { userId } = await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const sp = await searchParams;
  const admin = createSupabaseAdmin();
  const { data: d } = await admin.from("duels").select("id, creator, opponent, c_correct, o_correct, c_ms, o_ms, created_at, question_ids, c_attempt, o_attempt, coin_paid")
    .eq("id", id).maybeSingle<DuelRow & { c_attempt: string | null; o_attempt: string | null; coin_paid?: boolean }>();
  if (!d) notFound();
  const ids = [d.creator, d.opponent].filter((x): x is string => Boolean(x));
  const { data: names } = await admin.from("profiles").select("id, full_name").in("id", ids).returns<{ id: string; full_name: string }[]>();
  const nm = (u: string | null) => (u ? shortName(names?.find((n) => n.id === u)?.full_name ?? "") : "Raqib");
  const me = d.creator === userId, them = d.opponent === userId, free = !d.opponent && !me;
  const w = duelWinner(d);
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";
  const link = startAppLink(bot, `d_${d.id.replace(/-/g, "")}`);
  const sec = (ms: number | null) => (ms == null ? "" : ` · ${Math.round(ms / 1000)} s`);
  return (
    <div className="mx-auto max-w-lg">
      <div className="P" data-lg="off">
        <div className="verd">
          <span className="k">Duel · 10 savol</span>
          {w && <span className={`stamp ${w === userId || w === "draw" ? "ok" : "no"}`}>{w === "draw" ? "DURANG" : w === userId ? "G‘ALABA" : "MAG‘LUB"}</span>}
          <div className="row" style={{ alignItems: "center" }}>
            <Alobek mood={w === userId ? "proud" : w ? "sad" : "wow"} className="dcs" />
            <div className="tx">
              <b>{nm(d.creator)}: {d.c_correct ?? "—"}{sec(d.c_ms)}</b>
              <b>{nm(d.opponent)}: {d.o_correct ?? "—"}{sec(d.o_ms)}</b>
            </div>
          </div>
          {w === userId && d.coin_paid && <span style={{ fontWeight: 700 }}><Ico e="🪙" /> +10 tanga Doyse hamyoningizga tushdi.</span>}
        </div>
        {typeof sp.xato === "string" && <p className="notice err" role="alert">{sp.xato === "taken" ? "Bu duelda raqib allaqachon bor." : sp.xato === "limit" ? "Bugungi 3 ta bepul duel tugadi. Premium bilan — cheksiz." : "Duelni ochib bo‘lmadi."}</p>}
        {me && d.c_correct == null && d.c_attempt && <Link className="pbtn yl" href={`/app/mashq/s/${d.c_attempt}`}><Ico e="▶" /> Duelni davom ettirish</Link>}
        {me && d.c_correct != null && !d.opponent && <ShareLink url={link} text="Huquqdan duelga chaqiraman: 10 savol, kim ko‘p topadi? ⚔️" label="🔗 Do‘stga yuborish" />}
        {(free || (them && d.o_correct == null)) && <form action={acceptDuel}><input type="hidden" name="id" value={d.id} /><button className="pbtn yl"><Ico e="⚔️" /> {free ? "Qabul qilish" : "Davom ettirish"}</button></form>}
        {!me && !them && d.opponent && <div className="lk"><span aria-hidden><Ico e="🔒" /></span><span><b>Bu duel band</b>Raqib allaqachon topilgan.</span></div>}
        <Link className="pbtn wh lg-b" href="/app/duel">Duellarim</Link>
      </div>
    </div>
  );
}
