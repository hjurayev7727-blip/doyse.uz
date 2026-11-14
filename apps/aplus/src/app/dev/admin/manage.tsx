// Namuna (soxta ma'lumot): admin boshqaruvi — foydalanuvchi profili, guruh, yangi guruh, xodimlar huquqlari
import { Ban, Check, ChevronRight, Crown, Download, GraduationCap, MessageCircle, MoreHorizontal, Plus, Send, UserPlus, Users } from "lucide-react";
import type { ReactNode } from "react";
import { FilterChips, PageHead, RecordCard, StatGroup } from "@/app/admin/_ui/blocks";

const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 font-semibold outline-none";
const Chip = ({ children, tone = "mute" }: { children: ReactNode; tone?: "ok" | "no" | "gold" | "mute" | "navy" }) => {
  const t = { ok: "bg-ok-soft text-ok", no: "bg-no-soft text-no", gold: "bg-gold-soft text-gold-text", mute: "bg-bg text-mute", navy: "bg-navy text-white" };
  return <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ${t[tone]}`}>{children}</span>;
};
const Action = ({ icon: I, label, danger = false }: { icon: typeof Crown; label: string; danger?: boolean }) => (
  <button className={`flex flex-col items-center gap-1.5 rounded-[16px] border bg-card px-2 py-3 text-[12px] font-bold ${danger ? "border-no/30 text-no" : "border-line"}`}>
    <I size={20} className={danger ? "" : "text-gold-text"} aria-hidden />{label}
  </button>
);
const Section = ({ title, children, open = false, extra }: { title: string; children: ReactNode; open?: boolean; extra?: ReactNode }) => (
  <details open={open} className="card group p-0!">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3.5">
      <b>{title}</b><span className="flex items-center gap-2">{extra}<ChevronRight size={18} className="text-mute transition group-open:rotate-90" aria-hidden /></span>
    </summary>
    <div className="border-t border-line p-4">{children}</div>
  </details>
);

export function UserProfileSample() {
  return (
    <>
      <div className="card space-y-3">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold-grad font-display text-xl font-bold text-navy">D</span>
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[17px]">Dilnoza Rahimova</b>
            <small className="text-mute">@dilnoza_r · +998 90 123 45 67 · Toshkent sh.</small>
            <div className="mt-1 flex flex-wrap gap-1.5"><Chip tone="navy">O‘quvchi</Chip><Chip tone="ok">Premium · 23.12 gacha</Chip><Chip>2 guruh</Chip></div>
          </div>
        </div>
        <p className="text-xs text-mute">Ro‘yxatdan: 02.10 · Oxirgi faollik: bugun 14:22 · Telegram bog‘langan</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Action icon={Crown} label="Premium" />
        <Action icon={UserPlus} label="Guruhga" />
        <Action icon={MessageCircle} label="Xabar" />
        <Action icon={GraduationCap} label="Ustoz qilish" />
        <Action icon={MoreHorizontal} label="Rol/huquq" />
        <Action icon={Ban} label="Bloklash" danger />
      </div>
      <Section title="O‘quv natijalari" open>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[["Testlar", "31"], ["O‘rtacha", "74 ball"], ["Streak", "9 kun"]].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-bg py-2"><b className="block text-lg">{v}</b><small className="text-mute">{l}</small></div>
          ))}
        </div>
        <p className="mt-3 text-sm"><b>Zaif:</b> Mehnat kodeksi (48%), Ma’muriy javobgarlik (55%)</p>
        <p className="text-sm"><b>Kuchli:</b> Konstitutsiya (91%)</p>
      </Section>
      <Section title="To‘lov va Premium tarixi" extra={<Chip>3</Chip>}>
        <ul className="space-y-2 text-sm">
          <li className="flex justify-between"><span>#61 · Premium imtihongacha · Qo‘lda</span><b className="text-ok">129 000</b></li>
          <li className="flex justify-between"><span>Sinov Premium · 3 kun · tizim</span><span className="text-mute">bepul</span></li>
          <li className="flex justify-between"><span>+7 kun · admin bergan (Sulton J.)</span><span className="text-mute">bepul</span></li>
        </ul>
      </Section>
      <Section title="Guruhlari" extra={<Chip>2</Chip>}>
        <ul className="space-y-2 text-sm">
          <li className="flex justify-between"><span>A+ Kurs · 1-oqim <small className="text-mute">(Sulton J.)</small></span><Chip tone="ok">23.12 gacha</Chip></li>
          <li className="flex justify-between"><span>FAQAT A+ <small className="text-mute">(Husan J.)</small></span><Chip tone="no">3 kun qoldi</Chip></li>
        </ul>
      </Section>
    </>
  );
}

export function GroupSample() {
  return (
    <>
      <div className="card space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div><b className="block text-[18px]">A+ Kurs · 1-oqim</b><small className="text-mute">Ustoz: Sulton Juraev · ulush 50%</small></div>
          <button className="btn-ghost px-3! py-1.5! text-xs!">Tahrirlash</button>
        </div>
        <div className="flex flex-wrap gap-1.5"><Chip tone="ok">Qabul ochiq</Chip><Chip>24 / 30 o‘rin</Chip><Chip tone="gold">Premium beradi</Chip><Chip tone="navy">Telegram ✓</Chip></div>
        <p className="text-xs text-mute">Reja: Imtihongacha (12 hafta) · Tarif: 1 oy 300 000 · Imtihongacha 600 000</p>
      </div>
      <FilterChips active="azo" items={[
        { value: "azo", label: "A’zolar", count: 24, href: "#" }, { value: "sorov", label: "So‘rovlar", count: 1, href: "#" },
        { value: "natija", label: "Natijalar", href: "#" }, { value: "tolov", label: "To‘lov", count: 3, href: "#" },
      ]} />
      <div className="flex gap-2">
        <button className="btn-primary flex-1 py-2.5! text-sm!"><Plus size={16} className="mr-1 inline" aria-hidden />Qo‘shish</button>
        <button className="btn-ghost py-2.5! text-sm!"><Send size={15} className="mr-1 inline" aria-hidden />Xabar</button>
        <button className="btn-ghost py-2.5! text-sm!"><Download size={15} className="mr-1 inline" aria-hidden />Excel</button>
      </div>
      <ul className="card divide-y divide-line p-0!">
        {[["Dilnoza R.", "bugun", "74", "23.12", "ok"], ["Javohir T.", "2 kun oldin", "61", "10.10", "no"], ["Madina K.", "bugun", "88", "23.12", "ok"], ["Sardor A.", "6 kun oldin", "47", "07.11", "ok"]].map(([n, last, avg, until, t]) => (
          <li key={n} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1"><b className="block text-[14.5px]">{n}</b><small className="text-mute">faol: {last} · o‘rtacha {avg}</small></span>
            <Chip tone={t as "ok" | "no"}>{until} gacha</Chip>
            <MoreHorizontal size={18} className="text-mute" aria-label="Chiqarish, ko‘chirish" />
          </li>
        ))}
      </ul>
      <StatGroup title="Guruh · shu hafta" stats={[
        { label: "Davomat", value: "83%", sub: "20 / 24 faol" }, { label: "Vazifalar", value: "71%", sub: "bajarilgan" },
        { label: "O‘rtacha ball", value: "69", tone: "gold" }, { label: "Muddati tugayapti", value: 3, tone: "no", sub: "3 kun ichida" },
      ]} />
      <button className="w-full rounded-xl border border-no/30 py-2.5 text-sm font-bold text-no">Guruhni arxivlash</button>
    </>
  );
}

export function NewGroupSample() {
  return (
    <div className="card space-y-3">
      <label className="block text-sm font-bold">Guruh nomi<input className={field} defaultValue="A+ Kurs · 2-oqim" /></label>
      <label className="block text-sm font-bold">Ustoz
        <select className={field}><option>Sulton Juraev (ustoz)</option><option>Husan Jurayev (admin)</option><option>+ Boshqa foydalanuvchini ustoz qilish…</option></select>
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">Tariflar</legend>
        {[["1 oy", "300 000", "1"], ["Imtihongacha", "600 000", "3"]].map(([t, p, m]) => (
          <div key={t} className="grid grid-cols-[1.3fr_1fr_64px] gap-2">
            <input className={`${field} mt-0!`} defaultValue={t} /><input className={`${field} mt-0!`} defaultValue={p} /><input className={`${field} mt-0!`} defaultValue={`${m} oy`} />
          </div>
        ))}
        <button className="text-sm font-bold text-navy">+ tarif qo‘shish</button>
      </fieldset>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-bold">O‘rin soni<input className={field} defaultValue="30" /></label>
        <label className="block text-sm font-bold">Ustoz ulushi<input className={field} defaultValue="50%" /></label>
      </div>
      <label className="block text-sm font-bold">Kurs rejasi
        <select className={field}><option>Imtihongacha (12 hafta, kunlik)</option><option>Rejasiz</option></select>
      </label>
      <label className="block text-sm font-bold">Telegram guruh
        <select className={field}><option>«A+ Huquq · Kurs» (bot admin ✓)</option><option>«FAQAT A+ (1-guruh)» (bot admin ✓)</option><option>Bog‘lamaslik</option></select>
        <small className="font-normal text-mute">Botni guruhga admin qilsangiz — ro‘yxatda paydo bo‘ladi</small>
      </label>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" defaultChecked className="accent-amber-600" />A’zolarga Premium beriladi</label>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" defaultChecked className="accent-amber-600" />So‘rov qabul qilinadi (Dars sahifasida ko‘rinadi)</label>
      <button className="btn-gold w-full">Guruhni ochish</button>
    </div>
  );
}

export function StaffSample() {
  const perms = ["To‘lov tasdiqlash", "Guruh va ustoz", "Ommaviy xabar", "Premium berish"];
  return (
    <>
      <PageHead title="Xodimlar va huquqlar" sub="Rol asosiy, huquqlar — qo‘shimcha" action={<button className="btn-primary px-3! py-2! text-sm!"><Users size={15} className="mr-1 inline" aria-hidden />Qo‘shish</button>} />
      {[
        { n: "Husan Jurayev", r: "Admin", on: [true, true, true, true], note: "Admin — hamma huquq" },
        { n: "Sulton Juraev", r: "Ustoz", on: [true, true, false, false], note: "Ulush 50% · 2 guruh" },
        { n: "Aziza M.", r: "Ekspert", on: [false, false, false, false], note: "Shikoyat va savollar" },
      ].map((s) => (
        <RecordCard key={s.n} title={s.n} sub={s.note} status={{ label: s.r, tone: "ok" }}>
          <div className="grid grid-cols-2 gap-2">
            {perms.map((p, i) => (
              <label key={p} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[12.5px] font-bold ${s.on[i] ? "border-ok/40 bg-ok-soft" : "border-line"}`}>
                <span className={`grid h-4 w-4 place-items-center rounded ${s.on[i] ? "bg-ok text-white" : "border border-line"}`}>{s.on[i] && <Check size={12} aria-hidden />}</span>{p}
              </label>
            ))}
          </div>
        </RecordCard>
      ))}
    </>
  );
}
