// v3 «Seminar va pult» + «Doska» (Mini App adminidagi «Yana» bo'limidan): jonli seminarlar holati, kirish so'rovlari, pult buyruqlari,
// seminar ochish/yakunlash, dars hisoboti, saqlangan rejalar; ulangan doskalar (proyektor) va doska pulti. Har buyruq — tasdiq oynasi va jurnal bilan.
import { grName, kun, soat } from "@/lib/fmt.ts";
import { XAVF } from "@/lib/sections.ts";
import { Acts, type ActSpec } from "../_c/Act.tsx";
import { ActCard, Card, Head, ListCard, read, rowsOf, Tabs, tab, type R } from "../_c/Kit.tsx";

const T: [string, string][] = [["jonli", "Seminar va pult"], ["doska", "Doska"]];
const n = (v: unknown) => Number(v) || 0;
const PH: Record<string, string> = { lobby: "kutish zali", q: "savol ketyapti", se: "bosqich natijasi", end: "yakunlangan", rank: "reyting" };
// pult buyruqlari (ses.cmd): Mini App pultidagi asosiy tugmalar
const CMD: [string, string, string][] = [["next", "Keyingi savol", "keyingi savolga o'tadi"], ["reveal", "Javobni ochish", "to'g'ri javob ekranda ko'rinadi"], ["pause", "Pauza", "taymer to'xtaydi"], ["resume", "Davom etish", "taymer davom etadi"],
  ["t15", "+15 soniya", "savolga 15 soniya qo'shiladi"], ["rank", "Reyting", "reyting jadvali ko'rsatiladi/yashiriladi"], ["qr", "QR kod", "kirish QR kodi ko'rsatiladi/yashiriladi"], ["lock", "Kirishni qulflash", "yangi talaba kira olmaydi / qulf ochiladi"]];
const DK: [string, string][] = [["go", "Boshlash / keyingi"], ["pz", "Pauza"], ["t15", "+15 soniya"], ["qr", "QR kod"], ["lock", "Qulflash"], ["home", "Bosh ekran"], ["end", "Yakunlash"]];

