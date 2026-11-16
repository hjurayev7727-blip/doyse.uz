import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { env } from "@/lib/env";
import { formatUzs } from "@/lib/payments";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { CHANNEL } from "@/lib/channel";
import { addSpend, decideMilestone, payoutPartner, setPartner } from "./actions";
import { grantPremium } from "../foydalanuvchilar/actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Manbalar va hamkorlar" };

type Source = { source: string; starts: number; users: number; trial_users: number; mock_users: number; active7: number; paid_users: number; revenue_uzs: number };
type Referrer = {
  user_id: string; full_name: string; telegram_username: string | null; partner: boolean; teacher: boolean; payout: string;
  invited: number; paid: number; days: number; accrued: number; paid_out: number;
};

const LABEL: Record<string, string> = { organic: "To'g'ridan (/start)", sayt: "Saytdan kirish", ref: "Do'st taklifi", sinov: "start=sinov", premium: "start=premium" };
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "—");

export default async function AdminSources({ searchParams }: PageProps<"/admin/manbalar">) {
  const { userId } = await requireRole("admin");
  // 09.10: davr — 7 kun / 30 kun / hammasi (o'sish v2: haftalik voronka)
  const d = String((await searchParams).d ?? "");
  const days = d === "7" ? 7 : d === "30" ? 30 : null;
  const admin = createSupabaseAdmin();
  type WeekRef = { user_id: string; full_name: string; telegram_username: string | null; starts: number; registered: number; active: number; paid: number };
  type Milestone = { id: number; user_id: string; full_name: string; telegram_username: string | null; level: number; status: string; active: number; fast24: number; samename: number; gone: number };
  type Top = { user_id: string; full_name: string; telegram_username: string | null; active: number; total: number };
  const topDays = String((await searchParams).top ?? "") === "30" ? 30 : 7;
  const [ms, top] = await Promise.all([
    admin.rpc("admin_referral_milestones", { p_admin: userId }),
    admin.rpc("admin_ref_top", { p_admin: userId, p_days: topDays }),
  ]);
  const miles = (ms.data ?? []) as Milestone[];
  const tops = (top.data ?? []) as Top[];
  type ChLink = { invite_name: string; joined: number; still: number; gift: number; opened: number; bonus: number; paid: number; revenue_uzs: number };
  const [src, ref, wk, sp, chl] = await Promise.all([
    admin.rpc("admin_source_stats", { p_admin: userId, p_days: days }),
    admin.rpc("admin_referrers", { p_admin: userId }),
    admin.rpc("admin_ref_week", { p_admin: userId, p_days: 7 }),
    admin.from("ads_spend").select("source, amount_uzs").returns<{ source: string; amount_uzs: number }[]>(),
    admin.rpc("admin_channel_links", { p_admin: userId, p_chat: Number(CHANNEL), p_days: days }),
  ]);
  const chLinks = (chl.data ?? []) as ChLink[];
  // 10.10 (Ads voronka): xarajat butun davr bo'yicha — «1 to'lov narxi» faqat «Hammasi» rejimida to'g'ri
  const spend = new Map<string, number>();
  for (const r of sp.data ?? []) spend.set(r.source, (spend.get(r.source) ?? 0) + Number(r.amount_uzs));
  const sources = (src.data ?? []) as Source[];
  const refs = (ref.data ?? []) as Referrer[];
  const week = (wk.data ?? []) as WeekRef[];
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(/^@/, "") ?? "aplushuquq_bot";
  const n = (v: number | string) => Number(v);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manbalar va hamkorlar</h1>
        <p className="mt-1 text-sm text-mute">
          Har bir reklama, kanal yoki video uchun alohida havola bering:{" "}
          <code className="rounded bg-bg px-1.5 py-0.5 font-semibold text-ink">t.me/{bot}?startapp=src_kod</code> (kod — lotin harf, raqam, _).
          Havola to‘g‘ridan Mini App’ni ochadi: foydalanuvchi bepul sinov taklifini ko&apos;radi, manba esa birinchi kirishda saqlanadi.
        </p>
      </div>

      <nav className="flex gap-2 text-sm font-semibold">
        {[["7", "7 kun"], ["30", "30 kun"], ["", "Hammasi"]].map(([v, l]) => (
          <a key={l} href={v ? `?d=${v}` : "?"} className={`rounded-full border px-3 py-1.5 ${d === v ? "border-gold bg-gold-soft text-navy" : "border-line text-mute"}`}>{l}</a>
        ))}
      </nav>

      {/* 10.10 (Ads voronka): reklama xarajatini kiritish. Qoida: 1 to'lov 99 000 so'mdan qimmat — manba to'xtatiladi (qizil). */}
      <form action={addSpend} className="card flex flex-wrap items-end gap-3 text-sm">
        <label className="grid gap-1"><span className="text-mute">Manba kodi</span><input name="source" required placeholder="ads2" className="w-32 rounded-xl border-2 border-line bg-card px-3 py-2" /></label>
        <label className="grid gap-1"><span className="text-mute">Xarajat, so‘m</span><input name="amount" required inputMode="numeric" placeholder="250 000" className="w-36 rounded-xl border-2 border-line bg-card px-3 py-2" /></label>
        <label className="grid flex-1 gap-1"><span className="text-mute">Izoh</span><input name="note" placeholder="10 TON, 11.10" className="rounded-xl border-2 border-line bg-card px-3 py-2" /></label>
        <button className="btn-gold px-4! py-2!">+ Xarajat</button>
      </form>

      <section className="card overflow-x-auto p-0!">
        <table className="w-full min-w-[1000px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-mute">
            <tr className="border-b border-line">
              <th className="px-4 py-3">Manba</th>
              <th className="px-3 py-3 text-right">Botga kirdi</th>
              <th className="px-3 py-3 text-right">Ro&apos;yxatdan o&apos;tdi</th>
              <th className="px-3 py-3 text-right">Sinov olgan</th>
              <th className="px-3 py-3 text-right">Sinov imtihoni</th>
              <th className="px-3 py-3 text-right">7 kunda faol</th>
              <th className="px-3 py-3 text-right">To&apos;ladi</th>
              <th className="px-4 py-3 text-right">Tushum</th>
              <th className="px-3 py-3 text-right">Xarajat</th>
              <th className="px-4 py-3 text-right">1 to&apos;lov narxi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sources.map((s) => (
              <tr key={s.source}>
                <td className="px-4 py-2.5 font-semibold">{LABEL[s.source] ?? `src_${s.source}`}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n(s.starts)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n(s.users)} <span className="text-mute">· {pct(n(s.users), n(s.starts))}</span></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n(s.trial_users)} <span className="text-mute">· {pct(n(s.trial_users), n(s.users))}</span></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n(s.mock_users)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n(s.active7)} <span className="text-mute">· {pct(n(s.active7), n(s.users))}</span></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{n(s.paid_users)} <span className="text-mute">· {pct(n(s.paid_users), n(s.starts))}</span></td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatUzs(n(s.revenue_uzs))}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{spend.has(s.source) ? formatUzs(spend.get(s.source)!) : "—"}</td>
                <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${spend.has(s.source) && (!n(s.paid_users) || spend.get(s.source)! / n(s.paid_users) > 99_000) ? "text-red-600" : ""}`}>
                  {spend.has(s.source) ? (n(s.paid_users) ? formatUzs(Math.round(spend.get(s.source)! / n(s.paid_users))) : "to‘lov yo‘q") : "—"}
                </td>
              </tr>
            ))}
            {!sources.length && (
              <tr><td colSpan={10} className="px-4 py-4 text-mute">Hali ma&apos;lumot yo&apos;q — havolalar ishlatilgach shu yerda chiqadi.</td></tr>
            )}
          </tbody>
        </table>
      </section>

      {/* 28.10 (4-poll): hamkor reklamalari — kanal havolasi bo'yicha voronka (havolalar: npx tsx scripts/kanal-havola.ts <nom>) */}
      <section className="space-y-2">
        <h2 className="text-lg font-bold"><Ico e="📢" /> Kanal havolalari</h2>
        <p className="text-sm text-mute">
          Har hamkorga alohida «so‘rovli» havola: bot so‘rovni darhol tasdiqlaydi va shaxsiy xabarda sovg‘ani yuboradi. «ochiq» — @huquq_juraev orqali to‘g‘ridan kirganlar.
        </p>
        <div className="card overflow-x-auto p-0!">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-mute">
              <tr className="border-b border-line">
                <th className="px-4 py-3">Havola</th>
                <th className="px-3 py-3 text-right">Kirdi</th>
                <th className="px-3 py-3 text-right">Qoldi</th>
                <th className="px-3 py-3 text-right">Sovg‘a DM</th>
                <th className="px-3 py-3 text-right">A+ ni ochdi</th>
                <th className="px-3 py-3 text-right">+3 kun oldi</th>
                <th className="px-3 py-3 text-right">To&apos;ladi</th>
                <th className="px-4 py-3 text-right">Tushum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {chLinks.map((c) => (
                <tr key={c.invite_name}>
                  <td className="max-w-[260px] truncate px-4 py-2.5 font-semibold">{c.invite_name}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{n(c.joined)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{n(c.still)} <span className="text-mute">· {pct(n(c.still), n(c.joined))}</span></td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{n(c.gift)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{n(c.opened)} <span className="text-mute">· {pct(n(c.opened), n(c.joined))}</span></td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{n(c.bonus)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{n(c.paid)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatUzs(n(c.revenue_uzs))}</td>
                </tr>
              ))}
              {!chLinks.length && (
                <tr><td colSpan={8} className="px-4 py-4 text-mute">Hali ma&apos;lumot yo&apos;q — kanalga havola orqali kirishlar shu yerda chiqadi.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 25.10 Huquq oilasi: bosqich sovg'alari — firibgarlik belgilari bilan, sovg'a faqat tasdiqdan keyin */}
      <section className="space-y-2">
        <h2 className="text-lg font-bold"><Ico e="🎁" /> Huquq oilasi sovg‘alari</h2>
        <p className="text-sm text-mute">
          5 faol do‘st — tasdiqlasangiz elektron kitoblar darhol yuboriladi. 10 — foydalanuvchidan manzil so‘raladi, sertifikat va bosma kitobni yuborgach «Yuborildi» ni bosing.
          Qizil belgilar: bir kunda ko‘p faollashuv, takror ismlar, faollashgach qaytmaganlar.
        </p>
        <ul className="card divide-y divide-line p-0!">
          {miles.map((m) => {
            const risk = m.fast24 >= 4 || m.samename > 0 || m.gone * 2 >= m.active;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="text-xl">{m.level === 5 ? "📚" : "🎓"}</span>
                <div className="min-w-0 flex-1">
                  <a href={`/admin/foydalanuvchilar/${m.user_id}`} className="font-semibold hover:underline">{m.full_name}</a>
                  {m.telegram_username && <span className="ml-1.5 text-sm text-mute">@{m.telegram_username}</span>}
                  <p className={`text-xs ${risk ? "font-semibold text-red-600" : "text-mute"}`}>
                    {m.level} bosqich · faol {n(m.active)} · bir kunda eng ko‘p {n(m.fast24)} · takror ism {n(m.samename)} · qaytmagan {n(m.gone)}{risk ? " · ⚠️ tekshiring" : ""}
                  </p>
                </div>
                {m.status === "review" ? (
                  <div className="flex gap-2">
                    {(["approved", "rejected"] as const).map((st) => (
                      <form key={st} action={decideMilestone}>
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="status" value={st} />
                        <button className={`${st === "approved" ? "btn-gold" : "btn-ghost"} px-3! py-1.5! text-sm`}>{st === "approved" ? "✓ Tasdiqlash" : "Rad etish"}</button>
                      </form>
                    ))}
                  </div>
                ) : m.status === "approved" ? (
                  <form action={decideMilestone}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="status" value="sent" />
                    <button className="btn-ghost px-3! py-1.5! text-sm"><Ico e="📦" /> Yuborildi</button>
                  </form>
                ) : (
                  <span className="text-sm text-mute">{m.status === "sent" ? "✅ yuborilgan" : "✕ rad etilgan"}</span>
                )}
              </li>
            );
          })}
          {!miles.length && <li className="px-5 py-4 text-sm text-mute">Hozircha 5 ta faol do‘stga yetgan yo‘q.</li>}
        </ul>
      </section>

      {/* 25.10: faol do'stlar bo'yicha TOP (hafta/oy) — oy oxirida TOP-3 ga sovg'a, kanal e'loni matni */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold"><Ico e="🏅" /> Huquq oilasi TOP — faol do‘stlar</h2>
          {[["7", "7 kun"], ["30", "30 kun"]].map(([v, l]) => (
            <a key={v} href={`?top=${v}${d ? `&d=${d}` : ""}`} className={`rounded-full border px-3 py-1 text-sm font-semibold ${String(topDays) === v ? "border-gold bg-gold-soft text-navy" : "border-line text-mute"}`}>{l}</a>
          ))}
        </div>
        <ol className="card divide-y divide-line p-0!">
          {tops.map((t, i) => (
            <li key={t.user_id} className="flex items-center gap-3 px-5 py-2.5">
              <span className="w-6 text-center font-extrabold text-gold-text">{i + 1}</span>
              <a href={`/admin/foydalanuvchilar/${t.user_id}`} className="min-w-0 flex-1 font-semibold hover:underline">{t.full_name}</a>
              <span className="text-sm text-mute">{n(t.active)} faol · jami {n(t.total)}</span>
            </li>
          ))}
          {!tops.length && <li className="px-5 py-4 text-sm text-mute">Bu davrda faollashgan do‘st yo‘q.</li>}
        </ol>
        {tops.length > 0 && (
          <pre className="card whitespace-pre-wrap text-sm">{`🏅 Huquq oilasining ${topDays === 30 ? "oy" : "hafta"} elchilari!\n\n${tops.slice(0, 3).map((t, i) => `${["🥇", "🥈", "🥉"][i]} ${t.full_name} — ${n(t.active)} ta faol do‘st`).join("\n")}\n\nRahmat, azizlar! Siz Huquq oilasini kattalashtiryapsiz 🤝\nSiz ham haqiqatan kerak bo‘lgan do‘stingizni taklif qiling: har faol do‘st — +3 kun Premium, 5 ta — elektron kitoblar, 10 ta — sertifikat va bosma kitob.`}</pre>
        )}
      </section>

      {/* 09.10 (o'sish v2, poll #3): haftalik «eng ko'p taklif qilgan» — 1-o'ringa 1 oy Premium */}
      <section className="space-y-2">
        <h2 className="text-lg font-bold"><Ico e="🏆" /> Haftaning eng ko‘p taklif qilgani (7 kun)</h2>
        <p className="text-sm text-mute">Hisob — ro‘yxatdan o‘tgan do‘stlar. 1-o‘ringa 1 oy Premium (har dushanba). Kanal e’loni matni — pastda, yuborish sizdan.</p>
        <ol className="card divide-y divide-line p-0!">
          {week.map((w, i) => (
            <li key={w.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="w-6 text-center font-extrabold text-gold-text">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <a href={`/admin/foydalanuvchilar/${w.user_id}`} className="font-semibold hover:underline">{w.full_name}</a>
                {w.telegram_username && <span className="ml-1.5 text-sm text-mute">@{w.telegram_username}</span>}
                <p className="text-xs text-mute">ro‘yxat {n(w.registered)} · faol {n(w.active)} · to‘lagan {n(w.paid)} · /start {n(w.starts)}</p>
              </div>
              {i === 0 && (
                <form action={grantPremium}>
                  <input type="hidden" name="user" value={w.user_id} />
                  <input type="hidden" name="amount" value="1" />
                  <input type="hidden" name="unit" value="oy" />
                  <button className="btn-gold px-3! py-1.5! text-sm"><Ico e="🎁" /> 1 oy Premium berish</button>
                </form>
              )}
            </li>
          ))}
          {!week.length && <li className="px-5 py-4 text-sm text-mute">Bu hafta taklif orqali ro‘yxatdan o‘tgan yo‘q.</li>}
        </ol>
        {week[0] && (
          <pre className="card whitespace-pre-wrap text-sm">{`🏆 Haftaning eng faol elchisi — ${week[0].full_name}!\n${n(week[0].registered)} ta do‘stini A+ ga olib keldi va 1 oy Premium yutdi 🎁\n\nSiz ham do‘stingizni taklif qiling: unga −30%, u Premium olsa — ikkalangizga +7 kun.\nIlovada: Profil → «Do‘stga −30% sovg‘a qiling»`}</pre>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Taklif qilganlar va hamkorlar</h2>
        <p className="text-sm text-mute">
          Oddiy foydalanuvchi: do&apos;sti 10 ta savol yechsa +3 kun, to&apos;lasa ikkalasiga +7 kun. Hamkor (o&apos;qituvchilar avtomatik): har
          to&apos;lovdan 20% — pul yoki Premium kunlari (o&apos;zi botda /dost orqali tanlaydi). Hamkor qilish — Foydalanuvchilar sahifasida.
        </p>
        <ul className="card divide-y divide-line p-0!">
          {refs.map((r) => (
            <li key={r.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{r.full_name || "Ismsiz"}</span>
                  {(r.partner || r.teacher) && <span className="rounded-md bg-ok-soft px-2 py-0.5 text-xs font-bold text-ok">Hamkor{r.teacher ? " (o'qituvchi)" : ""} · {r.payout === "cash" ? "pul" : "Premium"}</span>}
                </span>
                <span className="text-xs text-mute">
                  {r.telegram_username && `@${r.telegram_username} · `}taklif: {n(r.invited)} · to&apos;lagan: {n(r.paid)} · bonus: {n(r.days)} kun
                  {n(r.paid_out) > 0 && ` · to'langan: ${formatUzs(n(r.paid_out))}`}
                </span>
              </span>
              {n(r.accrued) > 0 && (
                <form action={payoutPartner} className="flex items-center gap-2">
                  <input type="hidden" name="user" value={r.user_id} />
                  <b className="tabular-nums">{formatUzs(n(r.accrued))}</b>
                  <button className="btn-primary px-3! py-1.5! text-xs">To&apos;landi</button>
                </form>
              )}
              {!r.teacher && (
                <form action={setPartner}>
                  <input type="hidden" name="user" value={r.user_id} />
                  <input type="hidden" name="on" value={r.partner ? "0" : "1"} />
                  <button className="text-xs font-bold text-cyan-2">{r.partner ? "Hamkorlikdan chiqarish" : "Hamkor qilish"}</button>
                </form>
              )}
            </li>
          ))}
          {!refs.length && <li className="px-5 py-4 text-sm text-mute">Hali hech kim taklif qilmagan.</li>}
        </ul>
      </section>
    </div>
  );
}
