// Faqat ishlab chiqish uchun: Talaba · Ustoz · Admin rejimlari namunasi (docs/ROLLAR.md). Soxta ma'lumot.
// ?v=talaba|dars|ubugun|uguruh|unatija|uvazifa|ukoz|admin|ustozbir
import { AlertTriangle, CheckCircle2, Eye, Link2, Play, RefreshCw, Upload } from "lucide-react";
import { notFound } from "next/navigation";
import { Btn, Card, MODE, Row, Shell } from "./shell";

const U = MODE.ustoz.color;
const A = MODE.admin.color;
const SUB = "Faqat A+ 1-GROUP · 13 o‘quvchi";

function Talaba() {
  return (
    <Shell mode="talaba" tab={0}>
      <section className="bg-hero rounded-[24px] px-6 py-6 text-white">
        <p className="eyebrow">Sulton, imtihongacha</p>
        <p className="mt-2 font-display text-6xl font-bold leading-none">76 <span className="font-sans text-lg font-normal text-slate-300">kun · 23-dekabr</span></p>
      </section>
      <Card title="📖 Bugun: №27 + №28 + №20" right={<span className="text-xs text-mute">talaba sifatida</span>}>
        <p className="text-sm text-mute">2/4 bajarildi · keyingisi: Uy vazifasi</p>
      </Card>
      <div className="card h-28 opacity-40" />
      <p className="px-1 text-center text-xs text-mute">Talaba rejimi — oddiy o‘quvchi ko‘rinishi. Ko‘p rolli odam uchun tepada almashtirgich.</p>
    </Shell>
  );
}

function TalabaDars() {
  return (
    <Shell mode="talaba" tab={3}>
      <h1 className="text-2xl">Faqat A+ 1-GROUP</h1>
      <p className="-mt-2 text-sm text-mute">Siz bu guruhning a’zosisiz — talaba Dars’i</p>
      <section className="overflow-hidden rounded-[22px] border border-gold/50 bg-card">
        <div className="bg-hero px-5 py-4 text-white"><span className="eyebrow">★ Bugungi dars</span><h2 className="mt-1 text-lg font-extrabold">2-modul umumiy takrorlash</h2></div>
        <ul className="divide-y divide-line px-4"><Row left="Kunlik test · 35 savol" sub="23:59 gacha" right="28/35" tone="ok" /><Row left="Uy vazifasi · 50 test + 20 yozma" sub="34/70 javob" right="Davom" tone="gold" /><Row left="Jonli quiz · 21:00" sub="Telegram guruhda" /></ul>
      </section>
    </Shell>
  );
}

function UBugun() {
  return (
    <Shell mode="ustoz" tab={0} sub={SUB}>
      <section className="rounded-[22px] p-5 text-white" style={{ background: `linear-gradient(160deg, ${U}, #0b5d52)` }}>
        <p className="text-[11px] font-bold tracking-[.14em] uppercase opacity-80">Payshanba, 8-oktabr</p>
        <h2 className="mt-1 text-[19px] font-extrabold">2-modul umumiy takrorlash</h2>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[["9/13", "bajardi"], ["3", "qarzdor"], ["21:00", "jonli quiz"]].map(([n, l]) => <div key={l} className="rounded-xl bg-white/15 py-2"><b className="block text-xl">{n}</b><small className="opacity-80">{l}</small></div>)}
        </div>
      </section>
      <Card title={<span className="flex items-center gap-2"><AlertTriangle size={17} className="text-no" />Harakat kerak</span>}>
        <ul className="divide-y divide-line">
          <Row left="3 kishi bugun boshlamagan" sub="Gulmira, Dilorom, SHabnamxon" right="Eslatish" tone="gold" />
          <Row left="2 ta qarz 3 kundan oshgan" sub="Shukurova — 6-okt vazifa" right="Ko‘rish" tone="no" />
          <Row left="To‘lov muddati: 2 kishi, 3 kun qoldi" sub="Xadicha, Nodira" right="Ko‘rish" tone="gold" />
        </ul>
      </Card>
      <Card title="Bugun kim bajardi" right={<span className="text-xs text-mute">9/13</span>}>
        <ul className="divide-y divide-line">
          <Row left="Nodira Abdihamidovna" right="2/2 ✓" tone="ok" /><Row left="Xadicha" right="2/2 ✓" tone="ok" /><Row left="Shaxro‘za Hazratqulova" sub="boshlagan" right="1/2" tone="gold" /><Row left="Gulmira Elmurodova" right="0/2" tone="no" />
        </ul>
      </Card>
      <Card title="🧠 Jonli quiz · 21:00">
        <p className="text-sm text-mute">30 savol avtomatik boshlanadi. Kerak bo‘lsa — hozir boshlash yoki bekor qilish.</p>
        <div className="flex gap-2"><Btn color={U}><Play size={14} className="mr-1 inline" />Hozir boshlash</Btn><span className="flex-1 rounded-[12px] border border-line px-3 py-2.5 text-center text-sm font-bold">Bugun o‘tkazmaslik</span></div>
      </Card>
      <div className="flex items-center justify-center gap-2 rounded-[12px] border-2 border-dashed px-3 py-2.5 text-sm font-bold" style={{ borderColor: U, color: MODE.ustoz.text }}><Eye size={16} /> Talaba ko‘zi bilan ko‘rish</div>
    </Shell>
  );
}

