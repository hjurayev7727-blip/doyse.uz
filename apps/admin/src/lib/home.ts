// v2 bosh sahifa va to'lovlar ma'lumoti: ikki tomondan o'qib, ekran uchun yagona shaklga keltiradi.
// Har tomon alohida: biri xato bersa (yoki A+ sinovda o'chiq bo'lsa) ikkinchisi baribir ko'rinadi.
import type { ActSpec } from "@/app/_c/Act.tsx";
import { aplus } from "./aplus.ts";
import { doyse } from "./doyse.ts";
import { fmt, grName, oldin, som } from "./fmt.ts";
import { XAVF } from "./sections.ts";
import { aplusFlags, doyseFlags, type APay, type APlan, type DHist, type DPay, type DPlan, type Flag } from "./shubha.ts";

type R = Record<string, unknown> & { err?: string };
export const safe = async (f: () => Promise<R>): Promise<R> => { try { return await f(); } catch (e) { return { err: e instanceof Error ? e.message : "xato" }; } };
const arr = <T,>(r: R, k = "list") => ((r[k] as T[] | undefined) ?? []);
const n = (v: unknown) => Number(v) || 0;

export type Kpi = { l: string; d: number | null; a: number | null; y?: number | null; money?: boolean };
export type QItem = {
  key: string; k: string; c: string; side: "doyse" | "aplus"; title: string; sub: string; ts: number; sum?: string; who?: string;
  flags?: Flag[]; acts: ActSpec[]; chek?: { id: string; n: number }; href?: string;
};

export async function homeData() {
  const [h, st, dl, q] = await Promise.all([
    safe(() => doyse("adm.home")), safe(() => aplus("r.stats")), safe(() => aplus("r.daily")), queue(),
  ]);
  const s = (st.stats as R | undefined) ?? {};
  const ar = arr<{ d: string; s: number }>(dl, "rev14"), dr = arr<{ d: string; s: number }>(h, "rev14");
  const A = !st.err, D = !h.err;
  const kpis: Kpi[] = [
    { l: "Bugungi tushum", money: true, d: D ? n(h.rev) : null, a: A ? n(s.rev_today) : null, y: D && !dl.err ? n(h.rev_y) + n(ar[12]?.s) : null },
    { l: "Yangi foydalanuvchi", d: D ? n(h.new) : null, a: A ? n(s.new_today) : null },
    { l: "Faol Premium", d: D ? n(h.prem) : null, a: A ? n(s.premium_active) : null },
    { l: "Bugun faol", d: D ? n(h.active) : null, a: A ? n(s.active_today) : null, y: D && A ? n(h.active_y) + n(s.active_yesterday) : null },
  ];
  const days = (dr.length ? dr : ar).map((x) => x.d);
  const rev14 = days.map((d) => ({ d, s: n(dr.find((x) => x.d === d)?.s) + n(ar.find((x) => x.d === d)?.s) }));
  return { kpis, rev14, q, err: { doyse: h.err, aplus: st.err } };
}

