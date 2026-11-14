// Faqat ishlab chiqish uchun: TG guruh ↔ Dars v3 namunasi (docs/KURS-REJA-TG-DARS-v3.md), namuna ma'lumot.
// ?v=kirish|bugun|oqish|quiz|reyting|xato|tg
import { BookOpen, FileText, Flame, Sparkles, TrendingUp, Users } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/app-nav";
import { DayCard, DebtCard, KeyNumbers, RankCard, WeekStrip, type StepView } from "@/app/app/dars/v2/ui";
import { DevHeader } from "../header";
import { TgChat, TgMsg } from "./tg";

const TOPIC = "№34 Fuqarolarning o‘zini o‘zi boshqarish organlari · №35 Mahalliy davlat hokimiyati";
const KEYS = [
  { doc: 34, n: "5 · 33", l: "bob · modda" }, { doc: 34, n: "18", l: "yosh — yig‘inda qatnashish" }, { doc: 34, n: "8", l: "asosiy komissiya" },
  { doc: 34, n: "2/3", l: "kengash kvorumi" }, { doc: 35, n: "5 yil · 2", l: "hokim va Kengash muddati" }, { doc: 35, n: "3 oy", l: "tarqatilsa — saylov" },
];

/** Status qatori: TG va ilovada bir xil — seriya, o'rin, jamoa */
function StatusStrip() {
  return (
    <div className="grid grid-cols-3 gap-2">
      <div className="card px-2! py-2.5! text-center"><Flame size={18} className="mx-auto text-gold-text" aria-hidden /><b className="block text-lg leading-tight">5 kun</b><small className="text-[11px] text-mute">seriya · ❄ 1</small></div>
      <div className="card px-2! py-2.5! text-center"><TrendingUp size={18} className="mx-auto text-ok" aria-hidden /><b className="block text-lg leading-tight">4-o‘rin</b><small className="text-[11px] text-mute">+12% haftada</small></div>
      <div className="card px-2! py-2.5! text-center"><Users size={18} className="mx-auto text-cyan" aria-hidden /><b className="block text-lg leading-tight">Burgut</b><small className="text-[11px] text-mute">jamoa · 2-o‘rin</small></div>
    </div>
  );
}

function steps(opts: { inTg: boolean }): StepView[] {
  return [
    { key: "1", n: 1, title: "O‘qish · kalit raqamlar", sub: "5 daqiqa · PDF ixtiyoriy", state: "done", href: "#" },
    { key: "2", n: 2, title: "Kunlik test · 35 savol", sub: "Bajarildi · 20% takrorlash savollari bilan", state: "done", score: "28/35", href: "#" },
    { key: "3", n: 3, title: "Uy vazifasi · 50 test + 10 yozma", sub: "34/60 javob · 8-oktabr, 23:59 gacha", state: "partial", chip: "Davom", href: "#" },
    opts.inTg
      ? { key: "4", n: 4, title: "Jonli quiz · 21:00 · 30 savol", sub: "Telegram guruhda · ball shu yerga tushadi", state: "live" }
      : { key: "4", n: 4, title: "Jonli quiz · 21:00 · 30 savol", sub: "Guruhga qo‘shiling — havola faqat siz uchun", state: "live", chip: "Qo‘shilish" },
  ];
}

