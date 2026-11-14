import Link from "next/link";
import { aplus } from "@/lib/aplus.ts";
import { doyse } from "@/lib/doyse.ts";
import { XAVF } from "@/lib/sections.ts";
import { EditCard } from "../_c/EditCard.tsx";

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const PLAN: [string, string, string?][] = [
  ["price", "Oylik narx (so'm)"], ["days", "Oylik muddat (kun)"], ["yr_price", "Yillik narx (so'm)"], ["yr_days", "Yillik muddat (kun)"], ["yr_on", "Yillik tarif yoqilgan", "1 / 0"],
  ["trial", "Sinov muddati (kun)"], ["stars", "Telegram Stars narxi"], ["sale_pct", "Chegirma (%)"], ["sale_until", "Chegirma tugashi", "ms, 0 — yo'q"],
  ["payme", "Payme", "1 / 0"], ["click", "Click", "1 / 0"], ["manual_on", "Karta orqali (chek)", "1 / 0"], ["stars_on", "Stars", "1 / 0"], ["manual", "Karta to'lovi matni"],
];

export default async function Matnlar() {
  const [fans, plan, bot] = await Promise.all([
    doyse("fan.st").catch((e) => ({ err: String(e) })),
    doyse("plan.get").catch((e) => ({ err: String(e) })),
    aplus("r.bottexts").catch((e) => ({ err: String(e) })),
  ]);
  const fl = ((fans as { list?: { id: string; n: string; st: string }[] }).list ?? []);
  const p = ((plan as { plan?: Record<string, unknown> }).plan ?? {});
  const t = ((bot as { texts?: Record<string, string> }).texts ?? {});
  return (
    <>
      <h1>Matnlar va sozlamalar</h1>
      <p className="sub">Faqat matn va sozlamalar. Har saqlashdan oldin «hozir / keyin» ko&apos;rsatiladi va jurnalga yoziladi.</p>

      <h2><span className="tag">DOYSE</span> Fan nomlari</h2>
      {"err" in fans && fans.err ? <div className="err">{String(fans.err)}</div> : (
        <div className="grid2">
          {fl.map((f) => (
            <EditCard key={f.id} side="doyse" a="adm.fan.name" title={`${f.id} · ${f.st === "open" ? "ochiq" : f.st === "test" ? "sinovda" : "tez kunda"}`} extra={{ id: f.id }}
              fields={[{ k: "n", label: "Nomi", value: f.n, hint: "bo'sh qoldirilsa — asl nom" }]} />
          ))}
        </div>
      )}
      <p className="sub">Fanni ochish/yopish — <Link href="/amal/doyse/fan.open">Fanni ochish</Link> (ochilganda «xabar ber» bosganlarga xabar ketadi).</p>

      <h2><span className="tag">DOYSE</span> Bot matnlari</h2>
      <p className="sub"><Link className="btn" href="/matnlar/bot">Bot matnlarini tahrirlash (uz · ru · en)</Link></p>

      <h2><span className="tag">DOYSE</span> Tarif va to&apos;lov usullari</h2>
      {"err" in plan && plan.err ? <div className="err">{String(plan.err)}</div> : (
        <EditCard side="doyse" a="plan.set" title="Premium tarifi" wrap="plan" danger={XAVF.pul}
          fields={PLAN.map(([k, label, hint]) => ({ k, label, hint, value: str(p[k]), long: k === "manual" }))} />
      )}
      <p className="sub">Yangiliklar: <Link href="/amal/doyse/news.get">ro&apos;yxat</Link> · <Link href="/amal/doyse/news.add">qo&apos;shish</Link> · <Link href="/amal/doyse/news.del">o&apos;chirish</Link></p>

      <h2><span className="tag ap">A+</span> Bot matnlari</h2>
      {"err" in bot && bot.err ? <div className="err">{String(bot.err)}</div> : (
        <EditCard side="aplus" a="saveBotTexts" title="Bot xabarlari (bo'sh — standart matn)" danger={XAVF.yoz}
          fields={[["welcome", "Salomlashish"], ["morning", "Ertalabki eslatma"], ["evening", "Kechki eslatma"]].map(([k, label]) => ({ k: k!, label: label!, value: t[k!] ?? "", long: true }))} />
      )}
      <p className="sub">A+: <Link href="/amal/aplus/r.announcements">E&apos;lonlar (bannerlar)</Link> · <Link href="/amal/aplus/saveAnnouncement">e&apos;lon yaratish</Link> · <Link href="/amal/aplus/r.settings">ilova sozlamalari</Link> · <Link href="/amal/aplus/setExamDate">imtihon sanasi</Link> · <Link href="/amal/aplus/r.plans">tariflar</Link></p>
    </>
  );
}
