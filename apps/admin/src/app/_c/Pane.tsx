// v3 Odamlar: o'ng yon panel — odam kartasi va Mini App adminidagi 7 amal (profil, uning ko'zi bilan, uning nomidan kirish,
// Premium berish, guruh va jamoani o'zgartirish, botda yozish, yangi Telegram akkauntga ko'chirish). A+ talabasi uchun — A+ amallari.
import Link from "next/link";
import { aplus } from "@/lib/aplus.ts";
import { doyse } from "@/lib/doyse.ts";
import { fmt, grName, initials, kun, som } from "@/lib/fmt.ts";
import { safe } from "@/lib/home.ts";
import { maskPhone, type AProfile, type AUser } from "@/lib/person.ts";
import { XAVF } from "@/lib/sections.ts";
import { Acts, type ActSpec } from "./Act.tsx";
import { Ko } from "./Ko.tsx";
import { aplusActs, headActs } from "./pacts.ts";
import { SideChip } from "./Queue.tsx";
import { xato } from "@/lib/xato.ts";
import { Svg } from "./Ic.tsx";

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v) || 0;
const KUN: [string, string][] = [["7", "7 kun"], ["30", "30 kun"], ["120", "120 kun"]];
const Head = ({ name, sub, close, side }: { name: string; sub: string; close: string; side: "doyse" | "aplus" }) => (
  <div className="person" style={{ gap: 12 }}>
    <div className="ava" style={{ width: 44, height: 44, fontSize: "0.9375rem" }}>{initials(name)}</div>
    <div className="t" style={{ flex: "1 1 140px" }}><h3>{name}</h3><div className="meta"><SideChip side={side} /><span>{sub}</span></div></div>
    <Link href={close} className="btn x lg-b" scroll={false} aria-label="Yon panelni yopish"><Svg n="x" /></Link>
  </div>
);

export async function DoysePane({ gr, name, close }: { gr: string; name: string; close: string }) {
  const [c, gl, ml] = await Promise.all([safe(() => doyse("stud.card", { gr, name })), safe(() => doyse("adm.groups")), safe(() => doyse("mem.list", { gr }))]);
  if (c.err) return <aside className="card pane lg-s lg-solid"><Head name={name} sub={grName(gr)} close={close} side="doyse" /><p className="warn">Karta olinmadi: {xato(c.err)}</p></aside>;
  const p = (c.profile as R | undefined) ?? {}, pr = (p.premium as R | undefined) ?? {}, sum = (c.sum as R | undefined) ?? {}, prac = (c.practice as R | undefined) ?? {};
  const tgs = (p.tg as { tg: number; b?: number }[] | undefined) ?? [], tg = tgs[0]?.tg, pk = String(c.mpk ?? "");
  const pays = ((p.pays as R[] | undefined) ?? []).slice(0, 4), groups = ((gl.list as string[] | undefined) ?? []);
  const teams = ((ml.teams as { t: string }[] | undefined) ?? []).map((x) => x.t);
  const who = tg ? { tg: String(tg) } : pk ? { pk } : null;
  const acts: ActSpec[] = [
    { side: "doyse", a: "sub.grant", label: "Premium berish", kind: "p", title: `${name}: DOYSE Premium`, form: { gr, name, pk: pk || undefined }, danger: XAVF.pul,
      fields: [{ k: "days", label: "Muddat", type: "select", options: KUN }, { k: "note", label: "Izoh", hint: "masalan: musobaqa g'olibi", opt: true }],
      before: { premium: pr.on ? `${kun(n(pr.until))}gacha` : "yo'q" }, after: { premium: "+{days}", izoh: "{note}" } },
  ];
  if (who) acts.push({ side: "doyse", a: "mem.add", label: "Guruh va jamoani o'zgartirish", title: `${name}: guruh va jamoa`, form: who, danger: XAVF.xabar,
    fields: [{ k: "gr", label: "Guruh", type: "select", value: gr, options: groups.map((g) => [g, grName(g)] as [string, string]) }, { k: "team", label: "Jamoa", hint: teams.length ? `shu guruhda: ${teams.join(", ")}` : "bo'sh qoldirsa — jamoasiz", opt: true }],
    before: { guruh: grName(gr), jamoa: String(p.team ?? "—") }, after: { guruh: "{gr}", jamoa: "{team}", talaba: "botda xabar oladi" } });
  if (pk && teams.length) acts.push({ side: "doyse", a: "mem.team", label: "Faqat jamoani almashtirish", title: `${name}: jamoa`, form: { gr, pk }, danger: XAVF.yoz,
    fields: [{ k: "team", label: "Jamoa", type: "select", options: teams.map((t) => [t, t] as [string, string]) }], before: { jamoa: String(p.team ?? "—") }, after: { jamoa: "{team}" } });
  if (tg) acts.push({ side: "doyse", a: "acct.move", label: "Yangi Telegram akkauntga ko'chirish", kind: "d", title: `${name}: profillarni yangi akkauntga ko'chirish`, form: { from: String(tg) }, danger: XAVF.ochir,
    fields: [{ k: "to", label: "Yangi akkauntning Telegram ID si", type: "number", hint: "yangi akkaunt botga /start bosgan bo'lishi kerak" }],
    before: { akkaunt: String(tg) }, after: { akkaunt: "{to}", natija: "hamma fan profili, Premium va hamyon yangi akkauntga o'tadi; eskisi bo'shaydi" } });
  return (
    <aside className="card pane lg-s lg-solid" aria-label={`${name} kartasi`}>
      <Head name={name} sub={`${grName(gr)}${p.team ? ` · ${p.team}` : ""}`} close={close} side="doyse" />
      <dl>
        <dt>Premium</dt><dd>{pr.on ? `${pr.free ? "bepul guruh" : "faol"}${pr.until ? ` · ${kun(n(pr.until))}gacha` : ""}` : "yo'q"}</dd>
        <dt>Telegram</dt><dd>{tg ? <><code>{tg}</code>{tgs[0]?.b ? " · botni bloklagan" : ""}</> : "bog'lanmagan"}</dd>
        <dt>Davomat</dt><dd>{sum.total ? `${n(sum.att)} / ${n(sum.total)} seminar` : "—"}</dd>
        <dt>Mashq</dt><dd>{prac.n ? `${fmt(n(prac.n))} javob · ${n(prac.days)} kun` : "—"}</dd>
        {p.status ? <><dt>Holat</dt><dd>{String(p.status)}</dd></> : null}
      </dl>
      {pays.length > 0 && <div><div className="k">So&apos;nggi to&apos;lovlar</div>{pays.map((y, i) => <div key={i} className="meta"><span>{kun(n(y.ts))}</span><span>{som(n(y.amount))}</span><span>{String(y.method)} · {String(y.status)}</span></div>)}</div>}
      <div className="acts7">
        {tg ? <Link className="btn" href={`/odam/${tg}`}>Profilni ko&apos;rish (to&apos;liq karta)</Link> : <span className="note">To&apos;liq karta Telegram bog&apos;langanda ochiladi.</span>}
        {pk ? <><Ko gr={gr} pk={pk} name={name} /><Ko gr={gr} pk={pk} name={name} full /></> : <span className="note">«Uning ko&apos;zi bilan» uchun a&apos;zolik profili kerak.</span>}
        <Acts list={acts.slice(0, 3)} />
        {tg ? <a className="btn" href={`tg://user?id=${tg}`}>Botda yozish (Telegramda ochiladi)</a> : null}
        <Acts list={acts.slice(3)} />
      </div>
    </aside>
  );
}

