import { overview } from "@/lib/data.ts";
import { SideBlock, Stat } from "./ui.tsx";

export default async function Home() {
  const { doyse, aplus } = await overview();
  return (
    <>
      <h1>Umumiy ko&apos;rsatkichlar</h1>
      <p className="sub">DOYSE va A+ — bir sahifada. Faqat o&apos;qish.</p>
      <SideBlock title="doyse.uz" tag="doyse" s={doyse}>
        {(d) => (
          <div className="grid">
            <Stat k="Foydalanuvchilar" v={d.users_total} sub={`+${d.users_new_today} bugun`} />
            <Stat k="Faol Premium" v={d.premium_active} />
            <Stat k="To'lovlar (shu oy)" v={d.payments_month_uzs} sub={`so'm · ${d.payments_month_n} ta`} />
            <Stat k="Faol guruhlar" v={d.groups_active} />
          </div>
        )}
      </SideBlock>
      <SideBlock title="A+ huquq" tag="aplus" s={aplus}>
        {(a) => (
          <div className="grid">
            <Stat k="Foydalanuvchilar" v={a.users_total} sub={`+${a.new_today} bugun`} />
            <Stat k="Faol Premium" v={a.premium_active} />
            <Stat k="To'lovlar (shu oy)" v={Math.round(a.rev_month)} sub={`so'm · ${a.rev_month_n} ta`} />
            <Stat k="Faol guruhlar" v={a.groups_active} />
            <Stat k="Bugun faol" v={a.active_today} />
          </div>
        )}
      </SideBlock>
    </>
  );
}
