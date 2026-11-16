// v2 «Sozlamalar va matnlar»: tariflar (DOYSE va A+), to'lov usullari, promo-kodlar, imtihon sanasi, bot/webhook holati, matnlar.
// Har saqlashdan oldin «hozir / keyin», keyin jurnal.
import Link from "next/link";
import { kun, som } from "@/lib/fmt.ts";
import { EXAM_DATE, XAVF } from "@/lib/sections.ts";
import type { Fld } from "../_c/Act.tsx";
import { EditCard } from "../_c/EditCard.tsx";
import { ActCard, Card, Head, KvCard, ListCard, read, rowsOf, Tabs, tab, type R } from "../_c/Kit.tsx";

const T: [string, string][] = [["tariflar", "Tariflar va to'lov"], ["promo", "Promo-kodlar"], ["bot", "Bot va webhook"], ["matnlar", "Matnlar"]];
const s = (v: unknown) => String(v ?? "");
const PLAN: [string, string, string?][] = [
  ["price", "Oylik narx (so'm)"], ["was", "Premium odatiy narxi (chizilgan), so'm", "0 — ko'rsatilmaydi"], ["vip_was", "VIP odatiy narxi (chizilgan), so'm", "0 — ko'rsatilmaydi"], ["days", "Oylik muddat (kun)"], ["yr_price", "Yillik narx (so'm)"], ["yr_days", "Yillik muddat (kun)"], ["yr_on", "Yillik tarif yoqilgan", "1 / 0"],
  ["trial", "Sinov muddati (kun)"], ["stars", "Telegram Stars narxi"], ["sale_pct", "Chegirma (%)"], ["sale_until", "Chegirma tugashi", "ms, 0 — yo'q"],
  ["payme", "Payme", "1 / 0"], ["click", "Click", "1 / 0"], ["manual_on", "Karta orqali (chek)", "1 / 0"], ["stars_on", "Stars", "1 / 0"], ["manual", "Karta to'lovi matni"],
];

