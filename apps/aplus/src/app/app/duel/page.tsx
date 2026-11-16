// Duel (v8 2-bosqich, DOYSE kabi asinxron): bir xil 10 savol; do'stni havola bilan chaqirish yoki tasodifiy raqib (ochiq duel).
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { duelWinner, shortName, type DuelRow } from "@/lib/social";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { startDuel } from "../v8-actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Duel" };

const ERR: Record<string, string> = { savol: "Savollar topilmadi.", server: "Duelni ochib bo‘lmadi. Qayta urinib ko‘ring.", taken: "Bu duelda raqib allaqachon bor.", limit: "Bugungi 3 ta bepul duel tugadi. Premium bilan — cheksiz." };

export default async function Duel({ searchParams }: PageProps<"/app/duel">) {
  const { userId } = await requireUser();
  const sp = await searchParams;
  const admin = createSupabaseAdmin();
  const { data: rows } = await admin.from("duels").select("id, creator, opponent, c_correct, o_correct, c_ms, o_ms, created_at, question_ids")
    .or(`creator.eq.${userId},opponent.eq.${userId}`).order("created_at", { ascending: false }).limit(12).returns<DuelRow[]>();
  const other = [...new Set((rows ?? []).map((d) => (d.creator === userId ? d.opponent : d.creator)).filter((x): x is string => Boolean(x)))];
  const { data: names } = other.length ? await admin.from("profiles").select("id, full_name").in("id", other).returns<{ id: string; full_name: string }[]>() : { data: [] };
  const nm = (id: string | null) => (id ? shortName(names?.find((n) => n.id === id)?.full_name ?? "") : "raqib kutilmoqda");
  const err = typeof sp.xato === "string" ? ERR[sp.xato] : null;
  return (
    <div className="mx-auto max-w-lg">
      <div className="P" data-lg="off">
        <div className="poster p-duel" style={{ minHeight: 120 }}><span className="e" aria-hidden><Ico e="⚔️" /></span><small>ARENA</small><b>Duel</b><small>bir xil 10 savol · kim ko‘p va tez topsa — g‘olib, 🪙 10</small></div>
        {err && <p className="notice err" role="alert">{err}</p>}
        <div className="two">
          <form action={startDuel}><input type="hidden" name="kind" value="friend" /><button className="pbtn yl"><Ico e="🔗" /> Do‘stni chaqirish</button></form>
          <form action={startDuel}><input type="hidden" name="kind" value="rand" /><button className="pbtn wh lg-b"><Ico e="🎲" /> Tasodifiy</button></form>
        </div>
        <p className="sm" style={{ margin: 0 }}>Avval o‘zingiz ishlaysiz, keyin havolani do‘stga yuborasiz — u aynan shu savollarni ishlaydi.</p>
        <div className="h2">Duellarim</div>
        {!rows?.length && <div className="lk"><span aria-hidden><Ico e="⚔️" /></span><span><b>Hali duel yo‘q</b>Birinchi duelni boshlang.</span></div>}
        {(rows ?? []).map((d) => {
          const me = d.creator === userId, mine = me ? d.c_correct : d.o_correct, theirs = me ? d.o_correct : d.c_correct;
          const w = duelWinner(d);
          const st = w === "draw" ? "🤝 durang" : w ? (w === userId ? "🏆 g‘alaba" : "yutqazdingiz") : mine == null ? "o‘ynalmagan" : "raqib kutilmoqda";
          return (
            <Link key={d.id} href={`/app/duel/${d.id}`} className="cd row">
              <span className="ic r" aria-hidden><Ico e="⚔️" /></span>
              <span className="tx"><b>{me ? nm(d.opponent) : nm(d.creator)}</b><span className="sm">{mine ?? "—"} : {theirs ?? "—"} · {st}</span></span>
              <span className="chev">›</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
