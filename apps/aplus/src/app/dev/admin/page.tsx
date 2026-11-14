// Faqat ishlab chiqish uchun: yangi admin panel namunasi (soxta ma'lumot). ?v=bugun|pul|odamlar|kontent|yana|xabar
import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilterChips, LinkList, PageHead, RecordCard, StatGroup, TodayTasks } from "@/app/admin/_ui/blocks";
import { AdminBottomNav } from "@/app/admin/_ui/nav";
import { tabsFor } from "@/app/admin/_ui/sections";
import { Logo } from "@/components/logo";
import { GroupsCrudSample, PromoCrudSample, StaffProfileSample } from "./crud";
import { GroupSample, NewGroupSample, StaffSample, UserProfileSample } from "./manage";

const PATH = { bugun: "/admin", pul: "/admin/tolovlar", odamlar: "/admin/odamlar", kontent: "/admin/kontent", yana: "/admin/yana", xabar: "/admin/xabar", profil: "/admin/foydalanuvchilar", guruh: "/admin/guruhlar", yangi: "/admin/guruhlar", xodim: "/admin/xodimlar", xprofil: "/admin", guruhlar: "/admin/guruhlar", promo: "/admin/promo" } as const;

export default async function DevAdmin({ searchParams }: { searchParams: Promise<{ v?: string; rol?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const v = (sp.v && sp.v in PATH ? sp.v : "bugun") as keyof typeof PATH;
  const role = sp.rol ?? "admin";
  const tabs = tabsFor(role);
  const tab = (k: string) => tabs.find((t) => t.key === k);
  const counts = { payments: 2, requests: 1, reports: 3 };

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-20 border-b border-line bg-card">
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="flex items-center gap-2">
            <Logo href="#" tone="dark" />
            <span className="flex items-center gap-1 rounded-[8px] bg-navy px-1.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-gold-text"><ShieldCheck size={12} aria-hidden />Admin</span>
          </span>
          <Link href="#" className="flex items-center gap-1 rounded-[9px] border border-line px-2.5 py-1.5 text-[12px] font-bold"><ArrowLeft size={14} aria-hidden />Ilovaga</Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 pt-5 pb-28">
        <p className="rounded-xl bg-amber-soft px-4 py-2 text-xs font-semibold">
          NAMUNA · rol: {role} ·{" "}
          {["admin", "teacher", "author"].map((r) => <Link key={r} href={`?v=${v}&rol=${r}`} className="mx-1 underline">{r}</Link>)}
        </p>

        {v === "bugun" && (
          <>
            <PageHead title="Bugun" sub="Seshanba, 7-oktabr · 15:20" />
            <section className="space-y-2">
              <h2 className="eyebrow">Bugun qilish kerak</h2>
              <TodayTasks tasks={[
                { key: "payments", count: role === "admin" ? 2 : 0, href: "#", oldest: "3 soat oldin" },
                { key: "requests", count: role !== "author" ? 1 : 0, href: "#", oldest: "40 daqiqa oldin" },
                { key: "reports", count: role !== "teacher" ? 3 : 0, href: "#" },
              ]} />
            </section>
            {role === "admin" && (
              <>
                <StatGroup title="Odamlar · bugun" stats={[
                  { label: "Faol", value: 129, sub: "kecha 117" },
                  { label: "Yangi", value: 26, sub: "11 tasi tanishtiruvda", tone: "gold" },
                  { label: "Jami", value: "2 418" },
                  { label: "Premium faol", value: 64, tone: "ok" },
                ]} />
                <StatGroup title="Daromad" stats={[
                  { label: "Bugun", value: "129 000", sub: "so‘m · 1 to‘lov" },
                  { label: "Shu oy", value: "1 742 000", sub: "so‘m · 14 to‘lov", tone: "ok" },
                  { label: "Stars", value: "0⭐", sub: "shu oy" },
                  { label: "Dars (guruh)", value: "600 000", sub: "so‘m · 1 kishi" },
                ]} />
                <StatGroup title="Faollik · bugun" stats={[
                  { label: "Javoblar", value: "4 120" },
                  { label: "Testlar", value: 214, sub: "tugatilgan 171" },
                  { label: "Kunlik test", value: 58 },
                  { label: "Blits", value: 3 },
                ]} />
                <StatGroup title="Konversiya · 30 kun" stats={[
                  { label: "Bepul → Premium", value: "3,1%", sub: "47 / 1 512" },
                  { label: "Tanishtiruv tugadi", value: "78%", sub: "yangi kelganlardan" },
                  { label: "Dars so‘rovi → to‘lov", value: "1 / 3" },
                  { label: "Premium uzaytirish", value: "41%" },
                ]} />
              </>
            )}
          </>
        )}

        {v === "pul" && (
          <>
            <PageHead title="To‘lovlar" sub="Chekni bank ilovasi bilan solishtirib tasdiqlang" action={<Link href="#" className="shrink-0 whitespace-nowrap text-sm font-bold text-navy">Tariflar ›</Link>} />
            <FilterChips active="pending" items={[
              { value: "pending", label: "Kutilmoqda", count: 2, href: "#" },
              { value: "paid", label: "Tasdiqlangan", count: 41, href: "#" },
              { value: "rejected", label: "Rad etilgan", count: 6, href: "#" },
              { value: "stars", label: "Stars", count: 0, href: "#" },
            ]} />
            <input placeholder="Ism, @username yoki to‘lov raqami" className="w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 text-sm font-semibold outline-none" />
            {[
              { n: "Dilnoza R.", u: "@dilnoza_r", what: "Premium · Imtihongacha", sum: "129 000 so‘m", t: "bugun 12:14", id: 61 },
              { n: "Javohir T.", u: "@javohir_t", what: "Dars · 1 oy", sum: "300 000 so‘m", t: "bugun 14:40", id: 62 },
            ].map((p) => (
              <RecordCard key={p.id} title={p.n} sub={`${p.u} · #${p.id} · ${p.t}`} status={{ label: "Kutilmoqda", tone: "wait" }}
                actions={<>
                  <button className="btn-primary flex-1 py-2.5! text-sm!">Tasdiqlash</button>
                  <button className="btn-ghost py-2.5! text-sm! text-no!">Rad etish…</button>
                </>}>
                <div className="flex items-center gap-3">
                  <span className="grid h-20 w-16 shrink-0 place-items-center rounded-lg border border-line bg-bg text-[10px] font-bold text-mute">CHEK</span>
                  <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                    <dt className="text-mute">Nima</dt><dd className="font-semibold">{p.what}</dd>
                    <dt className="text-mute">Summa</dt><dd className="font-extrabold">{p.sum}</dd>
                    <dt className="text-mute">Usul</dt><dd>Qo‘lda · karta</dd>
                  </dl>
                </div>
              </RecordCard>
            ))}
          </>
        )}

        {(v === "odamlar" || v === "kontent" || v === "yana") && tab(v) && (
          <>
            <PageHead title={tab(v)!.label} />
            <LinkList links={tab(v)!.links} counts={counts} />
            {v === "yana" && (
              <Link href="#" className="card flex items-center gap-2 font-bold"><ArrowLeft size={16} aria-hidden />Ilovaga qaytish</Link>
            )}
          </>
        )}

        {v === "profil" && <><PageHead title="Foydalanuvchi" sub="← Foydalanuvchilar" /><UserProfileSample /></>}
        {v === "guruh" && <><PageHead title="Guruh" sub="← Guruhlar" /><GroupSample /></>}
        {v === "yangi" && <><PageHead title="Yangi guruh" /><NewGroupSample /></>}
        {v === "xodim" && <StaffSample />}
        {v === "xprofil" && <StaffProfileSample />}
        {v === "guruhlar" && <GroupsCrudSample />}
        {v === "promo" && <PromoCrudSample />}

        {v === "xabar" && (
          <>
            <PageHead title="Ommaviy xabar" sub="Avval o‘zingizga namuna keladi, keyin tasdiqlaysiz" />
            <div className="card space-y-3">
              <label className="block text-sm font-bold">Kimga
                <select className="mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 font-semibold">
                  <option>Hammaga (botni bloklamaganlar) — 2 214</option><option>Faqat bepul — 2 150</option><option>Faqat Premium — 64</option>
                  <option>3 kundan beri kirmaganlar — 812</option><option>Tanishtiruvni tugatmaganlar — 340</option>
                </select>
              </label>
              <label className="block text-sm font-bold">Matn
                <textarea rows={5} className="mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 font-normal" defaultValue={"Bugun 21:00 da jonli quiz! 🏆\nG‘oliblarga 1 oy Premium."} />
              </label>
              <label className="block text-sm font-bold">Tugma (ixtiyoriy)
                <input className="mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 font-semibold" defaultValue="Ishtirok etish → /app/musobaqa" />
              </label>
              <div className="grid gap-2">
                <button className="btn-ghost w-full">1 · O‘zimga namuna yuborish</button>
                <button className="btn-gold w-full opacity-50" disabled>2 · 2 214 kishiga yuborish</button>
                <p className="text-center text-xs text-mute">Namuna kelgach yoqiladi · bir kishiga ikki marta yuborilmaydi</p>
              </div>
            </div>
            <h2 className="eyebrow">Oxirgi xabarlar</h2>
            <RecordCard title="«Musobaqa 1 soatdan keyin…»" sub="06.10 · 19:00 · Hammaga" status={{ label: "1 987 / 2 201", tone: "ok" }} />
          </>
        )}

        <p className="flex flex-wrap gap-2 text-xs">
          {Object.keys(PATH).map((k) => <Link key={k} href={`?v=${k}&rol=${role}`} className={`rounded-full border px-2.5 py-1 font-bold ${v === k ? "bg-navy text-white" : "border-line"}`}>{k}</Link>)}
        </p>
      </main>
      <AdminBottomNav tabs={tabs} activePath={PATH[v]} badges={role === "admin" ? { bugun: 6, pul: 2, odamlar: 1, kontent: 3 } : role === "teacher" ? { odamlar: 1 } : { kontent: 3 }} />
    </div>
  );
}
