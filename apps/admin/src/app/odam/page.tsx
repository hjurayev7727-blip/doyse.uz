// v3 Odamlar (Mini App darajasi + kompyuterga xos): Talabalar jadvali (DOYSE guruh filtri / A+ filtrlari), qatorni bossangiz o'ng yon panelda
// karta va 7 amal; bir nechta odamni belgilab amal (Premium, xabar, guruhga qo'shish), eksport. Qidiruv ikki tomonda birga ishlaydi.
import { UserQuery } from "@doyse/api";
import Link from "next/link";
import { redirect } from "next/navigation";
import { aplus } from "@/lib/aplus.ts";
import { doyse } from "@/lib/doyse.ts";
import { grName, kun } from "@/lib/fmt.ts";
import { safe } from "@/lib/home.ts";
import { XAVF } from "@/lib/sections.ts";
import type { ActSpec } from "../_c/Act.tsx";
import { OdamTabs } from "../_c/OdamTabs.tsx";
import { AplusPane, DoysePane } from "../_c/Pane.tsx";
import { People, type PRowV } from "../_c/People.tsx";

type R = Record<string, unknown>;
const list = (r: R, k = "list") => ((r[k] as R[] | undefined) ?? []);
const FILTR: [string, string][] = [["all", "Hammasi"], ["premium", "Premium"], ["bepul", "Bepul"], ["tugayapti", "Muddati tugayapti"], ["bugun", "Bugun faol"], ["yoq7", "7 kun kirmagan"], ["blok", "Bloklangan"]];
const ROL: Record<string, string> = { student: "talaba", teacher: "ustoz", admin: "admin", author: "muallif", reviewer: "tekshiruvchi" };
const KUN: [string, string][] = [["7", "7 kun"], ["30", "30 kun"], ["120", "120 kun"]];
const qs = (o: Record<string, string | undefined>) => { const s = new URLSearchParams(Object.entries(o).filter(([, v]) => v) as [string, string][]).toString(); return s ? `/odam?${s}` : "/odam"; };

const DBULK: ActSpec[] = [
  { side: "doyse", a: "sub.grant", label: "Premium berish", kind: "p", title: "Belgilanganlarga DOYSE Premium", danger: XAVF.pul,
    fields: [{ k: "days", label: "Muddat", type: "select", options: KUN }, { k: "note", label: "Izoh", hint: "masalan: musobaqa g'oliblari", opt: true }], after: { premium: "+{days}", izoh: "{note}" } },
  { side: "doyse", a: "stud.nudge", label: "Xabar yuborish", title: "Belgilanganlarga bot orqali xabar", form: { k: "r" }, danger: XAVF.xabar,
    fields: [{ k: "text", label: "Xabar matni", type: "long", hint: "har talabaga kuniga cheklangan" }], after: { matn: "{text}" } },
];
const abulk = (groups: [string, string][]): ActSpec[] => [
  { side: "aplus", a: "bulkPremium", label: "Premium berish", kind: "p", title: "Belgilanganlarga A+ Premium", danger: XAVF.pul, fields: [{ k: "days", label: "Muddat", type: "select", options: KUN }], after: { premium: "+{days}" } },
  { side: "aplus", a: "bulkMessage", label: "Xabar yuborish", title: "Belgilanganlarga bot orqali xabar", danger: XAVF.xabar, fields: [{ k: "text", label: "Xabar matni", type: "long" }], after: { matn: "{text}" } },
  ...(groups.length ? [{ side: "aplus" as const, a: "bulkAddGroup", label: "Guruhga qo'shish", title: "Belgilanganlarni A+ guruhiga qo'shish", danger: XAVF.xabar, fields: [{ k: "group", label: "Guruh", type: "select" as const, options: groups }], after: { guruh: "{group}", talabalar: "botda xabar oladi" } }] : []),
];

