// v2 «Kontent»: fanlar (ochish/yopish, nom, mavzular), savollar muharriri, shikoyatlar, yangiliklar va qoralamalar,
// o'yinlar/katalog/video navbati, A+ musobaqalar va e'lonlar. Har o'zgarish — tasdiq oynasi + jurnal.
import Link from "next/link";
import { kun } from "@/lib/fmt.ts";
import { XAVF } from "@/lib/sections.ts";
import type { ActSpec, Fld } from "../_c/Act.tsx";
import { Head, ListCard, read, rowsOf, Tabs, tab, type R } from "../_c/Kit.tsx";

const T: [string, string][] = [["fanlar", "Fanlar"], ["savollar", "Savollar"], ["shikoyatlar", "Shikoyatlar"], ["yangiliklar", "Yangiliklar"], ["oyinlar", "O'yinlar va video"], ["musobaqalar", "Musobaqalar"], ["elonlar", "E'lonlar"], ["bozor", "Bozor va Sahna"]];
const s = (v: unknown) => String(v ?? "");
const ST: Record<string, [string, string]> = { open: ["ochiq", "c-ok"], soon: ["tez kunda", "c-warn"], test: ["sinovda", "c-info"] };
const chip = (st: unknown) => <span className={`chip ${ST[s(st)]?.[1] ?? ""}`}>{ST[s(st)]?.[0] ?? s(st)}</span>;
const MAVZU: [string, string][] = Array.from({ length: 15 }, (_, i) => { const m = `m${String(i + 1).padStart(2, "0")}`; return [m, m]; });

export default async function Kontent({ searchParams }: { searchParams: Promise<{ t?: string; q?: string; m?: string; page?: string; fan?: string }> }) {
  const p = await searchParams, t = tab(p.t, T);
  return (
    <>
      <Head t="Kontent" sub="Fanlar, savollar, yangiliklar, o'yinlar, musobaqalar va e'lonlar. Saqlashdan oldin «hozir / keyin» ko'rsatiladi."><Tabs base="/kontent" cur={t} items={T} /></Head>
      {t === "fanlar" && <Fanlar fan={p.fan} />}
      {t === "savollar" && <Savollar q={p.q} m={p.m} page={p.page} />}
      {t === "shikoyatlar" && <Shikoyatlar />}
      {t === "yangiliklar" && <Yangiliklar />}
      {t === "oyinlar" && <Oyinlar />}
      {t === "musobaqalar" && <Musobaqalar />}
      {t === "elonlar" && <Elonlar />}
      {t === "bozor" && <BozorSahna />}
    </>
  );
}

async function Fanlar({ fan }: { fan?: string }) {
  return (
    <>
      <ListCard title="Fanlar" side="doyse" a="fan.st" empty="Fan yo'q." note="«Ochish» bosilganda «🔔 Xabar ber» bosganlarga bir martalik xabar ketadi."
        cols={[{ k: "n", t: "Fan", v: (r) => <Link href={`/kontent?fan=${s(r.id)}`}><b>{s(r.n)}</b></Link> }, { k: "st", t: "Holat", v: (r) => chip(r.st) }, { k: "q", t: "Savol", num: true }, { k: "gr", t: "Guruh" }]}
        acts={(r) => {
          const n = s(r.n), id = s(r.id), L: ActSpec[] = [
            { side: "doyse", a: "adm.fan.name", label: "Nomi", title: `${n}: nomini o'zgartirish`, form: { id }, danger: XAVF.yoz, fields: [{ k: "n", label: "Yangi nomi", value: n, hint: "bo'sh — asl nom", opt: true }], before: { nomi: n }, after: { nomi: "{n}" } },
          ];
          if (id !== "dhn") {
            if (r.st !== "open") L.push({ side: "doyse", a: "fan.open", label: "Ochish", kind: "p", title: `${n}: hammaga ochish`, form: { fan: id, on: "1" }, danger: XAVF.xabar, before: { holat: ST[s(r.st)]?.[0] }, after: { holat: "ochiq", xabar: "kutganlarga bir marta" } });
            if (r.st !== "test") L.push({ side: "doyse", a: "fan.open", label: "Sinovga", title: `${n}: faqat admin ko'radi`, form: { fan: id, on: "0", test: "1" }, danger: XAVF.yoz, before: { holat: ST[s(r.st)]?.[0] }, after: { holat: "sinovda" } });
            if (r.st === "open") L.push({ side: "doyse", a: "fan.open", label: "Yopish", kind: "d", title: `${n}: yopish («tez kunda»)`, form: { fan: id, on: "0" }, danger: XAVF.yoz, before: { holat: "ochiq" }, after: { holat: "tez kunda" } });
          }
          return L;
        }} />
      {fan ? <Mavzular fan={fan} /> : <p className="note">Fan nomini bosing — ochiq mavzular ro&apos;yxati chiqadi.</p>}
    </>
  );
}

