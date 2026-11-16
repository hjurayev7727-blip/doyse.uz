import { RefNudge } from "@/components/mini-app/ref-nudge";
import { Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ReviewList, type ReviewAnswer } from "@/components/question/review-list";
import { SectionTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { planLabel, type Breakdown, type Grade, type PlanItem } from "@/lib/mock";
import { scriptOf } from "@/lib/practice";
import { startReview } from "../../../mashq/actions";
import { ConfettiOnce } from "@/components/mini-app/confetti";
import { mockCelebrationKey } from "@/lib/miniapp";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Sinov natijasi" };

type Attempt = {
  id: string;
  plan: PlanItem[];
  finished_at: string | null;
  started_at: string;
  raw_score: number;
  scaled_score: number;
  grade: string | null;
  correct_count: number;
  breakdown: Breakdown | null;
  exam_templates: { title: string; scale_max: number; raw_max: number; grades: Grade[] } | null;
  mock_variants: { number: number } | null;
  leaves: number;
  flagged: boolean;
};

const pct = (e: number, m: number) => (m ? Math.round((e / m) * 100) : 0);

export default async function MockResult({ params }: PageProps<"/app/imtihon/[id]/natija">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase, profile } = await requireUser();

  const [{ data: a }, { data: premium }] = await Promise.all([
    supabase
      .from("attempts")
      .select("id, plan, finished_at, started_at, raw_score, scaled_score, grade, correct_count, breakdown, leaves, flagged, exam_templates(title, scale_max, raw_max, grades), mock_variants(number)")
      .eq("id", id)
      .eq("user_id", profile.id)
      .eq("mode", "mock")
      .maybeSingle<Attempt>(),
    supabase.rpc("is_premium"),
  ]);
  if (!a) notFound();
  if (!a.finished_at) redirect(`/app/imtihon/${id}`);

  // Javoblar va izohlar — faqat Premium (bepul tarifda faqat ball va daraja)
  const { data: answers } = premium
    ? await supabase.from("attempt_answers").select("question_id, response, is_correct").eq("attempt_id", id).returns<ReviewAnswer[]>()
    : { data: [] as ReviewAnswer[] };

  const t = a.exam_templates;
  const grades = [...(t?.grades ?? [])].sort((x, y) => x.min - y.min);
  const scaled = Number(a.scaled_score);
  const scaleMax = Number(t?.scale_max ?? 75);
  const minutes = Math.round((Date.parse(a.finished_at) - Date.parse(a.started_at)) / 60000);
  const next = grades.find((g) => g.min > scaled);
  const b = a.breakdown;
  const title = a.mock_variants ? `${a.mock_variants.number}-variant natijasi` : "Tasodifiy sinov natijasi";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* A+ yoki A daraja — bir marta konfetti (shubhali natijada — yo'q) */}
      <ConfettiOnce id={a.flagged ? null : mockCelebrationKey(a)} />
      {a.leaves > 0 && (
        <p role="alert" className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">
          <Ico e="⚠️" /> Test vaqtida ilovadan {a.leaves} marta chiqilgan{a.flagged ? " — natija shubhali deb belgilandi" : ""}.
        </p>
      )}
      {/* v8 (16.11 prototip): sinov natijasi — milliy sertifikat varag'i */}
      <div className="P" data-lg="off">
        <div className="cert">
          <span className="seal" aria-hidden><Ico e="🏅" /></span>
          <span className="k">Milliy sertifikat · sinov natijasi</span>
          <h4>{profile.full_name || "Talaba"}</h4>
          <span className="sm" style={{ color: "#6A5A30" }}>Huquq fani · {title.replace(" natijasi", "")}</span>
          <span className="k" style={{ marginTop: 6 }}>Taxminiy daraja</span>
          <div className="gr">{a.grade ?? "—"}</div>
          <div className="ln2"><span>Ball: {scaled}/{scaleMax}</span><span>{a.correct_count}/{a.plan.length} topshiriq</span><span>{minutes} daqiqa</span><span>{new Date(a.finished_at).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" })}</span></div>
        </div>
        <div className="row" style={{ justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
          {grades.map((g) => <span key={g.grade} className="pill" style={a.grade === g.grade ? { background: "#F5B400", borderColor: "#C98F00" } : undefined}>{g.grade} · {g.min}</span>)}
        </div>
        <p className="sm" style={{ textAlign: "center", margin: 0 }}>
          {a.grade ? `${a.grade} daraja.` : "Sertifikat darajasiga (C — 46 ball) hali yetmadi."}
          {next && ` ${next.grade} uchun yana ${Math.round((next.min - scaled) * 10) / 10} ball kerak.`}
        </p>
      </div>

      {!a.flagged && <RefNudge kind="mock" refId={a.id} label="Ballimni do‘stlarga yuborish" />}

      {b && (
        <section className="card">
          <SectionTitle>Qismlar bo&apos;yicha</SectionTitle>
          <Bar label="Yopiq topshiriqlar (1–35)" earned={b.closed.earned} max={b.closed.max} />
          <Bar label="Yozma topshiriqlar (36–45)" earned={b.written.earned} max={b.written.max} />
        </section>
      )}

      {premium ? (
        <>
          {b && b.byDoc.length > 0 && (
            <section className="card">
              <SectionTitle action={<form action={startReview}><button className="btn-ghost lg-b px-3! py-2! text-sm!">Xatolarni takrorlash</button></form>}>
                Mavzular bo&apos;yicha
              </SectionTitle>
              <p className="-mt-1 mb-2 text-sm text-mute">Eng zaif mavzular birinchi — tayyorgarlikni shulardan boshlang.</p>
              {b.byDoc.map((d) => (
                <Bar key={`${d.doc}-${d.title}`} label={d.doc ? `№${d.doc} ${d.title}` : d.title} earned={d.earned} max={d.max} />
              ))}
            </section>
          )}
          <section>
            <SectionTitle>Har bir topshiriq tahlili</SectionTitle>
            <div className="card">
              <ReviewList ids={a.plan.map((p) => p.q)} labels={a.plan.map(planLabel)} answers={answers ?? []} script={scriptOf(profile)} />
            </div>
          </section>
        </>
      ) : (
        <section className="card flex flex-col items-center gap-3 border-gold/60! bg-gold-soft! px-6 py-8 text-center">
          <Lock size={26} className="text-gold-text" aria-hidden />
          <p className="font-display text-xl font-bold text-navy ">To&apos;g&apos;ri javoblar va izohlar — Premium&apos;da</p>
          <p className="max-w-md text-sm text-mute">
            Har bir topshiriq bo&apos;yicha to&apos;g&apos;ri javob, nega shunday ekanligi, tegishli modda va mavzular bo&apos;yicha tahlil.
          </p>
          <Link href="/app/premium" className="btn-gold mt-1">Premium&apos;ni ochish</Link>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href="/app/imtihon" className="btn-primary">Sinovlar sahifasi</Link>
        <Link href="/app/mashq" className="btn-ghost lg-b">Aqlli mashq</Link>
      </div>
    </div>
  );
}

function Bar({ label, earned, max }: { label: string; earned: number; max: number }) {
  const p = pct(earned, max);
  return (
    <div className="mt-3">
      <div className="flex justify-between gap-2 text-sm">
        <span className="truncate font-medium">{label}</span>
        <span className="shrink-0 tabular-nums text-mute">{earned} / {max} · {p}%</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${p >= 70 ? "bg-navy " : p >= 50 ? "bg-gold" : "bg-no"}`} style={{ width: `${p}%` }} />
      </div>
    </div>
  );
}
