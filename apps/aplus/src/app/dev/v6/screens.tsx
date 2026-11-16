// v6g namuna ekranlari uchun sun'iy ma'lumot (dizayn/v6g/namuna.html dagi qiymatlar)
import type { ReactNode } from "react";
import { BoshView, type BoshData } from "@/app/app/bosh-view";
import { TayView, type TayData } from "@/app/app/mashq/tay-view";
import { PracticeRunner } from "@/app/app/mashq/s/[id]/runner";
import type { ClientQuestion } from "@/lib/questions";
import { NatijaView } from "@/app/app/mashq/s/[id]/natija/view";
import { APlusView } from "@/app/app/aplus/view";
import { LigaView } from "@/app/app/aplus/liga/view";
import type { News } from "@/lib/news";
import { PremiumHead } from "@/app/app/premium/head";
import { PayForm } from "@/app/app/premium/pay-form";
import { Loyihalar, ProfileId } from "@/app/app/profil/loyihalar";
import { ProfilView, type ProfilData } from "@/app/app/profil/view";
import { projectRows } from "@/lib/loyihalar";
import { NewBadge } from "@/components/v6/new-badge";
import { DayCard, WeekStrip, type StepView } from "@/app/app/dars/v2/ui";
import { Classroom, Envelopes, Kinoteka, Passport, QuestionBox, Race } from "@/components/v8/dars";
import { FriendsCard, ShopCard } from "@/components/v8/social";
import { AnnList, type AnnRow } from "@/app/admin/elonlar/view";
import { AnnForm } from "@/app/admin/elonlar/form";
import { BoshSkeleton } from "@/components/v6/skeleton";
import { PremiumHero, PremiumMini, PremiumMark } from "@/components/v7/kristall";
import { ChannelGate, ChannelLine } from "@/components/v7/channel";

type Screen = { tab?: string; bare?: boolean; render: () => ReactNode };

const bosh: BoshData = {
  firstName: "Dilnoza", greeting: "Xayrli tong", daysLeft: 78, streak: 14, premium: true, week: ["y", "y", "y", "y", "t", "", ""],
  step: { key: "smart", title: "Jinoyat tarkibi", detail: "", done: false }, allDone: false, used: 12, target: 20, leftToday: 8, diag: null,
  gates: { tay: "3 ta zaif mavzu", liga: "4-o‘rin · Kumush", dars: { title: "Jonli quiz", sub: "bugun 21:00" } },
  news: { text: "2-tur chempionat e’lon qilindi", href: "/app/aplus" },
  // v8 maydonlari
  sun: "🌇", night: false, dateText: "yakshanba, 16-noyabr", premiumUntil: "12-mart", examText: "24-dekabr",
  facts: ["14-modda: referendum tashabbusini rad etish to‘g‘risidagi qaror ustidan sudga shikoyat qilinishi mumkin.", "7-modda: Davlat madhiyasi ijro etilganda hozir bo‘lganlar o‘rnidan turib tinglaydi."],
  cal: { past: Array.from({ length: 21 }, (_, i) => ({ d: ((i + 26) % 31) + 1, st: (i % 7 === 3 ? "ms" : "dn") as "ms" | "dn" })), today: 16 },
  rank: { place: 4, sub: "Kumush · ▲ 2" },
  slides: [{ emoji: "🏟️", title: "Yakshanba musobaqasi", sub: "bugun 20:00 · 40 savol", bg: "linear-gradient(120deg,#C22E24,#F0483C)", href: "/app/musobaqa" },
    { emoji: "📰", title: "Saylov kodeksi yangilandi", sub: "8 ta yangi savol", bg: "linear-gradient(120deg,#2477BD,#3D9BE9)", href: "/app/aplus" }],
};

