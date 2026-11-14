// Faqat ishlab chiqish uchun: Dars tabi v2 — haqiqiy komponentlar, namuna ma'lumot (qo'llanma rasmlari uchun).
// ?v=bugun|oqish|vazifa|quiz|hafta|bosh
import { BookOpen, FileText, Send } from "lucide-react";
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/app-nav";
import { DayCard, DebtCard, HomeTeaser, KeyNumbers, LinkRow, RankCard, WeekStrip } from "@/app/app/dars/v2/ui";
import type { ClientQuestion } from "@/lib/questions";
import { DevHeader } from "../header";
import { OpenDemo } from "./open-demo";

const KEYS = [
  { doc: 34, n: "5 · 33", l: "bob · modda" }, { doc: 34, n: "18", l: "yosh — yig‘inda qatnashish" }, { doc: 34, n: "8", l: "asosiy komissiya" },
  { doc: 34, n: "2/3", l: "kengash kvorumi" }, { doc: 35, n: "5 yil · 2", l: "hokim va Kengash muddati" }, { doc: 35, n: "3 oy", l: "tarqatilsa — saylov" },
];
const TOP = [{ name: "Madina", pts: "142" }, { name: "Aziz", pts: "131" }, { name: "Sevara", pts: "118" }, { name: "Siz", pts: "112", me: true }, { name: "Javohir", pts: "97" }];

function Bugun() {
  return (
    <div className="space-y-3">
      <div><h1 className="text-2xl">Faqat A+</h1><p className="text-sm text-mute">Imtihongacha 77 kun</p></div>
      <DayCard eyebrow="Bugungi dars" when="Chorshanba, 7-oktabr" topic="№34 Fuqarolarning o‘zini o‘zi boshqarish organlari · №35 Mahalliy davlat hokimiyati" steps={[
        { key: "1", n: 1, title: "O‘qish", sub: "PDF · kalit raqamlar", state: "done", href: "#" },
        { key: "2", n: 2, title: "Kunlik test · 35 savol", sub: "Bajarildi", state: "done", score: "28/35", href: "#" },
        { key: "3", n: 3, title: "Uy vazifasi · 50 test + 20 yozma", sub: "34/70 javob · 8-oktabr, 23:59 gacha", state: "partial", chip: "Davom", href: "#" },
        { key: "4", n: 4, title: "Jonli quiz · 21:00", sub: "Telegram guruhda · natija shu yerda chiqadi", state: "live" },
      ]} />
      <DebtCard items={[{ assignmentId: 1, title: "Seshanba, 6-oktabr · Uy vazifasi · 50 test + 20 yozma", sub: "Muddat o‘tgan: 7-oktabr, 23:59 · ball yarmi yoziladi" }]} />
      <WeekStrip title="Shu hafta" sub="5-oktabr – 9-oktabr" days={[{ label: "Du", state: "done" }, { label: "Se", state: "late" }, { label: "Ch", state: "today" }, { label: "Pa", state: "future" }, { label: "Ju", state: "test" }]} href="#" />
      <RankCard title="Guruh reytingi · hafta" href="#" me="Siz: 4-o‘rin · 112 ball · 1-o‘ringa 30 ball" rows={TOP} />
      <LinkRow href="#" icon={<BookOpen size={19} strokeWidth={1.7} aria-hidden />} title="O‘tgan kunlar" sub="Materiallar, natijalar, kalit raqamlar" />
      <div className="card flex items-center gap-3 py-3.5!">
        <span className="chip-icon"><Send size={18} strokeWidth={1.8} aria-hidden /></span>
        <span className="flex-1"><b className="block text-[14.5px]">Telegram guruhga qo‘shilish</b><small className="text-mute">Yopiq guruh · havola faqat siz uchun</small></span>
      </div>
    </div>
  );
}

function Oqish() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-mute">← Dars</p>
      <div><h1 className="text-2xl">O‘qish</h1><p className="text-sm text-mute">Chorshanba, 7-oktabr · №34 + №35</p></div>
      <div className="card flex items-center gap-3 py-3.5!">
        <span className="chip-icon"><FileText size={19} strokeWidth={1.7} aria-hidden /></span>
        <span className="min-w-0 flex-1"><b className="block text-[14.5px]">O‘qish: №34, №35 + darslik 31–32-dars (32 bet)</b><small className="text-mute">PDF · ochish</small></span>
      </div>
      <KeyNumbers title="Kalit raqamlar · №34, №35" items={KEYS} />
      <p className="px-1 text-xs text-mute">Kalit raqamlar — imtihonda eng ko‘p so‘raladigan son, muddat va ulushlar. Testdan oldin bir marta ko‘zdan kechiring.</p>
      <span className="btn-gold w-full">✓ O‘qidim — keyingi qadamga</span>
    </div>
  );
}

