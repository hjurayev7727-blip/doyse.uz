// Faqat ishlab chiqish uchun (o'sish v2 namunasi, 09.10): natija lahzasidagi taklif kartalari, avto-sinov banneri,
// «Manbalar» voronkasi va haftalik taklif reytingi — prod bazadagi haqiqiy raqamlar bilan (faqat o'qish).
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefNudge } from "@/components/mini-app/ref-nudge";
import postgres from "postgres";
import { DevHeader } from "../header";

type Src = { source: string; starts: number; users: number; trial_users: number; mock_users: number; active7: number; paid_users: number; revenue_uzs: number };
type Wk = { user_id: string; full_name: string; telegram_username: string | null; starts: number; registered: number; active: number; paid: number };
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "—");

export default async function DevOsish({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  // Namuna: migratsiya 080 dagi funksiyalar bilan bir xil hisob, to'g'ridan-to'g'ri SELECT (prod bazaga yozilmaydi)
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
  const days = sp.d === "7" ? 7 : null;
  const S = (await sql`
    select bs.source, count(*) starts, count(p.id) users,
      count(p.id) filter (where p.trial_used_at is not null) trial_users,
      count(p.id) filter (where exists (select 1 from attempts a where a.user_id = p.id and a.mode = 'mock' and a.finished_at is not null)) mock_users,
      count(p.id) filter (where p.last_active_on >= public.uz_today() - 6) active7,
      count(p.id) filter (where exists (select 1 from payments y where y.user_id = p.id and y.status = 'paid' and not coalesce(y.fake, false))) paid_users,
      coalesce(sum((select sum(y.amount_uzs) from payments y where y.user_id = p.id and y.status = 'paid' and not coalesce(y.fake, false))), 0) revenue_uzs
    from bot_starts bs left join profiles p on p.telegram_id = bs.telegram_id
    where ${days}::int is null or bs.created_at >= now() - make_interval(days => ${days}::int)
    group by bs.source order by count(*) desc`) as unknown as Src[];
  const W = (await sql`
    select r.id user_id, r.full_name, r.telegram_username, count(*) starts, count(f.id) registered,
      count(f.id) filter (where f.last_active_on >= public.uz_today() - 6) active,
      count(f.id) filter (where exists (select 1 from payments y where y.user_id = f.id and y.status = 'paid' and not coalesce(y.fake, false))) paid
    from bot_starts s join profiles r on r.id = s.referrer left join profiles f on f.telegram_id = s.telegram_id and f.id <> r.id
    where s.created_at >= now() - interval '7 days' group by r.id, r.full_name, r.telegram_username having count(f.id) > 0
    order by 5 desc, 6 desc, 7 desc limit 20`) as unknown as Wk[];
  await sql.end();
  const n = Number;
  return (
    <div className="min-h-dvh bg-bg pb-16">
      <DevHeader />
      <main className="mx-auto max-w-3xl space-y-6 p-4">
        <h2 className="text-lg font-bold">1) Diagnostika natijasi — avto-sinov + taklif</h2>
        <section className="rounded-[20px] border border-gold/60 bg-gold-soft p-4">
          <p className="font-extrabold text-navy dark:text-ink">🎁 Sizga 3 kun Premium ochildi</p>
          <p className="mt-1 text-sm text-mute">Zaif mavzularingiz aniqlandi. 3 kun davomida cheksiz aqlli mashq, barcha 10 variant va blits — bepul.</p>
          <Link href="/app/mashq" className="btn-gold mt-3 w-full">Aqlli mashqni boshlash</Link>
        </section>
        <RefNudge kind="diag" refId="x" label="Natijamni do‘stlarga yuborish" />

        <h2 className="text-lg font-bold">2) Sinov imtihoni natijasi — taklif</h2>
        <RefNudge kind="mock" refId="x" label="Ballimni do‘stlarga yuborish" />

        <h2 className="text-lg font-bold">3) Admin → Manbalar ({days ? "7 kun" : "hammasi"}) — haqiqiy raqamlar</h2>
        <section className="card overflow-x-auto p-0!">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-mute">
              <tr className="border-b border-line">
                <th className="px-4 py-3">Manba</th><th className="px-3 py-3 text-right">Botga kirdi</th><th className="px-3 py-3 text-right">Ro‘yxat</th>
                <th className="px-3 py-3 text-right">Sinov olgan</th><th className="px-3 py-3 text-right">Sinov imtihoni</th><th className="px-3 py-3 text-right">7 kunda faol</th>
                <th className="px-3 py-3 text-right">To‘ladi</th><th className="px-4 py-3 text-right">Tushum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {S.slice(0, 10).map((s) => (
                <tr key={s.source}>
                  <td className="px-4 py-2.5 font-semibold">src_{s.source}</td>
                  <td className="px-3 py-2.5 text-right">{n(s.starts)}</td>
                  <td className="px-3 py-2.5 text-right">{n(s.users)} <span className="text-mute">· {pct(n(s.users), n(s.starts))}</span></td>
                  <td className="px-3 py-2.5 text-right">{n(s.trial_users)} <span className="text-mute">· {pct(n(s.trial_users), n(s.users))}</span></td>
                  <td className="px-3 py-2.5 text-right">{n(s.mock_users)}</td>
                  <td className="px-3 py-2.5 text-right">{n(s.active7)} <span className="text-mute">· {pct(n(s.active7), n(s.users))}</span></td>
                  <td className="px-3 py-2.5 text-right">{n(s.paid_users)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{n(s.revenue_uzs).toLocaleString("ru-RU")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <h2 className="text-lg font-bold">4) Haftaning eng ko‘p taklif qilgani</h2>
        <ol className="card divide-y divide-line p-0!">
          {W.slice(0, 5).map((w, i) => (
            <li key={w.user_id} className="flex items-center gap-3 px-5 py-3">
              <span className="w-6 text-center font-extrabold text-gold-text">{i + 1}</span>
              <div className="min-w-0 flex-1"><b>{w.full_name}</b><p className="text-xs text-mute">ro‘yxat {n(w.registered)} · faol {n(w.active)} · to‘lagan {n(w.paid)} · /start {n(w.starts)}</p></div>
              {i === 0 && <span className="btn-gold px-3! py-1.5! text-sm">🎁 1 oy Premium berish</span>}
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