function Kirish() {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-2xl bg-ok-soft px-4 py-3 text-ok">
        <Sparkles size={20} className="mt-0.5 shrink-0" aria-hidden />
        <p className="text-sm"><b className="block">Xush kelibsiz, Madina! Siz «FAQAT A+» guruhidasiz.</b>Telegram guruhdagi holatingiz bilan avtomatik ulandingiz — hech narsa to‘lash yoki bosish shart emas.</p>
      </div>
      <section className="overflow-hidden rounded-[22px] border border-gold/50 bg-card">
        <div className="bg-hero px-5 py-4 text-white">
          <span className="eyebrow">★ 0-kun · 3 daqiqa</span>
          <h2 className="mt-1 text-[19px] font-extrabold">Kurs qanday ishlaydi</h2>
        </div>
        <ol className="divide-y divide-line text-sm">
          <li className="flex gap-3 px-4 py-3"><b className="text-gold-text">06:00</b><span>Bugungi dars ochiladi: kalit raqamlar → kunlik test → uy vazifasi</span></li>
          <li className="flex gap-3 px-4 py-3"><b className="text-gold-text">21:00</b><span>Telegram guruhda jonli quiz — ball shu ilovaga tushadi</span></li>
          <li className="flex gap-3 px-4 py-3"><b className="text-gold-text">Juma</b><span>Modul test, reyting, «Hafta yulduzi» va jamoalar g‘olibi</span></li>
        </ol>
        <div className="space-y-2 border-t border-line p-4">
          <p className="text-xs text-mute">O‘tgan kunlar sizga qarz bo‘lib yozilmaydi — bugundan boshlaysiz.</p>
          <span className="btn-gold w-full">Mini-test · 5 savol bilan boshlash</span>
        </div>
      </section>
      <p className="px-1 text-xs text-mute">Yo‘l: guruhdagi «📚 Darsni ochish» → (Telegram «Ochish» tasdig‘i) → shu sahifa. Jami 1–2 bosish.</p>
    </div>
  );
}

function Bugun({ inTg }: { inTg: boolean }) {
  return (
    <div className="space-y-3">
      <div><h1 className="text-2xl">Faqat A+</h1><p className="text-sm text-mute">Imtihongacha 77 kun · guruhda 18 kishi, bugun 11 tasi bajardi</p></div>
      <StatusStrip />
      <DayCard eyebrow="Bugungi dars" when="Chorshanba, 7-oktabr" topic={TOPIC} steps={steps({ inTg })} />
      <DebtCard items={[{ assignmentId: 1, title: "Seshanba · Uy vazifasi · 50 test + 10 yozma", sub: "Bugun 23:59 gacha — 80% ball · keyin 50%" }]} />
      <WeekStrip title="Shu hafta" sub="5 – 9-oktabr" days={[{ label: "Du", state: "done" }, { label: "Se", state: "late" }, { label: "Ch", state: "today" }, { label: "Pa", state: "future" }, { label: "Ju", state: "test" }]} href="#" />
    </div>
  );
}

function Oqish() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-mute">← Dars</p>
      <div><h1 className="text-2xl">Kalit raqamlar</h1><p className="text-sm text-mute">5 daqiqa · imtihonda eng ko‘p so‘raladiganlari</p></div>
      <KeyNumbers title="№34, №35 · bugungi 6 ta raqam" items={KEYS} />
      <span className="btn-gold w-full">Kunlik testni boshlash ›</span>
      <p className="px-1 text-xs text-mute">Test boshlanishi bilan «o‘qildi» o‘zi belgilanadi.</p>
      <div className="card flex items-center gap-3 py-3! opacity-80">
        <span className="chip-icon"><FileText size={18} strokeWidth={1.7} aria-hidden /></span>
        <span className="flex-1"><b className="block text-sm">To‘liq material (ixtiyoriy)</b><small className="text-mute">№34, №35 + darslik · 32 bet · ilova ichida</small></span>
      </div>
    </div>
  );
}

