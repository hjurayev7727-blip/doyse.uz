import Link from "next/link";
import { doyse } from "@/lib/doyse.ts";
import { BotTexts } from "../../_c/BotTexts.tsx";

export default async function BotMatnlar() {
  const r = await doyse("adm.bot.list").catch((e) => ({ err: String(e) }));
  return (
    <>
      <p className="crumb"><Link href="/matnlar">Matnlar va sozlamalar</Link></p>
      <h1>Doyse bot matnlari</h1>
      <p className="sub">Asl matn kodda qoladi — o&apos;zgartirilgani uning ustidan ishlaydi. «Asl holiga qaytarish» istalgan payt. Boshqa serverlarga ≤ 1 daqiqada yetadi.</p>
      {"err" in r && r.err ? <div className="err">{String(r.err)}</div> : <BotTexts list={(r as { list: never[] }).list} langs={(r as { langs: string[] }).langs} />}
    </>
  );
}
