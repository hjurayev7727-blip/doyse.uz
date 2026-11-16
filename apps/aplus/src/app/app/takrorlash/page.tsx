import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { startReview } from "../mashq/actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Takrorlash" };

const FREE_LIST = 10; // v7c: bepulda Xatolar jildidan 10 ta, to‘liq ro‘yxat — Premium

const BOX_LABEL = ["", "Yangi xato", "3 kunlik", "7 kunlik", "14 kunlik", "30 kunlik"];

export default async function ReviewHome({ searchParams }: PageProps<"/app/takrorlash">) {
  const { supabase, profile } = await requireUser();
  const sp = await searchParams;
  const [{ data: due }, { data: boxes }, { data: premium }] = await Promise.all([
    supabase.rpc("my_review_due"),
    supabase.from("review_queue").select("question_id, box, lapses").eq("user_id", profile.id)
      .order("lapses", { ascending: false }).order("box").limit(200).returns<{ question_id: number; box: number; lapses: number }[]>(),
    supabase.rpc("is_premium"),
  ]);
  const shown = (boxes ?? []).slice(0, premium ? 100 : FREE_LIST);
  const { data: stems } = shown.length
    ? await supabase.from("questions").select("id, stem").in("id", shown.map((b) => b.question_id)).returns<{ id: number; stem: string }[]>()
    : { data: [] as { id: number; stem: string }[] };
  const stemOf = new Map((stems ?? []).map((q) => [Number(q.id), q.stem]));
  const dueCount = Number(due ?? 0);
  const byBox = [1, 2, 3, 4, 5].map((b) => (boxes ?? []).filter((x) => x.box === b).length);
  const total = byBox.reduce((a, b) => a + b, 0);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Xatolar ustida ishlash</h1>
        <p className="mt-1 text-mute">
          Xato qilgan savolingiz 1 → 3 → 7 → 14 → 30 kun oralig&apos;ida qayta beriladi. To&apos;g&apos;ri javob keyingi bosqichga
          o&apos;tkazadi, xato — boshiga qaytaradi.
        </p>
        {sp.xato === "bosh" && (
          <p role="status" className="mt-3 rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">
            Bugun takrorlanadigan savol qolmadi.
          </p>
        )}
      </div>

      <div className="card text-center">
        <p className="text-5xl font-bold tabular-nums">{dueCount}</p>
        <p className="mt-1 font-bold text-mute">ta savol bugun takrorlanishi kerak</p>
        {dueCount > 0 ? (
          <form action={startReview} className="mt-5">
            <button className="btn-primary">Takrorlashni boshlash ({Math.min(dueCount, 10)} ta)</button>
          </form>
        ) : (
          <Link href="/app/mashq" className="btn-ghost lg-b mt-5">Yangi mavzu mashq qilish</Link>
        )}
      </div>

      {total > 0 && (
        <div className="card">
          <p className="font-bold">Navbatdagi savollar: {total}</p>
          <ul className="mt-3 grid grid-cols-5 gap-2 text-center">
            {byBox.map((n, i) => (
              <li key={i} className="rounded-xl bg-bg py-2.5">
                <p className="text-xl font-bold tabular-nums">{n}</p>
                <p className="text-[.8125rem] font-bold text-mute">{BOX_LABEL[i + 1]}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {shown.length > 0 && (
        <div className="card">
          <p className="font-bold">Xatolar jildi</p>
          <ol className="mt-3 space-y-2">
            {shown.map((b) => (
              <li key={b.question_id} className="rounded-xl bg-bg px-3.5 py-2.5 text-[.9375rem] leading-snug">
                {(stemOf.get(Number(b.question_id)) ?? "").slice(0, 140)}{(stemOf.get(Number(b.question_id)) ?? "").length > 140 ? "…" : ""}
                <span className="mt-1 block text-[.8125rem] font-bold text-mute">{BOX_LABEL[b.box]}{b.lapses > 1 ? ` · ${b.lapses} marta xato` : ""}</span>
              </li>
            ))}
          </ol>
          {!premium && total > FREE_LIST && (
            <Link href="/app/premium?from=xatolar" className="mt-3 flex items-center justify-between rounded-xl border-2 border-gold/60 bg-gold-soft px-4 py-3 font-extrabold">
              <Ico e="🔒" /> Yana {total - FREE_LIST} ta xato — Premium bilan to‘liq ro‘yxat <span aria-hidden>›</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