// «Javob kutmoqda»: cheklar (ikki tomon), guruhga kirish so'rovlari, shikoyatlar, ustoz arizalari, Akademiya so'rovlari
export async function queue() {
  const [dq, plan, ap, apl, rep] = await Promise.all([
    safe(() => doyse("adm.queue")), safe(() => doyse("plan.get")),
    safe(() => aplus("r.payments", { status: "pending" })), safe(() => aplus("r.plans")), safe(() => aplus("r.reports", { status: "open" })),
  ]);
  const items: QItem[] = [];
  const dp = arr<DPay & R>(dq, "pays");
  items.push(...dp.map((p) => doysePay(p, dp, arr<DHist>(dq, "hist"), (plan.plan as DPlan | undefined) ?? null)));
  const aps = arr<APay & R>(ap);
  items.push(...aps.map((p) => aplusPay(p, aps, arr<APlan>(apl))));
  for (const r of arr<R>(dq, "jreq")) items.push({
    key: `j${r.id}`, k: "So'rov", c: "c-info", side: "doyse", ts: n(r.ts), title: `${r.name} → ${grName(String(r.gr))}`, sub: `havola orqali kirish · ${oldin(n(r.ts))}`, href: r.tg ? `/odam/${r.tg}` : undefined,
    acts: [
      { side: "doyse", a: "mem.jreq", label: "Qabul qilish", kind: "p", title: `${r.name} ni ${grName(String(r.gr))} ga qo'shish`, form: { id: String(r.id), gr: String(r.gr), ok: "1" }, danger: XAVF.xabar, after: { natija: "guruhga qo'shiladi, talabaga xabar ketadi" } },
      { side: "doyse", a: "mem.jreq", label: "Rad etish", kind: "d", title: `${r.name}: so'rovni rad etish`, form: { id: String(r.id), gr: String(r.gr), ok: "0" }, danger: XAVF.xabar, after: { natija: "rad etiladi, talabaga xabar ketadi" } },
    ] });
  for (const r of arr<R>(rep)) {
    const who = (r.profiles as R | null)?.full_name as string | undefined;
    items.push({ key: `r${r.id}`, k: "Shikoyat", c: "c-bad", side: "aplus", ts: Date.parse(String(r.created_at)), title: `Savol №${r.question_id ?? "?"}: «${String(r.message ?? "").slice(0, 80)}»`, sub: `${who ?? "talaba"} · ${oldin(String(r.created_at))}`,
      acts: [
        { side: "aplus", a: "resolveReport", label: "Qabul qilish", kind: "p", title: "Shikoyatni qabul qilish", form: { id: String(r.id), decision: "accepted" }, danger: XAVF.pul, after: { savol: "muomaladan olinadi", talaba: "+3 kun Premium va javob" } },
        { side: "aplus", a: "resolveReport", label: "Rad etish", kind: "d", title: "Shikoyatni rad etish", form: { id: String(r.id), decision: "rejected" }, danger: XAVF.xabar, after: { talaba: "rad javobi" } },
      ] });
  }
  for (const r of arr<R>(dq, "tq")) {
    const sayt = r.src === "sayt";
    items.push({ key: `t${r.tg}`, k: "Ariza", c: "c-info", side: "doyse", ts: n(r.ts), title: `${r.name} · ustoz bo'lish arizasi`, sub: [r.ish, r.tel, oldin(n(r.ts))].filter(Boolean).join(" · "), href: `/odam/${r.tg}`,
      acts: [
        { side: "doyse", a: "tch.approve", label: "Tasdiqlash", kind: "p", title: `${r.name}: ustoz huquqi`, form: { tg: String(r.tg) }, danger: XAVF.xabar,
          fields: sayt ? [] : [{ k: "groups", label: "Guruhlari", hint: "vergul bilan, masalan: 104, 105", value: ((r.groups as string[] | undefined) ?? []).join(", ") }],
          after: { natija: sayt ? "sayt ustozi bo'ladi, sinf ochadi" : "ustoz huquqi beriladi: {groups}" } },
        { side: "doyse", a: "tch.reject", label: "Rad etish", kind: "d", title: `${r.name}: arizani rad etish`, form: { tg: String(r.tg) }, danger: XAVF.xabar, after: { natija: "rad etiladi, botda xabar ketadi" } },
      ] });
  }
  for (const r of arr<R>(dq, "ak")) items.push({
    key: `a${r.tg}${r.id}`, k: "So'rov", c: "c-info", side: "doyse", ts: n(r.ts), title: `${r.name} · Akademiya: «${r.kurs}»`, sub: `${String(r.matn ?? "").slice(0, 90)} · ${oldin(n(r.ts))}`, href: `/odam/${r.tg}`,
    acts: [{ side: "doyse", a: "ak.req.done", label: "Bajarildi", kind: "p", title: "Akademiya so'rovi bajarildi", form: { tg: String(r.tg), id: String(r.id) }, danger: XAVF.yoz, after: { talaba: "«ko'rib chiqildi» xabari" } }] });
  items.sort((a, b) => a.ts - b.ts);
  return { items, err: { doyse: dq.err, aplus: ap.err } };
}