const tay: TayData = {
  grade: "B+", premium: false, limit: 10, planText: "Bepul: bir martada 10 tagacha, kuniga 20 savol.", today: 12, target: "20",
  modules: [
    { title: "Davlat ramzlari va asosiy qonunlar", color: "#2FB866", emoji: "🇺🇿", topics: [
      { slug: "bayroq", title: "Davlat bayrog‘i", total: 24, answered: 22, correct: 20 }, { slug: "gerb", title: "Davlat gerbi", total: 18, answered: 14, correct: 11 },
      { slug: "madhiya", title: "Davlat madhiyasi", total: 15, answered: 15, correct: 15 }, { slug: "nhh", title: "NHH to‘g‘risida", total: 40, answered: 12, correct: 7 }] },
    { title: "Konstitutsiya, saylov va hokimiyat", color: "#F0483C", emoji: "📜", topics: [
      { slug: "konst", title: "Konstitutsiya", total: 120, answered: 65, correct: 40 }, { slug: "saylov", title: "Saylov kodeksi", total: 64, answered: 0, correct: 0 },
      { slug: "ref", title: "Referendum", total: 22, answered: 8, correct: 3 }] },
  ],
  weak: [{ slug: "ref", title: "Referendum", pct: 38 }, { slug: "nhh", title: "NHH to‘g‘risida", pct: 58 }, { slug: "konst", title: "Konstitutsiya", pct: 61 }],
  reviewDue: 12, diagnosticDone: true, dailyResult: "7/10", blitzLeft: 1,
  variants: Array.from({ length: 10 }, (_, i) => ({ number: i + 1, solved: i === 0, locked: i > 0 })),
  dots: [92, 78, 100, 58, 61, null, 38],
};

const qs: ClientQuestion[] = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1, type: "single", difficulty: 2, context: null,
  stem: "Jinoyat sodir etilgan vaqt, joy, usul va vosita jinoyat tarkibining qaysi elementiga kiradi?",
  payload: { options: ["Jinoyat obyekti", "Obyektiv tomon", "Subyektiv tomon", "Jinoyat subyekti"] },
}));
const runner = (ok: boolean, n: number) => (
  <PracticeRunner attemptId="00000000-0000-0000-0000-000000000000" topicTitle="Aqlli mashq · Jinoyat huquqi" questions={qs}
    answeredIds={qs.slice(0, n).map((q) => q.id)} premium aiEnabled={false}
    demo={{
      pick: ok ? 1 : 0, combo: ok ? 5 : 0,
      result: {
        ok: true, correct: ok, score: ok ? 1 : 0, answer: { index: 1 }, usedToday: 14, limit: null,
        explanation: ok ? "Vaqt, joy, usul va vosita — obyektiv tomonning ixtiyoriy belgilari." : "Vaqt, joy, usul va vosita uning ixtiyoriy belgilari.",
        sourceNote: "Manba: Jinoyat huquqi. Umumiy qism",
      },
    }} />
);

const h = (hAgo: number) => new Date(Date.now() - hAgo * 3600_000).toISOString();
const news: News[] = [
  { id: 1, title: "2-tur chempionat — 12-oktabr, 20:00", body: "30 savol, 20 daqiqa. Ro‘yxatdan o‘tish ochiq.", tag: "musobaqa", buttonText: "Qatnashaman", action: "startapp=musobaqa", color: "gold", carousel: true, startsAt: h(1), unread: true },
  { id: 2, title: "Sinov variantlari yangilandi", body: "10 ta variant — sertifikat formatida, izoh va tahlil bilan.", tag: "yangilik", buttonText: "Ko‘rish", action: "/app/imtihon", color: "blue", carousel: true, startsAt: h(2), unread: false },
  { id: 3, title: "Do‘stingizni taklif qiling", body: "Ikkalangizga ham Premium −30%.", tag: "aksiya", buttonText: "Ulashish", action: "/app/profil", color: "green", carousel: true, startsAt: h(3), unread: false },
  { id: 4, title: "Haftalik liga natijalari", body: "Siz Kumush ligada 4-o‘rindasiz. Oltin ligaga 14 ta javob qoldi.", tag: "musobaqa", buttonText: null, action: "/app/aplus/liga", color: "gold", carousel: false, startsAt: h(1.5), unread: true },
  { id: 5, title: "Imtihon sanasi tasdiqlandi", body: "Sertifikat imtihoni — 24-dekabr. Tayyorgarlik rejangiz yangilandi.", tag: "yangilik", buttonText: null, action: null, color: "navy", carousel: false, startsAt: h(2.5), unread: true },
  { id: 6, title: "Yangi mavzu: Ma’muriy javobgarlik", body: "Tayyorlovda 40 ta yangi savol qo‘shildi.", tag: "yangilik", buttonText: null, action: "/app/mashq", color: "green", carousel: false, startsAt: h(17), unread: false },
  { id: 7, title: "Dars guruhlariga qabul", body: "MAGIC va LEADER guruhlarida joylar bor.", tag: "hamkor", buttonText: null, action: "startapp=dars", color: "purple", carousel: false, startsAt: h(24), unread: false },
];
const ligaRows = [["Madina R.", 168], ["Jasur T.", 161], ["Sevara A.", 155], ["Siz", 142], ["Bekzod N.", 138], ["Nilufar K.", 131], ["Otabek S.", 120], ["Kamola Y.", 97], ["Sardor M.", 84], ["Zilola H.", 61]] as const;

