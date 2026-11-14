import { ArrowRight, Lock, Shuffle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GradeBadge, Notice, PageHeader, SectionTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getTemplate } from "@/lib/mock-server";
import { startMockExam, startVariant } from "./actions";

export const metadata: Metadata = { title: "Sinov imtihoni" };

const ERRORS: Record<string, string> = {
  premium: "Bu sinov Premium tarifda ochiq. Bepul tarifda 1-variantni yechishingiz mumkin.",
  questions: "Savollar bazasi sinov uchun yetarli emas (administratorga xabar bering).",
  template: "Sinov shabloni topilmadi.",
  not_found: "Variant topilmadi.",
  server: "Sinovni boshlab bo'lmadi. Qayta urinib ko'ring.",
};

type Row = {
  id: string; started_at: string; finished_at: string | null; scaled_score: number | null; grade: string | null;
  mock_variants: { number: number } | null;
};
type Variant = { id: number; number: number; title: string; is_free: boolean };

const fmtDate = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" });

export default async function MockHome({ searchParams }: PageProps<"/app/imtihon">) {
  const { supabase, profile } = await requireUser();
  const sp = await searchParams;
  const [template, { data: history }, { data: premium }, { data: variants }] = await Promise.all([
    getTemplate(),
    supabase
      .from("attempts")
      .select("id, started_at, finished_at, scaled_score, grade, mock_variants(number)")
      .eq("user_id", profile.id)
      .eq("mode", "mock")
      .order("started_at", { ascending: false })
      .limit(30)
      .returns<Row[]>(),
    supabase.rpc("is_premium"),
    supabase.from("mock_variants").select("id, number, title, is_free").order("number").returns<Variant[]>(),
  ]);

  const rows = history ?? [];
  const open = rows.find((r) => !r.finished_at);
  // Har bir variant bo'yicha eng yaxshi natija
  const best = new Map<number, Row>();
  for (const r of rows) {
    const n = r.mock_variants?.number;
    if (n == null || !r.finished_at) continue;
    const prev = best.get(n);
    if (!prev || Number(r.scaled_score) > Number(prev.scaled_score)) best.set(n, r);
  }
  const error = ERRORS[String(sp.xato ?? "")];

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Milliy sertifikat formatida" title="Sinov imtihoni">
        {template?.duration_min ?? 90} daqiqa · 35 ta yopiq va 10 ta yozma topshiriq · natija 75 ballik shkalada. Savollar
        rasmiy namuna darajasida: kazuslar, hisob-kitoblar, «qaysilari to&apos;g&apos;ri» va moslashtirish.
      </PageHeader>

      {error && (
        <Notice tone="error">
          {error} {sp.xato === "premium" && <Link href="/app/premium" className="font-semibold underline">Premium haqida →</Link>}
        </Notice>
      )}

      {open && (
        <Link href={`/app/imtihon/${open.id}`} className="card flex items-center justify-between gap-4 border-gold! hover:shadow-md">
          <span>
            <span className="eyebrow">Davom etmoqda</span>
            <span className="mt-1 block font-display text-lg font-bold text-navy dark:text-ink">
              {open.mock_variants ? `${open.mock_variants.number}-variant` : "Tasodifiy sinov"} · {fmtDate(open.started_at)}
            </span>
          </span>
          <span className="btn-primary">Davom ettirish <ArrowRight size={17} aria-hidden /></span>
        </Link>
      )}

      <section>
        <SectionTitle>Tayyor variantlar</SectionTitle>
        {(variants ?? []).length === 0 ? (
          <p className="card text-sm text-mute">Variantlar tez orada qo&apos;shiladi.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {variants!.map((v) => {
              const locked = !v.is_free && !premium;
              const b = best.get(v.number);
              return (
                <li key={v.id} className="card flex flex-col gap-4 p-4!">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-xl font-bold text-navy dark:text-ink">{v.number}-variant</p>
                      <p className="mt-0.5 text-xs text-mute">{v.is_free ? "Bepul" : "Premium"} · 45 topshiriq</p>
                    </div>
                    {b ? <GradeBadge grade={b.grade} /> : locked ? <Lock size={18} className="mt-1 text-mute" aria-label="Premium" /> : null}
                  </div>
                  {b && <p className="text-sm text-mute">Eng yaxshi natija: <b className="text-ink">{Number(b.scaled_score)} / 75</b></p>}
                  {locked ? (
                    <Link href="/app/premium" className="btn-ghost mt-auto py-2.5! text-sm!">Premium bilan ochish</Link>
                  ) : (
                    <form action={startVariant} className="mt-auto">
                      <input type="hidden" name="variant" value={v.number} />
                      <button className="btn-primary w-full py-2.5! text-sm!" disabled={Boolean(open)}>{b ? "Qayta yechish" : "Boshlash"}</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shuffle size={22} className="mt-0.5 shrink-0 text-gold-text" aria-hidden />
          <div>
            <p className="font-display text-lg font-bold text-navy dark:text-ink">Tasodifiy sinov</p>
            <p className="text-sm text-mute">Har safar savollar bazasidan yangi to&apos;plam — rasmiy tuzilishda.</p>
          </div>
        </div>
        {premium ? (
          <form action={startMockExam}>
            <button className="btn-ghost" disabled={Boolean(open)}>Boshlash</button>
          </form>
        ) : (
          <Link href="/app/premium" className="btn-ghost"><Lock size={16} aria-hidden /> Premium</Link>
        )}
      </section>

      {rows.length > 0 && (
        <section>
          <SectionTitle>Natijalarim</SectionTitle>
          <ul className="card divide-y divide-line p-0!">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/app/imtihon/${r.id}${r.finished_at ? "/natija" : ""}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-bg">
                  <GradeBadge grade={r.finished_at ? r.grade : null} />
                  <span className="flex-1 text-sm">
                    <b className="font-semibold">{r.mock_variants ? `${r.mock_variants.number}-variant` : "Tasodifiy sinov"}</b>
                    <span className="block text-mute">{fmtDate(r.started_at)}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{r.finished_at ? `${Number(r.scaled_score)} / 75` : "davom etmoqda"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
