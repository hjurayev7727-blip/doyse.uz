// v2 «Guruhlar va ustozlar»: DOYSE guruhlari (a'zolar, jamoalar, so'rovlar, taklif havolasi, masofaviy rejim),
// A+ guruhlari (a'zo qo'shish/ko'chirish/chiqarish, muddat, arxiv), ustozlar (ariza, blok, VIP, ulush, xabar).
import { OdamTabs } from "../_c/OdamTabs.tsx";
import Link from "next/link";
import { fmt, grName, kun, som } from "@/lib/fmt.ts";
import { XAVF } from "@/lib/sections.ts";
import type { ActSpec } from "../_c/Act.tsx";
import { ActCard, Head, KvCard, ListCard, read, rowsOf, Tabs, tab, type R } from "../_c/Kit.tsx";
import { davomat, qarzdorlar } from "@/lib/qarz.ts";

const T: [string, string][] = [["doyse", "DOYSE guruhlari"], ["aplus", "A+ guruhlari"], ["ustozlar", "Ustozlar"]];
const s = (v: unknown) => String(v ?? "");
const yoq = (v: unknown) => (v ? "ha" : "yo'q");

export default async function Guruhlar({ searchParams }: { searchParams: Promise<{ t?: string; g?: string; id?: string }> }) {
  const q = await searchParams, t = tab(q.t, T);
  return (
    <>
      <div><OdamTabs cur={t === "ustozlar" ? "ustozlar" : "guruhlar"} /></div>
      <Head t="Guruhlar va ustozlar" sub="Guruh tanlang — a'zolar, jamoalar va so'rovlar shu yerda. Har o'zgarish tasdiq oynasi va jurnal bilan."><Tabs base="/guruhlar" cur={t} items={T} /></Head>
      {t === "doyse" && <Doyse g={q.g} />}
      {t === "aplus" && <Aplus id={q.id} />}
      {t === "ustozlar" && <Ustozlar />}
    </>
  );
}