async function Mavzular({ fan }: { fan: string }) {
  const r = await read("doyse", "dhn.topics.get", { fan });
  const open = new Set(((r.open as string[] | undefined) ?? []).map(String));
  const all: R[] = rowsOf(r, "all").map((x) => ({ ...x, on: open.has(s(x.t)) }));
  const cur = all.filter((x) => x.on).map((x) => s(x.t));
  return (
    <ListCard title={`Mavzular · ${fan}`} side="doyse" rows={r.err ? undefined : all} a={r.err ? "dhn.topics.get" : undefined} p={{ fan }} empty="Mavzu yo'q."
      top={[{ side: "doyse", a: "dhn.topics.set", label: "Ochiq mavzular", kind: "p", title: `${fan}: ochiq mavzular`, form: { fan }, danger: XAVF.yoz,
        fields: [{ k: "ts", label: "Mavzu kodlari (vergul bilan)", type: "list", value: cur.join(", ") }], before: { ochiq: cur.join(", ") }, after: { ochiq: "{ts}" } }]}
      cols={[{ k: "t", t: "Kod" }, { k: "n", t: "Mavzu" }, { k: "on", t: "Holat", v: (x) => (x.on ? <span className="chip c-ok">ochiq</span> : <span className="chip">yopiq</span>) }]} />
  );
}

const qFields = (r: R | null): Fld[] => {
  const o = ((r?.o as string[] | undefined) ?? ["", "", "", ""]);
  return [
    { k: "t", label: "Mavzu", type: "select", options: MAVZU, value: s(r?.t || "m01") },
    { k: "q", label: "Savol matni", type: "long", value: s(r?.q), hint: "15–250 belgi" },
    ...[0, 1, 2, 3].map((i) => ({ k: `o.${i}`, label: i ? `Variant ${i + 1}` : "To'g'ri javob (1-variant)", value: s(o[i]) })),
    { k: "e", label: "Izoh", type: "long", value: s(r?.e), hint: "10–190 belgi" },
    { k: "s", label: "Manba", value: s(r?.s), hint: "masalan 58:2", opt: true },
    { k: "l", label: "Qiyinlik", type: "select", value: s(r?.l || 2), options: [["1", "oson"], ["2", "o'rta"], ["3", "qiyin"]] },
  ];
};