function UGuruh() {
  return (
    <Shell mode="ustoz" tab={1} sub={SUB}>
      <Card title="Telegram ↔ ilova">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-ok-soft p-2"><b className="block text-xl text-ok">10</b><small className="text-mute">ikkalasida</small></div>
          <div className="rounded-xl bg-gold-soft p-2"><b className="block text-xl text-gold-text">3</b><small className="text-mute">faqat TG</small></div>
          <div className="rounded-xl bg-no-soft p-2"><b className="block text-xl text-no">0</b><small className="text-mute">faqat ilova</small></div>
        </div>
        <p className="text-xs text-mute">Ulanmagan: Beknazarova D., Ravshanova S., Dilrabo — 06:00 postida eslatiladi.</p>
        <div className="flex gap-2"><Btn color={U}><RefreshCw size={14} className="mr-1 inline" />Solishtirish</Btn><span className="flex flex-1 items-center justify-center gap-1 rounded-[12px] border border-line px-3 py-2.5 text-sm font-bold"><Link2 size={14} />Havolalar</span></div>
      </Card>
      <Card title="A’zolar · 13" right={<span className="text-xs text-mute">to‘lov · faollik</span>}>
        <ul className="divide-y divide-line">
          <Row left="Nodira Abdihamidovna" sub="8-noyabrgacha · bugun faol" right="•••" />
          <Row left="Xadicha" sub="3 kun qoldi · bugun faol" right="•••" tone="gold" />
          <Row left="Gulmira Elmurodova" sub="8-noyabrgacha · 2 kun oldin" right="•••" />
        </ul>
        <p className="text-xs text-mute">«•••» — profil, xabar yozish, guruhdan chiqarish.</p>
      </Card>
      <Card title="So‘rovlar · 1" right={<span className="text-xs text-mute">chekni admin tasdiqlaydi</span>}>
        <ul className="divide-y divide-line"><Row left="Aziza Karimova" sub="1 oy · 149 000 · chek yuborilgan" right="Adminda" tone="gold" /></ul>
      </Card>
    </Shell>
  );
}

function UNatija() {
  const days = ["Du", "Se", "Ch", "Pa", "Ju"];
  const rows: [string, string[], string, number][] = [
    ["Nodira A.", ["2/2", "2/2", "2/2", "1/2", "–"], "3/3", 142],
    ["Xadicha", ["2/2", "1/2", "2/2", "2/2", "–"], "3/3", 131],
    ["Shaxro‘za H.", ["2/2", "0/2", "1/2", "–", "–"], "2/3", 98],
  ];
  const cls = (s: string) => s === "–" ? "text-mute" : s.startsWith("2") ? "bg-ok-soft text-ok" : s.startsWith("1") ? "bg-gold-soft text-gold-text" : "bg-no-soft text-no";
  return (
    <Shell mode="ustoz" tab={2} sub={SUB}>
      <Card title="Hafta jurnali · reyting" right={<span className="text-xs font-bold" style={{ color: U }}>⬇ Excel</span>}>
        <table className="w-full text-sm">
          <thead><tr className="text-xs text-mute"><th className="text-left">Ism</th>{days.map((d) => <th key={d}>{d}</th>)}<th>Quiz</th><th className="text-right">Ball</th></tr></thead>
          <tbody>{rows.map(([n, c, q, b]) => <tr key={n} className="border-t border-line"><td className="py-1.5">{n}</td>{c.map((s, i) => <td key={i} className="text-center"><span className={`inline-block min-w-8 rounded px-1 text-xs font-bold ${cls(s)}`}>{s}</span></td>)}<td className="text-center">{q}</td><td className="text-right font-bold">{b}</td></tr>)}</tbody>
        </table>
      </Card>
      <Card title="Zaif mavzular">
        <ul className="divide-y divide-line"><Row left="№28 Adliya NIZOMI" sub="guruh o‘rtachasi" right="54%" tone="no" /><Row left="№20 Notariat" right="61%" tone="gold" /><Row left="№35 Mahalliy hokimiyat" right="78%" tone="ok" /></ul>
      </Card>
      <Card title="Jonli quiz davomati · hafta"><p className="text-sm">O‘rtacha 9 kishi / 13 · eng faol: Nodira (3/3)</p></Card>
    </Shell>
  );
}