async function Doyse({ g }: { g?: string }) {
  const [cfg, rq] = await Promise.all([read("doyse", "cfg"), read("doyse", "grp.reqs")]);
  const groups = Object.entries((cfg.groups as Record<string, R> | undefined) ?? {}).filter(([k]) => k !== "MEHMON").map(([gr, c]) => ({ gr, ...c }) as R);
  const cur = g && groups.some((x) => x.gr === g) ? g : null;
  return (
    <>
      <ListCard title="Guruhlar" side="doyse" rows={cfg.err ? undefined : groups} a={cfg.err ? "cfg" : undefined} pick={() => []} empty="Hali guruh yo'q. Yuqoridagi «Yangi masofaviy guruh» tugmasini bosing yoki pastdagi ustoz so'rovini tasdiqlang."
        top={[{ side: "doyse", a: "grp.mnew", label: "Yangi masofaviy guruh", kind: "p", title: "Yangi masofaviy guruh", danger: XAVF.yoz,
          fields: [{ k: "gr", label: "Guruh kodi", hint: "lotin harf/raqam, masalan: M5" }, { k: "until", label: "Kurs tugash sanasi", hint: "YYYY-OO-KK, masalan 2026-12-31 — shu kundan keyin guruh ro'yxatdan chiqadi" }], after: { guruh: "{gr}", rejim: "masofaviy", tugash: "{until}" } }]}
        cols={[
          { k: "gr", t: "Guruh", v: (r) => <Link href={`/guruhlar?g=${s(r.gr)}`}><b>{grName(s(r.gr))}</b></Link> },
          { k: "teams", t: "Jamoalar", v: (r) => ((r.teams as string[] | undefined) ?? []).join(", ") || "—" },
          { k: "masof", t: "Masofaviy", v: (r) => yoq(r.masof) }, { k: "free", t: "Bepul", v: (r) => yoq(r.free) }, { k: "ponly", t: "Faqat Premium", v: (r) => yoq(r.ponly) },
          { k: "live", t: "Jonli dars", v: (r) => (r.live ? <span className="chip c-ok">hozir</span> : "—") },
        ]}
        acts={(r) => {
          const gr = s(r.gr);
          return [
            { side: "doyse", a: "plan.free", label: r.free ? "Bepulni o'chir" : "Bepul qil", title: `${grName(gr)}: bepul rejim`, form: { gr, free: r.free ? "0" : "1" }, danger: XAVF.yoz, before: { bepul: yoq(r.free) }, after: { bepul: yoq(!r.free) } },
            { side: "doyse", a: "plan.ponly", label: r.ponly ? "Hammaga och" : "Faqat Premium", title: `${grName(gr)}: faqat Premium`, form: { gr, on: r.ponly ? "0" : "1" }, danger: XAVF.yoz, before: { faqat_premium: yoq(r.ponly) }, after: { faqat_premium: yoq(!r.ponly) } },
          ];
        }} />
      {/* 15.11 (8-poll): ustozlar guruhni so'raydi — egasi tasdiqlaydi; tasdiqlangan guruh tugash sanasigacha yashaydi */}
      <ListCard title="Guruh so'rovlari (ustozlardan)" side="doyse" rows={rq.err ? undefined : rowsOf(rq, "list")} a={rq.err ? "grp.reqs" : undefined} pick={() => []} empty="Ustozlardan yangi so'rov yo'q. Ustoz guruh so'raganda shu yerda «Tasdiqlash» tugmasi bilan chiqadi."
        cols={[
          { k: "g", t: "Guruh", v: (r) => <b>{s(r.g)}</b> }, { k: "name", t: "Ustoz", v: (r) => s(r.name) || "—" },
          { k: "until", t: "Tugash sanasi", v: (r) => s(r.until) }, { k: "ts", t: "So'ralgan", v: (r) => kun(r.ts as number) },
        ]}
        acts={(r) => {
          const gr = s(r.g);
          return [
            { side: "doyse", a: "grp.approve", label: "Tasdiqlash", title: `${gr} guruhini ochish`, form: { gr }, danger: XAVF.yoz, after: { guruh: gr, tugash: s(r.until) } },
            { side: "doyse", a: "grp.reject", label: "Rad etish", title: `${gr} so'rovini rad etish`, form: { gr }, danger: XAVF.yoz, fields: [{ k: "sabab", label: "Sabab", type: "long", hint: "ixtiyoriy — so'rovchiga yuboriladi, 200 belgigacha", opt: true }], after: { sorov: "o'chiriladi", sabab: "{sabab}" } },
          ];
        }} />
      {cur ? <DoyseGroup gr={cur} /> : <p className="note">Guruh nomini bosing — a&apos;zolar, jamoalar, so&apos;rovlar va taklif havolasi ochiladi.</p>}
    </>
  );
}

