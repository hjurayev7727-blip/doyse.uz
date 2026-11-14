import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { SheetSelect } from "@/components/sheet-select";
import { fmtWhen, serverNow } from "@/lib/dates";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PageHead, RecordCard } from "../_ui/blocks";
import { RowMenu, SheetButton, type MenuItem } from "../_ui/menu";
import { cancelContest, createContest, duplicateContest, giftWinners, replaceContestQuestion, updateContest } from "./actions";

export const metadata: Metadata = { title: "Admin · Musobaqalar" };
// E'lon bot orqali ko'p foydalanuvchiga yuboriladi
export const maxDuration = 300;

type Row = { id: number; title: string; starts_at: string; ends_at: string; is_premium: boolean; finalized: boolean; question_ids: number[]; contest_entries: { count: number }[] };
type Topic = { slug: string; title: string; parent_id: number | null; id: number };

const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2 font-semibold outline-none focus:border-cyan";

/** Musobaqalar: «+ Yangi» (sheet), har birida «…» — tahrir, savollar, nusxa, yakunlash/bekor, sovrin */
export default async function AdminContests({ searchParams }: PageProps<"/admin/musobaqalar">) {
  await requireRole("admin");
  const sp = await searchParams;
  const admin = createSupabaseAdmin();
  const [{ data: rows }, { data: topics }] = await Promise.all([
    admin.from("contests").select("id, title, starts_at, ends_at, is_premium, finalized, question_ids, contest_entries(count)").order("starts_at", { ascending: false }).limit(30).returns<Row[]>(),
    admin.from("topics").select("id, slug, title, parent_id").order("sort").returns<Topic[]>(),
  ]);
  const modules = (topics ?? []).filter((t) => t.parent_id == null);
  const now = serverNow();
  // Boshlanmagan musobaqalar savollari (ko'rish/almashtirish uchun)
  const upcomingIds = [...new Set((rows ?? []).filter((c) => Date.parse(c.starts_at) > now).flatMap((c) => c.question_ids.map(Number)))];
  const { data: qs } = upcomingIds.length
    ? await admin.from("questions").select("id, stem").in("id", upcomingIds).returns<{ id: number; stem: string }[]>()
    : { data: [] as { id: number; stem: string }[] };
  const stem = new Map((qs ?? []).map((q) => [q.id, q.stem]));

  const createForm = (
    <form action={createContest} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-bold sm:col-span-2">Nomi<input name="title" required maxLength={80} placeholder="Shanba blitsi — Konstitutsiya" className={field} /></label>
      <label className="text-sm font-bold">Sana<input name="date" type="date" required className={field} /></label>
      <label className="text-sm font-bold">Boshlanish (Toshkent)<input name="time" type="time" required defaultValue="20:00" className={field} /></label>
      <label className="text-sm font-bold">Davomiyligi (daqiqa)<input name="duration" type="number" min={5} max={180} defaultValue={20} className={field} /></label>
      <label className="text-sm font-bold">Savollar soni<input name="count" type="number" min={5} max={50} defaultValue={20} className={field} /></label>
      <label className="text-sm font-bold sm:col-span-2">Mavzu (ixtiyoriy)
        <SheetSelect name="topic" label="Mavzu (ixtiyoriy)" className={`${field} py-2!`} options={[
          { value: "", label: "Barcha mavzular" },
          ...modules.flatMap((m) => [
            { value: m.slug, label: m.title },
            ...(topics ?? []).filter((t) => t.parent_id === m.id).map((t) => ({ value: t.slug, label: `${m.title} · ${t.title}` })),
          ]),
        ]} />
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="premium" className="accent-cyan-600" /> Faqat Premium</label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="announce" defaultChecked className="accent-cyan-600" /> Botda e&apos;lon qilish</label>
      <button className="btn-gold sm:col-span-2">Yaratish</button>
    </form>
  );

  return (
    <div className="space-y-4">
      <PageHead title="Musobaqalar" sub="Har musobaqada «…» — tahrir, savollar, nusxa, yakunlash, sovrin"
        action={<SheetButton label="+ Yangi" title="Yangi musobaqa" className="btn-gold shrink-0 px-3.5! py-2! text-sm!">{createForm}</SheetButton>} />
      {sp.xato && <p role="alert" className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">Xato: {String(sp.xato)}</p>}
      {sp.yaratildi && <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">Musobaqa yaratildi.{Number(sp.yuborildi) > 0 && ` Botda ${sp.yuborildi} kishiga e'lon qilindi.`}</p>}

      {(rows ?? []).map((c) => {
        const st = Date.parse(c.starts_at), en = Date.parse(c.ends_at);
        const n = c.contest_entries[0]?.count ?? 0;
        const state = now < st ? { label: "Kutilmoqda", tone: "wait" as const } : now < en ? { label: "Ketmoqda", tone: "ok" as const } : { label: c.finalized ? "Yakunlangan" : "Tugagan", tone: "no" as const };
        const local = new Date(st + 5 * 3600_000).toISOString();
        const items: MenuItem[] = [
          { label: "Ko‘rish", href: `/app/musobaqa/${c.id}` },
          ...(now < st ? [
            {
              label: "Tahrirlash", title: "Musobaqani tahrirlash", sheet: (
                <form action={updateContest} className="grid gap-2 sm:grid-cols-2">
                  <input type="hidden" name="id" value={c.id} />
                  <label className="text-sm font-bold sm:col-span-2">Nomi<input name="title" defaultValue={c.title} required maxLength={80} className={field} /></label>
                  <label className="text-sm font-bold">Sana<input name="date" type="date" defaultValue={local.slice(0, 10)} required className={field} /></label>
                  <label className="text-sm font-bold">Vaqt<input name="time" type="time" defaultValue={local.slice(11, 16)} required className={field} /></label>
                  <label className="text-sm font-bold">Daqiqa<input name="duration" type="number" min={5} max={180} defaultValue={Math.round((en - st) / 60000)} className={field} /></label>
                  <button className="btn-gold self-end">Saqlash</button>
                </form>
              ),
            },
            {
              label: `Savollar (${c.question_ids.length})`, title: `${c.title} — savollar`, sheet: (
                <ol className="card divide-y divide-line p-0!">
                  {c.question_ids.map((q, i) => (
                    <li key={q} className="flex items-start gap-2 px-3 py-2.5 text-sm">
                      <b className="w-6 shrink-0 text-mute">{i + 1}.</b>
                      <span className="min-w-0 flex-1">{stem.get(Number(q))?.slice(0, 140) ?? `#${q}`}</span>
                      <form action={replaceContestQuestion}>
                        <input type="hidden" name="id" value={c.id} /><input type="hidden" name="q" value={q} />
                        <button className="shrink-0 text-xs font-bold text-navy dark:text-gold-text">Almashtirish</button>
                      </form>
                    </li>
                  ))}
                </ol>
              ),
            },
          ] : []),
          { label: "Nusxa (keyingi hafta)", action: duplicateContest, fields: { id: c.id } },
          ...(now < en ? [{ label: n ? "Hozir yakunlash" : "Bekor qilish (o‘chirish)", action: cancelContest, fields: { id: c.id }, confirm: n ? "Musobaqa hozir yakunlanadi. Rostdan ham?" : "Musobaqa o‘chiriladi. Rostdan ham?", danger: true }] : []),
          ...(c.finalized ? [{
            label: "G‘olibga sovrin", title: "1-o‘rin egasiga Premium", sheet: (
              <form action={giftWinners} className="flex gap-2">
                <input type="hidden" name="id" value={c.id} />
                <SheetSelect name="days" label="Sovrin" defaultValue="30" className={`${field} py-2!`} options={[7, 14, 30].map((d) => ({ value: String(d), label: `${d} kun Premium` }))} />
                <button className="btn-gold mt-1.5 shrink-0">Berish</button>
              </form>
            ),
          }] : []),
        ];
        return (
          <RecordCard key={c.id} title={<Link href={`/app/musobaqa/${c.id}`}>{c.title}{c.is_premium && " · Premium"}</Link>}
            sub={`${fmtWhen(c.starts_at)} — ${fmtWhen(c.ends_at)} · ${c.question_ids.length} savol · ${n} ishtirokchi`}
            status={state}
            actions={<div className="flex w-full justify-end"><RowMenu label={`${c.title}: amallar`} items={items} /></div>} />
        );
      })}
      {!rows?.length && <p className="card text-sm text-mute">Hali musobaqa yo‘q — «+ Yangi» bosing.</p>}
    </div>
  );
}