async function Savollar({ q, m, page }: { q?: string; m?: string; page?: string }) {
  return (
    <>
      <form className="flt" action="/kontent">
        <input type="hidden" name="t" value="savollar" />
        <input name="q" defaultValue={q} placeholder="Savol matnidan qidirish" aria-label="Qidiruv" />
        <select name="m" defaultValue={m ?? ""} aria-label="Mavzu"><option value="">Hamma mavzu</option>{MAVZU.map(([k]) => <option key={k} value={k}>{k}</option>)}</select>
        <button type="submit" className="p">Qidirish</button>
      </form>
      <ListCard title="Savollar banki (Jinoyat huquqi, m01–m15)" side="doyse" a="qz.list" pick={(x) => rowsOf(x, "items")} p={{ q, t: m, page: Number(page) || 1, per: 30 }} empty="Savol topilmadi."
        note="1-variant — to'g'ri javob. O'zgartirilgan savolni «Aslga qaytarish» bilan qaytarish mumkin."
        top={[{ side: "doyse", a: "qz.save", label: "Yangi savol", kind: "p", title: "Yangi savol", danger: XAVF.yoz, fields: qFields(null), after: { mavzu: "{t}", savol: "{q}", togri: "{o.0}" } }]}
        cols={[{ k: "t", t: "Mavzu" }, { k: "q", t: "Savol", v: (r) => s(r.q).slice(0, 140) }, { k: "st", t: "Holat", v: (r) => (r.st ? <span className="chip c-info">{r.st === "new" ? "yangi" : r.st === "edit" ? "tahrirlangan" : "yashirin"}</span> : "—") }]}
        acts={(r) => [
          { side: "doyse", a: "qz.save", label: "Tahrirlash", title: `Savol ${s(r.id)}`, form: { id: s(r.id) }, danger: XAVF.yoz, fields: qFields(r), before: { savol: s(r.q), togri: s((r.o as string[] | undefined)?.[0]) }, after: { savol: "{q}", togri: "{o.0}" } },
          ...(r.st === "edit" || r.st === "del" ? [{ side: "doyse", a: "qz.reset", label: "Aslga qaytarish", title: `Savol ${s(r.id)}: asl holiga`, form: { id: s(r.id) }, danger: XAVF.yoz, after: { natija: "o'zgarish bekor qilinadi" } } as ActSpec] : []),
          ...(r.st !== "del" ? [{ side: "doyse", a: "qz.del", label: "Yashirish", kind: "d", title: `Savol ${s(r.id)}: yashirish`, form: { id: s(r.id) }, danger: XAVF.ochir, after: { natija: r.st === "new" ? "o'chiriladi" : "yashiriladi (qaytarsa bo'ladi)" } } as ActSpec] : []),
        ]} />
      <p className="sub">Sahifa: {[1, 2, 3, 4, 5].map((n) => <Link key={n} href={`/kontent?t=savollar&page=${n}${q ? `&q=${encodeURIComponent(q)}` : ""}${m ? `&m=${m}` : ""}`} style={{ marginRight: 8 }}>{n}</Link>)}</p>
    </>
  );
}

async function Shikoyatlar() {
  return (
    <>
      <ListCard title="Savol shikoyatlari" side="doyse" a="qr.list" empty="Ochiq shikoyat yo'q."
        cols={[{ k: "name", t: "Kim" }, { k: "q", t: "Savol", v: (r) => s(r.q).slice(0, 120) }, { k: "txt", t: "Shikoyat", v: (r) => s(r.txt).slice(0, 160) }, { k: "t", t: "Qachon", v: (r) => kun(Number(r.t)) }]}
        acts={(r) => [
          { side: "doyse", a: "qr.set", label: "Ko'rib chiqildi", kind: "p", title: "Shikoyat ko'rib chiqildi", form: { k: s(r.k), st: "done" }, danger: XAVF.yoz, fields: [{ k: "note", label: "Izoh", opt: true }], after: { holat: "ko'rib chiqildi" } },
          { side: "doyse", a: "qr.set", label: "O'chirish", kind: "d", title: "Shikoyatni o'chirish", form: { k: s(r.k), st: "del" }, danger: XAVF.ochir, after: { natija: "o'chiriladi" } },
        ]} />
      <ListCard title="A+ savol shikoyatlari" side="aplus" a="r.reports" p={{ status: "open" }} empty="Ochiq shikoyat yo'q."
        cols={[{ k: "profiles", t: "Kim", v: (r) => s((r.profiles as R | null)?.full_name) }, { k: "question_id", t: "Savol №" }, { k: "message", t: "Shikoyat", v: (r) => s(r.message).slice(0, 160) }, { k: "created_at", t: "Qachon", v: (r) => kun(s(r.created_at)) }]}
        acts={(r) => [
          { side: "aplus", a: "resolveReport", label: "Qabul qilish", kind: "p", title: "Shikoyatni qabul qilish", form: { id: s(r.id), decision: "accepted" }, danger: XAVF.pul, after: { savol: "muomaladan olinadi", talaba: "+3 kun Premium" } },
          { side: "aplus", a: "resolveReport", label: "Rad etish", kind: "d", title: "Shikoyatni rad etish", form: { id: s(r.id), decision: "rejected" }, danger: XAVF.xabar, after: { talaba: "rad javobi" } },
        ]} />
      <ListCard title="Hal qilingan A+ shikoyatlari" side="aplus" a="r.reports" p={{ status: "accepted" }} limit={20} empty="Yo'q."
        cols={[{ k: "question_id", t: "Savol №" }, { k: "message", t: "Shikoyat", v: (r) => s(r.message).slice(0, 120) }]}
        acts={(r) => [{ side: "aplus", a: "reopenReport", label: "Qayta ochish", title: "Shikoyatni qayta ochish", form: { id: s(r.id) }, danger: XAVF.yoz, after: { holat: "ochiq" } }]} />
      <ListCard title="O'yin shikoyatlari (katalog)" side="doyse" a="ug.cat" pick={(x) => rowsOf(x).filter((y) => y.rep)} empty="Shikoyat qilingan o'yin yo'q."
        cols={[{ k: "title", t: "O'yin" }, { k: "by", t: "Muallif" }, { k: "rep", t: "Shikoyat", v: (r) => { const p = r.rep as R; return `${s(p.n)} ta: ${((p.L as R[] | undefined) ?? []).map((y) => s(y.why)).slice(0, 2).join("; ")}`; } }]}
        acts={(r) => [
          { side: "doyse", a: "ug.hide", label: "Katalogdan olish", kind: "d", title: `«${s(r.title)}»: katalogdan olish`, form: { id: s(r.id) }, danger: XAVF.xabar, fields: [{ k: "why", label: "Sabab (muallifga)", value: "Shikoyat asosida katalogdan olindi" }], after: { natija: "katalogdan olinadi", muallif: "xabar oladi" } },
          { side: "doyse", a: "ug.repclear", label: "Shikoyatni tozalash", title: `«${s(r.title)}»: shikoyatlarni tozalash`, form: { id: s(r.id) }, danger: XAVF.ochir, after: { natija: "o'yin qoladi" } },
        ]} />
    </>
  );
}

