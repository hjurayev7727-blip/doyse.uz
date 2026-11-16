// v2 «Statistika va nazorat»: bugun paneli, faollik hisoboti va faol emaslar, server holati/xatolar, A+ statistika,
// manbalar va hamkorlar, liga va arxiv, zaxira (snapshot). Shaxsiy ma'lumot eksporti — faqat tasdiq va jurnal bilan (Boshqa amallar).
import Link from "next/link";
import { fmt, grName, kun, qisqaKun, soat, som } from "@/lib/fmt.ts";
import { XAVF } from "@/lib/sections.ts";
import { ActCard, Card, Head, KvCard, ListCard, read, rowsOf, Tabs, tab, type Col, type R } from "../_c/Kit.tsx";

const T: [string, string][] = [["bugun", "Bugun"], ["faollik", "Faollik"], ["server", "Server"], ["aplus", "A+ statistika"], ["manbalar", "Manbalar va hamkorlar"], ["liga", "Liga va arxiv"], ["zaxira", "Zaxira"]];
const s = (v: unknown) => String(v ?? "");
const auto = (rows: R[], n = 6): Col[] => Object.keys(rows[0] ?? {}).slice(0, n).map((k) => ({ k, t: k }));

export default async function Statistika({ searchParams }: { searchParams: Promise<{ t?: string; g?: string }> }) {
  const p = await searchParams, t = tab(p.t, T);
  const needG = t === "faollik" || t === "liga";
  const groups = needG ? Object.keys(((await read("doyse", "cfg")).groups as R | undefined) ?? {}).filter((g) => g !== "MEHMON") : [];
  const g = p.g && groups.includes(p.g) ? p.g : groups[0];
  return (
    <>
      <Head t="Statistika va nazorat" sub="Raqamlar, faollik, server holati va zaxira."><Tabs base="/statistika" cur={t} items={T} /></Head>
      {needG && groups.length > 0 && (
        <nav className="tabs" aria-label="Guruh">{groups.map((x) => <Link key={x} href={`/statistika?t=${t}&g=${x}`} aria-current={x === g ? "page" : undefined}>{grName(x)}</Link>)}</nav>
      )}
      {t === "bugun" && <Bugun />}
      {t === "faollik" && g && <Faollik g={g} />}
      {t === "server" && <Server />}
      {t === "aplus" && <Aplus />}
      {t === "manbalar" && <Manbalar />}
      {t === "liga" && g && <Liga g={g} />}
      {t === "zaxira" && <Zaxira />}
    </>
  );
}

async function Bugun() {
  const [d, td] = await Promise.all([read("doyse", "pn.today"), read("doyse", "teacher.daily")]);
  const a7 = rowsOf(d, "a7"), top = Math.max(1, ...a7.map((x) => Number(x.n) || 0)), al = (d.alerts as R | undefined) ?? {};
  return (
    <>
      {d.err ? <p className="warn">DOYSE: {d.err}</p> : (
        <div className="kpis">
          <div className="card kpi"><span className="l">Bugun faol</span><span className="v">{fmt(Number(d.active) || 0)}</span><span className="d">yangi: {fmt(Number(d.newU) || 0)}</span></div>
          <div className="card kpi"><span className="l">Faol Premium</span><span className="v">{fmt(Number(d.prem) || 0)}</span><span className="d">&nbsp;</span></div>
          <div className="card kpi"><span className="l">Tushum bugun</span><span className="v">{fmt(Number(d.revDay) || 0)}</span><span className="d">oy: {som(Number(d.revMon) || 0)}</span></div>
          <div className="card kpi"><span className="l">Ogohlantirish</span><span className="v">{fmt(Number(al.err) || 0)}</span><span className={Number(al.err) ? "d down" : "d"}>xato · shikoyat {fmt(Number(d.qr) || 0)} · navbat {fmt(Number(al.obLeft) || 0)}</span></div>
        </div>
      )}
      <div className="two">
        <ListCard title="Jonli darslar" side="doyse" rows={rowsOf(d, "live")} empty="Hozir jonli dars yo'q." cols={[{ k: "gr", t: "Guruh", v: (r) => grName(s(r.gr)) }, { k: "room", t: "Xona" }, { k: "pend", t: "Kirish so'rovi", num: true, v: (r) => ((r.pend as unknown[] | undefined) ?? []).length }]} />
        <Card title="Faollik, 7 kun" side="doyse">
          {a7.length ? <><div className="bars">{a7.map((x) => <i key={s(x.day)} style={{ height: `${Math.max(4, (Number(x.n) / top) * 100)}%` }} title={`${s(x.day)}: ${s(x.n)}`} />)}</div>
            <p className="sub">{a7.map((x) => qisqaKun(s(x.day))).join(" · ")}</p></> : <p className="empty">Ma&apos;lumot yo&apos;q.</p>}
        </Card>
      </div>
      <ListCard title="Bugungi seminarlar" side="doyse" rows={rowsOf(d, "sems")} empty="Bugun seminar bo'lmagan." cols={[{ k: "gr", t: "Guruh", v: (r) => grName(s(r.gr)) }, { k: "mid", t: "Mavzu" }, { k: "n", t: "Talaba", num: true }, { k: "ts", t: "Vaqt", v: (r) => soat(Number(r.ts)) }]} />
      <Card title="Ustozlarga kunlik hisobot" side="doyse">
        {td.err ? <p className="warn">{td.err}</p> : <pre className="json" style={{ maxHeight: 280 }}>{((td.msgs as string[] | undefined) ?? []).join("\n\n").replace(/<[^>]+>/g, "") || "Bugun hisobot yo'q."}</pre>}
        <div style={{ marginTop: 10 }}><ActCard title="" side="doyse" acts={[{ side: "doyse", a: "teacher.daily", label: "Ustozlarga yuborish", title: "Kunlik hisobotni ustozlarga yuborish", form: { send: "1" }, danger: XAVF.xabar, after: { kimga: "barcha ustozlar", matn: "yuqoridagi hisobot" } }]} /></div>
      </Card>
    </>
  );
}