function Quiz() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-mute">← Dars</p>
      <h1 className="text-2xl">Jonli quiz · 7-oktabr</h1>
      <section className="rounded-[22px] bg-royal p-5 text-white">
        <p className="eyebrow">21:00 · 30 savol · 14 kishi qatnashdi</p>
        <p className="mt-2 text-lg font-bold">Siz qatnasha olmadingiz</p>
        <p className="mt-1 text-sm text-white/75">Hozir shu yerda yeching — davomat hisoblanadi, ball yarmi reytingga qo‘shiladi.</p>
        <span className="btn-gold mt-4 w-full">Ilovada yechish · 30 savol</span>
      </section>
      <RankCard title="Guruh top-10" rows={[{ name: "Madina", pts: "28" }, { name: "Aziz", pts: "26" }, { name: "Sevara", pts: "25" }, { name: "Javohir", pts: "23" }, { name: "Dilnoza", pts: "22" }, { name: "…", pts: "" }]}
        note={<small className="block text-mute">Guruhda faqat top-10 e’lon qilinadi. Har kimga o‘z natijasi va xatolari shaxsan boradi.</small>} />
    </div>
  );
}

function Reyting() {
  const rows = [
    { name: "Madina", pts: "142" }, { name: "Aziz", pts: "131" }, { name: "Sevara", pts: "118" }, { name: "Siz", pts: "112", me: true },
    { name: "Bekzod · mehmon", pts: "54" }, { name: "Javohir", pts: "51" }, { name: "Nodira · mehmon", pts: "26" },
  ];
  return (
    <div className="space-y-3">
      <p className="text-sm text-mute">← Dars</p>
      <h1 className="text-2xl">Reyting · shu hafta</h1>
      <RankCard title="Shaxsiy" me="Siz: 4-o‘rin · 112 ball · o‘tgan haftadan +12%" rows={rows}
        note={<small className="block text-mute">«Mehmon» — Telegram guruhda bor, ilovaga hali kirmagan: faqat jonli quiz bali hisoblanadi. Kirsa — to‘liq hisob.</small>} />
      <section className="card space-y-2">
        <p className="flex items-center gap-2 font-bold"><Users size={17} className="text-cyan" aria-hidden /> Jamoalar musobaqasi</p>
        {[{ n: "Lochin", p: 86 }, { n: "Burgut (siz)", p: 79, me: true }, { n: "Qoplon", p: 64 }, { n: "Sher", p: 58 }].map((t) => (
          <div key={t.n} className="space-y-1">
            <p className={`flex justify-between text-sm ${t.me ? "font-bold text-navy dark:text-gold-text" : ""}`}><span>{t.n}</span><b>{t.p}%</b></p>
            <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gold-grad" style={{ width: `${t.p}%` }} /></div>
          </div>
        ))}
        <small className="block text-mute">Jamoa bali = a’zolarning bajarish foizi o‘rtachasi. Har kim jamoasini tortadi.</small>
      </section>
    </div>
  );
}

function Xato() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm"><b>Kunlik test</b><span className="text-mute">12 / 35</span></div>
      <section className="card space-y-3">
        <p className="text-[15px] leading-snug"><b>12.</b> Kengash sessiyasi vakolatli bo‘lishi uchun qancha deputat ishtirok etishi kerak?</p>
        <ul className="space-y-1.5 text-sm">
          <li className="rounded-lg bg-ok-soft px-3 py-2 font-semibold text-ok">✓ Kamida uchdan ikki qismi</li>
          <li className="rounded-lg bg-no-soft px-3 py-2 text-no">✕ Yarmidan ko‘pi — sizning javobingiz</li>
        </ul>
        <p className="rounded-xl bg-gold-soft/60 px-3 py-2 text-sm">Sessiya deputatlarning <b>kamida 2/3</b> qismi qatnashganda vakolatli; «yarmidan ko‘pi» — qaror qabul qilish uchun ovozlar.<br /><small className="text-mute">📚 Manba: №35 qonun, N-modda (namuna)</small></p>
        <p className="text-xs text-mute">↻ Bu savol «Xatolar to‘plami»ga tushdi — 3 kundan keyin yana so‘raladi.</p>
      </section>
      <div className="card flex items-center gap-3 py-3.5!">
        <span className="chip-icon"><BookOpen size={18} strokeWidth={1.7} aria-hidden /></span>
        <span className="flex-1"><b className="block text-[14.5px]">Xatolar to‘plami · 14 ta</b><small className="text-mute">Bugun 4 tasi takror testga qo‘shildi</small></span>
      </div>
    </div>
  );
}

