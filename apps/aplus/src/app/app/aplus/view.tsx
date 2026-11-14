// A+ (v6g, dizayn/v6g/09–10): sinov · musobaqa · liga kirish nuqtalari, karusel e'lonlar, «Yangiliklar» lentasi,
// HAMKOR kartalari (DOYSE, Ilmiy agent — faqat Telegram Mini App), do'st taklifi va kanal.
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { Alobek } from "@/components/v6/alobek";
import { Ill, Shield, type IllId } from "@/components/v6/ui";
import { ShareButton } from "@/components/mini-app/share-button";
import { ChannelCard } from "@/components/v7/channel";
import { TIER_KEYS } from "@/lib/league";
import { newsWhen, PARTNERS, resolveAction, TAG_LABEL, type News, type NewsTag } from "@/lib/news";
import { Carousel, ReadAll, SeenMarker, TgLink, TrackedLink } from "./news-client";

export type ContestRow = { rank: number; name: string; correct: number; total: number };
export type APlusData = {
  variants: number;
  contest: { id: number; title: string; when: string; soon: boolean } | null;
  liga: { tier: number; text: string };
  news: News[];
  /** @huquq_juraev a'zoligi (null — tekshirib bo'lmadi) */
  channelMember: boolean | null;
  /** dev namunada server amallari chaqirilmaydi */
  track?: boolean;
};

const TAG_ILL: Record<NewsTag, IllId> = { yangilik: "il-mega", musobaqa: "il-aplus", aksiya: "il-bosh", hamkor: "il-dars" };

function Action({ n, className, children }: { n: News; className: string; children: ReactNode }) {
  const a = resolveAction(n.action);
  if (!a) return <span className={className}>{children}</span>;
  return "href" in a ? <TrackedLink href={a.href} id={n.id} className={className}>{children}</TrackedLink> : <TgLink url={a.tg} id={n.id} className={className}>{children}</TgLink>;
}

export function APlusView({ d }: { d: APlusData }) {
  const slides = d.news.filter((n) => n.carousel);
  const feed = d.news.filter((n) => !n.carousel || slides.length > 3);
  const unread = d.news.filter((n) => n.unread).map((n) => n.id);
  return (
    <div className="A sec-aplus" data-live>
      <div className="body enter">
        <div className="sh2"><Ill id="il-aplus" /><h3>A+<small>Sinov · musobaqa · liga · yangiliklar</small></h3></div>
        <div className="hub">
          <Link href="/app/imtihon"><Ill id="il-bosh" /><b>Sinov variantlari</b><small>{d.variants} ta variant</small></Link>
          <Link href={d.contest ? `/app/musobaqa/${d.contest.id}` : "/app/musobaqa"}>
            {d.contest?.soon && <span className="nb">YANGI</span>}
            <Ill id="il-aplus" /><b>Musobaqa</b><small>{d.contest ? d.contest.when : "har yakshanba"}</small>
          </Link>
          <Link href="/app/aplus/liga"><Shield tier={TIER_KEYS[d.liga.tier] ?? "bronza"} className="ill" /><b>Haftalik liga</b><small>{d.liga.text}</small></Link>
        </div>

        {slides.length > 0 ? (
          <Carousel count={slides.length}>
            {slides.map((n) => (
              <div key={n.id} className={`slide s-${n.color}`}>
                <span className="tg2">{TAG_LABEL[n.tag]}</span>
                <h4>{n.title}</h4>
                {n.body && <p>{n.body}</p>}
                {n.buttonText && <Action n={n} className="sbtn">{n.buttonText}</Action>}
                <Ill id={TAG_ILL[n.tag]} className="big" />
              </div>
            ))}
          </Carousel>
        ) : d.contest ? (
          <div className="car"><div className="car-track">
            <div className="slide s-gold">
              <span className="tg2">Musobaqa</span><h4>{d.contest.title}</h4><p>{d.contest.when}</p>
              <Link href={`/app/musobaqa/${d.contest.id}`} className="sbtn">Qatnashaman</Link>
              <Ill id="il-aplus" className="big" />
            </div>
          </div></div>
        ) : null}

        <ChannelCard member={d.channelMember} />
        <div className="feedh mt-3"><h5>Yangiliklar</h5>{d.track !== false && <ReadAll ids={unread} />}</div>
        {d.track !== false && <SeenMarker ids={unread} />}
        {feed.map((n, i) => (
          <Fragment key={n.id}>
            <Action n={n} className={`news w-full text-left ${n.unread ? "unread" : ""}`}>
              <Ill id={TAG_ILL[n.tag]} />
              <span><b>{n.title}</b>{n.body && <p>{n.body}</p>}<time>{newsWhen(n.startsAt)}</time></span>
            </Action>
            {(i === 1 || i === 3) && <Partner p={PARTNERS[i === 1 ? 0 : 1]} />}
          </Fragment>
        ))}
        {feed.length < 2 && <Partner p={PARTNERS[0]} />}
        {feed.length < 4 && <Partner p={PARTNERS[1]} />}
        {!feed.length && <p className="px-1 pb-2 text-[13px] font-bold text-mute">Hozircha yangi e’lon yo‘q.</p>}

        <div className="refer">
          <Alobek mood="wink" calm />
          <div>
            <b>Do‘stingizni taklif qiling</b>
            <small>Ikkalangizga Premium −30%</small>
            <ShareButton kind="dost" label="Havolani ulashish" className="rb" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Partner({ p }: { p: (typeof PARTNERS)[number] }) {
  const a = resolveAction(p.action);
  return (
    <div className="partner">
      <span className="hk">HAMKOR</span>
      <span className="pl" style={{ background: p.bg }}>{p.logo}</span>
      <span><b>{p.title}</b><small>{p.text}</small></span>
      {a && "tg" in a && <TgLink url={a.tg} className="pb">Ochish</TgLink>}
    </div>
  );
}