const STC: Record<string, string> = { faol: "c-ok", sust: "c-warn", nofaol: "c-bad" };
async function Faollik({ g }: { g: string }) {
  return (
    <>
      <ListCard title={`Faollik hisoboti · ${grName(g)}`} side="doyse" a="act.report" p={{ gr: g }} pick={(x) => rowsOf(x, "rows")} empty="Ma'lumot yo'q."
        cols={[{ k: "name", t: "Talaba", v: (r) => (r.tg ? <Link href={`/odam/${s(r.tg)}`}>{s(r.name)}</Link> : s(r.name)) }, { k: "team", t: "Jamoa" }, { k: "rate", t: "Davomat", num: true, v: (r) => `${s(r.att)}/${s(r.total)} (${s(r.rate)}%)` },
          { k: "semAvg", t: "Seminar o'rtacha", num: true }, { k: "acc", t: "Mashq aniqligi", num: true, v: (r) => (r.acc == null ? "—" : `${s(r.acc)}%`) }, { k: "status", t: "Holat", v: (r) => <span className={`chip ${STC[s(r.status)] ?? ""}`}>{s(r.status)}</span> }]} />
      <ListCard title={`Faol emaslar · ${grName(g)}`} side="doyse" a="act.inactive" p={{ gr: g }} empty="Hamma faol."
        cols={[{ k: "name", t: "Talaba", v: (r) => (r.tg ? <Link href={`/odam/${s(r.tg)}`}>{s(r.name)}</Link> : s(r.name)) }, { k: "team", t: "Jamoa" }, { k: "idle", t: "Kirmagan kun", num: true }, { k: "why", t: "Sabab", v: (r) => ((r.why as string[] | undefined) ?? []).join(", ") }]} />
      <ListCard title={`Fan natijalari · ${grName(g)}`} side="doyse" a="dhn.report" p={{ gr: g }} pick={(x) => rowsOf(x, "rows")} limit={40} empty="Natija yo'q."
        cols={[{ k: "name", t: "Talaba" }, { k: "n", t: "Javob", num: true }, { k: "acc", t: "Aniqlik %", num: true }, { k: "done", t: "O'zlashtirilgan mavzu", num: true }, { k: "level", t: "Daraja" }]} />
    </>
  );
}