function Tg() {
  return (
    <div className="space-y-3">
      <TgChat title="FAQAT A+ (1-guruh)" sub="18 a’zo">
        <TgMsg time="06:00" pinned buttons={["📚 Darsni ochish"]}>
          <p><b>☀️ Chorshanba, 7-oktabr · 3-kun</b></p>
          <p>№34 O‘zini o‘zi boshqarish organlari · №35 Mahalliy hokimiyat</p>
          <p>1) Kalit raqamlar · 5 daq<br />2) Kunlik test · 35 savol<br />3) Uy vazifasi · 50 test + 10 yozma — ertaga 23:59<br />4) 21:00 jonli quiz · 30 savol</p>
        </TgMsg>
        <TgMsg time="06:01">📎 07-okt_OQISH.pdf · 08-okt_TAKRORLASH.pdf</TgMsg>
        <TgMsg time="20:00" buttons={["📚 Darsni ochish"]}>
          <p><b>📊 Bugun 11/18 bajardi</b></p>
          <p>🔥 Birinchi tugatganlar: Madina, Aziz, Sevara<br />👥 Jamoalarda: Lochin 86% · Burgut 79%</p>
          <p>Qolganlarga bot shaxsan eslatdi — hali 4 soat bor 💪</p>
        </TgMsg>
        <TgMsg time="20:55">⏰ 5 daqiqadan keyin jonli quiz · 30 savol. Kechikkanlar ilovada yechishi mumkin.</TgMsg>
        <TgMsg time="21:31" buttons={["📈 Natijam va xatolarim", "▶️ O‘tkazib yubordim — ilovada yechish"]}>
          <p><b>🏆 Jonli quiz · 14 kishi qatnashdi</b></p>
          <p>🥇 Madina 28 · 🥈 Aziz 26 · 🥉 Sevara 25<br />4. Javohir 23 · 5. Dilnoza 22 · … 10. Bekzod 17</p>
          <p>Har kimga natijasi shaxsan yuborildi.</p>
        </TgMsg>
      </TgChat>
      <TgChat title="A+ Huquq bot" sub="shaxsiy xabar">
        <TgMsg time="21:31" buttons={["❌ 9 ta xatoni ko‘rish"]}>
          <p><b>Jonli quiz: 21/30 · 6-o‘rin</b></p>
          <p>🔥 Seriya: 5 kun · haftalik ball 112 (4-o‘rin)</p>
        </TgMsg>
        <TgMsg time="20:00" buttons={["📚 Davom etish"]}>
          <p>Uy vazifasi 34/60 — qolgani ~25 daqiqa. Ertaga 23:59 gacha to‘liq ball 🙂</p>
        </TgMsg>
      </TgChat>
    </div>
  );
}



function Ustoz() {
  return <p className="p-6 text-sm">Ustoz paneli Ustoz rejimiga ko‘chdi: <a href="/dev/rejim?v=ubugun" className="font-bold underline">/dev/rejim</a> (docs/ROLLAR.md).</p>;
}

const SCREENS: Record<string, () => ReactNode> = {
  ustoz: Ustoz,
  kirish: Kirish,
  bugun: () => <Bugun inTg />,
  "bugun-tgsiz": () => <Bugun inTg={false} />,
  oqish: Oqish,
  quiz: Quiz,
  reyting: Reyting,
  xato: Xato,
  tg: Tg,
};

export default async function DevDarsV3({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const v = (await searchParams).v ?? "bugun";
  const Screen = SCREENS[v] ?? SCREENS.bugun;
  return (
    <div className="min-h-dvh bg-bg pb-28">
      {v !== "tg" && <DevHeader />}
      <main className="mx-auto max-w-lg p-4"><Screen /></main>
      {v !== "tg" && <BottomNav activePath="/app/dars" />}
    </div>
  );
}