function UVazifa() {
  return (
    <Shell mode="ustoz" tab={3} sub={SUB}>
      <Card title="Kurs rejasi · 5-hafta">
        <ul className="divide-y divide-line">
          <Row left="Du 5-okt · №27 Sudlar" sub="test + vazifa · ochilgan" right={<CheckCircle2 size={16} />} tone="ok" />
          <Row left="Pa 8-okt · Takrorlash" sub="bugun · 06:00 da ochildi" right="Bugun" tone="gold" />
          <Row left="Ju 9-okt · ★ 2-modul testi" sub="ertaga 06:00 da ochiladi" right="Ertaga" />
        </ul>
      </Card>
      <Card title="Qo‘shimcha topshiriq">
        <p className="text-sm text-mute">Mavzu yoki hujjat tanlang, savollar soni va muddat — guruhga darhol chiqadi.</p>
        <div className="flex gap-2"><Btn color={U}>+ Topshiriq berish</Btn></div>
      </Card>
      <Card title="Materiallar">
        <ul className="divide-y divide-line"><Row left="08-okt · Takrorlash PDF" sub="15 bet" right="✓" tone="ok" /><Row left="09-okt · material yo‘q" right="Yuklash" tone="gold" /></ul>
        <div className="flex items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-line py-2.5 text-sm font-bold text-mute"><Upload size={16} />PDF yuklash</div>
      </Card>
      <Card title="Yozma javoblar · tekshirish" right={<span className="text-xs text-mute">avtomatik baholangan</span>}>
        <ul className="divide-y divide-line"><Row left="4 ta javob «shubhali»" sub="avtomat rad etdi, lekin ma’no yaqin" right="Ko‘rish" tone="gold" /></ul>
      </Card>
    </Shell>
  );
}

function UKoz() {
  return (
    <Shell mode="ustoz" tab={0} sub={SUB}>
      <div className="rounded-[12px] px-3 py-2 text-center text-sm font-bold text-white" style={{ background: U }}>👁 Talaba ko‘zi · faqat ko‘rish · ← Ustozga qaytish</div>
      <TalabaDarsInner />
    </Shell>
  );
}
function TalabaDarsInner() {
  return (
    <section className="overflow-hidden rounded-[22px] border border-gold/50 bg-card">
      <div className="bg-hero px-5 py-4 text-white"><span className="eyebrow">★ Bugungi dars</span><h2 className="mt-1 text-lg font-extrabold">2-modul umumiy takrorlash</h2></div>
      <ul className="divide-y divide-line px-4"><Row left="O‘qish" sub="PDF" /><Row left="Kunlik test · 35 savol" sub="23:59 gacha" /><Row left="Uy vazifasi · 50 test + 20 yozma" sub="23:59 gacha" /><Row left="Jonli quiz · 21:00" /></ul>
    </section>
  );
}

function Admin() {
  return (
    <Shell mode="admin" tab={0}>
      <section className="rounded-[22px] p-5" style={{ background: `linear-gradient(135deg, #c9a227, #e2c15a)`, color: "#0b1f3a" }}>
        <p className="text-[11px] font-bold tracking-[.14em] uppercase">Admin · Bugun</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[["2", "chek kutmoqda"], ["1", "shikoyat"], ["3", "guruh"]].map(([n, l]) => <div key={l} className="rounded-xl bg-white/40 py-2"><b className="block text-xl">{n}</b><small>{l}</small></div>)}
        </div>
      </section>
      <Card title="Chekni tasdiqlash · 2" accent={A}>
        <ul className="divide-y divide-line"><Row left="Aziza Karimova → Faqat A+ 1-GROUP" sub="1 oy · 149 000" right="Tasdiqlash" tone="gold" /><Row left="Jasur A. → Premium" sub="1 oy · 49 000" right="Tasdiqlash" tone="gold" /></ul>
      </Card>
      <Card title="Guruhlar">
        <ul className="divide-y divide-line"><Row left="Faqat A+ 1-GROUP" sub="Ustoz: Sulton Juraev · 13" right="Ustoz ko‘rinishi ›" /><Row left="1-oktabr" sub="13 a’zo" right="›" /></ul>
        <div className="flex gap-2"><Btn color={A}>+ Yangi guruh</Btn></div>
      </Card>
      <p className="px-1 text-center text-xs text-mute">Ustoz admin panelga kirmaydi. Guruhga bosilsa — o‘sha guruhning Ustoz ko‘rinishi ochiladi.</p>
    </Shell>
  );
}

function UstozBir() {
  return (
    <Shell mode="ustoz" tab={0} roles={["ustoz"]}>
      <p className="rounded-[12px] bg-line/40 px-3 py-2 text-center text-sm">Faqat ustoz roli bor odam: almashtirgich yo‘q, ilova to‘g‘ridan-to‘g‘ri Ustoz rejimida ochiladi.</p>
      <Card title="Bugun · Faqat A+ 1-GROUP"><p className="text-sm text-mute">9/13 bajardi · 3 qarzdor · 21:00 jonli quiz</p></Card>
    </Shell>
  );
}

const V = { talaba: Talaba, dars: TalabaDars, ubugun: UBugun, uguruh: UGuruh, unatija: UNatija, uvazifa: UVazifa, ukoz: UKoz, admin: Admin, ustozbir: UstozBir } as const;

export default async function DevRejim({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const C = V[((await searchParams).v ?? "ubugun") as keyof typeof V] ?? UBugun;
  return <C />;
}