async function BozorSahna() {
  const decide = (kind: "mk" | "sh", r: R): ActSpec[] => [
    { side: "doyse", a: `${kind}.ok`, label: "Tasdiqlash", kind: "p", title: `«${s(r.title)}»: tasdiqlash`, form: { id: s(r.id) }, danger: XAVF.yoz, after: { natija: "hammaga ko'rinadi" } },
    { side: "doyse", a: `${kind}.no`, label: "Rad etish", kind: "d", title: `«${s(r.title)}»: rad etish`, form: { id: s(r.id) }, danger: XAVF.yoz, after: { natija: "ko'rinmaydi" } },
  ];
  return (
    <>
      <ListCard title="Bozor: tasdiq kutayotganlar" side="doyse" a="mk.queue" empty="Navbat bo'sh."
        top={[{ side: "doyse", a: "mk.official", label: "Doyse materiali qo'shish", kind: "p", title: "Doyse materiali", danger: XAVF.yoz,
          fields: [{ k: "title", label: "Sarlavha" }, { k: "text", label: "Matn", type: "long" }, { k: "price", label: "Narx (coin)" }], after: { sarlavha: "{title}", narx: "{price}" } }]}
        cols={[{ k: "n", t: "Muallif" }, { k: "title", t: "Sarlavha" }, { k: "price", t: "Coin", num: true }, { k: "text", t: "Matn", v: (r) => <span style={{ whiteSpace: "pre-wrap" }}>{s(r.text)}</span> }]}
        acts={(r) => decide("mk", r)} />
      <ListCard title="Sahna: tasdiq kutayotgan chiqishlar" side="doyse" a="sh.queue" empty="Navbat bo'sh."
        top={[{ side: "doyse", a: "sh.event", label: "Efir e'loni", kind: "p", title: "Ustoz efiri", danger: XAVF.yoz,
          fields: [{ k: "title", label: "Mavzu" }, { k: "at", label: "Vaqti", hint: "2026-12-01 19:00 (Toshkent)" }], after: { mavzu: "{title}", vaqt: "{at}" } }]}
        cols={[{ k: "n", t: "Kim" }, { k: "title", t: "Mavzu" }, { k: "aud", t: "Tinglash", v: (r) => <a href={`https://mini.doyse.uz${s(r.aud)}`} target="_blank" rel="noopener noreferrer">Ovozni ochish</a> }]}
        acts={(r) => decide("sh", r)} />
    </>
  );
}

