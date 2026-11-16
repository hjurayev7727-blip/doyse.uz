// DOYSE tabi (v8, 16.11 prototip — DOYSE Mini App markazidek): hikoyalar (e'lonlar), musobaqa zali, haftalik reyting shohsupasi,
// ekotizim orbitasi, kanal va do'st taklifi. Sinov variantlari — Tayyorlovda (takror yo'q).
import Link from "next/link";
import { Alobek } from "@/components/v6/alobek";
import { ShareButton } from "@/components/mini-app/share-button";
import { ChannelCard } from "@/components/v7/channel";
import { Countdown, Stories, type Story } from "@/components/v8/doyse-client";
import type { LeagueRow } from "@/lib/league";
import { resolveAction, type News } from "@/lib/news";
import { SeenMarker, TgLink } from "./news-client";
import { Ico } from "@/components/ico";

export type APlusData = {
  variants: number;
  contest: { id: number; title: string; when: string; soon: boolean; startsAt?: string } | null;
  liga: { tier: number; text: string };
  news: News[];
  /** @huquq_juraev a'zoligi (null — tekshirib bo'lmadi) */
  channelMember: boolean | null;
  /** dev namunada server amallari chaqirilmaydi */
  track?: boolean;
  /** v8: haftalik liga qatorlari (shohsupa va siz atrofidagilar) */
  rows?: LeagueRow[];
};

const NEWS_EMOJI: Record<string, string> = { yangilik: "📰", musobaqa: "🏟️", aksiya: "🎁", hamkor: "🤝" };
const NEWS_COLOR: Record<string, string> = { gold: "#C98F00", blue: "#3F3C36", green: "#4A4740", purple: "#5A564E", red: "#2B2925", navy: "#1F1D19" };
const ORBIT = [
  { e: "🌐", l: "doyse.uz sayti", x: 50, y: 13, href: "https://doyse.uz", tg: null },
  { e: "📂", l: "DOYSE Mini App", x: 86, y: 50, href: null, tg: "https://t.me/doyse_uz_bot?startapp=src_aplus" },
  { e: "🔬", l: "Ilmiy agent", x: 50, y: 87, href: null, tg: "https://t.me/ilmiyagentbot?startapp=src_aplus" },
  { e: "🎥", l: "Studiya", x: 14, y: 50, href: "https://doyse.uz/#/studiya", tg: null },
];
const PODIUM_BG = ["linear-gradient(#F2B63A,#B9770E)", "linear-gradient(#C9CED6,#8C939E)", "linear-gradient(#E0A27A,#A8643A)"];
const AV = ["#1B1A17", "#4A4740", "#6A655B", "#8E887D", "#3F3C36", "#5A564E"];   // neytral (egasi 2d)

export function APlusView({ d }: { d: APlusData }) {
  const stories: Story[] = d.news.slice(0, 8).map((n) => {
    const a = resolveAction(n.action);
    return {
      emoji: NEWS_EMOJI[n.tag] ?? "📰", label: n.title.split(" ")[0].slice(0, 10), title: n.title, body: n.body, color: NEWS_COLOR[n.color] ?? "#2477BD",
      href: a && "href" in a ? a.href : null, tg: a && "tg" in a ? a.tg : null, button: n.buttonText,
    };
  });
  const unread = d.news.filter((n) => n.unread).map((n) => n.id);
  const rows = d.rows ?? [];
  const top3 = [rows[1], rows[0], rows[2]].filter(Boolean) as LeagueRow[];
  const meI = rows.findIndex((r) => r.isMe);
  const around = meI >= 0 ? rows.slice(Math.max(3, meI - 1), meI + 2) : [];
  return (
    <div className="P" data-lg="off" data-live>
      <Stories items={stories} />
      {d.track !== false && <SeenMarker ids={unread} />}

      <div className="hall">
        <span className="k"><Ico e="🏟️" /> Musobaqa zali</span>
        {d.contest ? (
          <>
            <h4>{d.contest.title}</h4>
            <span className="sm" style={{ color: "#C9C1B0" }}>{d.contest.when} · hamma bir vaqtda boshlaydi</span>
            {d.contest.startsAt && <Countdown to={d.contest.startsAt} />}
            <Link className="pbtn yl sm2" href={`/app/musobaqa/${d.contest.id}`}>Qatnashaman</Link>
          </>
        ) : (
          <>
            <h4>Har yakshanba — musobaqa</h4>
            <span className="sm" style={{ color: "#C9C1B0" }}>Keyingi musobaqa e’lon qilinganda shu yerda chiqadi.</span>
            <Link className="pbtn wh lg-b sm2" href="/app/musobaqa">O‘tgan musobaqalar</Link>
          </>
        )}
      </div>

      <div className="h2">Haftalik reyting <small>{d.liga.text}</small></div>
      {top3.length >= 3 ? (
        <div className="cd podium">
          {top3.map((r) => {
            const place = r.rank;
            return (
              <div key={r.rank}>
                <span className="av3" style={{ background: AV[place % AV.length], width: 38, height: 38, fontSize: 14 }}>{r.name.charAt(0)}</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>{r.isMe ? "Siz" : r.name}</span>
                <span className="sm">{r.score}</span>
                <i style={{ height: place === 1 ? 84 : place === 2 ? 64 : 48, background: PODIUM_BG[place - 1] ?? PODIUM_BG[2] }}>{place}</i>
              </div>
            );
          })}
        </div>
      ) : null}
      <div className="cd" style={{ padding: 6 }}>
        {!rows.length && <div className="sm" style={{ padding: "8px 10px" }}>Bu hafta hali hech kim javob bermadi — birinchi bo‘ling!</div>}
        {(top3.length < 3 ? rows : around).map((r) => (
          <div key={r.rank} className={`lr${r.isMe ? " me" : ""}`}><u>{r.rank}</u><span className="nm">{r.isMe ? "Siz" : r.name}</span><span>{r.score}</span>{r.isMe && <span aria-hidden>◀</span>}</div>
        ))}
        <Link className="row" href="/app/aplus/liga" style={{ justifyContent: "space-between", padding: "6px 10px" }}><span className="sm">{d.liga.text}</span><b style={{ fontSize: 13 }}>To‘liq reyting ›</b></Link>
      </div>

      <div className="h2">Ekotizim <small>bir profil — hamma tizim</small></div>
      <div className="orbit">
        <div className="cen"><span className="v8-folder" aria-hidden />DOYSE</div>
        {ORBIT.map((o) => o.href ? (
          <a key={o.l} className="sat" style={{ left: `${o.x}%`, top: `${o.y}%` }} href={o.href} target="_blank" rel="noopener"><span aria-hidden><Ico e={o.e} /></span>{o.l}</a>
        ) : (
          <div key={o.l} className="sat" style={{ left: `${o.x}%`, top: `${o.y}%` }}><TgLink url={o.tg!} className="sat-in"><span aria-hidden><Ico e={o.e} /></span>{o.l}</TgLink></div>
        ))}
      </div>

      <div className="A"><ChannelCard member={d.channelMember} /></div>
      <div className="cd row">
        <Alobek mood="wink" calm className="dcs" />
        <div className="tx"><b>Do‘stingizni taklif qiling</b><span className="sm">Ikkalangizga Premium −30%</span>
          <ShareButton kind="dost" label="Havolani ulashish" className="pbtn yl sm2" /></div>
      </div>
    </div>
  );
}