const badges = [["first_answer", "Birinchi qadam", true], ["streak_7", "Bir hafta", true], ["answers_500", "500 savol", true], ["streak_30", "Temir iroda", false], ["mock_a_plus", "Maqsad — A+", false], ["perfect_10", "Xatosiz", false]] as const;
const profil: ProfilData = {
  name: "Dilnoza", premium: true, premiumText: "24-dekabrgacha", tier: 1, idText: "HJ-000001", heat: Array.from({ length: 84 }, (_, i) => (i > 40 ? [0, 8, 15, 30, 45, 12, 0][i % 7] : i % 3 ? 0 : 9)), answered: 1248, accuracy: 82, bestStreak: 21, grade: "B+", gradeNote: "kutilayotgan daraja · oxirgi sinov",
  badges: badges.map(([code, title, earned]) => ({ code, title, description: title, earned })),
  settings: [
    { href: "#", icon: "bell", bg: "#FFEBD6", fg: "#C2530A", label: "Eslatma vaqti", value: "20:00" },
    { href: "#", icon: "user", bg: "#F4F3F2", fg: "#726D63", label: "Til", value: "O‘zbekcha" },
    { href: "#", icon: "send", bg: "#E2F6EC", fg: "#0A7549", label: "Telegram", value: "bog‘langan" },
    { href: "#", icon: "help", bg: "#EEF1F6", fg: "#656158", label: "Yordam" },
  ],
};

const darsSteps: StepView[] = [
  { key: "1", n: 1, title: "O‘qish", sub: "PDF material", state: "done", href: "#" },
  { key: "2", n: 2, title: "Kunlik test · 30 savol", sub: "Bajarildi", state: "done", score: "26/30", href: "#" },
  { key: "3", n: 3, title: "Uy vazifasi · 50 test + 20 yozma", sub: "38/70 javob · 23:59 gacha", state: "partial", chip: "Davom", href: "#" },
  { key: "4", n: 4, title: "Jonli quiz · 21:00 · 30 savol", sub: "Telegram guruhda · ball shu yerga tushadi", state: "live" },
];

const t0 = Date.now();
const iso = (hours: number) => new Date(t0 + hours * 3600_000).toISOString();
const anns: AnnRow[] = [
  { id: 1, title: "2-tur chempionat — 12-oktabr, 20:00", tag: "musobaqa", color: "gold", carousel: true, audience: "all", status: "active", starts_at: iso(-5), ends_at: null, views: 1240, clicks: 112, updated_at: iso(-5) },
  { id: 2, title: "Sinov variantlari yangilandi", tag: "yangilik", color: "blue", carousel: true, audience: "all", status: "active", starts_at: iso(-8), ends_at: null, views: 980, clicks: 59, updated_at: iso(-8) },
  { id: 3, title: "Do‘stingizni taklif qiling — −30%", tag: "aksiya", color: "green", carousel: false, audience: "free", status: "active", starts_at: iso(-30), ends_at: null, views: 610, clicks: 24, updated_at: iso(-30) },
  { id: 4, title: "Dars guruhlariga qabul", tag: "yangilik", color: "purple", carousel: false, audience: "free", status: "active", starts_at: iso(20), ends_at: null, views: 0, clicks: 0, updated_at: iso(-2) },
  { id: 5, title: "DOYSE — seminar platformasi", tag: "hamkor", color: "navy", carousel: false, audience: "premium", status: "draft", starts_at: iso(-20), ends_at: null, views: 0, clicks: 0, updated_at: iso(-20) },
];