export function doysePay(p: DPay & R, all: DPay[], hist: DHist[], plan: DPlan | null): QItem {
  const name = String(p.name ?? "—"), days = n(p.days);
  return {
    key: `dp${p.id}`, k: "Chek", c: "c-warn", side: "doyse", ts: n(p.ts), who: name, sum: fmt(n(p.amount)),
    title: `${name} · ${som(n(p.amount))}`, sub: `${p.gr ? grName(String(p.gr)) + " · " : ""}Premium ${days} kun · ${oldin(n(p.ts))}`,
    flags: doyseFlags(p, all, hist, plan), chek: { id: String(p.id), n: n(p.photos) },
    acts: [
      { side: "doyse", a: "pay.approve", label: "Tasdiqlash", kind: "p", title: `${name}: chekni tasdiqlash`, form: { id: String(p.id), ok: "1" }, danger: XAVF.pul,
        before: { holat: "kutilmoqda", summa: som(n(p.amount)) }, after: { holat: "tasdiqlandi", premium: `+${days} kun`, talaba: "botda xabar oladi" } },
      { side: "doyse", a: "pay.approve", label: "Rad etish", kind: "d", title: `${name}: chekni rad etish`, form: { id: String(p.id), ok: "0" }, danger: XAVF.pul,
        fields: [{ k: "note", label: "Sabab", hint: "jurnalga yoziladi" }], before: { holat: "kutilmoqda" }, after: { holat: "rad etildi", sabab: "{note}" } },
    ],
  };
}

export function aplusPay(p: APay & R, all: APay[], plans: APlan[]): QItem {
  const pr = (p.profiles as R | null) ?? {}, name = String(pr.full_name ?? "—"), tarif = p.plan_code ? String(p.plan_code) : p.months ? `${p.months} oy` : p.group_request_id ? "guruh" : "—";
  return {
    key: `ap${p.id}`, k: "Chek", c: "c-warn", side: "aplus", ts: Date.parse(String(p.created_at)), who: name, sum: fmt(n(p.amount_uzs)),
    title: `${name} · ${som(n(p.amount_uzs))}`, sub: `${p.group_request_id ? "guruhga yozilish" : `tarif: ${tarif}`} · ${oldin(String(p.created_at))}`,
    flags: aplusFlags(p, all, plans), chek: p.provider === "manual" ? { id: String(p.id), n: p.receipt_path ? 1 : 0 } : undefined, href: pr.telegram_id ? `/odam/${pr.telegram_id}` : undefined,
    acts: [
      { side: "aplus", a: "approvePayment", label: "Tasdiqlash", kind: "p", title: `${name}: chekni tasdiqlash`, form: { id: String(p.id) }, danger: XAVF.pul,
        before: { holat: "kutilmoqda", summa: som(n(p.amount_uzs)) }, after: { holat: "tasdiqlandi", natija: p.group_request_id ? "guruhga qo'shiladi" : `Premium: ${tarif}`, talaba: "botda xabar oladi" } },
      { side: "aplus", a: "rejectPayment", label: "Rad etish", kind: "d", title: `${name}: chekni rad etish`, form: { id: String(p.id) }, danger: XAVF.pul,
        fields: [{ k: "reason", label: "Sabab", hint: "talabaga yuboriladi" }], before: { holat: "kutilmoqda" }, after: { holat: "rad etildi", sabab: "{reason}" } },
    ],
  };
}