const GO: [string, string][] = [["", "tugmasiz"], ["prem", "Premium oynasi"], ["ref", "Do'st taklifi"], ["tab:mashq", "Mashqlar"], ["tab:fan", "Fanlar"]];
async function Yangiliklar() {
  return (
    <>
      <ListCard title="Yangiliklar (ilovadagi lenta)" side="doyse" a="news.get" empty="Yangilik yo'q."
        top={[{ side: "doyse", a: "news.add", label: "Yangilik qo'shish", kind: "p", title: "Yangi yangilik", danger: XAVF.yoz,
          fields: [{ k: "item.t", label: "Sarlavha", hint: "90 belgigacha" }, { k: "item.d", label: "Matn", type: "long", opt: true }, { k: "item.tag", label: "Teg", value: "Yangilik", opt: true },
            { k: "item.b", label: "Tugma matni", opt: true }, { k: "item.go", label: "Tugma qayerga", type: "select", options: GO }],
          after: { sarlavha: "{item.t}", matn: "{item.d}" } }]}
        cols={[{ k: "t", t: "Sarlavha" }, { k: "d", t: "Matn", v: (r) => s(r.d).slice(0, 100) }, { k: "tag", t: "Teg" }, { k: "until", t: "Gacha", v: (r) => (Number(r.until) ? kun(Number(r.until)) : "—") }]}
        acts={(r) => [{ side: "doyse", a: "news.del", label: "O'chirish", kind: "d", title: `«${s(r.t)}»: o'chirish`, form: { id: s(r.id) }, danger: XAVF.ochir, after: { natija: "lentadan olinadi" } }]} />
      <ListCard title="Qoralamalar (avtomatik)" side="doyse" a="news.drafts" empty="Qoralama yo'q."
        cols={[{ k: "t", t: "Sarlavha" }, { k: "d", t: "Matn", v: (r) => s(r.d).slice(0, 100) }, { k: "kind", t: "Turi" }, { k: "ts", t: "Qachon", v: (r) => kun(Number(r.ts)) }]}
        acts={(r) => [
          { side: "doyse", a: "news.pub", label: "E'lon qilish", kind: "p", title: `«${s(r.t)}»: lentaga`, form: { id: s(r.id) }, danger: XAVF.yoz, after: { natija: "14 kun lentada" } },
          { side: "doyse", a: "news.drop", label: "O'chirish", kind: "d", title: `«${s(r.t)}»: qoralamani tashlash`, form: { id: s(r.id) }, danger: XAVF.yoz, after: { natija: "qoralama o'chadi" } },
        ]} />
    </>
  );
}

async function Oyinlar() {
  return (
    <>
      <ListCard title="Dars o'yinlari" side="doyse" a="g31.adm" pick={(x) => rowsOf(x, "games")} empty="O'yin yo'q."
        cols={[{ k: "n", t: "O'yin" }, { k: "st", t: "Holat", v: (r) => chip(r.st) }, { k: "at", t: "Reja", v: (r) => s(r.at) || "—" }]}
        acts={(r) => [r.st === "open"
          ? { side: "doyse", a: "g31.set", label: "Yopish", kind: "d", title: `${s(r.n)}: «tez kunda»`, form: { id: s(r.id), st: "soon" }, danger: XAVF.yoz, fields: [{ k: "at", label: "Reja sanasi", type: "date", opt: true }], after: { holat: "tez kunda" } }
          : { side: "doyse", a: "g31.set", label: "Ochish", kind: "p", title: `${s(r.n)}: ochish`, form: { id: s(r.id), st: "open" }, danger: XAVF.yoz, after: { holat: "ochiq", yangilik: "qoralama tayyorlanadi" } }]} />
      <ListCard title="Ommaviy o'yinlar — tasdiq navbati" side="doyse" a="ug.queue" empty="Navbat bo'sh."
        cols={[{ k: "title", t: "O'yin" }, { k: "type", t: "Turi" }, { k: "by", t: "Muallif" }, { k: "c", t: "Yaratilgan", v: (r) => kun(Number(r.c)) }]}
        acts={(r) => [
          { side: "doyse", a: "ug.ok", label: "Tasdiqlash", kind: "p", title: `«${s(r.title)}»: katalogga`, form: { id: s(r.id) }, danger: XAVF.xabar, after: { natija: "katalogda", muallif: "xabar oladi" } },
          { side: "doyse", a: "ug.no", label: "Rad etish", kind: "d", title: `«${s(r.title)}»: rad etish`, form: { id: s(r.id) }, danger: XAVF.xabar, fields: [{ k: "why", label: "Sabab (muallifga)" }], after: { natija: "rad", sabab: "{why}" } },
        ]} />
      <ListCard title="Katalog" side="doyse" a="ug.cat" pick={(x) => rowsOf(x).filter((y) => !y.off)} limit={40} empty="Katalog bo'sh."
        cols={[{ k: "title", t: "O'yin" }, { k: "by", t: "Muallif" }, { k: "p", t: "O'ynalgan", num: true }, { k: "feat", t: "Tavsiya", v: (r) => (r.feat ? "ha" : "—") }]}
        acts={(r) => [{ side: "doyse", a: "ug.feat", label: r.feat ? "Tavsiyadan olish" : "Tavsiya qilish", title: `«${s(r.title)}»: tavsiya`, form: { id: s(r.id), on: r.feat ? "0" : "1" }, danger: XAVF.yoz, after: { tavsiya: r.feat ? "yo'q" : "ha" } }]} />
      <ListCard title="Videolar — tasdiq navbati" side="doyse" a="vid.queue" empty="Navbat bo'sh."
        cols={[{ k: "title", t: "Video" }, { k: "key", t: "Mavzu" }, { k: "by", t: "Muallif" }, { k: "qs", t: "Savol", num: true, v: (r) => ((r.qs as unknown[] | undefined) ?? []).length }]}
        acts={(r) => [
          { side: "doyse", a: "vid.set", label: "Tasdiqlash", kind: "p", title: `«${s(r.title)}»: katalogga`, form: { from: s(r.id) }, danger: XAVF.yoz, after: { natija: `mavzu ${s(r.key)} videosi bo'ladi` } },
          { side: "doyse", a: "vid.no", label: "Rad etish", kind: "d", title: `«${s(r.title)}»: rad etish`, form: { id: s(r.id) }, danger: XAVF.yoz, fields: [{ k: "why", label: "Sabab" }], after: { natija: "rad" } },
        ]} />
    </>
  );
}