async function DoyseGroup({ gr }: { gr: string }) {
  const [m, l] = await Promise.all([read("doyse", "mem.list", { gr }), read("doyse", "grp.link", { gr })]);
  const teams = ((m.teams as R[] | undefined) ?? []);
  const tn = teams.map((x) => s(x.t));
  const mem = [...teams.flatMap((x) => ((x.list as R[] | undefined) ?? []).map((y) => ({ ...y, team: x.t }))), ...rowsOf(m, "none").map((y) => ({ ...y, team: "" }))];
  const G = grName(gr);
  const teamOpts: [string, string][] = [["", "jamoasiz"], ...tn.map((x) => [x, x] as [string, string])];
  return (
    <>
      <h2>{G}</h2>
      <div className="cols">
        <KvCard title="Taklif havolasi va sozlama" side="doyse" err={l.err} data={l.err ? null : l}
          labels={[["url", "Havola", (v) => (v ? <a href={s(v)} target="_blank" rel="noreferrer">{s(v)}</a> : "—")], ["tmax", "Jamoa sig'imi", (v) => (Number(v) ? `${v} kishi` : "cheklanmagan")], ["masof", "Masofaviy", yoq]]}
          extra={<></>} />
        <ActCard title="Guruh amallari" side="doyse" text="Havola yangilansa, eskisi ishlamay qoladi." acts={[
          { side: "doyse", a: "grp.link", label: "Havolani yangilash", title: `${G}: yangi taklif havolasi`, form: { gr, renew: "1" }, danger: XAVF.yoz, after: { havola: "yangisi, eskisi o'chadi" } },
          { side: "doyse", a: "grp.tmax", label: "Jamoa sig'imi", title: `${G}: jamoa sig'imi`, form: { gr }, danger: XAVF.yoz, fields: [{ k: "n", label: "Necha kishi (0 — cheklanmagan)", type: "number", value: s(l.tmax ?? 0) }], before: { sigim: s(l.tmax ?? 0) }, after: { sigim: "{n}" } },
          { side: "doyse", a: "teams.set", label: "Jamoalar", title: `${G}: jamoalar`, form: { gr }, danger: XAVF.yoz, fields: [{ k: "teams", label: "Jamoa nomlari (vergul bilan)", value: tn.join(", ") }], before: { jamoalar: tn.join(", ") }, after: { jamoalar: "{teams}", eslatma: "o'chirilgan jamoa a'zolari jamoasiz qoladi" } },
          ...(l.masof ? [{ side: "doyse", a: "grp.masof", label: "Masofaviyni o'chir", kind: "d", title: `${G}: masofaviy rejimni o'chirish`, form: { gr, on: "0" }, danger: XAVF.yoz, before: { masofaviy: "ha" }, after: { masofaviy: "yo'q" } } as ActSpec] : []),
        ]} />
      </div>
      <ListCard title={`A'zolar · ${G}`} side="doyse" rows={m.err ? undefined : mem} a={m.err ? "mem.list" : undefined} p={{ gr }} empty="Guruhda hali a'zo yo'q. «A'zo qo'shish» tugmasini bosing yoki taklif havolasini talabalarga yuboring."
        top={[{ side: "doyse", a: "mem.add", label: "A'zo qo'shish", kind: "p", title: `${G} ga talaba qo'shish`, form: { gr }, danger: XAVF.xabar,
          fields: [{ k: "tg", label: "Talabaning Telegram ID si", type: "number", hint: "odam kartasida ko'rinadi" }, { k: "team", label: "Jamoa", type: "select", options: teamOpts }], after: { guruh: G, jamoa: "{team}", talaba: "botda xabar oladi" } }]}
        cols={[{ k: "name", t: "Ism" }, { k: "team", t: "Jamoa", v: (r) => s(r.team) || "—" }]}
        acts={(r) => [
          { side: "doyse", a: "mem.team", label: "Jamoasi", title: `${s(r.name)}: jamoani almashtirish`, form: { gr, pk: s(r.pk) }, danger: XAVF.yoz, fields: [{ k: "team", label: "Jamoa", type: "select", options: teamOpts, value: s(r.team), opt: true }], before: { jamoa: s(r.team) || "jamoasiz" }, after: { jamoa: "{team}" } },
          { side: "doyse", a: "mem.kick", label: "Chiqarish", kind: "d", title: `${s(r.name)}: guruhdan chiqarish`, form: { gr, pk: s(r.pk) }, danger: XAVF.xabar, before: { guruh: G }, after: { guruh: "yo'q", talaba: "botda xabar oladi" } },
        ]} />
      <div className="cols">
        <ListCard title="Havola orqali kirish so'rovlari" side="doyse" rows={rowsOf(m, "jreq")} empty="Kutilayotgan so'rov yo'q. Talaba taklif havolasidan kirsa, shu yerda qabul qilasiz." cols={[{ k: "name", t: "Ism" }, { k: "ts", t: "Qachon", v: (r) => kun(Number(r.ts)) }]}
          acts={(r) => [
            { side: "doyse", a: "mem.jreq", label: "Qabul", kind: "p", title: `${s(r.name)} ni qabul qilish`, form: { gr, id: s(r.id), ok: "1" }, danger: XAVF.xabar, after: { natija: "guruhga qo'shiladi" } },
            { side: "doyse", a: "mem.jreq", label: "Rad", kind: "d", title: `${s(r.name)}: rad etish`, form: { gr, id: s(r.id), ok: "0" }, danger: XAVF.xabar, after: { natija: "rad etiladi" } },
          ]} />
        <ListCard title="Guruhdan-guruhga o'tish so'rovlari" side="doyse" rows={rowsOf(m, "req")} empty="O'tish so'rovi yo'q. Talaba boshqa guruhga o'tmoqchi bo'lsa, shu yerda ruxsat berasiz." cols={[{ k: "name", t: "Ism", v: (r) => s(r.name ?? r.pk) }, { k: "from", t: "Qayerdan", v: (r) => grName(s(r.from)) }, { k: "to", t: "Qayerga", v: (r) => grName(s(r.to)) }]}
          acts={(r) => [
            { side: "doyse", a: "mem.move", label: "Ruxsat", kind: "p", title: "O'tishga ruxsat", form: { gr: s(r.from), pk: s(r.pk), ok: "1" }, danger: XAVF.xabar, after: { natija: `${grName(s(r.to))} ga o'tadi` } },
            { side: "doyse", a: "mem.move", label: "Rad", kind: "d", title: "O'tishni rad etish", form: { gr: s(r.from), pk: s(r.pk), ok: "0" }, danger: XAVF.xabar, after: { natija: "joyida qoladi" } },
          ]} />
      </div>
      <ListCard title="Talabalar ro'yxati (ism belgilari)" side="doyse" a="stud.list" p={{ gr }} limit={60} empty="Ro'yxat bo'sh — talabalar birinchi seminarga kirgach paydo bo'ladi."
        cols={[{ k: "name", t: "Ism" }, { k: "sem", t: "Seminar", num: true }, { k: "pts", t: "Ball", num: true }, { k: "flags", t: "Belgi", v: (r) => ((r.flags as string[] | undefined) ?? []).join(", ") || "—" }]} />
      <ListCard title="Obunalar" side="doyse" a="sub.list" p={{ gr }} limit={60} empty="Bu guruhda Premium obuna yo'q. Qo'lda berish — odam kartasidagi «Premium berish»."
        cols={[{ k: "name", t: "Ism" }, { k: "until", t: "Gacha", v: (r) => kun(Number(r.until)) }, { k: "src", t: "Manba" }, { k: "on", t: "Faol", v: (r) => yoq(r.on) }]} />
    </>
  );
}