export default async function Seminar({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const t = tab((await searchParams).t, T);
  return (
    <>
      <Head t="Seminar va pult" sub="Jonli seminarlarni shu yerdan kuzatasiz va boshqarasiz. Doska — auditoriyadagi proyektor ekrani."><Tabs base="/seminar" cur={t} items={T} /></Head>
      {t === "jonli" ? <Jonli /> : <Doska />}
    </>
  );
}

async function Jonli() {
  const [pn, gl, pl] = await Promise.all([read("doyse", "pn.today"), read("doyse", "adm.groups"), read("doyse", "ses.plans")]);
  const live = rowsOf(pn, "live"), groups = ((gl.list as string[] | undefined) ?? []).map((g) => [g, grName(g)] as [string, string]);
  const pults = await Promise.all(live.map((l) => read("doyse", "ses.pult", { room: l.room })));
  return (
    <>
      {pn.err && <p className="warn">DOYSE: {pn.err}</p>}
      {!live.length && <section className="card"><p className="empty">Hozir jonli seminar yo&apos;q.</p></section>}
      {live.map((l, i) => { const p = pults[i]!, st = (p.st as R | undefined) ?? {}, cnt = (p.cnt as R | undefined) ?? {}, room = String(l.room), q = p.q as R | null | undefined;
        const pend = (l.pend as R[] | undefined) ?? [], miss = rowsOf(p, "miss"), out = rowsOf(p, "out");
        const cmd = (c: string, label: string, nat: string, kind: ActSpec["kind"] = ""): ActSpec => ({ side: "doyse", a: "ses.cmd", label, kind, title: `${grName(String(l.gr))}: ${label.toLowerCase()}`, form: { room, c, at: c === "next" || c === "reveal" ? String(st.at ?? "") : undefined }, danger: XAVF.yoz, after: { natija: nat } });
        return (
          <Card key={room} title={`${grName(String(l.gr))} · ${String(p.mnom ?? l.lec ?? "seminar")}`} side="doyse" extra={<span className="chip c-warn">jonli · {room}</span>}>
            {p.err ? <p className="warn">Pult ma&apos;lumoti olinmadi: {p.err}</p> : (
              <>
                <dl>
                  <dt>Holat</dt><dd>{PH[String(st.ph)] ?? String(st.ph ?? "—")}{st.pz ? " · pauza" : ""}{st.lk ? " · qulflangan" : ""}</dd>
                  <dt>Savol</dt><dd>{st.qn ? `${n(st.idx) + 1} / ${n(st.qn)} · ${String(st.kind ?? "")}` : "—"}{st.ph === "q" && n(st.left) ? ` · ${Math.round(n(st.left) / 1000)} soniya qoldi` : ""}</dd>
                  <dt>Javob berdi</dt><dd>{n(cnt.ans)} / {n(cnt.act)} faol (jami {n(cnt.all)}), to&apos;g&apos;ri: {n(cnt.ok)}</dd>
                  {q?.q ? <><dt>Joriy savol</dt><dd>{String(q.q)}</dd></> : null}
                  {miss.length > 0 && <><dt>Javob bermaganlar</dt><dd>{miss.map((m) => String(m.n)).join(", ")}</dd></>}
                  {out.length > 0 && <><dt>Ilovadan chiqqanlar</dt><dd>{out.map((m) => `${m.n} (${m.ex} marta)`).join(", ")}</dd></>}
                </dl>
                <div className="k" style={{ marginTop: 14 }}>Pult</div>
                <Acts list={[...CMD.map(([c, lb, nat]) => cmd(c, lb, nat, c === "next" ? "p" : "")),
                  { side: "doyse", a: "ses.end", label: "Seminarni yakunlash", kind: "d", title: `${grName(String(l.gr))}: seminarni yakunlash`, form: { room }, danger: XAVF.xabar, after: { natija: "seminar yopiladi, natija guruh chatiga yuboriladi va arxivga yoziladi" } }]} />
              </>
            )}
            {pend.length > 0 && (<>
              <div className="k" style={{ marginTop: 14 }}>Kirish so&apos;rovlari (ro&apos;yxatda yo&apos;q talabalar)</div>
              <div className="list">{pend.map((x) => (
                <div className="item" key={String(x.sid)}><div className="t"><b>{String(x.name)}</b><span>{x.team ? String(x.team) : "jamoasiz"}</span></div>
                  <Acts list={[
                    { side: "doyse", a: "ses.approve", label: "Bugungi seminarga", kind: "p", title: `${x.name}: faqat bugungi seminarga kiritish`, form: { room, sid: String(x.sid), add: "0" }, danger: XAVF.xabar, after: { natija: "seminarga kiradi, guruhga qo'shilmaydi" } },
                    { side: "doyse", a: "ses.approve", label: "Guruhga", title: `${x.name}: guruhga qo'shish`, form: { room, sid: String(x.sid), add: "1" }, danger: XAVF.xabar, after: { natija: "seminarga kiradi va guruh a'zosi bo'ladi" } },
                    { side: "doyse", a: "ses.reject", label: "Rad", kind: "d", title: `${x.name}: so'rovni rad etish`, form: { room, sid: String(x.sid) }, danger: XAVF.xabar, after: { natija: "rad etiladi" } },
                  ]} /></div>
              ))}</div>
            </>)}
            <Hisobot room={room} />
          </Card>
        ); })}
      <div className="cols">
        <ActCard title="Yangi seminar ochish" side="doyse" text="Guruh va mavzuni tanlang — savollar avtomatik reja bilan tuziladi. Guruh chatiga e'lon ketadi." acts={[
          { side: "doyse", a: "ses.open", label: "Seminar ochish", kind: "p", title: "Jonli seminar ochish", form: { plan: "auto" }, danger: XAVF.xabar,
            fields: [{ k: "gr", label: "Guruh", type: "select", options: groups }, { k: "mid", label: "Mavzu kodi", hint: "masalan: m03 (Kontent → Fanlar → mavzular ro'yxatida)" }],
            after: { guruh: "{gr}", mavzu: "{mid}", natija: "xona ochiladi, guruh chatiga e'lon yuboriladi" } }]} />
        <ListCard title="Bugungi seminarlar" side="doyse" rows={rowsOf(pn, "sems")} empty="Bugun seminar o'tmagan."
          cols={[{ k: "gr", t: "Guruh", v: (r) => grName(String(r.gr)) }, { k: "mid", t: "Mavzu" }, { k: "n", t: "Talaba", num: true }, { k: "ts", t: "Vaqt", v: (r) => soat(n(r.ts)) }]} />
      </div>
      <ListCard title="Saqlangan seminar rejalari" side="doyse" rows={pl.err ? [] : rowsOf(pl)} empty="Saqlangan reja yo'q. Rejalar Mini App konstruktorida tuziladi."
        cols={[{ k: "name", t: "Nomi" }, { k: "fan", t: "Fan" }, { k: "ts", t: "Saqlangan", v: (r) => kun(n(r.ts)) }]}
        acts={(r) => [{ side: "doyse", a: "ses.plan.del", label: "O'chirish", kind: "d", title: `Rejani o'chirish: ${r.name}`, form: { id: String(r.id) }, danger: XAVF.ochir, after: { natija: "reja ro'yxatdan o'chadi" } }]} />
    </>
  );
}

async function Hisobot({ room }: { room: string }) {
  const r = await read("doyse", "ses.report", { room });
  return r.err || !r.text ? null : <details style={{ marginTop: 14 }}><summary className="k" style={{ cursor: "pointer" }}>Dars hisoboti (hozirgi holat)</summary><pre className="json">{String(r.text)}</pre></details>;
}

async function Doska() {
  const pn = await read("doyse", "pn.today"), live = rowsOf(pn, "live");
  return (
    <>
      <ListCard title="Ulangan doskalar" side="doyse" a="dk.list" empty="Ulangan doska yo'q. Doskada (proyektorda) doyse.uz/doska ni oching va ko'ringan kodni pastga yozing."
        cols={[{ k: "nm", t: "Nomi" }, { k: "ts", t: "Ulangan", v: (r) => kun(n(r.ts)) }, { k: "exp", t: "Amal qiladi", v: (r) => `${kun(n(r.exp))}gacha` }]}
        top={[{ side: "doyse", a: "dk.pair", label: "Doska ulash", kind: "p", title: "Doskani (proyektor) ulash", danger: XAVF.yoz,
          fields: [{ k: "code", label: "Doskadagi kod", hint: "doska ekranida ko'ringan kod" }, { k: "name", label: "Doska nomi", hint: "masalan: 401-xona", opt: true }], after: { natija: "doska shu akkauntga ulanadi", nomi: "{name}" } }]}
        acts={(r) => [
          { side: "doyse", a: "dk.name", label: "Nomini o'zgartirish", title: `Doska nomi: ${r.nm}`, form: { id: String(r.id) }, danger: XAVF.yoz, fields: [{ k: "name", label: "Yangi nom", value: String(r.nm ?? "") }], before: { nomi: String(r.nm ?? "") }, after: { nomi: "{name}" } },
          { side: "doyse", a: "dk.del", label: "Uzish", kind: "d", title: `Doskani uzish: ${r.nm}`, form: { id: String(r.id) }, danger: XAVF.ochir, after: { natija: "doska uziladi, qayta ulash uchun kod kerak bo'ladi" } },
        ]} />
      {live.map((l) => (
        <ActCard key={String(l.room)} title={`Doska pulti · ${grName(String(l.gr))}`} side="doyse" text={`Xona ${l.room}: buyruq shu seminar ochiq turgan doskaga ketadi.`}
          acts={DK.map(([c, lb]) => ({ side: "doyse" as const, a: "dk.cmd", label: lb, kind: c === "end" ? "d" as const : "" as const, title: `Doska: ${lb.toLowerCase()}`, form: { room: String(l.room), c }, danger: XAVF.yoz, after: { natija: `doskaga «${lb}» buyrug'i yuboriladi` } }))} />
      ))}
      {!live.length && <p className="note">Doska pulti jonli seminar ochiq bo&apos;lganda chiqadi.</p>}
    </>
  );
}
