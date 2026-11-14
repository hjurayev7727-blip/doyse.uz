// Namuna (soxta ma'lumot): to'liq CRUD — xodim profili, guruhlar «…» menyu + sheet, promo-kodlar
import { ClipboardList, Eye, GraduationCap, Pencil, Plus, Users } from "lucide-react";
import Link from "next/link";
import { PageHead, RecordCard } from "@/app/admin/_ui/blocks";
import { RowMenu, SheetButton } from "@/app/admin/_ui/menu";

async function noop() {
  "use server";
}
const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm font-semibold outline-none";
const Chip = ({ children, tone }: { children: React.ReactNode; tone: string }) => <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ${tone}`}>{children}</span>;

const EditGroup = ({ name }: { name: string }) => (
  <form action={noop} className="space-y-3">
    <label className="block text-sm font-bold">Nomi<input className={field} defaultValue={name} /></label>
    <label className="block text-sm font-bold">Ustoz<select className={field}><option>Sulton Juraev</option></select></label>
    <div className="grid grid-cols-2 gap-2">
      <label className="block text-sm font-bold">O‘rin<input className={field} defaultValue="30" /></label>
      <label className="block text-sm font-bold">Ulush, %<input className={field} defaultValue="50" /></label>
    </div>
    <p className="text-xs text-mute">… tariflar, reja, Telegram guruh, belgilar</p>
    <button className="btn-gold w-full">Saqlash</button>
  </form>
);

export function StaffProfileSample() {
  return (
    <>
      <PageHead title="Profil" />
      <div className="card space-y-2">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-gold-grad font-display text-xl font-bold text-navy">S</span>
          <div className="min-w-0 flex-1">
            <b className="block text-[17px]">Sulton Juraev</b>
            <small className="text-mute">@Sulton_Jurayev · +998 90 *** ** 67</small>
            <div className="mt-1 flex gap-1.5"><Chip tone="bg-navy text-white">Admin</Chip><Chip tone="bg-gold-soft text-gold-text">Ustoz · 2 guruh</Chip></div>
          </div>
          <SheetButton label={<Pencil size={16} aria-hidden />} title="Ma’lumotlarni tahrirlash" className="grid h-9 w-9 place-items-center rounded-xl border border-line">
            <form action={noop} className="space-y-3"><label className="block text-sm font-bold">Ism<input className={field} defaultValue="Sulton Juraev" /></label><button className="btn-gold w-full">Saqlash</button></form>
          </SheetButton>
        </div>
      </div>
      <section className="space-y-2">
        <h2 className="eyebrow">Mening vazifalarim</h2>
        <div className="grid grid-cols-3 gap-2">
          {[["To‘lov", 2], ["So‘rov", 1], ["Shikoyat", 3]].map(([l, n]) => (
            <Link key={l} href="#" className="rounded-[16px] bg-navy px-3 py-3 text-center text-white"><b className="block text-xl text-gold-text">{n}</b><small>{l}</small></Link>
          ))}
        </div>
      </section>
      <section className="space-y-2">
        <h2 className="eyebrow">Mening guruhlarim</h2>
        <ul className="card divide-y divide-line p-0!">
          {[["A+ Kurs · 1-oqim", "24 o‘quvchi · ulush 50%"], ["FAQAT A+", "11 o‘quvchi"]].map(([n, s]) => (
            <li key={n} className="flex items-center gap-3 px-4 py-3"><Users size={18} className="text-gold-text" aria-hidden /><span className="flex-1"><b className="block text-sm">{n}</b><small className="text-mute">{s}</small></span></li>
          ))}
        </ul>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <Link href="#" className="card flex items-center gap-2 py-3! text-sm font-bold"><ClipboardList size={18} className="text-gold-text" aria-hidden />Boshqaruv paneli</Link>
        <Link href="#" className="card flex items-center gap-2 py-3! text-sm font-bold"><Eye size={18} className="text-gold-text" aria-hidden />O‘quvchi rejimi</Link>
      </div>
      <p className="text-center text-xs text-mute">Premium, nishonlar va test natijalari xodim profilida ko‘rsatilmaydi</p>
    </>
  );
}

export function GroupsCrudSample() {
  const rows = [
    { n: "A+ Kurs · 1-oqim", t: "Sulton Juraev", m: "24 / 30", st: ["Qabul ochiq", "bg-ok-soft text-ok"] },
    { n: "FAQAT A+ (1-guruh)", t: "Husan Jurayev", m: "11", st: ["Qabul yopiq", "bg-bg text-mute"] },
    { n: "Sinov guruhi", t: "Sulton Juraev", m: "0", st: ["Bo‘sh", "bg-bg text-mute"] },
  ];
  return (
    <>
      <PageHead title="Guruhlar" sub="Yaratish tepada · har guruhda «…» — tahrir, nusxa, havola, arxiv/o‘chirish"
        action={<SheetButton label={<><Plus size={16} className="mr-1 inline" aria-hidden />Yangi</>} title="Yangi guruh" className="btn-gold shrink-0 px-3.5! py-2! text-sm!"><EditGroup name="" /></SheetButton>} />
      <ul className="card divide-y divide-line p-0!">
        {rows.map((g) => (
          <li key={g.n} className="flex items-center gap-2 px-4 py-3">
            <Link href="#" className="min-w-0 flex-1"><b className="block truncate text-[15px]">{g.n}</b><small className="text-mute">{g.t} · {g.m} o‘quvchi</small></Link>
            <Chip tone={g.st[1]}>{g.st[0]}</Chip>
            <RowMenu items={[
              { label: "Tahrirlash", sheet: <EditGroup name={g.n} />, title: "Guruhni tahrirlash" },
              { label: "Nusxa olish", action: noop, fields: {} },
              { label: "Taklif havolasini nusxalash", copy: "https://aplushuquq.vercel.app/app/qoshilish/abc123" },
              g.m === "0"
                ? { label: "O‘chirish", action: noop, fields: {}, confirm: "Guruh butunlay o‘chiriladi. Rostdan ham?", danger: true }
                : { label: "Arxivlash", action: noop, fields: {}, confirm: "Guruh arxivlanadi (a’zolar saqlanadi). Rostdan ham?", danger: true },
            ]} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function PromoCrudSample() {
  return (
    <>
      <PageHead title="Promo-kodlar" sub="Premium kunlari yoki chegirma %" action={<SheetButton label="+ Yangi" title="Yangi promo-kod" className="btn-gold shrink-0 px-3.5! py-2! text-sm!">
        <form action={noop} className="space-y-3">
          <label className="block text-sm font-bold">Kod<input className={field} placeholder="KUZ2026" /></label>
          <label className="block text-sm font-bold">Turi<select className={field}><option>Bepul Premium — kun</option><option>Chegirma — %</option></select></label>
          <div className="grid grid-cols-2 gap-2"><label className="block text-sm font-bold">Qiymat<input className={field} defaultValue="7" /></label><label className="block text-sm font-bold">Limit<input className={field} placeholder="cheksiz" /></label></div>
          <button className="btn-gold w-full">Yaratish</button>
        </form>
      </SheetButton>} />
      {[["KUZ2026", "+7 kun Premium · 14 / 100 · 31.10 gacha", "Faol", "ok"], ["DARS20", "−20% Dars va Premium · 3 marta", "Faol", "ok"], ["ESKI", "+3 kun · 50 / 50", "Tugagan", "no"]].map(([c, s, l, t]) => (
        <RecordCard key={c} title={<span className="flex items-center justify-between gap-2"><span className="font-mono tracking-wider">{c}</span></span>} sub={s} status={{ label: l, tone: t as "ok" | "no" }}
          actions={<div className="flex w-full items-center justify-between">
            <small className="text-mute">t.me/aplushuquq_bot?start={c}</small>
            <RowMenu items={[
              { label: "Tahrirlash", sheet: <p className="text-sm">… kod formasi</p> },
              { label: "Kim ishlatgan (14)", sheet: <ul className="text-sm"><li>Dilnoza R. · 05.10</li><li>Javohir T. · 06.10</li></ul> },
              { label: "Bot havolasini nusxalash", copy: `https://t.me/aplushuquq_bot?start=${c}` },
              { label: "O‘chirish", action: noop, fields: {}, confirm: "Kod o‘chiriladi. Rostdan ham?", danger: true },
            ]} />
          </div>} />
      ))}
      <p className="text-center text-xs text-mute"><GraduationCap size={12} className="inline" aria-hidden /> Xuddi shu qoida: tariflar, musobaqalar, xabarlar, foydalanuvchilar</p>
    </>
  );
}