async function Aplus({ id }: { id?: string }) {
  const gl = await read("aplus", "r.groups");
  const list = rowsOf(gl), cur = id ? list.find((x) => s(x.id) === id) : undefined;
  const opts = list.map((x) => [s(x.id), s(x.name)] as [string, string]);
  return (
    <>
      <ListCard title="A+ guruhlari" side="aplus" rows={gl.err ? undefined : list} a={gl.err ? "r.groups" : undefined} empty="A+ da hali guruh yo'q. Yangi guruh — pastdagi «to'liq forma» havolasi."
        note={<>Yangi guruh (narx variantlari bilan) — <Link href="/amal/aplus/createGroup">to&apos;liq forma</Link>.</>}
        cols={[{ k: "name", t: "Guruh", v: (r) => <Link href={`/guruhlar?t=aplus&id=${s(r.id)}`}><b>{s(r.name)}</b></Link> }, { k: "teacher_name", t: "Ustoz" }, { k: "members", t: "A'zo", num: true },
          { k: "plan_title", t: "Kurs" }, { k: "accepts_requests", t: "So'rov qabul", v: (r) => yoq(r.accepts_requests) }]}
        acts={(r) => [
          { side: "aplus", a: "duplicateGroup", label: "Nusxa", title: `${s(r.name)}: nusxa olish`, form: { id: s(r.id) }, danger: XAVF.yoz, after: { natija: "yangi guruh (a'zosiz)" } },
          { side: "aplus", a: "archiveGroup", label: "Arxivga", kind: "d", title: `${s(r.name)}: arxivlash`, form: { id: s(r.id), on: "1" }, danger: XAVF.ochir, before: { holat: "faol" }, after: { holat: "arxivda" } },
        ]} />
      {cur ? <AplusGroup g={cur} opts={opts} /> : <p className="note">Guruh nomini bosing — a&apos;zolar, muddatlar va amallar ochiladi.</p>}
      <ListCard title="Arxivdagi guruhlar" side="aplus" a="r.groups" p={{ archived: "1" }} empty="Arxiv bo'sh. Guruhni arxivlash — yuqoridagi ro'yxatda «Arxivga» tugmasi."
        cols={[{ k: "name", t: "Guruh" }, { k: "teacher_name", t: "Ustoz" }, { k: "archived_at", t: "Arxivlangan", v: (r) => kun(s(r.archived_at)) }]}
        acts={(r) => [
          { side: "aplus", a: "archiveGroup", label: "Qaytarish", title: `${s(r.name)}: arxivdan chiqarish`, form: { id: s(r.id), on: "0" }, danger: XAVF.ochir, after: { holat: "faol" } },
          { side: "aplus", a: "deleteGroup", label: "O'chirish", kind: "d", title: `${s(r.name)}: butunlay o'chirish`, form: { id: s(r.id) }, danger: XAVF.ochir, after: { natija: "guruh va a'zoliklar o'chadi (qaytarib bo'lmaydi)" } },
        ]} />
      <ListCard title="Guruhga yozilish so'rovlari" side="aplus" a="r.requests" p={{ status: "pending" }} empty="Yangi yozilish so'rovi yo'q. Talaba Mini App'da guruhga yozilsa, shu yerda chiqadi."
        note={<>To&apos;lovli so&apos;rov chek tasdig&apos;i bilan hal bo&apos;ladi — <Link href="/tolovlar">To&apos;lovlar</Link>.</>}
        cols={[{ k: "full_name", t: "Ism" }, { k: "groups", t: "Guruh", v: (r) => s((r.groups as R | null)?.name) }, { k: "option_code", t: "Variant" }, { k: "created_at", t: "Qachon", v: (r) => kun(s(r.created_at)) }]} />
    </>
  );
}