const dt = (v: unknown) => (v ? new Date(s(v)).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", dateStyle: "short", timeStyle: "short" }) : "—");
async function Musobaqalar() {
  return (
    <ListCard title="Musobaqalar" side="aplus" a="r.contests" empty="Musobaqa yo'q."
      top={[{ side: "aplus", a: "createContest", label: "Yangi musobaqa", kind: "p", title: "Yangi musobaqa", danger: XAVF.xabar,
        fields: [{ k: "title", label: "Nomi" }, { k: "date", label: "Sana", type: "date" }, { k: "time", label: "Boshlanish (Toshkent)", type: "time", value: "20:00" },
          { k: "duration", label: "Davomiyligi (daqiqa)", type: "number", value: "30" }, { k: "count", label: "Savollar soni", type: "number", value: "20" },
          { k: "topic", label: "Mavzu (slug)", opt: true, hint: "bo'sh — hamma mavzu" }, { k: "premium", label: "Faqat Premium", type: "check" }, { k: "announce", label: "Hammaga e'lon yuborish", type: "check", hint: "ommaviy bot xabari" }],
        after: { nomi: "{title}", vaqt: "{date} {time}", eelon: "{announce}" } }]}
      cols={[{ k: "title", t: "Nomi" }, { k: "starts_at", t: "Boshlanish", v: (r) => dt(r.starts_at) }, { k: "duration_min", t: "Daqiqa", num: true }, { k: "is_premium", t: "Premium", v: (r) => (r.is_premium ? "ha" : "yo'q") }, { k: "results_posted_at", t: "Natija", v: (r) => (r.results_posted_at ? "e'lon qilingan" : "—") }]}
      acts={(r) => {
        const past = Date.parse(s(r.ends_at)) < Date.now(), n = s(r.title), id = s(r.id);
        return [
          ...(!past ? [{ side: "aplus", a: "updateContest", label: "Tahrirlash", title: `«${n}»: tahrir`, form: { id }, danger: XAVF.yoz,
            fields: [{ k: "title", label: "Nomi", value: n }, { k: "date", label: "Sana", type: "date", value: new Date(Date.parse(s(r.starts_at)) + 5 * 3600e3).toISOString().slice(0, 10) },
              { k: "time", label: "Vaqt", type: "time", value: new Date(Date.parse(s(r.starts_at)) + 5 * 3600e3).toISOString().slice(11, 16) }, { k: "duration", label: "Daqiqa", type: "number", value: s(r.duration_min ?? 30) }],
            before: { nomi: n, boshlanish: dt(r.starts_at) }, after: { nomi: "{title}", boshlanish: "{date} {time}" } } as ActSpec,
          { side: "aplus", a: "cancelContest", label: "Bekor qilish", kind: "d", title: `«${n}»: bekor qilish`, form: { id }, danger: XAVF.ochir, after: { natija: "musobaqa o'chiriladi" } } as ActSpec] : []),
          ...(past ? [{ side: "aplus", a: "giftWinners", label: "G'oliblarga sovg'a", kind: "p", title: `«${n}»: g'oliblarga Premium`, form: { id }, danger: XAVF.pul, fields: [{ k: "days", label: "Necha kun", type: "number", value: "7" }], after: { goliblar: "+{days} kun Premium" } } as ActSpec] : []),
          { side: "aplus", a: "duplicateContest", label: "Nusxa", title: `«${n}»: nusxa (yangi savollar)`, form: { id }, danger: XAVF.yoz, after: { natija: "yangi musobaqa qoralamasi" } },
        ];
      }} />
  );
}

const TAG: [string, string][] = [["yangilik", "yangilik"], ["musobaqa", "musobaqa"], ["aksiya", "aksiya"], ["hamkor", "hamkor"]];
const AUD: [string, string][] = [["all", "hammaga"], ["premium", "Premium"], ["free", "bepul"]];
async function Elonlar() {
  const eFields = (r: R | null): Fld[] => [
    { k: "title", label: "Sarlavha", value: s(r?.title) }, { k: "body", label: "Matn", type: "long", value: s(r?.body), opt: true },
    { k: "tag", label: "Teg", type: "select", options: TAG, value: s(r?.tag || "yangilik") }, { k: "audience", label: "Kimga", type: "select", options: AUD, value: s(r?.audience || "all") },
    { k: "button_text", label: "Tugma matni", value: s(r?.button_text), opt: true }, { k: "action", label: "Tugma yo'li (/app/...)", value: s(r?.action), opt: true },
    { k: "color", label: "Rang", type: "select", options: [["gold", "oltin"], ["green", "yashil"], ["red", "qizil"]], value: s(r?.color || "gold") },
    { k: "carousel", label: "Karuselda", type: "check", value: r?.carousel ? "on" : "" },
    { k: "status", label: "Holat", type: "select", options: [["draft", "qoralama"], ["active", "faol"], ["archived", "arxiv"]], value: s(r?.status || "draft") },
  ];
  return (
    <ListCard title="E'lonlar (Mini App bannerlari)" side="aplus" a="r.announcements" empty="E'lon yo'q."
      top={[{ side: "aplus", a: "saveAnnouncement", label: "Yangi e'lon", kind: "p", title: "Yangi e'lon", danger: XAVF.xabar, fields: eFields(null), after: { sarlavha: "{title}", kimga: "{audience}", holat: "{status}" } }]}
      cols={[{ k: "title", t: "Sarlavha" }, { k: "tag", t: "Teg" }, { k: "audience", t: "Kimga" }, { k: "status", t: "Holat", v: (r) => <span className={`chip ${r.status === "active" ? "c-ok" : r.status === "draft" ? "c-warn" : ""}`}>{s(r.status)}</span> }, { k: "views", t: "Ko'rilgan", num: true }]}
      acts={(r) => [
        { side: "aplus", a: "saveAnnouncement", label: "Tahrirlash", title: `«${s(r.title)}»: tahrir`, form: { id: s(r.id) }, danger: XAVF.xabar, fields: eFields(r), before: { sarlavha: s(r.title), holat: s(r.status) }, after: { sarlavha: "{title}", holat: "{status}" } },
        { side: "aplus", a: "setAnnouncementStatus", label: r.status === "active" ? "Arxivga" : "Faollashtir", title: `«${s(r.title)}»: holat`, form: { id: s(r.id), status: r.status === "active" ? "archived" : "active" }, danger: XAVF.yoz, before: { holat: s(r.status) }, after: { holat: r.status === "active" ? "archived" : "active" } },
        { side: "aplus", a: "deleteAnnouncement", label: "O'chirish", kind: "d", title: `«${s(r.title)}»: o'chirish`, form: { id: s(r.id) }, danger: XAVF.ochir, after: { natija: "o'chiriladi" } },
      ]} />
  );
}
