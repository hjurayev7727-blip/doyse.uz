// v2 yagona odam kartasi: DOYSE + A+ holati, to'lovlar, faollik, jurnal va hamma amal tugmalari bitta joyda.
// Har tugma mavjud amalni chaqiradi (tasdiq oynasi + jurnal); kod yoki ID yozdirilmaydi.
import { TelegramId } from "@doyse/api";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmt, grName, initials, kun, soat } from "@/lib/fmt.ts";
import { maskPhone, personData } from "@/lib/person.ts";
import { amal } from "@/lib/sections.ts";
import { Acts } from "../../_c/Act.tsx";
import { Ko } from "../../_c/Ko.tsx";
import { aplusActs, doyseActs, headActs } from "../../_c/pacts.ts";
import { SideChip } from "../../_c/Queue.tsx";

const ST: Record<string, [string, string]> = {
  paid: ["To'landi", "c-ok"], pending: ["Kutilmoqda", "c-warn"], cancel: ["Rad etilgan", "c-bad"], rejected: ["Rad etilgan", "c-bad"],
  refund: ["Qaytarilgan", "c-info"], refunded: ["Qaytarilgan", "c-info"], new: ["Boshlanmagan", ""],
};
const USUL: Record<string, string> = { manual: "Karta (chek)", payme: "Payme", click: "Click", stars: "Stars", admin: "Admin sovg'asi", gift: "Sovg'a" };
const kv = (v: unknown) => (v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${k}: ${typeof x === "object" ? JSON.stringify(x) : x}`).join(", ") : String(v)).slice(0, 140);
const daysLeft = (s: string | null) => (s ? Math.ceil((Date.parse(s) - Date.now()) / 864e5) : 0);

export default async function Karta({ params }: { params: Promise<{ tg: string }> }) {
  const p = TelegramId.safeParse(Number((await params).tg));
  if (!p.success) notFound();
  const tg = p.data, x = await personData(tg), d = x.doyse, a = x.aplus;
  if (!d && !a && !x.err.doyse && !x.err.aplus) notFound();
  const name = d?.name || a?.name || "Foydalanuvchi";
  const pays = [
    ...(d?.payments ?? []).map((y) => ({ k: `d${y.id}`, side: "doyse" as const, t: y.created_at, tarif: y.days ? `Premium, ${y.days} kun` : "—", usul: USUL[y.method ?? ""] ?? y.method ?? "—", s: y.amount_uzs, st: y.status })),
    ...x.apay.map((y) => ({ k: `a${y.id}`, side: "aplus" as const, t: y.created_at, tarif: y.plan_code ?? "—", usul: USUL[y.provider] ?? y.provider, s: y.amount_uzs, st: y.status })),
  ].sort((m, n) => String(n.t).localeCompare(String(m.t)));
  const paid = pays.filter((y) => y.st === "paid").reduce((s, y) => s + y.s, 0);
  const act = d?.act14 ?? [], top = Math.max(1, ...act.map((y) => y.n)), idle = act.filter((y) => !y.n).length;

  return (
    <>
      <section className="card person">
        <div className="ava">{initials(name)}</div>
        <div className="t">
          <h1>{name}</h1>
          <div className="meta">
            {a?.username && <span>@{a.username}</span>}
            <span>Telegram ID <code>{fmt(tg)}</code></span>
            {maskPhone(x.profile?.phone) && <span>{maskPhone(x.profile?.phone)}</span>}
            <span>Ro&apos;yxatdan o&apos;tgan: {kun(d?.created_at ?? a?.created_at)}</span>
          </div>
          <div className="split">
            {d && <span className="chip c-d">DOYSE · {d.rol ?? "foydalanuvchi"}{d.tarif === "premium" ? " · Premium" : ""}</span>}
            {a && <span className="chip c-a">A+ · {a.premium_until ? "Premium" : a.role === "student" ? "talaba" : a.role}</span>}
            {a?.blocked && <span className="chip c-bad">A+ da bloklangan</span>}
            {d?.last_seen && d.last_seen.slice(0, 10) === new Date().toISOString().slice(0, 10) && <span className="chip c-ok">Bugun faol</span>}
          </div>
        </div>
        <Acts list={headActs(tg, name, d, a)} />
      </section>
      {(x.err.doyse || x.err.aplus) && <p className="warn">{[x.err.doyse && `DOYSE: ${x.err.doyse}`, x.err.aplus && `A+: ${x.err.aplus}`].filter(Boolean).join(" · ")}</p>}

      <div className="cols">
        <section className="card">
          <div className="hd"><h2>DOYSE</h2><span className="chip c-d">doyse.uz</span></div>
          {!d ? <p className="empty">DOYSE da ro&apos;yxatdan o&apos;tmagan.</p> : (
            <>
              <dl>
                <dt>Guruh</dt><dd>{d.groups.map((g) => grName(g.name)).join(", ") || "—"}</dd>
                <dt>Tarif</dt><dd>{d.tarif === "premium" ? `Premium · ${kun(d.premium_until)}gacha (${daysLeft(d.premium_until)} kun qoldi)` : "Bepul"}</dd>
                <dt>Rol</dt><dd>{d.rol ?? "—"}</dd>
                <dt>Oxirgi faollik</dt><dd>{kun(d.last_seen)}</dd>
                <dt>Botni bloklaganmi</dt><dd>{d.blocked ? "ha" : "yo'q"}</dd>
              </dl>
              <div className="acts" style={{ marginTop: 14 }}>
                <Acts list={doyseActs(tg, d, x.dGroups)} />
                {d.groups.filter((g) => g.pk).slice(0, 1).map((g) => [<Ko key="v" gr={g.id} pk={g.pk!} name={d.name} />, <Ko key="f" gr={g.id} pk={g.pk!} name={d.name} full />])}
                <a className="btn" href={`tg://user?id=${tg}`}>Botda yozish</a>
              </div>
            </>
          )}
        </section>
        <section className="card">
          <div className="hd"><h2>A+ huquq</h2><span className="chip c-a">Mini App</span></div>
          {!a ? <p className="empty">{x.err.aplus ? "A+ ma'lumoti olinmadi." : "A+ da ro'yxatdan o'tmagan."}</p> : (
            <>
              <dl>
                <dt>Guruh</dt><dd>{a.groups.map((g) => `${g.name}${g.paid_until ? ` (${kun(g.paid_until)}gacha)` : ""}`).join(", ") || "—"}</dd>
                <dt>Premium</dt><dd>{a.premium_until ? `${kun(a.premium_until)}gacha (${daysLeft(a.premium_until)} kun qoldi)` : "yo'q"}</dd>
                <dt>Rol</dt><dd>{a.role}</dd>
                <dt>Oxirgi faollik</dt><dd>{kun(x.profile?.last_active_on)}</dd>
                {a.blocked && <><dt>Blok sababi</dt><dd>{x.profile?.blocked_reason ?? "—"}</dd></>}
              </dl>
              <div style={{ marginTop: 14 }}><Acts list={aplusActs(a, x.aGroups)} /></div>
            </>
          )}
        </section>
      </div>

      <div className="two">
        <section className="card">
          <div className="hd"><h2>To&apos;lovlar</h2><span className="sum">{fmt(paid)} so&apos;m jami</span></div>
          {!pays.length ? <p className="empty">To&apos;lov yo&apos;q.</p> : (
            <div className="tbl"><table>
              <thead><tr><th>Sana</th><th>Loyiha</th><th>Tarif</th><th>Usul</th><th className="num">Summa</th><th>Holat</th></tr></thead>
              <tbody>{pays.map((y) => (
                <tr key={y.k}><td>{kun(y.t)}</td><td><SideChip side={y.side} /></td><td>{y.tarif}</td><td>{y.usul}</td><td className="num">{fmt(y.s)}</td>
                  <td><span className={`chip ${ST[y.st]?.[1] ?? ""}`}>{ST[y.st]?.[0] ?? y.st}</span></td></tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
        <section className="card">
          <div className="hd"><h2>Faollik, 14 kun</h2><span className="sub">DOYSE javoblari</span></div>
          {act.length ? (
            <>
              <div className="bars" aria-hidden="true">{act.map((y) => <i key={y.d} className={y.n ? "" : "z"} style={{ height: `${Math.max(4, (y.n / top) * 100)}%` }} title={`${y.d}: ${y.n}`} />)}</div>
              <p className="sub">{idle ? `${idle} kun kirmagan.` : "Har kuni kirgan."} O&apos;rtacha kuniga {Math.round(act.reduce((s, y) => s + y.n, 0) / act.length)} ta javob.</p>
            </>
          ) : <p className="empty">Ma&apos;lumot yo&apos;q.</p>}
        </section>
      </div>

      <section className="card">
        <div className="hd"><h2>Bu odam bilan qilingan amallar</h2><Link href="/jurnal" className="sub">jurnaldan</Link></div>
        {!x.journal.length ? <p className="empty">Hali amal qilinmagan.</p> : (
          <div className="list">{x.journal.map((j) => (
            <div className="item" key={j.k}><div className="t"><b>{amal(j.side, j.a)?.t ?? j.a}{j.ok === 0 && " — xato"}</b><span><SideChip side={j.side === "aplus" ? "aplus" : "doyse"} /> {j.who?.email ?? ""}{j.j?.after ? ` · keyin: ${kv(j.j.after)}` : ""}</span></div>
              <span className="sub">{kun(j.t)} {soat(j.t)}</span></div>
          ))}</div>
        )}
      </section>
    </>
  );
}