async function AplusGroup({ g, opts }: { g: R; opts: [string, string][] }) {
  const r = await read("aplus", "r.group", { id: s(g.id) });
  const name = s(g.name), group = s(g.id), other = opts.filter(([k]) => k !== group);
  return (
    <>
      <h2>{name}</h2>
      <ListCard title={`A'zolar · ${name}`} side="aplus" rows={r.err ? undefined : rowsOf(r, "members")} a={r.err ? "r.group" : undefined} p={{ id: group }} empty="Guruhda hali a'zo yo'q. «A'zo qo'shish» tugmasini bosing."
        note={r.err ? undefined : `7 kunda faol: ${fmt(Number(r.active7) || 0)} · vazifa bajarilishi: ${fmt(Number(r.done7) || 0)} · muddati tugayotgan: ${fmt(Number(r.expiring) || 0)}`}
        top={[
          { side: "aplus", a: "addMember", label: "A'zo qo'shish", kind: "p", title: `${name} ga a'zo qo'shish`, form: { group }, danger: XAVF.xabar,
            fields: [{ k: "q", label: "@username yoki telefon" }, { k: "months", label: "To'lovsiz necha oy", type: "number", value: "1" }], after: { guruh: name, kim: "{q}", muddat: "{months} oy" } },
          { side: "aplus", a: "messageGroup", label: "Guruhga xabar", title: `${name}: barcha a'zolarga bot xabari`, form: { group }, danger: XAVF.xabar,
            fields: [{ k: "text", label: "Xabar matni", type: "long" }], after: { kimga: `${name} a'zolari`, matn: "{text}" } },
        ]}
        cols={[{ k: "name", t: "Ism" }, { k: "paid_until", t: "To'langan", v: (x) => kun(s(x.paid_until)) }, { k: "last_day", t: "Oxirgi faollik", v: (x) => kun(s(x.last_day)) }, { k: "done", t: "Vazifa", num: true }, { k: "avg", t: "O'rtacha", num: true, v: (x) => (x.avg == null ? "—" : `${Math.round(Number(x.avg))}%`) }]}
        acts={(x) => [
          { side: "aplus", a: "extendMember", label: "Uzaytir", title: `${s(x.name)}: muddatni uzaytirish`, form: { group, user: s(x.user_id) }, danger: XAVF.pul,
            fields: [{ k: "act", label: "Qancha", type: "select", options: [["3", "+3 kun"], ["7", "+7 kun"], ["14", "+14 kun"], ["free", "bepul oy"]] }], before: { muddat: kun(s(x.paid_until)) }, after: { muddat: "{act}" } },
          ...(other.length ? [{ side: "aplus", a: "moveMember", label: "Ko'chir", title: `${s(x.name)}: boshqa guruhga`, form: { group, user: s(x.user_id) }, danger: XAVF.xabar,
            fields: [{ k: "to", label: "Yangi guruh", type: "select", options: other }], before: { guruh: name }, after: { guruh: "{to}" } } as ActSpec] : []),
          { side: "aplus", a: "removeMember", label: "Chiqarish", kind: "d", title: `${s(x.name)}: guruhdan chiqarish`, form: { group, user: s(x.user_id) }, danger: XAVF.xabar, before: { guruh: name }, after: { guruh: "yo'q", talaba: "botda xabar oladi" } },
        ]} />
      {/* 25.11 (5-qadam, docs APLUS-TOLOV-USTOZ): A+ «Ustoz rejimi»siz — to'lov qarzdorlari va davomat shu yerda, r.group dan */}
      {!r.err && <div className="cols">
        <ListCard title="To'lov qarzdorlari" side="aplus" rows={qarzdorlar(rowsOf(r, "members"))} empty="Muddati o'tgan yoki 3 kun ichida tugaydigan a'zo yo'q."
          note="Talaba Mini App'da (Milliy sertifikat → Dars) Payme yoki chek bilan uzaytiradi; chek «Pul» bo'limida tasdiqlanadi."
          cols={[{ k: "name", t: "Ism" }, { k: "qoldi", t: "Holat", v: (x) => { const n = Number(x.qoldi); return <span className={`chip ${n < 0 ? "c-bad" : "c-warn"}`}>{n < 0 ? `${-n} kun o'tgan` : n === 0 ? "bugun tugaydi" : `${n} kun qoldi`}</span>; } }, { k: "paid_until", t: "Gacha", v: (x) => kun(s(x.paid_until)) }]}
          acts={(x) => [{ side: "aplus", a: "extendMember", label: "Uzaytir", title: `${s(x.name)}: muddatni uzaytirish`, form: { group, user: s(x.user_id) }, danger: XAVF.pul,
            fields: [{ k: "act", label: "Qancha", type: "select", options: [["3", "+3 kun"], ["7", "+7 kun"], ["14", "+14 kun"], ["free", "bepul oy"]] }], before: { muddat: kun(s(x.paid_until)) }, after: { muddat: "{act}" } }]} />
        <ListCard title="Davomat · 3+ kun faolsiz" side="aplus" rows={davomat(rowsOf(r, "members"))} empty="Hamma a'zo so'nggi 3 kunda mashq qilgan."
          cols={[{ k: "name", t: "Ism" }, { k: "yoq", t: "Faolsiz", v: (x) => (x.yoq == null ? "hech qachon" : `${x.yoq} kun`) }, { k: "done", t: "Vazifa", num: true }]} />
      </div>}
    </>
  );
}