// To'lovlar ekrani: holat tabi bo'yicha ikki tomon ro'yxati. Kutilayotganlar — tekshiruv belgilari va tugmalar bilan.
export const HOLAT = { kutilmoqda: ["pending", "pending"], tasdiqlangan: ["paid", "paid"], rad: ["cancel", "rejected"], qaytarilgan: ["refund", "refunded"] } as const;
export type Holat = keyof typeof HOLAT;
export type PRow = { key: string; side: "doyse" | "aplus"; who: string; tg?: number | null; tarif: string; usul: string; sum: number; ts: number; st: string };

export async function paysData(h: Holat) {
  if (h === "kutilmoqda") {
    const [dq, plan, ap, apl] = await Promise.all([
      safe(() => doyse("adm.queue")), safe(() => doyse("plan.get")), safe(() => aplus("r.payments", { status: "pending" })), safe(() => aplus("r.plans")),
    ]);
    const dp = arr<DPay & R>(dq, "pays"), aps = arr<APay & R>(ap);
    const items = [...dp.map((p) => doysePay(p, dp, arr<DHist>(dq, "hist"), (plan.plan as DPlan | undefined) ?? null)), ...aps.map((p) => aplusPay(p, aps, arr<APlan>(apl)))].sort((a, b) => a.ts - b.ts);
    return { items, rows: [] as PRow[], err: { doyse: dq.err, aplus: ap.err } };
  }
  const [ds, as] = HOLAT[h];
  const [d, a] = await Promise.all([safe(() => doyse("pay.list", { status: ds })), safe(() => aplus("r.payments", { status: as }))]);
  const rows: PRow[] = [
    ...arr<R>(d).filter((p) => p.status === ds).map((p) => ({ key: `d${p.id}`, side: "doyse" as const, who: String(p.name ?? "—"), tarif: n(p.days) ? `Premium, ${p.days} kun` : "—", usul: String(p.method), sum: n(p.amount), ts: n(p.done ?? p.ts), st: ds })),
    ...arr<R>(a).map((p) => { const pr = (p.profiles as R | null) ?? {};
      return { key: `a${p.id}`, side: "aplus" as const, who: String(pr.full_name ?? "—"), tg: pr.telegram_id as number | null, tarif: String(p.plan_code ?? (p.group_request_id ? "guruh" : "—")), usul: String(p.provider), sum: n(p.amount_uzs), ts: Date.parse(String(p.paid_at ?? p.created_at)), st: as }; }),
  ].sort((x, y) => y.ts - x.ts);
  return { items: [] as QItem[], rows, err: { doyse: d.err, aplus: a.err } };
}

// Pastki kartalar: oy tushumi, tariflar, promo-kodlar, ustozlar ulushi
export async function payExtras() {
  const [ov, plan, st, apl, promo, up, sh] = await Promise.all([
    safe(() => doyse("adm.overview")), safe(() => doyse("plan.get")), safe(() => aplus("r.stats")), safe(() => aplus("r.plans")), safe(() => aplus("r.promo")),
    safe(() => doyse("ust.pul")), safe(() => aplus("r.shares")),
  ]);
  const s = (st.stats as R | undefined) ?? {};
  const shares = arr<R>(sh).map((x) => ({ sum: n(x.amount_uzs), g: ((x.group_requests as R | null)?.groups as R | null) ?? null }));
  return {
    month: { d: ov.err ? null : n(ov.payments_month_uzs), a: st.err ? null : n(s.rev_month), dn: n(ov.payments_month_n), an: n(s.rev_month_n) },
    dplan: (plan.plan as R | undefined) ?? null, aplans: arr<R>(apl), promo: arr<R>(promo),
    ustoz: { d: arr<R>(up).map((x) => ({ tg: n(x.tg), ism: String(x.ism || x.tg), bal: n(x.bal) })), aMonth: String(sh.month ?? ""), aGroupSum: shares.reduce((t, x) => t + x.sum, 0) },
    err: { doyse: ov.err ?? plan.err, aplus: st.err },
  };
}