const OPEN_Q = { id: 1, type: "open", stem: "Fuqarolar yig‘inining mas’ul kotibi fuqarolar yig‘ini raisining taqdimiga ko‘ra qaysi organ tomonidan tasdiqlanadi? (Qisqa javob yozing.)", context: null, payload: { kind: "text" }, difficulty: 2 } as unknown as ClientQuestion;

function Vazifa() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm"><b>Vazifa</b><span className="text-mute">52 / 70</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full w-[74%] rounded-full bg-gold-grad" /></div>
      <p className="text-xs text-mute">50 ta test tugadi · endi yozma qism (imtihonning 36–45-topshiriqlari formati)</p>
      <OpenDemo q={OPEN_Q} text="Fuqarolar yig‘ini" />
      <span className="btn-primary w-full">Keyingi savol ›</span>
    </div>
  );
}

function Quiz() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-mute">← Dars</p>
      <h1 className="text-2xl">Jonli quiz</h1>
      <section className="rounded-[22px] bg-royal p-5 text-white">
        <p className="eyebrow">Telegram guruhda · 30 savol</p>
        <div className="mt-2 flex items-end gap-4">
          <b className="text-5xl font-black text-gold-text">24<small className="text-xl text-white/70">/30</small></b>
          <span className="pb-1 text-sm"><b className="block text-lg">3-o‘rin</b>14 kishi ichida · 80%</span>
        </div>
        <p className="mt-2 text-xs text-white/70">✓ Davomat hisoblandi (30/30 javob)</p>
      </section>
      <RankCard title="Guruh top-10" rows={[{ name: "Madina", pts: "28" }, { name: "Aziz", pts: "26" }, { name: "Siz", pts: "24", me: true }, { name: "Sevara", pts: "23" }, { name: "Javohir", pts: "21" }]} />
      <section className="card space-y-3">
        <p className="font-bold">Xatolar ustida ishlash · 6 ta</p>
        <p className="text-xs text-mute">Bu ko‘rib chiqish reytingga kirmaydi. Javobni ko‘rish uchun savolni bosing.</p>
        <div className="rounded-xl border border-line p-3 text-[14.5px] leading-snug"><b>18.</b> Kengash sessiyasi vakolatli bo‘lishi uchun qancha deputat ishtirok etishi kerak?
          <ul className="mt-2 space-y-1 text-sm"><li className="rounded-lg bg-ok-soft px-2 py-1 font-semibold text-ok">✓ Kamida uchdan ikki qismi</li><li className="rounded-lg bg-no-soft px-2 py-1 text-no">✕ Yarmidan ko‘pi</li></ul>
        </div>
      </section>
    </div>
  );
}

function Hafta() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-mute">← Dars</p>
      <h1 className="text-2xl">Hafta va reyting</h1>
      <WeekStrip title="Shu hafta" sub="5-oktabr – 9-oktabr" days={[{ label: "Du", state: "done" }, { label: "Se", state: "partial" }, { label: "Ch", state: "today" }, { label: "Pa", state: "future" }, { label: "Ju", state: "test" }]} />
      <p className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-mute"><span>✓ bajarildi</span><span>½ qisman yoki kechikkan</span><span>! qarz</span><span>★ juma testi</span></p>
      <RankCard title="Guruh reytingi · shu hafta" me="Siz: 4-o‘rin · 112 ball · 1-o‘ringa 30 ball" rows={TOP}
        note={<small className="block text-mute">Ball = kurs topshiriqlaridagi to‘g‘ri javoblar (kechikkan — yarmi) + jonli quizdagi to‘g‘ri javoblar. Juma 20:00 da guruhga e’lon qilinadi.</small>} />
    </div>
  );
}

const SCREENS = { bugun: Bugun, oqish: Oqish, vazifa: Vazifa, quiz: Quiz, hafta: Hafta } as const;

export default async function DevDarsV2({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const v = (await searchParams).v ?? "bugun";
  if (v === "bosh") {
    return (
      <div className="min-h-dvh bg-bg pb-28">
        <DevHeader />
        <main className="mx-auto max-w-lg space-y-3 p-4">
          <section className="bg-hero rounded-[24px] px-6 py-7 text-white">
            <p className="eyebrow">Imtihongacha</p>
            <p className="mt-2 font-display text-6xl font-bold leading-none">77 <span className="font-sans text-lg font-normal text-slate-300">kun · 23-dekabr</span></p>
          </section>
          <HomeTeaser topic="Bugun: №34 + №35" sub="2/4 bajarildi · keyingisi: Uy vazifasi" />
          <div className="card h-32 opacity-40" />
        </main>
        <BottomNav activePath="/app" />
      </div>
    );
  }
  const Screen = SCREENS[v as keyof typeof SCREENS] ?? Bugun;
  return (
    <div className="min-h-dvh bg-bg pb-28">
      <DevHeader />
      <main className="mx-auto max-w-lg p-4"><Screen /></main>
      <BottomNav activePath="/app/dars" />
    </div>
  );
}
