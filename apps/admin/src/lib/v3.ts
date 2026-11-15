// v3 (Mini App darajasi): Bugun va Pul ekranlari ma'lumoti. Faqat mavjud amallar: pn.today, pay.list, news.drafts, tch.reqs (DOYSE), r.payments, r.reports (A+).
// Har tomon alohida o'qiladi: biri xato bersa ikkinchisi baribir ko'rinadi.
import { aplus } from "./aplus.ts";
import { doyse } from "./doyse.ts";
import { safe, type PRow } from "./home.ts";

type R = Record<string, unknown> & { err?: string };
const arr = <T,>(r: R, k = "list") => ((r[k] as T[] | undefined) ?? []);
const n = (v: unknown) => Number(v) || 0;
const TK = 5 * 3600e3;
export const dayOf = (t: number) => new Date(t + TK).toISOString().slice(0, 10);   // Toshkent kuni

// To'langan to'lovlar (ikki tomon), eng yangisi birinchi. Sovg'a va 0 so'mliklar kirmaydi (Mini App «Pul» bilan bir xil).
export async function paidRows(): Promise<{ rows: PRow[]; err: { doyse?: string; aplus?: string } }> {
  const [d, a] = await Promise.all([safe(() => doyse("pay.list", { status: "paid" })), safe(() => aplus("r.payments", { status: "paid" }))]);
  const rows: PRow[] = [
    ...arr<R>(d).filter((p) => p.status === "paid" && p.method !== "admin" && p.method !== "gift" && n(p.amount) > 0)
      .map((p) => ({ key: `d${p.id}`, side: "doyse" as const, who: String(p.name ?? "—"), tarif: n(p.days) ? `Premium, ${p.days} kun` : "—", usul: String(p.method), sum: n(p.amount), ts: n(p.done ?? p.ts), st: "paid" })),
    ...arr<R>(a).map((p) => { const pr = (p.profiles as R | null) ?? {};
      return { key: `a${p.id}`, side: "aplus" as const, who: String(pr.full_name ?? "—"), tg: pr.telegram_id as number | null, tarif: String(p.plan_code ?? (p.group_request_id ? "guruh" : "—")), usul: String(p.provider), sum: n(p.amount_uzs), ts: Date.parse(String(p.paid_at ?? p.created_at)), st: "paid" }; }),
  ].sort((x, y) => y.ts - x.ts);
  return { rows, err: { doyse: d.err, aplus: a.err } };
}

export const DAVR = { bugun: ["Bugun", 1], hafta: ["Hafta", 7], oy: ["Oy", 30] } as const;
export type Davr = keyof typeof DAVR;
export type Bar = { d: string; doyse: number; aplus: number };

// Davr bo'yicha tushum: jami (DOYSE / A+ alohida), kunlik ustunlar, shu davrdagi to'lovlar
export function pulOf(rows: PRow[], davr: Davr, now = Date.now()) {
  const days = DAVR[davr][1], nb = davr === "oy" ? 30 : 7;
  const from = Date.parse(dayOf(now - (days - 1) * 864e5) + "T00:00:00+05:00");
  const bars: Bar[] = Array.from({ length: nb }, (_, i) => ({ d: dayOf(now - (nb - 1 - i) * 864e5), doyse: 0, aplus: 0 }));
  for (const r of rows) { const b = bars.find((x) => x.d === dayOf(r.ts)); if (b) b[r.side] += r.sum; }
  const list = rows.filter((r) => r.ts >= from);
  const sum = (s: "doyse" | "aplus") => list.filter((r) => r.side === s).reduce((t, r) => t + r.sum, 0);
  return { bars, list, doyse: sum("doyse"), aplus: sum("aplus"), n: list.length };
}

export type Alert = { k: string; t: string; sub?: string; href: string; c: "" | "bad" | "warn"; ic: string };
export type Live = { gr: string; room: string; lec?: unknown; pend: { sid: string; name: string; team?: string }[] };

// Bugun: ogohlantirishlar («Diqqat talab»), jonli seminarlar, so'nggi to'lovlar
export async function todayData() {
  const [pn, dr, tq, rep, paid] = await Promise.all([
    safe(() => doyse("pn.today")), safe(() => doyse("news.drafts")), safe(() => doyse("tch.reqs")), safe(() => aplus("r.reports", { status: "open" })), paidRows(),
  ]);
  const al = (pn.alerts as R | undefined) ?? {}, live = arr<Live>(pn, "live");
  const A: Alert[] = [];
  const add = (cnt: number, a: Omit<Alert, "k">) => { if (cnt > 0) A.push({ ...a, k: a.t }); };
  add(live.length, { t: `${live.length} ta jonli seminar ketyapti`, sub: live.some((x) => x.pend?.length) ? "kirish so'rovi bor" : undefined, href: "/seminar", c: "warn", ic: "play" });
  add(n(pn.qr), { t: `${n(pn.qr)} ta yangi savol shikoyati (DOYSE)`, href: "/kontent?t=shikoyatlar", c: "warn", ic: "flag" });
  add(arr(rep).length, { t: `${arr(rep).length} ta ochiq shikoyat (A+)`, href: "/kontent?t=shikoyatlar", c: "warn", ic: "flag" });
  add(arr(dr).length, { t: `${arr(dr).length} ta yangilik qoralamasi kutmoqda`, sub: "e'lon qilish yoki o'chirish", href: "/kontent?t=yangiliklar", c: "", ic: "doc" });
  add(arr(tq).length, { t: `${arr(tq).length} ta ustoz arizasi`, href: "/guruhlar?t=ustozlar", c: "", ic: "user" });
  add(n(al.err), { t: `Server: bugun ${n(al.err)} ta xato`, href: "/statistika?t=server", c: "bad", ic: "wrench" });
  // rr = bugun D1 dan o'qilgan qatorlar (bepul limit 5 mln/kun); bot ham 90% da ogohlantiradi (apps/api/src/index.mjs)
  add(n(al.rr) > 4.5e6 ? 1 : 0, { t: `Baza limiti ${Math.round(n(al.rr) / 5e4)}%: bugun ${(n(al.rr) / 1e6).toFixed(1)} mln / 5 mln qator o'qildi`, sub: "limit tugasa ilova ertasigacha ishlamaydi", href: "/statistika?t=server", c: "bad", ic: "wrench" });
  add(n(al.obLeft), { t: `Bot navbatida ${n(al.obLeft)} ta xabar qolgan`, sub: al.obErr ? String(al.obErr).slice(0, 60) : undefined, href: "/statistika?t=server", c: "warn", ic: "send" });
  return { alerts: A, live, sems: arr<R>(pn, "sems"), a7: arr<{ day: string; n: number }>(pn, "a7"), pays: paid.rows.slice(0, 8), err: pn.err };
}