async function Server() {
  const sv = await read("doyse", "srv.stat");
  const lim = (sv.limits as R | undefined) ?? {}, c = (sv.counts as R | undefined) ?? {};
  return (
    <>
      <div className="cols">
        <KvCard title="Server holati" side="doyse" err={sv.err} data={sv.err ? null : { d1ms: `${s(sv.d1ms)} ms`, req: s(lim.req), d1r: s(lim.d1r), d1w: s(lim.d1w), arch: s(c.a), snap: s(c.s) }}
          labels={[["d1ms", "Baza javobi"], ["req", "So'rovlar (bugun)"], ["d1r", "Baza o'qish"], ["d1w", "Baza yozish"], ["arch", "Arxiv yozuvlari"], ["snap", "Oxirgi zaxira"]]} />
        <ListCard title="Jonli xonalar" side="doyse" rows={rowsOf(sv, "rooms")} empty="Ochiq xona yo'q." cols={[{ k: "gr", t: "Guruh" }, { k: "room", t: "Xona" }, { k: "joined", t: "Qatnashchi", num: true }, { k: "idle", t: "Jim (daq.)", num: true }]} />
      </div>
      <ListCard title="Oxirgi xatolar" side="doyse" rows={rowsOf(sv, "errs")} empty="Xato yo'q."
        top={rowsOf(sv, "errs").length ? [{ side: "doyse", a: "srv.errclear", label: "Ro'yxatni tozalash", kind: "d", title: "Xatolar ro'yxatini tozalash", danger: XAVF.ochir, after: { natija: "ro'yxat bo'shatiladi (xatolar tuzalmaydi)" } }] : undefined}
        cols={[{ k: "t", t: "Vaqt", v: (r) => `${kun(Number(r.t))} ${soat(Number(r.t))}` }, { k: "w", t: "Qayerda" }, { k: "m", t: "Xabar", v: (r) => s(r.m).slice(0, 200) }]} />
      <SaytStats />
      <ListCard title="Eski jurnal (bot va ustozlar amallari)" side="doyse" a="al.list" limit={60} empty="Jurnal bo'sh."
        cols={[{ k: "t", t: "Vaqt", v: (r) => `${kun(Number(r.t))} ${soat(Number(r.t))}` }, { k: "who", t: "Kim" }, { k: "a", t: "Amal" }, { k: "d", t: "Tafsilot" }, { k: "ok", t: "Natija", v: (r) => (r.ok ? "bajarildi" : "xato") }]} />
    </>
  );
}

const AST: [string, string][] = [["users_total", "Foydalanuvchilar"], ["new_today", "Bugun yangi"], ["active_today", "Bugun faol"], ["active_yesterday", "Kecha faol"], ["premium_active", "Faol Premium"],
  ["rev_today", "Tushum bugun"], ["rev_month", "Tushum shu oy"], ["payers_total", "To'laganlar (jami)"], ["answers_today", "Javoblar bugun"], ["finished_today", "Tugatilgan testlar bugun"],
  ["new_30", "30 kunda yangi"], ["new_30_onboarded", "…ro'yxatni tugatgan"], ["req_30", "30 kunda guruh so'rovi"], ["req_30_joined", "…qo'shilgan"]];
async function Aplus() {
  const st = await read("aplus", "r.stats");
  return (
    <>
      <KvCard title="A+ ko'rsatkichlari" side="aplus" err={st.err} data={(st.stats as R | undefined) ?? null} labels={AST.map(([k, t]) => [k, t, (v: unknown) => fmt(Number(v) || 0)])} />
      <ListCard title="A+ admin jurnali" side="aplus" a="r.log" limit={60} empty="Jurnal bo'sh."
        cols={[{ k: "created_at", t: "Vaqt", v: (r) => kun(s(r.created_at)) }, { k: "action", t: "Amal" }, { k: "target_id", t: "Nishon" }, { k: "meta", t: "Tafsilot" }]} />
    </>
  );
}

async function Manbalar() {
  const r = await read("aplus", "r.partners");
  const src = rowsOf(r, "sources"), ref = rowsOf(r, "referrers"), sp = rowsOf(r, "spend");
  return (
    <>
      <ActCard title="Reklama xarajati" side="aplus" acts={[{ side: "aplus", a: "addSpend", label: "Xarajat kiritish", title: "Reklama xarajati", danger: XAVF.pul,
        fields: [{ k: "source", label: "Manba (lotin, masalan: tg_kanal)" }, { k: "amount", label: "Summa (so'm)", type: "number" }, { k: "note", label: "Izoh", opt: true }], after: { manba: "{source}", summa: "{amount}" } }]}
        text={sp.length ? `Jami kiritilgan: ${som(sp.reduce((a, x) => a + (Number(x.amount_uzs) || 0), 0))}` : undefined} />
      <ListCard title="Manbalar (30 kun)" side="aplus" rows={r.err ? undefined : src} a={r.err ? "r.partners" : undefined} cols={auto(src, 7)} empty="Ma'lumot yo'q." />
      <ListCard title="Taklif qiluvchilar va hamkorlar" side="aplus" rows={r.err ? [] : ref} empty="Hamkor yo'q." cols={auto(ref, 6)}
        acts={(x) => {
          const user = s(x.user_id ?? x.id), name = s(x.full_name ?? x.name ?? user);
          return user ? [
            { side: "aplus", a: "setPartner", label: x.partner ? "Hamkorlikdan olish" : "Hamkor qilish", title: `${name}: hamkor belgisi (20%)`, form: { user, on: x.partner ? "0" : "1" }, danger: XAVF.pul, after: { hamkor: x.partner ? "yo'q" : "ha (20% komissiya)" } },
            { side: "aplus", a: "payoutPartner", label: "To'landi", title: `${name}: hamkorga to'landi`, form: { user }, danger: XAVF.pul, after: { natija: "balans yopiladi" } },
          ] : [];
        }} />
    </>
  );
}

