// v2 «Xabarlar»: DOYSE ommaviy xabar (soni → o'zimga sinov → yuborish, tarix), guruhga post, DHN e'lon/jadval,
// A+ ommaviy xabar (qoralama, namuna, reja, partiya), lidlar va yordam suhbatlari, bot matnlari.
import Link from "next/link";
import { fmt, grName, kun } from "@/lib/fmt.ts";
import { XAVF } from "@/lib/sections.ts";
import type { ActSpec } from "../_c/Act.tsx";
import { ActCard, Card, Head, KvCard, ListCard, read, rowsOf, Tabs, tab, type R } from "../_c/Kit.tsx";

const T: [string, string][] = [["ommaviy", "DOYSE ommaviy"], ["guruh", "Guruh va DHN"], ["aplus", "A+ ommaviy"], ["lidlar", "Lidlar va yordam"], ["bot", "Bot matnlari"]];
const s = (v: unknown) => String(v ?? "");

export default async function Xabarlar({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const t = tab((await searchParams).t, T);
  return (
    <>
      <Head t="Xabarlar" sub="Ommaviy xabar avval o'zingizga sinov sifatida keladi, keyin yuboriladi. Tasdiq oynasida kimga va nechta odamga ketishi ko'rinadi."><Tabs base="/xabarlar" cur={t} items={T} /></Head>
      {t === "ommaviy" && <Ommaviy />}
      {t === "guruh" && <Guruh />}
      {t === "aplus" && <AplusBc />}
      {t === "lidlar" && <Lidlar />}
      {t === "bot" && <Bot />}
    </>
  );
}

async function Ommaviy() {
  const AUD = [["hamma", "Hammaga (DOYSE + A+)"], ["all", "DOYSE talabalari"], ["prem", "Premium"], ["free", "Bepul"], ["inc", "Kirmay qolganlar"]] as const;
  const n = await Promise.all(AUD.map(([a]) => read("doyse", "bc.count", { aud: a })));
  const opts: [string, string][] = AUD.map(([a, t], i) => [a, `${t} — ${n[i]!.err ? "?" : fmt(Number(n[i]!.n) || 0)} kishi`]);
  const fields = [{ k: "aud", label: "Kimga", type: "select" as const, options: opts }, { k: "text", label: "Matn", type: "long" as const, hint: "3500 belgigacha" }, { k: "btn", label: "Tugma matni (Mini App ochadi)", opt: true }];
  return (
    <>
      <div className="kpis">{AUD.map(([a, t], i) => (
        <div className="card kpi" key={a}><span className="l">{t}</span><span className="v">{n[i]!.err ? "—" : fmt(Number(n[i]!.n) || 0)}</span><span className="d">{n[i]!.err ? "o'qilmadi" : `${fmt(Number(n[i]!.off) || 0)} kishi reklamani o'chirgan`}</span></div>
      ))}</div>
      <ActCard title="Ommaviy xabar" side="doyse" text="1-qadam: o'zingizga sinov (ustozlar hisobiga keladi). 2-qadam: aynan shu matn va tugma bilan hammaga yuborish. Takror yuborishda oldin olganlarga qayta ketmaydi."
        acts={[
          { side: "doyse", a: "bc.test", label: "1. O'zimga sinov", title: "Sinov xabari (faqat adminlarga)", danger: XAVF.xabar, fields, after: { kimga: "adminlar (sinov)", matn: "{text}", tugma: "{btn}" } },
          { side: "doyse", a: "bc.send", label: "2. Yuborish", kind: "p", title: "Ommaviy xabar yuborish", danger: XAVF.xabar, fields, after: { kimga: "{aud}", matn: "{text}", tugma: "{btn}" } },
        ]} />
      <ListCard title="Yuborilganlar tarixi" side="doyse" a="bc.list" empty="Hali yuborilmagan."
        cols={[{ k: "text", t: "Matn", v: (r) => s(r.text).slice(0, 120) }, { k: "aud", t: "Kimga" }, { k: "sent", t: "Yetdi", num: true }, { k: "skipped", t: "O'tkazildi", num: true }, { k: "last", t: "Oxirgi", v: (r) => kun(Number(r.last || r.ts)) }]} />
    </>
  );
}

async function Guruh() {
  const [cfg, gp, back] = await Promise.all([read("doyse", "cfg"), read("doyse", "dhn.gp.status"), read("doyse", "dhn.back.list")]);
  const grs = Object.keys((cfg.groups as R | undefined) ?? {}).filter((g) => g !== "MEHMON").map((g) => [g, grName(g)] as [string, string]);
  const tp = (x: string): ActSpec => ({ side: "doyse", a: "tg.post", label: x === "liga" ? "Liga jadvalini yuborish" : "Guruhga post", kind: x === "liga" ? "" : "p", title: x === "liga" ? "Guruh chatiga liga jadvali" : "Guruh Telegram chatiga xabar", form: { kind: x }, danger: XAVF.xabar,
    fields: [{ k: "gr", label: "Guruh", type: "select", options: grs }, ...(x === "text" ? [{ k: "text", label: "Matn", type: "long" as const }] : [])], after: { guruh: "{gr}", matn: x === "liga" ? "liga jadvali" : "{text}" } });
  return (
    <>
      <ActCard title="Guruh chatiga post" side="doyse" text="Xabar guruhning Telegram chatiga boradi (bot o'sha chatda bo'lishi kerak)." acts={grs.length ? [tp("text"), tp("liga")] : []} />
      <div className="cols">
        <KvCard title="DHN guruhi jadvali" side="doyse" err={gp.err} data={gp.err ? null : gp} labels={[["on", "Avtomatik postlar", (v) => (v ? "yoqilgan" : "o'chiq")]]}
          extra={<></>} />
        <ActCard title="DHN guruhi amallari" side="doyse" acts={[
          { side: "doyse", a: "dhn.gp.set", label: gp.on ? "Jadvalni o'chirish" : "Jadvalni yoqish", title: "DHN avtomatik postlari", form: { on: gp.on ? "0" : "1" }, danger: XAVF.xabar, before: { holat: gp.on ? "yoqilgan" : "o'chiq" }, after: { holat: gp.on ? "o'chiq" : "yoqilgan" } },
          { side: "doyse", a: "dhn.gp.run", label: "Hozir post", title: "DHN guruhiga hozir post", danger: XAVF.xabar, fields: [{ k: "slot", label: "Qaysi", type: "select", options: [["am", "ertalabki matn"], ["quiz", "10 savollik viktorina"], ["top", "haftalik TOP-10"]] }], after: { post: "{slot}", eslatma: "kuniga bir marta" } },
          { side: "doyse", a: "dhn.ev.set", label: "Kechki tadbir e'loni", title: "DHN: bugungi tadbir (viktorina turniri)", form: { go: "1" }, danger: XAVF.xabar,
            fields: [{ k: "ts", label: "Mavzu kodlari (vergul bilan)", type: "list", hint: "masalan: d01, d02" }, { k: "text", label: "E'lon matni", type: "long" }, { k: "at", label: "Boshlanish", type: "time", value: "20:00" },
              { k: "n", label: "Savollar soni", type: "number", value: "20" }, { k: "pin", label: "Xabarni qadash", type: "check" }],
            after: { mavzular: "{ts}", vaqt: "{at}", matn: "{text}" } },
          { side: "doyse", a: "dhn.ev.off", label: "Bugungi tadbirni bekor qilish", kind: "d", title: "DHN tadbirini bekor qilish", danger: XAVF.yoz, after: { natija: "eslatma va turnir ishlamaydi" } },
          { side: "doyse", a: "tg.dhnpost", label: "DHN guruhiga matn", title: "DHN guruhiga xabar", form: { kind: "text" }, danger: XAVF.xabar, fields: [{ k: "text", label: "Matn", type: "long" }, { k: "keep", label: "23:00 da o'chirilmasin", type: "check" }], after: { matn: "{text}" } },
          { side: "doyse", a: "ham.post", label: "Hamjamiyatga kunlik savol", title: "Hamjamiyat chatiga viktorina", danger: XAVF.xabar, after: { natija: "bitta savol (kuniga bir marta)" } },
        ]} />
      </div>
      <ListCard title="DHN guruhidan chiqarilganlar — «qaytish» taklifi" side="doyse" rows={back.err ? undefined : rowsOf(back)} a={back.err ? "dhn.back.list" : undefined} empty="Taklif qilinadigan odam yo'q."
        note={back.sent ? `Yuborilgan: ${((back.sent as R).ok as unknown[] | undefined)?.length ?? 0} ta (bir martalik).` : `Chiqarilganlar: ${s(back.kicked ?? 0)}. Taklif faqat bir marta yuboriladi.`}
        top={back.sent ? [] : [{ side: "doyse", a: "dhn.back.send", label: "Hammasiga yuborish", kind: "p", title: "«Qaytish» taklifini yuborish", form: { go: "1" }, danger: XAVF.xabar, after: { kimga: `${rowsOf(back).length} kishi`, namuna: s(back.text).slice(0, 200) } }]}
        cols={[{ k: "nm", t: "Ism" }, { k: "id", t: "Telegram ID", v: (r) => <Link href={`/odam/${s(r.id)}`}>{s(r.id)}</Link> }]} />
    </>
  );
}

const SEG: [string, string][] = [["all", "hammaga"], ["free", "bepul"], ["premium", "Premium"], ["inactive3", "3 kun kirmaganlar"], ["not_onboarded", "ro'yxatdan to'liq o'tmaganlar"], ["no_diagnostic", "diagnostika qilmaganlar"], ["doysesiz", "DOYSE botida yo'qlar"]];
const BST: Record<string, string> = { draft: "qoralama", tested: "sinovdan o'tgan", scheduled: "rejalangan", sending: "yuborilmoqda", done: "yuborilgan" };
async function AplusBc() {
  const f = (r: R | null) => [
    { k: "segment", label: "Kimga", type: "select" as const, options: SEG, value: s(r?.segment || "all") }, { k: "body", label: "Matn", type: "long" as const, value: s(r?.body) },
    { k: "button_text", label: "Tugma nomi", value: s(r?.button_text), opt: true }, { k: "button_path", label: "Tugma yo'li (/app/...)", value: s(r?.button_path), opt: true },
  ];
  return (
    <ListCard title="A+ ommaviy xabarlar" side="aplus" a="r.broadcasts" empty="Xabar yo'q." note="Rasmli xabar — to'liq formada (Boshqa amallar)."
      top={[
        { side: "aplus", a: "saveBroadcast", label: "Qoralama", title: "Yangi qoralama", danger: XAVF.yoz, fields: f(null), after: { kimga: "{segment}", matn: "{body}" } },
        { side: "aplus", a: "saveBroadcast", label: "O'zimga namuna", kind: "p", title: "Qoralama + o'zimga namuna", form: { intent: "test" }, danger: XAVF.xabar, fields: f(null), after: { kimga: "faqat siz (namuna)", matn: "{body}" } },
      ]}
      cols={[{ k: "body", t: "Matn", v: (r) => s(r.body).slice(0, 110) }, { k: "segment", t: "Kimga", v: (r) => SEG.find(([k]) => k === r.segment)?.[1] ?? s(r.segment) },
        { k: "status", t: "Holat", v: (r) => <span className={`chip ${r.status === "done" ? "c-ok" : r.status === "sending" ? "c-info" : "c-warn"}`}>{BST[s(r.status)] ?? s(r.status)}</span> },
        { k: "total", t: "Jami", num: true }, { k: "sent", t: "Yetdi", num: true }, { k: "failed", t: "Xato", num: true }]}
      acts={(r) => {
        const id = s(r.id), st = s(r.status), L: ActSpec[] = [];
        if (st === "draft" || st === "tested" || st === "scheduled") {
          L.push({ side: "aplus", a: "saveBroadcast", label: "Tahrirlash", title: "Qoralamani tahrirlash", form: { id }, danger: XAVF.yoz, fields: f(r), before: { matn: s(r.body).slice(0, 200) }, after: { kimga: "{segment}", matn: "{body}" } });
          L.push({ side: "aplus", a: "sendBatch", label: "Yuborish", kind: "p", title: "Ommaviy xabarni yuborish", form: { id }, danger: XAVF.xabar, before: { holat: BST[st] }, after: { kimga: `${fmt(Number(r.total) || 0)} kishi`, namuna: s(r.body).slice(0, 300) } });
          L.push(st === "scheduled"
            ? { side: "aplus", a: "unscheduleBroadcast", label: "Rejani bekor qil", title: "Rejani bekor qilish", form: { id }, danger: XAVF.yoz, after: { holat: "qoralama" } }
            : { side: "aplus", a: "scheduleBroadcast", label: "Rejalash", title: "Yuborish vaqtini belgilash", form: { id }, danger: XAVF.xabar, fields: [{ k: "at", label: "Vaqt (YYYY-MM-DDTHH:MM, Toshkent)", hint: "masalan 2026-11-20T19:00" }], after: { vaqt: "{at}", kimga: `${fmt(Number(r.total) || 0)} kishi` } });
          L.push({ side: "aplus", a: "deleteDraft", label: "O'chirish", kind: "d", title: "Qoralamani o'chirish", form: { id }, danger: XAVF.ochir, after: { natija: "o'chiriladi" } });
        }
        if (st === "sending") L.push({ side: "aplus", a: "sendBatch", label: "Keyingi partiya", kind: "p", title: "Navbatdagi partiyani yuborish", form: { id }, danger: XAVF.xabar, after: { qolgani: `${fmt((Number(r.total) || 0) - (Number(r.sent) || 0))} kishi` } });
        if (st === "done") L.push({ side: "aplus", a: "deleteSentBatch", label: "Chatlardan o'chirish", kind: "d", title: "Yuborilgan xabarni foydalanuvchilar chatidan o'chirish", form: { id }, danger: XAVF.ochir, after: { natija: `${fmt(Number(r.sent) || 0)} chatdan o'chiriladi` } });
        L.push({ side: "aplus", a: "duplicateBroadcast", label: "Nusxa", title: "Nusxa olish", form: { id }, danger: XAVF.yoz, after: { natija: "yangi qoralama" } });
        return L;
      }} />
  );
}

async function Lidlar() {
  return (
    <>
      <ListCard title="Lidlar (AI qoralama javoblari)" side="aplus" a="r.leads" pick={(x) => rowsOf(x).filter((y) => y.status === "pending")} empty="Javob kutayotgan lid yo'q."
        top={[{ side: "aplus", a: "sendAllReengageAction", label: "Qaytarish xabarlarini yuborish", title: "Barcha «qaytarish» qoralamalarini yuborish (≤100)", danger: XAVF.xabar, after: { natija: "kutilayotgan qaytarish qoralamalari yuboriladi" } }]}
        cols={[{ k: "name", t: "Kim" }, { k: "temp", t: "Iliqlik", v: (r) => <span className={`chip ${r.temp === "hot" ? "c-bad" : r.temp === "warm" ? "c-warn" : ""}`}>{s(r.temp)}</span> }, { k: "summary", t: "Savol", v: (r) => s(r.summary) }, { k: "draft", t: "Qoralama javob", v: (r) => s(r.draft).slice(0, 160) }]}
        acts={(r) => [
          { side: "aplus", a: "decideLeadAction", label: "Yuborish", kind: "p", title: `${s(r.name)} ga javob`, form: { id: s(r.id), do: "send" }, danger: XAVF.xabar, fields: [{ k: "text", label: "Javob (tahrirlash mumkin)", type: "long", value: s(r.draft) }], after: { kimga: s(r.name), matn: "{text}" } },
          { side: "aplus", a: "decideLeadAction", label: "Rad", kind: "d", title: "Lidni rad etish (javobsiz)", form: { id: s(r.id), do: "reject" }, danger: XAVF.yoz, after: { natija: "javob yuborilmaydi" } },
        ]} />
      <ListCard title="Yordam suhbatlari" side="aplus" a="r.support" limit={60} empty="Suhbat yo'q."
        cols={[{ k: "created_at", t: "Qachon", v: (r) => kun(s(r.created_at)) }, { k: "profiles", t: "Kim", v: (r) => s((r.profiles as R | null)?.full_name ?? r.telegram_id) }, { k: "role", t: "Kimdan", v: (r) => (r.role === "user" ? "talaba" : "bot") }, { k: "body", t: "Xabar", v: (r) => s(r.body).slice(0, 180) }, { k: "handoff", t: "Odamga", v: (r) => (r.handoff ? <span className="chip c-warn">kerak</span> : "—") }]} />
    </>
  );
}

function Bot() {
  return (
    <div className="cols">
      <Card title="DOYSE bot matnlari" side="doyse"><p className="sub" style={{ marginBottom: 12 }}>uz · ru · en, o&apos;rinbosar va HTML tekshiriladi, «asl holiga qaytarish» bor.</p><Link className="btn p" href="/matnlar/bot">Tahrirlash</Link></Card>
      <Card title="A+ bot matnlari" side="aplus"><p className="sub" style={{ marginBottom: 12 }}>Salomlashish, ertalabki va kechki eslatma.</p><Link className="btn p" href="/matnlar#aplus-bot">Tahrirlash</Link></Card>
    </div>
  );
}
