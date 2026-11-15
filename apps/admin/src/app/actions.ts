"use server";
// Mijoz komponentlari chaqiradigan server amallari. doyse()/aplus() ichida requireAdmin() va Access JWT uzatiladi.
import { aplus, aplusOff } from "@/lib/aplus.ts";
import { doyse, useMock, type J } from "@/lib/doyse.ts";
import { coerceForm } from "@/lib/coerce.ts";
import { amal, type Side } from "@/lib/sections.ts";

type P = Record<string, unknown>;
const msg = (e: unknown) => (e instanceof Error ? e.message : "xato");

export async function runAmal(side: Side, a: string, form: Record<string, string>, j?: J) {
  const x = amal(side, a);
  if (!x) return { err: "unknown" };
  const p = coerceForm(form);
  try {
    if (side === "doyse") return await doyse(a, p, j);
    const r = await aplus(a, p);
    // A+ yozuv amali — umumiy jurnalga (DOYSE gateway: kim, qachon, nima, oldin/keyin). A+ o'zi ham admin_log ga yozadi.
    if (x.w && !aplusOff()) await doyse("adm.jlog", { a, p, ok: r.err ? 0 : 1, err: r.err }, j).catch((e) => console.error("[jurnal]", e));
    return r;
  } catch (e) {
    return { err: msg(e) };
  }
}

// Chek rasmi (o'qish): DOYSE pay.photo — base64; A+ r.receipt — imzolangan havola
export async function chekRasm(side: Side, id: string, i = 0): Promise<{ src?: string; pdf?: boolean; err?: string }> {
  try {
    if (side === "doyse") {
      const r = await doyse("pay.photo", { id, i });
      return r.err ? { err: String(r.err) } : r.img ? { src: String(r.img) } : { err: "Rasm topilmadi" };
    }
    const r = await aplus("r.receipt", { id });
    return r.err ? { err: String(r.err) } : r.url ? { src: String(r.url), pdf: !!r.pdf } : { err: "Rasm topilmadi" };
  } catch (e) {
    return { err: msg(e) };
  }
}

// Tasdiq oynasi uchun: nima o'zgaradi — oldingi qiymat, qabul qiluvchilar soni, matn namunasi
export async function previewAmal(side: Side, a: string, form: Record<string, string>): Promise<J & { warn?: string }> {
  const x = amal(side, a);
  if (!x) return {};
  const p = coerceForm(form);
  const sample = typeof p.text === "string" ? p.text.slice(0, 400) : undefined;
  try {
    if (side === "doyse") {
      if (a === "bc.send" || a === "bc.test") return { n: Number((await doyse("bc.count", { aud: p.aud ?? "all", gr: p.gr })).n) || 0, sample };
      if (a.startsWith("plan.")) return { before: (await doyse("plan.get")).plan, after: p };
      if (a === "sub.grant" && p.pk) return { before: "Profil " + String(p.pk), after: `${p.days} kun ${Number(p.days) < 0 ? "ayiriladi" : "qo'shiladi"}` };
    } else {
      if (Array.isArray(p.ids)) return { n: p.ids.length, sample, after: p };
      if (a === "messageGroup" && p.group) return { n: (((await aplus("r.group", { id: p.group })).members as unknown[]) ?? []).length, sample };
      if (a === "sendBatch" && p.id) {
        const b = ((await aplus("r.broadcasts")).list as Record<string, unknown>[] | undefined)?.find((y) => String(y.id) === String(p.id));
        if (b) return { n: Number(b.target_count ?? b.total ?? NaN) || undefined, sample: String(b.text ?? b.body ?? "").slice(0, 400), before: { holat: b.status }, after: { holat: "yuboriladi" } };
      }
    }
  } catch (e) {
    return { warn: "Oldingi holatni o'qib bo'lmadi: " + msg(e) };
  }
  if (x.x === "xabar") return { warn: "Qabul qiluvchilar soni oldindan hisoblanmaydi — amal o'zi Telegram xabar yuboradi.", sample };
  return { after: p };
}

// v3: bir nechta odamga bitta amal — har biri alohida chaqiriladi va alohida jurnalga yoziladi (Odamlar jadvalidagi belgilanganlar)
export async function runMany(side: Side, a: string, forms: Record<string, string>[], j?: J) {
  if (!forms.length) return { err: "Hech kim belgilanmagan" };
  if (forms.length > 100) return { err: "Bir martada 100 kishidan ko'p emas" };
  let ok = 0; const errs: string[] = [];
  for (const f of forms) { const r = (await runAmal(side, a, f, j)) as { err?: string }; if (r.err) errs.push(`${f.name ?? ""}: ${r.err}`); else ok++; }
  return errs.length ? { err: `${ok} ta bajarildi, ${errs.length} ta xato — ${errs.slice(0, 3).join("; ")}` } : { ok: 1, n: ok };
}

// v3: «uning ko'zi bilan» (faqat ko'rish) / «uning nomidan kirish» (to'liq) — ko.start tokeni; Mini App panel ichidagi telefon oynasida ochiladi.
// Har kirish jurnalga yoziladi (gateway: ko.start — yozuv amali); to'liq rejimda server har amalni ham «imp» deb yozadi.
const KO_ERR: Record<string, string> = { gr: "Guruh topilmadi", pk: "Bu profil shu guruhda emas", role: "Ruxsat yo'q" };
export async function koStart(gr: string, pk: string, name: string, full: boolean): Promise<{ url?: string; exp?: number; err?: string }> {
  // Sinov paneli sinov bazasidan token oladi — u prod Mini App'da yaroqsiz. Sinov Mini App manzili (ADMIN_MINI_URL) berilmagan bo'lsa token chiqarilmaydi.
  if (process.env.ADMIN_MUHIT === "sinov" && !process.env.ADMIN_MINI_URL) return { err: "sinov panelida telefon oynasi o'chiq: sinov tokeni prod Mini App'da ishlamaydi. Prod panelda ishlaydi." };
  try {
    const r = await doyse("ko.start", { gr, pk, full: full ? 1 : 0, tier: "f" }, { after: { kim: name, guruh: gr, rejim: full ? "uning nomidan (to'liq, har amal jurnalga)" : "uning ko'zi bilan (faqat ko'rish)" } });
    if (r.err) return { err: KO_ERR[String(r.err)] ?? String(r.err) };
    const ko = { stok: r.stok, gr: r.gr, tier: r.tier, exp: r.exp, name: r.name ?? name, full: r.full ? 1 : 0, back: "about:blank" };
    const url = useMock() ? `/ko-namuna?full=${full ? 1 : 0}&name=${encodeURIComponent(name)}` : `${process.env.ADMIN_MINI_URL || "https://mini.doyse.uz"}/?ko=1#dyko=${encodeURIComponent(JSON.stringify(ko))}`;
    return { url, exp: Number(r.exp) || 0 };
  } catch (e) {
    return { err: msg(e) };
  }
}

// v3: jadval eksporti (CSV brauzerda yasaladi) — kim, nechta qator olgani jurnalga yoziladi
export async function logExport(side: Side, n: number, nima: string) {
  try { await doyse("adm.jlog", { side, a: "eksport", p: { n, nima }, ok: 1 }); } catch (e) { console.error("[jurnal]", e); }
}
