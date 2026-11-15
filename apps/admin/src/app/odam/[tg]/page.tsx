// v2 yagona odam kartasi: DOYSE + A+ holati, to'lovlar, faollik, jurnal va hamma amal tugmalari bitta joyda.
// Har tugma mavjud amalni chaqiradi (tasdiq oynasi + jurnal); kod yoki ID yozdirilmaydi.
import { TelegramId } from "@doyse/api";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmt, grName, initials, kun, soat } from "@/lib/fmt.ts";
import { maskPhone, personData, type AUser, type DUser } from "@/lib/person.ts";
import { amal, XAVF } from "@/lib/sections.ts";
import { Acts, type ActSpec } from "../../_c/Act.tsx";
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
                <a className="btn" href="https://doyse.uz/panel" target="_blank" rel="noreferrer" title="Sayt kirishi doyse.uz da — bu yerdan ochib bo'lmaydi">Uning ko&apos;zi bilan ↗</a>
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

function headActs(tg: number, name: string, d: DUser | null, a: AUser | null): ActSpec[] {
  const L: ActSpec[] = [];
  if (a) L.push({ side: "aplus", a: "messageUser", label: "Xabar yoz", title: `${name} ga bot orqali xabar (A+)`, form: { user: a.id }, danger: XAVF.xabar,
    fields: [{ k: "text", label: "Xabar matni", type: "long" }], after: { kimga: name, matn: "{text}" } });
  else if (d?.groups[0]) L.push({ side: "doyse", a: "stud.nudge", label: "Xabar yoz", title: `${name} ga bot orqali xabar (DOYSE)`, form: { name: d.name, k: "r" }, danger: XAVF.xabar,
    fields: [{ k: "gr", label: "Guruh", type: "select", options: d.groups.map((g) => [g.id, grName(g.name)]) }, { k: "text", label: "Xabar matni", type: "long", hint: "kuniga cheklangan" }], after: { kimga: name, matn: "{text}" } });
  if (a && !a.blocked) L.push({ side: "aplus", a: "blockUser", label: "Bloklash", kind: "d", title: `${name}: A+ da bloklash`, form: { user: a.id }, danger: XAVF.ochir,
    fields: [{ k: "reason", label: "Sabab" }], before: { holat: "faol" }, after: { holat: "bloklangan", sabab: "{reason}" } });
  if (a?.blocked) L.push({ side: "aplus", a: "unblockUser", label: "Blokdan chiqarish", title: `${name}: blokdan chiqarish`, form: { user: a.id }, danger: XAVF.xabar, before: { holat: "bloklangan" }, after: { holat: "faol" } });
  void tg;
  return L;
}

function doyseActs(tg: number, d: DUser, groups: string[]): ActSpec[] {
  const pk = d.groups.filter((g) => g.pk).map((g) => [g.pk!, grName(g.name)] as [string, string]);
  const L: ActSpec[] = [];
  if (pk.length) {
    L.push({ side: "doyse", a: "sub.grant", label: "Premium ber", kind: "p", title: `${d.name}: DOYSE Premium`, form: { name: d.name }, danger: XAVF.pul,
      fields: [{ k: "pk", label: "Qaysi guruh profili", type: "select", options: pk }, { k: "days", label: "Necha kun", type: "number", value: "30" }, { k: "note", label: "Izoh", hint: "masalan: musobaqa g'olibi", opt: true }],
      before: { premium: d.premium_until ? `${kun(d.premium_until)}gacha` : "yo'q" }, after: { premium: "+{days} kun", izoh: "{note}" } });
    L.push({ side: "doyse", a: "sub.grant", label: "Premiumni qisqartir", kind: "d", title: `${d.name}: Premium kunlarini ayirish`, form: { name: d.name }, danger: XAVF.pul,
      fields: [{ k: "pk", label: "Qaysi guruh profili", type: "select", options: pk }, { k: "days", label: "Kun (manfiy son)", type: "number", value: "-30" }, { k: "note", label: "Sabab" }],
      before: { premium: d.premium_until ? `${kun(d.premium_until)}gacha` : "yo'q" }, after: { premium: "{days} kun", sabab: "{note}" } });
  }
  const free = groups.filter((g) => !d.groups.some((x) => x.id === g));
  if (free.length) L.push({ side: "doyse", a: "mem.add", label: "Guruhga qo'sh", title: `${d.name}: DOYSE guruhiga qo'shish`, form: { tg: String(tg) }, danger: XAVF.xabar,
    fields: [{ k: "gr", label: "Guruh", type: "select", options: free.map((g) => [g, grName(g)]) }], before: { guruh: d.groups.map((g) => grName(g.name)).join(", ") || "yo'q" }, after: { guruh: "+ {gr}", talaba: "botda xabar oladi" } });
  return L;
}

function aplusActs(a: AUser, groups: { id: number; name: string }[]): ActSpec[] {
  const mine = a.groups.map((g) => [String(g.id), g.name] as [string, string]), other = groups.filter((g) => !a.groups.some((x) => x.id === g.id)).map((g) => [String(g.id), g.name] as [string, string]);
  const L: ActSpec[] = [
    { side: "aplus", a: "grantPremium", label: a.premium_until ? "Muddatni uzaytir" : "Premium ber", kind: "p", title: `${a.name}: A+ Premium`, form: { user: a.id }, danger: XAVF.pul,
      fields: [{ k: "amount", label: "Miqdor", type: "number", value: "7" }, { k: "unit", label: "Birlik", type: "select", options: [["kun", "kun"], ["oy", "oy"]] }],
      before: { premium: a.premium_until ? `${kun(a.premium_until)}gacha` : "yo'q" }, after: { premium: "+{amount} {unit}", talaba: "botda xabar oladi" } },
  ];
  if (a.premium_until) L.push({ side: "aplus", a: "revokePremium", label: "Premiumni ol", kind: "d", title: `${a.name}: Premiumni olib qo'yish`, form: { user: a.id }, danger: XAVF.pul,
    fields: [{ k: "reason", label: "Sabab", hint: "talabaga yuboriladi" }], before: { premium: `${kun(a.premium_until)}gacha` }, after: { premium: "yo'q", sabab: "{reason}" } });
  if (other.length) L.push({ side: "aplus", a: "addToGroup", label: "Guruhga qo'sh", title: `${a.name}: A+ guruhiga qo'shish`, form: { user: a.id }, danger: XAVF.pul,
    fields: [{ k: "group", label: "Guruh", type: "select", options: other }, { k: "months", label: "To'lovsiz necha oy", type: "number", value: "1", hint: "0 — to'lov muddati qo'yilmaydi" }],
    before: { guruh: mine.map((g) => g[1]).join(", ") || "yo'q" }, after: { guruh: "+ {group}", muddat: "{months} oy" } });
  if (mine.length && other.length) L.push({ side: "aplus", a: "moveMember", label: "Guruhni almashtir", title: `${a.name}: boshqa guruhga ko'chirish`, form: { user: a.id }, danger: XAVF.xabar,
    fields: [{ k: "group", label: "Hozirgi guruh", type: "select", options: mine }, { k: "to", label: "Yangi guruh", type: "select", options: other }],
    before: { guruh: "{group}" }, after: { guruh: "{to}" } });
  return L;
}