async function Ustozlar() {
  return (
    <>
      <ListCard title="Ustoz bo'lish arizalari" side="doyse" a="tch.reqs" empty="Yangi ariza yo'q. Ustoz bo'lmoqchi odam botdan ariza yuborsa, shu yerda tasdiqlaysiz."
        cols={[{ k: "name", t: "Ism" }, { k: "ish", t: "Ish joyi" }, { k: "src", t: "Qayerdan", v: (r) => (r.src === "sayt" ? "sayt" : r.src ? s(r.src) : "bot") }, { k: "ts", t: "Qachon", v: (r) => kun(Number(r.ts)) }]}
        acts={(r) => [
          { side: "doyse", a: "tch.approve", label: "Tasdiqlash", kind: "p", title: `${s(r.name)}: ustoz huquqi`, form: { tg: s(r.tg) }, danger: XAVF.xabar,
            fields: r.src === "sayt" ? [] : [{ k: "groups", label: "Guruhlari (vergul bilan)", value: ((r.groups as string[] | undefined) ?? []).join(", ") }], after: { natija: "ustoz bo'ladi, botda xabar oladi" } },
          { side: "doyse", a: "tch.reject", label: "Rad etish", kind: "d", title: `${s(r.name)}: arizani rad etish`, form: { tg: s(r.tg) }, danger: XAVF.xabar, fields: [{ k: "sabab", label: "Sabab", type: "long", hint: "ixtiyoriy — so'rovchiga yuboriladi, 200 belgigacha", opt: true }], after: { natija: "rad etiladi", sabab: "{sabab}" } },
        ]} />
      <ListCard title="Seminar ustozlari" side="doyse" a="tch.list" empty="Seminar ustozi hali yo'q. Yuqoridagi arizani tasdiqlang."
        cols={[{ k: "name", t: "Ism" }, { k: "groups", t: "Guruhlar", v: (r) => ((r.groups as string[] | undefined) ?? []).map(grName).join(", ") }, { k: "on", t: "Faol", v: (r) => yoq(r.on) }, { k: "tg", t: "Botga ulangan", v: (r) => yoq(r.tg) }]}
        acts={(r) => [
          { side: "doyse", a: "tch.msg", label: "Xabar", title: `${s(r.name)} ga bot xabari`, form: { id: s(r.id) }, danger: XAVF.xabar, fields: [{ k: "text", label: "Matn", type: "long" }], after: { kimga: s(r.name), matn: "{text}" } },
          { side: "doyse", a: "tch.set", label: "Guruhlari", title: `${s(r.name)}: guruhlarni o'zgartirish`, form: { id: s(r.id), name: s(r.name), on: r.on ? "1" : "0" }, danger: XAVF.yoz,
            fields: [{ k: "groups", label: "Guruhlar (vergul bilan)", value: ((r.groups as string[] | undefined) ?? []).join(", ") }], before: { guruhlar: ((r.groups as string[] | undefined) ?? []).join(", ") }, after: { guruhlar: "{groups}" } },
          { side: "doyse", a: "tch.set", label: r.on ? "O'chirish" : "Yoqish", kind: r.on ? "d" : "", title: `${s(r.name)}: ${r.on ? "kirishni o'chirish" : "kirishni yoqish"}`, form: { id: s(r.id), name: s(r.name), groups: ((r.groups as string[] | undefined) ?? []).join(","), on: r.on ? "0" : "1" }, danger: XAVF.yoz, before: { faol: yoq(r.on) }, after: { faol: yoq(!r.on), eslatma: r.on ? "sessiyalari yopiladi" : "" } },
          { side: "doyse", a: "tch.del", label: "O'chirish", kind: "d", title: `${s(r.name)}: ustozni ro'yxatdan o'chirish`, form: { id: s(r.id) }, danger: XAVF.ochir, after: { natija: "ustoz va sessiyalari o'chiriladi" } },
          ...(r.tg ? [{ side: "doyse", a: "tg.unteach", label: "Huquqini olish", kind: "d", title: `${s(r.name)}: o'qituvchi huquqini olish`, form: { tg: s(r.tg) }, danger: XAVF.xabar, after: { natija: "oddiy talaba bo'ladi" } } as ActSpec] : []),
        ]} />
      <ListCard title="Sayt ustozlari (sinflar)" side="doyse" a="ust.list" empty="Sayt ustozi hali yo'q. Ustoz doyse.uz/panel da sinf ochganda shu yerda chiqadi."
        cols={[{ k: "ism", t: "Ism", v: (r) => <Link href={`/odam/${s(r.tg)}`}>{s(r.ism)}</Link> }, { k: "ish", t: "Ish joyi" }, { k: "holat", t: "Holat", v: (r) => <span className={`chip ${r.holat === "ok" ? "c-ok" : r.holat === "blok" ? "c-bad" : "c-warn"}`}>{r.holat === "ok" ? "faol" : r.holat === "blok" ? "bloklangan" : "kutmoqda"}</span> },
          { k: "cls", t: "Sinf", num: true }, { k: "vip_until", t: "VIP", v: (r) => (Number(r.vip_until) > Date.now() ? `${kun(Number(r.vip_until))}gacha` : "—") }]}
        acts={(r) => [
          { side: "doyse", a: "ust.vip", label: "VIP", title: `${s(r.ism)}: VIP muddati`, form: { tg: s(r.tg) }, danger: XAVF.pul, fields: [{ k: "days", label: "Necha kun (0 — bekor)", type: "number", value: "30" }], after: { vip: "+{days} kun" } },
          { side: "doyse", a: "ust.block", label: r.holat === "blok" ? "Blokdan chiqar" : "Bloklash", kind: r.holat === "blok" ? "" : "d", title: `${s(r.ism)}: ${r.holat === "blok" ? "blokdan chiqarish" : "bloklash"}`, form: { tg: s(r.tg), blok: r.holat === "blok" ? "0" : "1" }, danger: XAVF.yoz, before: { holat: s(r.holat) }, after: { holat: r.holat === "blok" ? "ok" : "blok" } },
        ]} />
      <div className="cols">
        <ListCard title="To'lanadigan ulush (DOYSE)" side="doyse" a="ust.pul" empty="To'lanmagan ulush yo'q."
          cols={[{ k: "ism", t: "Ustoz" }, { k: "bal", t: "Summa", num: true, v: (r) => fmt(Number(r.bal)) }, { k: "n", t: "To'lov", num: true }]}
          acts={(r) => [{ side: "doyse", a: "ust.pul.pay", label: "To'landi", kind: "p", title: `${s(r.ism)}: ulush o'tkazildi`, form: { tg: s(r.tg) }, danger: XAVF.pul, before: { balans: som(Number(r.bal)) }, after: { balans: "0 so'm" } }]} />
        <ListCard title="Ustozlar ulushi (A+, shu oy)" side="aplus" a="r.shares" empty="Bu oy guruh to'lovi yo'q."
          pick={(x) => { const m = new Map<string, number>(); for (const y of rowsOf(x)) { const n = s(((y.group_requests as R | null)?.groups as R | null)?.name ?? "—"); m.set(n, (m.get(n) ?? 0) + (Number(y.amount_uzs) || 0)); } return [...m].map(([name, sum]) => ({ name, sum })); }}
          cols={[{ k: "name", t: "Guruh" }, { k: "sum", t: "To'lovlar", num: true, v: (r) => fmt(Number(r.sum)) }]} />
      </div>
      <ListCard title="A+ xodimlari" side="aplus" a="r.staff" empty="A+ xodimi yo'q. Rol berish — Eski panel → Foydalanuvchilar va to'lovlar → «Rolni o'zgartirish»."
        cols={[{ k: "full_name", t: "Ism" }, { k: "role", t: "Rol" }, { k: "perms", t: "Huquqlar", v: (r) => ((r.perms as string[] | undefined) ?? []).join(", ") || "—" }, { k: "teacher_share", t: "Ulush %", num: true }]}
        acts={(r) => [{ side: "aplus", a: "setRole", label: "Rol", title: `${s(r.full_name)}: rolni o'zgartirish`, form: { user: s(r.id) }, danger: XAVF.xabar,
          fields: [{ k: "role", label: "Rol", type: "select", value: s(r.role), options: [["student", "talaba"], ["teacher", "ustoz"], ["author", "muallif"], ["reviewer", "tekshiruvchi"], ["admin", "admin"]] }], before: { rol: s(r.role) }, after: { rol: "{role}" } }]} />
    </>
  );
}