export async function AplusPane({ id, close }: { id: string; close: string }) {
  const [r, gl] = await Promise.all([safe(() => aplus("r.user", { id })), safe(() => aplus("r.groups"))]);
  const pf = (r.profile as (AProfile & R) | undefined) ?? null;
  if (r.err || !pf) return <aside className="card pane lg-s lg-solid"><Head name="A+ talabasi" sub="" close={close} side="aplus" /><p className="warn">Karta olinmadi: {r.err ? xato(r.err) : "topilmadi"}</p></aside>;
  const tg = n(pf.telegram_id) || null, name = String(pf.full_name ?? "—");
  const b = tg ? await safe(() => aplus("r.bytg", { tg })) : {};
  const u: AUser = ((b as R).user as AUser | undefined) ?? { id, tg, name, username: (pf.telegram_username as string | null) ?? null, role: String(pf.role ?? "student"), blocked: !!pf.blocked_at, created_at: (pf.created_at as string | null) ?? null, premium_until: null, groups: [] };
  const groups = ((gl.list as { id: number; name: string }[] | undefined) ?? []).map((g) => ({ id: g.id, name: g.name }));
  return (
    <aside className="card pane lg-s lg-solid" aria-label={`${name} kartasi`}>
      <Head name={name} sub={u.username ? `@${u.username}` : "A+ talabasi"} close={close} side="aplus" />
      <dl>
        <dt>Premium</dt><dd>{u.premium_until ? `${kun(u.premium_until)}gacha` : "yo'q"}</dd>
        <dt>Guruh</dt><dd>{u.groups.map((g) => g.name).join(", ") || "—"}</dd>
        <dt>Telefon</dt><dd>{maskPhone(pf.phone) ?? "—"}</dd>
        <dt>Oxirgi faollik</dt><dd>{kun(pf.last_active_on)}</dd>
        {u.blocked && <><dt>Blok</dt><dd>{pf.blocked_reason ?? "bloklangan"}</dd></>}
      </dl>
      <div className="acts7">
        {tg ? <Link className="btn" href={`/odam/${tg}`}>Profilni ko&apos;rish (to&apos;liq karta)</Link> : null}
        <Acts list={[...aplusActs(u, groups), ...headActs(tg ?? 0, name, null, u)]} />
        {tg ? <a className="btn" href={`tg://user?id=${tg}`}>Botda yozish (Telegramda ochiladi)</a> : null}
      </div>
    </aside>
  );
}