export default async function Sozlamalar({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const t = tab((await searchParams).t, T);
  return (
    <>
      <Head t="Sozlamalar va matnlar" sub="Tariflar, to'lov usullari, promo-kodlar, bot holati va matnlar. Har saqlashdan oldin «hozir / keyin» ko'rsatiladi."><Tabs base="/matnlar" cur={t} items={T} /></Head>
      {t === "tariflar" && <Tariflar />}
      {t === "promo" && <Promo />}
      {t === "bot" && <Bot />}
      {t === "matnlar" && <Matnlar />}
    </>
  );
}

const planFields = (r: R | null): Fld[] => [
  ...(r ? [] : [{ k: "code", label: "Kod (lotin, masalan oy6)" }]),
  { k: "title", label: "Nomi", value: s(r?.title) }, { k: "price_uzs", label: "Narx (so'm)", type: "number", value: s(r?.price_uzs) },
  { k: "list_price_uzs", label: "Chegirmasiz narx (ixtiyoriy)", type: "number", value: s(r?.list_price_uzs ?? ""), opt: true },
  { k: "months", label: "Necha oy", type: "number", value: s(r?.months ?? 1) }, { k: "is_active", label: "Yoqilgan", type: "check", value: r ? (r.is_active ? "on" : "") : "on" },
  { k: "ends_on", label: "Tugash sanasi (ixtiyoriy)", type: "date", value: r?.ends_on ? s(r.ends_on).slice(0, 10) : "", opt: true },
];

async function Tariflar() {
  const [plan, st] = await Promise.all([read("doyse", "plan.get"), read("aplus", "r.settings")]);
  const p = (plan.plan as R | undefined) ?? {}, set = Object.fromEntries(rowsOf(st).map((x) => [s(x.key), x.value])) as Record<string, R | string | undefined>;
  const man = (set.manual_payment as R | undefined) ?? {}, pm = (set.payme as R | undefined) ?? {}, bill = (set.billing as R | undefined) ?? {};
  return (
    <>
      <h2><span className="tag">DOYSE</span> Premium tarifi</h2>
      {plan.err ? <p className="warn">{plan.err}</p> : (
        <EditCard side="doyse" a="plan.set" title="Premium tarifi va to'lov usullari" wrap="plan" danger={XAVF.pul}
          fields={PLAN.map(([k, label, hint]) => ({ k, label, hint, value: s(p[k]), long: k === "manual" }))} />
      )}
      <ListCard title="A+ tariflari" side="aplus" a="r.plans" empty="Tarif yo'q."
        top={[{ side: "aplus", a: "savePlan", label: "Yangi tarif", kind: "p", title: "Yangi A+ tarifi", form: { new: "1" }, danger: XAVF.pul, fields: planFields(null), after: { kod: "{code}", narx: "{price_uzs}", muddat: "{months} oy" } }]}
        cols={[{ k: "title", t: "Nomi" }, { k: "price_uzs", t: "Narx", num: true, v: (r) => som(Number(r.price_uzs) || 0) }, { k: "months", t: "Oy", num: true }, { k: "is_active", t: "Holat", v: (r) => (r.is_active ? <span className="chip c-ok">yoqilgan</span> : <span className="chip">o&apos;chiq</span>) }]}
        acts={(r) => {
          const code = s(r.code), n = s(r.title);
          return [
            { side: "aplus", a: "savePlan", label: "Tahrirlash", title: `«${n}» tarifi`, form: { code }, danger: XAVF.pul, fields: planFields(r), before: { narx: som(Number(r.price_uzs) || 0), muddat: `${s(r.months)} oy` }, after: { narx: "{price_uzs}", muddat: "{months} oy" } },
            { side: "aplus", a: "togglePlan", label: r.is_active ? "O'chirish" : "Yoqish", title: `«${n}»: ${r.is_active ? "o'chirish" : "yoqish"}`, form: { code, on: r.is_active ? "0" : "1" }, danger: XAVF.ochir, after: { holat: r.is_active ? "o'chiq" : "yoqilgan" } },
            { side: "aplus", a: "movePlan", label: "Yuqoriga", title: `«${n}»: yuqoriga surilsinmi`, form: { code, dir: "up" }, danger: XAVF.yoz, after: { tartib: "bir pog'ona yuqori" } },
            { side: "aplus", a: "movePlan", label: "Pastga", title: `«${n}»: pastga surilsinmi`, form: { code, dir: "down" }, danger: XAVF.yoz, after: { tartib: "bir pog'ona past" } },
            { side: "aplus", a: "deletePlan", label: "O'chirib tashlash", kind: "d", title: `«${n}»: tarifni o'chirish`, form: { code }, danger: XAVF.ochir, after: { natija: "tarif o'chiriladi" } },
          ];
        }} />
      <PaymeReady />
      <div className="cols">
        <KvCard title="A+ to'lov usullari" side="aplus" err={st.err} data={st.err ? null : { card: man.card, holder: man.holder, payme: pm.enabled, test: bill.test, exam: set.exam_date }}
          labels={[["card", "Karta"], ["holder", "Egasi"], ["payme", "Payme tugmasi", (v) => (v ? "yoqilgan" : "o'chiq")], ["test", "Dars to'lov nazorati", (v) => (v ? "sinov (chiqarmaydi)" : "real")], ["exam", "Imtihon sanasi", (v) => (v ? kun(s(v)) : "—")]]} />
        <ActCard title="O'zgartirish" side="aplus" acts={[
          { side: "aplus", a: "savePaymentSettings", label: "Karta rekvizitlari", title: "Karta rekvizitlari", danger: XAVF.pul,
            fields: [{ k: "card", label: "Karta raqami", value: s(man.card) }, { k: "holder", label: "Karta egasi", value: s(man.holder) }, { k: "note", label: "Izoh", value: s(man.note), opt: true }],
            before: { karta: s(man.card), egasi: s(man.holder) }, after: { karta: "{card}", egasi: "{holder}" } },
          { side: "aplus", a: "savePaymeSetting", label: pm.enabled ? "Payme'ni o'chirish" : "Payme'ni yoqish", title: "Payme tugmasi", form: { enabled: pm.enabled ? "" : "on" }, danger: XAVF.pul, before: { payme: pm.enabled ? "yoqilgan" : "o'chiq" }, after: { payme: pm.enabled ? "o'chiq" : "yoqilgan" } },
          { side: "aplus", a: "setBillingMode", label: bill.test ? "Real rejimga" : "Sinov rejimiga", kind: bill.test ? "d" : "", title: "Dars to'lov nazorati", form: { test: bill.test ? "0" : "1" }, danger: XAVF.pul, before: { rejim: bill.test ? "sinov" : "real" }, after: { rejim: bill.test ? "real — to'lamaganlar guruhdan chiqariladi" : "sinov" } },
          { side: "aplus", a: "setExamDate", label: "Imtihon sanasi", title: "Imtihon sanasi", danger: XAVF.yoz, fields: [{ k: "date", label: "Sana", type: "date", value: s(set.exam_date ?? "").slice(0, 10) }], before: { sana: s(set.exam_date ?? "—") }, after: { sana: "{date}" } },
        ]} />
      </div>
      <ActCard title="Imtihon sanasi (DOYSE sayti)" side="doyse" text="Milliy sertifikat imtihoni kuni; saytdagi kunlar soni shundan. Bo'sh saqlansa — sana o'chiriladi va sayt o'z standart sanasini ko'rsatadi." acts={[
        { side: "doyse", a: "exam.set", label: "Sanani o'zgartirish", title: "DOYSE saytidagi imtihon sanasini o'zgartirish", danger: XAVF.yoz,
          fields: [{ k: "date", label: EXAM_DATE.label, type: "date", hint: "bo'sh — o'chiradi", opt: true }], after: { sana: "{date}" } },
      ]} />
    </>
  );
}

async function Promo() {
  return (
    <ListCard title="Promo-kodlar" side="aplus" a="r.promo" empty="Promo-kod yo'q."
      top={[{ side: "aplus", a: "createPromo", label: "Yangi promo-kod", kind: "p", title: "Yangi promo-kod", danger: XAVF.pul,
        fields: [{ k: "code", label: "Kod (katta lotin harf, raqam)" }, { k: "kind", label: "Turi", type: "select", options: [["days", "bepul kunlar"], ["discount", "chegirma %"]] },
          { k: "value", label: "Qiymat (kun yoki %)", type: "number", value: "7" }, { k: "max", label: "Necha marta ishlatiladi (bo'sh — cheksiz)", type: "number", opt: true }, { k: "exp", label: "Tugash sanasi", type: "date", opt: true }],
        after: { kod: "{code}", turi: "{kind}", qiymat: "{value}" } }]}
      cols={[{ k: "code", t: "Kod" }, { k: "kind", t: "Turi", v: (r) => (r.kind === "discount" ? `${s(r.pct)}% chegirma` : `${s(r.days)} kun bepul`) }, { k: "used", t: "Ishlatilgan", num: true, v: (r) => `${s(r.used ?? 0)}${r.max_uses ? `/${s(r.max_uses)}` : ""}` },
        { k: "expires_at", t: "Gacha", v: (r) => (r.expires_at ? kun(s(r.expires_at)) : "—") }, { k: "active", t: "Holat", v: (r) => (r.active ? <span className="chip c-ok">faol</span> : <span className="chip">o&apos;chiq</span>) }]}
      acts={(r) => [
        { side: "aplus", a: "updatePromo", label: "Tahrirlash", title: `${s(r.code)}: tahrir`, form: { code: s(r.code) }, danger: XAVF.pul,
          fields: [{ k: "kind", label: "Turi", type: "select", value: s(r.kind || "days"), options: [["days", "bepul kunlar"], ["discount", "chegirma %"]] }, { k: "value", label: "Qiymat", type: "number", value: s(r.kind === "discount" ? r.pct : r.days) },
            { k: "max", label: "Necha marta (bo'sh — cheksiz)", type: "number", value: s(r.max_uses ?? ""), opt: true }, { k: "exp", label: "Tugash sanasi", type: "date", value: r.expires_at ? s(r.expires_at).slice(0, 10) : "", opt: true }, { k: "active", label: "Faol", type: "check", value: r.active ? "on" : "" }],
          before: { turi: s(r.kind), qiymat: s(r.kind === "discount" ? r.pct : r.days) }, after: { turi: "{kind}", qiymat: "{value}" } },
        { side: "aplus", a: "togglePromo", label: r.active ? "O'chirish" : "Yoqish", title: `${s(r.code)}: ${r.active ? "o'chirish" : "yoqish"}`, form: { code: s(r.code), on: r.active ? "0" : "1" }, danger: XAVF.ochir, after: { holat: r.active ? "o'chiq" : "faol" } },
        { side: "aplus", a: "deletePromo", label: "O'chirib tashlash", kind: "d", title: `${s(r.code)}: butunlay o'chirish`, form: { code: s(r.code) }, danger: XAVF.ochir, after: { natija: "kod o'chiriladi" } },
      ]} />
  );
}

async function Bot() {
  const st = await read("doyse", "tg.status");
  const wh = (st.wh as R | undefined) ?? {}, u = (st.users as R | undefined) ?? {};
  return (
    <>
      <div className="cols">
        <KvCard title="DOYSE bot holati" side="doyse" err={st.err} data={st.err ? null : { token: st.token, wh: wh.url, pend: wh.pending, werr: wh.err, queue: st.queue, req: st.req, users: `${s(u.s)} talaba · ${s(u.t)} ustoz · ${s(u.b)} bloklagan` }}
          labels={[["token", "Bot tokeni", (v) => (v ? "bor" : "YO'Q")], ["wh", "Webhook"], ["pend", "Kutayotgan yangilanish"], ["werr", "Webhook xatosi"], ["queue", "Xabar navbati"], ["req", "Seminarga faqat bot orqali", (v) => (v ? "ha" : "yo'q")], ["users", "Foydalanuvchilar"]]} />
        <ActCard title="Bot amallari" side="doyse" text="Webhook va menyu sozlamasi Telegram'ga qayta yuboriladi; foydalanuvchilarga xabar ketmaydi." acts={[
          { side: "doyse", a: "tg.setup", label: "Webhook va menyuni qayta sozlash", title: "Telegram webhook va menyu", danger: XAVF.yoz, after: { webhook: "/api/tg", menyu: "Mini App tugmasi va tavsif (uz/ru/en)" } },
          { side: "doyse", a: "tg.req", label: st.req ? "Bot majburiyligini o'chirish" : "Seminarga faqat bot orqali", title: "Seminarga kirish sharti", form: { on: st.req ? "0" : "1" }, danger: XAVF.yoz, before: { shart: st.req ? "faqat bot" : "erkin" }, after: { shart: st.req ? "erkin" : "faqat bot" } },
          { side: "doyse", a: "tg.test", label: "Ustozlarga sinov xabari", title: "Bot ulanishini tekshirish", danger: XAVF.xabar, after: { kimga: "barcha ustozlar", matn: "«ulanish ishlayapti»" } },
        ]} />
      </div>
      <ListCard title="Guruh chatlari" side="doyse" rows={rowsOf(st, "chats")} empty="Botga ulangan guruh chati yo'q." cols={[{ k: "gr", t: "Guruh" }, { k: "title", t: "Chat nomi" }]} />
    </>
  );
}

async function Matnlar() {
  const [fans, bot] = await Promise.all([read("doyse", "fan.st"), read("aplus", "r.bottexts")]);
  const fl = rowsOf(fans), t = ((bot.texts as Record<string, string> | undefined) ?? {});
  return (
    <>
      <h2><span className="tag">DOYSE</span> Fan nomlari</h2>
      {fans.err ? <p className="warn">{fans.err}</p> : (
        <div className="grid2">
          {fl.map((f) => (
            <EditCard key={s(f.id)} side="doyse" a="adm.fan.name" title={`${s(f.id)} · ${f.st === "open" ? "ochiq" : f.st === "test" ? "sinovda" : "tez kunda"}`} extra={{ id: s(f.id) }}
              fields={[{ k: "n", label: "Nomi", value: s(f.n), hint: "bo'sh qoldirilsa — asl nom" }]} />
          ))}
        </div>
      )}
      <p className="sub">Fanni ochish/yopish — <Link href="/kontent">Kontent → Fanlar</Link>.</p>
      <Card title="DOYSE bot matnlari" side="doyse"><Link className="btn p" href="/matnlar/bot">Bot matnlarini tahrirlash (uz · ru · en)</Link></Card>
      <h2 id="aplus-bot"><span className="tag ap">A+</span> Bot matnlari</h2>
      {bot.err ? <p className="warn">{bot.err}</p> : (
        <EditCard side="aplus" a="saveBotTexts" title="Bot xabarlari (bo'sh — standart matn)" danger={XAVF.yoz}
          fields={[["welcome", "Salomlashish"], ["morning", "Ertalabki eslatma"], ["evening", "Kechki eslatma"]].map(([k, label]) => ({ k: k!, label: label!, value: t[k!] ?? "", long: true }))} />
      )}
    </>
  );
}

async function PaymeReady() {
  const r = await read("doyse", "pay.selftest");
  const c = (r.cfg as R | undefined) ?? {};
  return <KvCard title="Payme tayyorligi (DOYSE)" side="doyse" err={r.err} data={r.err ? null : { ready: r.ready, merchant: c.merchant, key: c.key, live: c.live, visible: c.visible, endpoint: c.endpoint }}
    labels={[["ready", "Tayyor", (v) => (v ? <span className="chip c-ok">ha</span> : <span className="chip c-bad">yo&apos;q</span>)], ["merchant", "Merchant ID", (v) => (v ? "bor" : "yo'q")], ["key", "Kalit", (v) => (v ? "bor" : "yo'q")],
      ["live", "Jonli rejim", (v) => (v ? "ha" : "sinov")], ["visible", "Tugma ko'rinadi", (v) => (v ? "ha" : "yo'q")], ["endpoint", "Manzil"]]} />;
}