export const SCREENS: Record<string, Screen> = {
  yuklanish: { tab: "/app", render: () => <BoshSkeleton /> },
  "admin-elonlar": { bare: true, render: () => <AnnList rows={anns} filter="all" now={t0} /> },
  "admin-yangi": {
    bare: true,
    render: () => <AnnForm v={{ title: "2-tur chempionat — 12-oktabr, 20:00", body: "30 savol, 20 daqiqa. Ro‘yxatdan o‘tish ochiq.", tag: "musobaqa", button_text: "Qatnashaman", action: "startapp=musobaqa", color: "gold", carousel: true, audience: "all", starts_at: "2026-10-11T09:00", ends_at: "", status: "draft" }} />,
  },
  dars: {
    tab: "/app/dars",
    render: () => (
      <div className="A sec-dars mx-auto max-w-lg space-y-3" data-live>
        <div className="grp"><span className="ge">M</span><h3>MAGIC guruhi<small>Imtihongacha 74 kun · 8-noyabr gacha to‘langan</small></h3></div>
        <div className="P" data-lg="off"><Classroom group="MAGIC guruhi" board="Jinoyat tarkibi elementlari" sub="Bugungi dars · Juma, 10-oktabr" meId="me"
          mates={["Madina R.", "Jasur T.", "Sevara A.", "Siz", "Bekzod N.", "Aziz K.", "Nodira S."].map((n, i) => ({ userId: n === "Siz" ? "me" : String(i), name: n }))} />
          <Envelopes items={[{ id: 1, title: "Kazus tahlili", sub: "MAGIC · 10 savol", deadline: "bugun 23:59", done: false }, { id: 2, title: "Juma sertifikat testi", sub: "MAGIC · 45 savol", deadline: null, done: true }]} /></div>
        <DayCard eyebrow="Bugungi dars" when="Juma, 10-oktabr" topic="Jinoyat tarkibi elementlari" steps={darsSteps} />
        <div className="P" data-lg="off">
          <Race meId="me" rows={[["Madina R.", 286], ["Jasur T.", 271], ["Sevara A.", 265], ["Siz", 248], ["Bekzod N.", 240]].map(([name, total], i) => ({ userId: name === "Siz" ? "me" : String(i), name: name as string, total: total as number }))} />
          <Passport group="MAGIC" days={["04.11", "05.11", "06.11", "08.11", "10.11", "11.11", "13.11"].map((day, i) => ({ day, ok: i !== 4 }))} />
          <Kinoteka items={[{ day: "13.11", title: "Konstitutsiya: Prezident vakolatlari", n: 2 }, { day: "11.11", title: "Saylov kodeksi: muddatlar", n: 1 }, { day: "10.11", title: "Oila kodeksi: nikoh shartlari", n: 3 }]} />
          <QuestionBox ask={async () => { "use server"; }} vote={async () => { "use server"; }} items={[
            { id: 1, name: "Bekzod", body: "Prokuror protesti bilan taqdimnomaning farqi nima?", answered: true, votes: 7, mine: false, voted: true },
            { id: 2, name: "Anonim", body: "Sudya 70 yoshda ketadimi yoki muddat oxirigacha ishlaydimi?", answered: false, votes: 4, mine: false, voted: false },
          ]} />
        </div>
        <WeekStrip title="Shu hafta" sub="6 – 10-oktabr" days={[{ label: "Du", state: "done" }, { label: "Se", state: "done" }, { label: "Ch", state: "late" }, { label: "Pa", state: "done" }, { label: "Ju", state: "today" }]} href="#" />
      </div>
    ),
  },
  profil: { tab: "/app/profil", render: () => <ProfilView d={profil} social={<>
    <FriendsCard inviteUrl="https://t.me/aplushuquq_bot?startapp=f_ab23cd45" friends={[
      { id: "1", name: "Madina A.", pair: true, streak: 12, todayMe: true, todayThem: true, answered7: 612 },
      { id: "2", name: "Bekzod E.", pair: false, streak: 4, todayMe: true, todayThem: false, answered7: 501 },
      { id: "3", name: "Nilufar Q.", pair: false, streak: 0, todayMe: false, todayThem: false, answered7: 431 },
    ]} />
    <ShopCard coins={580} />
  </>} hub={<>
    <ProfileId no={1283} />
    <Loyihalar rows={projectRows({ profile_no: 1283, apps: [{ app: "aplus", premium: true, until: "2026-12-12T10:00:00Z" }, { app: "ilmiy", premium: false, until: null }] }, "aplus")} />
  </>} /> },
  nishon: {
    tab: "/app/profil",
    render: () => (
      <>
        <ProfilView d={profil} />
        <NewBadge id="dev" preview code="streak_7" title="Bir hafta" description="7 kun ketma-ket shug‘ullandingiz. Odat shakllandi — endi uni uzmang!" earned={3} total={6} />
      </>
    ),
  },
  premium: {
    bare: true,
    render: () => (
      <div className="A sec-aplus mx-auto max-w-2xl space-y-6" data-live>
        <PremiumHead premium={false} sub={null} features={[
          ["Aqlli mashq — cheksiz", "kuniga 10 savol", "✓"], ["10 ta tayyor sinov varianti", "1 ta", "✓"],
          ["Sinovdan keyin to‘liq tahlil", "faqat ball", "✓"], ["AI ustoz", "—", "kuniga 30 ta tushuntirish"],
        ]} />
        <PayForm payme card={null} manualPending={false} plans={[
          { code: "sert", title: "Sertifikatgacha", months: 3, priceUzs: 99000, price: "99 000 so'm" },
          { code: "m1", title: "1 oy", months: 1, priceUzs: 49000, price: "49 000 so'm" },
        ]} />
      </div>
    ),
  },
  aplus: { tab: "/app/aplus", render: () => <APlusView d={{ variants: 10, contest: { id: 7, title: "2-tur chempionat", when: "2-tur · 12-okt", soon: true }, liga: { tier: 1, text: "4-o‘rin · Kumush" }, news, channelMember: false, track: false,
    rows: [[1, "Madina A.", 612], [2, "Javohir T.", 580], [3, "Dilnoza R.", 544], [4, "Siz", 470], [5, "Aziz K.", 452]].map(([rank, name, score]) => ({ rank: rank as number, name: name as string, score: score as number, isMe: name === "Siz" })) }} /> },
  liga: {
    bare: true,
    render: () => <LigaView reset="2 kun 14 soat" l={{ kind: "league", tier: 1, myRank: 4, last: null, rows: ligaRows.map(([name, score], i) => ({ rank: i + 1, name, score, isMe: name === "Siz" })) }} />,
  },
  "liga-zaxira": { bare: true, render: () => <LigaView reset="2 kun 14 soat" l={{ kind: "fallback", myRank: 4, rows: ligaRows.map(([name, score], i) => ({ rank: i + 1, name, score, isMe: name === "Siz" })) }} /> },
  natija: {
    bare: true,
    render: () => (
      <NatijaView d={{
        firstName: "Dilnoza", title: "Jinoyat huquqi", pct: 85, correct: 17, total: 20, duration: "6 daq 12 son", topicSlug: null, mode: "practice", coins: 17,
        lenta: Array.from({ length: 20 }, (_, i) => ![3, 9, 15].includes(i)),
        topics: [{ title: "Jinoyat tarkibi", ok: 9, n: 10 }, { title: "Huquq layoqati", ok: 5, n: 6 }, { title: "Mehnat shartnomasi", ok: 3, n: 4 }],
      }} />
    ),
  },
  "mashq-togri": { bare: true, render: () => runner(true, 13) },
  "mashq-xato": { bare: true, render: () => runner(false, 14) },
  tayyorlov: { tab: "/app/mashq", render: () => <TayView d={tay} /> },
  bosh: { tab: "/app", render: () => <BoshView d={{ ...bosh, premiumCard: <PremiumMini title="Premium a’zo" sub="24-dekabr gacha" pct={null} renew={false} />, top: <PremiumMark on /> }} /> },
  "bosh-premium-7": { tab: "/app", render: () => <BoshView d={{ ...bosh, premiumCard: <PremiumMini title="5 kun qoldi" sub="19-oktabr gacha" pct={17} renew />, top: <PremiumMark on /> }} /> },
  "kanal-darvoza": { tab: "/app/mashq", render: () => <div className="A sec-tay"><ChannelGate /></div> },
  "bosh-bepul": { tab: "/app", render: () => <BoshView d={{ ...bosh, premium: false, channel: <ChannelLine />, premiumCard: <PremiumHero price="49 000 so‘m" offer={null} /> }} /> },
  "bosh-taklif": { tab: "/app", render: () => <BoshView d={{ ...bosh, premium: false, premiumCard: <PremiumHero price="49 000 so‘m" offer={{ code: "DOST30", pct: 30, until: new Date(Date.now() + 5 * 3600_000).toISOString(), price: "34 000 so‘m", full: "49 000 so‘m" }} /> }} /> },
  "bosh-bosh": { tab: "/app", render: () => <BoshView d={{ ...bosh, streak: 0, week: ["", "", "", "", "t", "", ""], step: null, diag: { answered: null, total: 10 } }} /> },
};