export default async function Odam({ searchParams }: { searchParams: Promise<{ q?: string; s?: string; gr?: string; f?: string; n?: string; u?: string }> }) {
  const sp = await searchParams, raw = (sp.q ?? "").trim(), side = sp.s === "aplus" ? "aplus" : "doyse";
  const q = UserQuery.safeParse(raw);
  if (q.success && "tg" in q.data) redirect(`/odam/${q.data.tg}`);
  const name = q.success && "name" in q.data ? q.data.name : "";
  const [gl, ag] = await Promise.all([safe(() => doyse("adm.groups")), safe(() => aplus("r.groups"))]);
  const groups = (gl.list as string[] | undefined) ?? [], gr = groups.includes(sp.gr ?? "") ? sp.gr! : groups[0] ?? "";
  const f = FILTR.some(([k]) => k === sp.f) ? sp.f! : "all";
  const agr = list(ag).map((g) => [String(g.id), String(g.name)] as [string, string]);
  const keep = { q: raw || undefined, s: side === "aplus" ? "aplus" : undefined, gr: sp.gr, f: sp.f };

  const needD = !!name || side === "doyse", needA = !!name || side === "aplus";
  const [dr, ar] = await Promise.all([
    needD ? safe(() => (name ? doyse("stud.find", { q: name }) : gr ? doyse("stud.list", { gr }) : Promise.resolve({ list: [] }))) : Promise.resolve({} as R),
    needA ? safe(() => aplus("r.users", name ? { q: name, filter: "all" } : { filter: f })) : Promise.resolve({} as R),
  ]);
  const drows: PRowV[] = list(dr).map((x) => { const g = String(x.gr ?? gr), nm = String(x.name), pg = (x.prog as R | undefined) ?? {};
    return { id: `${g}:${nm}`, side: "doyse", href: qs({ ...keep, gr: g, n: nm }), many: { gr: g, name: nm },
      cells: name ? [nm, grName(g)] : [nm, grName(g), x.sem != null ? `${x.sem} seminar` : "", x.pts != null ? `${x.pts} ball` : "", pg.ts ? kun(Number(pg.ts)) : ""] }; });
  const arows: PRowV[] = list(ar).map((x) => ({ id: String(x.id), side: "aplus", href: qs({ ...keep, u: String(x.id) }),
    cells: [String(x.full_name ?? "—"), x.telegram_username ? `@${x.telegram_username}` : "", ROL[String(x.role)] ?? String(x.role ?? ""), String(x.region ?? ""), kun(x.created_at as string | null), x.blocked_at ? "bloklangan" : ""] }));
  const total = Number(list(ar)[0]?.total) || arows.length;
  const pane = sp.n && (sp.gr || gr) ? <DoysePane gr={sp.gr || gr} name={sp.n} close={qs(keep)} /> : sp.u ? <AplusPane id={sp.u} close={qs(keep)} /> : null;
  const DC = name ? ["Ism", "Guruh"] : ["Ism", "Guruh", "Seminar", "Ball", "Oxirgi faollik"], AC = ["Ism", "Username", "Rol", "Hudud", "Ro'yxatdan o'tgan", "Holat"];

  return (
    <>
      <div className="top">
        <div><h1>Odamlar</h1><p className="sub">Qatorni bossangiz — o&apos;ng tomonda kartasi va amallar. Bir nechtasini belgilab, hammasiga birdan amal qilish mumkin.</p></div>
        <OdamTabs cur="talabalar" />
      </div>
      <form className="q" action="/odam"><input name="q" defaultValue={raw} placeholder="Ism yoki Telegram ID — DOYSE va A+ da birga qidiriladi" aria-label="Qidiruv" />
        {side === "aplus" && <input type="hidden" name="s" value="aplus" />}<button className="p" type="submit">Qidirish</button>{raw && <Link className="btn" href={qs({ s: keep.s, gr: sp.gr, f: sp.f })}>Tozalash</Link>}</form>
      {raw && !q.success && <p className="err">Kamida 2 belgi kiriting.</p>}
      {!name && (
        <div className="flt">
          <nav className="seg" aria-label="Loyiha"><Link href={qs({ gr: sp.gr })} aria-current={side === "doyse" ? "page" : undefined}>DOYSE</Link><Link href={qs({ s: "aplus", f: sp.f })} aria-current={side === "aplus" ? "page" : undefined}>A+</Link></nav>
          <nav className="tabs" aria-label={side === "doyse" ? "Guruh" : "Filtr"}>
            {side === "doyse" ? groups.map((g) => <Link key={g} href={qs({ gr: g })} aria-current={g === gr ? "page" : undefined} scroll={false}>{grName(g)}</Link>)
              : FILTR.map(([k, t]) => <Link key={k} href={qs({ s: "aplus", f: k === "all" ? undefined : k })} aria-current={k === f ? "page" : undefined} scroll={false}>{t}</Link>)}
          </nav>
        </div>
      )}
      <div className={pane ? "ppl" : "ppl one"}>
        <div style={{ display: "grid", gap: "var(--gap)", minWidth: 0 }}>
          {needD && (
            <section className="card">
              <div className="hd"><h2>{name ? "DOYSE da topildi" : `${grName(gr)} talabalari`}</h2><span className="chip c-d">{drows.length} ta</span></div>
              {dr.err ? <p className="warn">DOYSE: {String(dr.err)}</p> : !drows.length ? <p className="empty">{name ? "DOYSE da hech kim topilmadi." : groups.length ? "Bu guruhda talaba yo'q." : "Guruh yo'q."}</p>
                : <People key={`d${gr}${name}`} cols={DC} rows={drows} cur={sp.n ? `${sp.gr || gr}:${sp.n}` : undefined} bulk={DBULK} nima={name ? `qidiruv: ${name}` : grName(gr)} />}
            </section>
          )}
          {needA && (
            <section className="card">
              <div className="hd"><h2>{name ? "A+ da topildi" : "A+ foydalanuvchilari"}</h2><span className="chip c-a">{name ? arows.length : total} ta</span></div>
              {ar.err ? <p className="warn">A+: {String(ar.err)}</p> : !arows.length ? <p className="empty">{name ? "A+ da hech kim topilmadi." : "Bu filtrda hech kim yo'q."}</p>
                : <People key={`a${f}${name}`} cols={AC} rows={arows} cur={sp.u} bulk={abulk(agr)} nima={name ? `qidiruv: ${name}` : `A+ · ${FILTR.find(([k]) => k === f)?.[1]}`} />}
              {!name && total > arows.length && <p className="sub">Birinchi {arows.length} tasi ko&apos;rsatildi ({total} dan). Qolganlari — qidiruv orqali.</p>}
              {!name && <p className="sub" style={{ marginTop: 8 }}>Telefon raqamlari bilan to&apos;liq ro&apos;yxat: <Link href="/amal/aplus/r.export">A+ eksporti</Link> (tasdiq va jurnal bilan).</p>}
            </section>
          )}
        </div>
        {pane}
      </div>
    </>
  );
}