async function Liga({ g }: { g: string }) {
  const r = await read("doyse", "liga.rebuild", { gr: g, dry: 1 });
  const diff = Object.entries((r.diff as Record<string, R> | undefined) ?? {}).map(([team, x]) => ({ team, ...x }) as R);
  return (
    <>
      <ListCard title={`Liga · ${grName(g)} (arxivdan qayta hisoblash, sinov)`} side="doyse" rows={r.err ? undefined : diff} a={r.err ? "liga.rebuild" : undefined} p={{ gr: g, dry: 1 }} empty="Farq yo'q."
        top={diff.some((x) => Number(x.delta)) ? [{ side: "doyse", a: "liga.rebuild", label: "Qayta hisoblashni saqlash", kind: "p", title: `${grName(g)}: ligani arxivdan qayta yozish`, form: { gr: g, dry: "0" }, danger: XAVF.ochir,
          before: Object.fromEntries(diff.map((x) => [s(x.team), s(x.old)])), after: Object.fromEntries(diff.map((x) => [s(x.team), s(x.new)])) }] : undefined}
        cols={[{ k: "team", t: "Jamoa" }, { k: "old", t: "Hozir", num: true }, { k: "new", t: "Arxiv bo'yicha", num: true }, { k: "delta", t: "Farq", num: true }]} />
      <ListCard title="Seminarlar arxivi" side="doyse" a="arch.list" p={{ slim: 1 }} pick={(x) => rowsOf(x).filter((y) => y.gr === g)} limit={40} empty="Arxivda yo'q."
        cols={[{ k: "d", t: "Sana" }, { k: "mnom", t: "Mavzu", v: (x) => s(x.mnom || x.mid) }, { k: "room", t: "Xona" }]} />
      <ListCard title="Arxivga tushmay qolgan darslar" side="doyse" a="arch.orphans" pick={(x) => rowsOf(x).filter((y) => y.gr === g)} empty="Yo'qolgan dars yo'q."
        cols={[{ k: "room", t: "Xona" }, { k: "mid", t: "Mavzu" }, { k: "n", t: "Qatnashchi", num: true }, { k: "t0", t: "Boshlangan", v: (x) => `${kun(Number(x.t0))} ${soat(Number(x.t0))}` }]}
        acts={(x) => [{ side: "doyse", a: "arch.rescue", label: "Tiklash", kind: "p", title: `Xona ${s(x.room)}: logdan arxivga tiklash`, form: { room: s(x.room), gr: g, mid: s(x.mid) }, danger: XAVF.yoz, after: { natija: "seminar arxivga yoziladi" } }]} />
    </>
  );
}

async function Zaxira() {
  return (
    <>
      <ListCard title="Zaxira nusxalari (snapshot)" side="doyse" a="bk.snaps" empty="Zaxira yo'q."
        top={[{ side: "doyse", a: "bk.snap", label: "Hozir zaxira olish", kind: "p", title: "Yangi zaxira nusxasi", danger: XAVF.yoz, fields: [{ k: "label", label: "Belgi (ixtiyoriy)", opt: true }], after: { natija: "sozlamalar, arxiv va progress nusxalanadi" } }]}
        cols={[{ k: "day", t: "Nusxa" }, { k: "k", t: "Sozlama", num: true }, { k: "a", t: "Arxiv", num: true }, { k: "p", t: "Progress", num: true }]}
        acts={(r) => [{ side: "doyse", a: "bk.restore", label: "Tiklash", kind: "d", title: `Zaxiradan tiklash: ${s(r.day)}`, form: { day: s(r.day) }, danger: XAVF.ochir,
          before: { holat: "hozirgi ma'lumot" }, after: { holat: `${s(r.day)} nusxasi`, eslatma: "oldin xavfsizlik nusxasi olinadi" } }]} />
      <p className="note">Shaxsiy ma&apos;lumot eksporti (to&apos;lovlar, obunalar) — <Link href="/amal/doyse/bk.export">Boshqa amallar → Eksport</Link>: tasdiq oynasi va jurnal bilan.</p>
    </>
  );
}

async function SaytStats() {
  const r = await read("doyse", "sayt.stats");
  const ai = (r.ai as R | undefined) ?? {};
  return <KvCard title="Sayt va hamjamiyat" side="doyse" err={r.err} data={r.err ? null : { ...r, aiUsd: ai.usd, aiN: ai.n }}
    labels={[["games", "Ommaviy o'yinlar"], ["pub", "Katalogda"], ["wait", "Tasdiq kutmoqda"], ["newDay", "Bugun yangi o'yin"], ["ugPlays", "O'yinlar o'ynalgan"], ["reports", "Shikoyatlar"], ["aiN", "AI so'rovlari"], ["aiUsd", "AI xarajati ($)"]]} />;
}
