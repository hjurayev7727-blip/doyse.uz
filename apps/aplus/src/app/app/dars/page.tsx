import { Send } from "lucide-react";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { fmtWhen } from "@/lib/dates";
import { groupCourseSettings } from "@/lib/group-request";
import type { ManualPaymentSettings } from "@/lib/payments";
import { paymeActive } from "@/lib/payme";
import { activeDiscount, darsPrices, premiumCredit } from "@/lib/discount";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { z } from "zod";
import { askTeacher, joinCourseTelegram } from "./actions";
import { GRACE_DAYS } from "@/lib/billing-const";
import { DarsOffer } from "./offer";
import { BookOpen } from "lucide-react";
import { dayLabel, daysToExam, lateNote, loadDars, weekRating } from "@/lib/dars";
import { teacherGroups } from "@/lib/dars-roles";
import Link from "next/link";
import { DayCard, DebtCard, LinkRow, WeekStrip } from "./v2/ui";
import { buildSteps, taskTitle } from "./v2/steps";
import { RequestForm } from "./request-form";
import { renewalForm } from "./renewal";
import { serverNow } from "@/lib/dates";
import { ConfettiOnce } from "@/components/mini-app/confetti";
import { Classroom, CoursePoster, Envelopes, Kinoteka, Passport, QuestionBox, Race, type AskedQ } from "@/components/v8/dars";
import { attendance } from "@/lib/social";
import { askTeacherQuestion, voteQuestion } from "../v8-actions";
import { paymentCelebrationKey } from "@/lib/miniapp";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Dars" };

const fmtPts = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));


type Asg = { id: number; title: string; group_name: string; question_count: number; due_at: string | null; attempt_id: string | null; finished: boolean };

export default async function Dars({ searchParams }: PageProps<"/app/dars">) {
  const { supabase, userId, profile } = await requireUser();
  const sp = await searchParams;
  const [{ data: groups }, { data: asg }, taught] = await Promise.all([
    supabase.from("group_members").select("group_id, paid_until, red_at, ext_requested_at, groups(name)").eq("user_id", userId)
      .returns<{ group_id: number; paid_until: string | null; red_at: string | null; ext_requested_at: string | null; groups: { name: string } | null }[]>(),
    supabase.rpc("my_assignments"),
    teacherGroups(userId),
  ]);
  const tasks = ((asg ?? []) as Asg[]).slice(0, 12);

  // Dars — faqat talaba ko'rinishi (docs/ROLLAR.md): ustoz boshqaruvi — Ustoz rejimida (/ustoz).
  // «Talaba ko'zi» (?ko=talaba&g=) — ustoz o'z guruhini o'quvchi qanday ko'rsa shunday ko'radi (faqat ko'rish)
  const pick = z.coerce.number().int().positive().safeParse(Array.isArray(sp.g) ? sp.g[0] : sp.g);
  const tg = sp.ko === "talaba" ? taught.find((x) => pick.success && x.id === pick.data) ?? null : null;
  const preview = Boolean(tg);
  const group = preview && tg
    ? { group_id: tg.id, paid_until: null, red_at: null, ext_requested_at: null, groups: { name: tg.name } }
    : groups?.[0] ?? null;

  if (group) {
    const left = !preview && group.paid_until ? Math.ceil((Date.parse(group.paid_until) - serverNow()) / 86400_000) : null;
    const groupIds = preview ? [group.group_id] : (groups ?? []).map((g) => g.group_id);
    const [d, renew] = await Promise.all([
      loadDars(userId, profile.telegram_id ?? null, groupIds),
      left != null && (left <= 3 || sp.uzaytirish === "1" || sp.tolov === "1") ? renewalForm(userId, group.group_id, group.groups?.name ?? "Guruh") : Promise.resolve(null),
    ]);
    const [rating, { data: paidRows }] = await Promise.all([
      weekRating(group.group_id, d.monday).catch(() => []),
      // To'lov tasdiqlangan bo'lsa (3 kun ichida) — bir marta konfetti
      preview
        ? Promise.resolve({ data: [] as { id: number; status: string; paid_at: string | null }[] })
        : supabase.from("payments").select("id, status, paid_at").eq("user_id", userId).eq("status", "paid").order("paid_at", { ascending: false }).limit(3)
          .returns<{ id: number; status: string; paid_at: string | null }[]>(),
    ]);
    // v8 2-bosqich: davomat (jonli quizdan), ustozga savollar (care_questions + ovozlar)
    const adm = createSupabaseAdmin();
    const [{ data: chats }, { data: cq }] = await Promise.all([
      adm.from("groups").select("tg_chat_id").in("id", groupIds).returns<{ tg_chat_id: number | null }[]>(),
      adm.from("care_questions").select("id, name, body, answered_at, user_id, tg_user_id").eq("group_id", group.group_id).order("created_at", { ascending: false }).limit(15)
        .returns<{ id: number; name: string; body: string; answered_at: string | null; user_id: string | null; tg_user_id: number }[]>(),
    ]);
    const [att, { data: votes }] = await Promise.all([
      attendance(profile.telegram_id ?? null, (chats ?? []).map((c) => c.tg_chat_id).filter((x): x is number => x != null)).catch(() => []),
      cq?.length ? adm.from("care_question_votes").select("question_id, user_id").in("question_id", cq.map((q) => q.id)).returns<{ question_id: number; user_id: string }[]>() : Promise.resolve({ data: [] as { question_id: number; user_id: string }[] }),
    ]);
    const asked: AskedQ[] = (cq ?? []).map((q) => ({
      id: q.id, name: q.name, body: q.body, answered: Boolean(q.answered_at), mine: q.user_id === userId || (profile.telegram_id != null && q.tg_user_id === profile.telegram_id),
      votes: (votes ?? []).filter((v) => v.question_id === q.id).length, voted: (votes ?? []).some((v) => v.question_id === q.id && v.user_id === userId),
    })).sort((a, b) => b.votes - a.votes);
    const savolNote = sp.savol === "ok" ? "Savol ustozga yuborildi ✓" : sp.savol === "tg" ? "Savol yuborish uchun Telegram’ni bog‘lang (Profil)." : sp.savol === "qisqa" ? "Savol juda qisqa." : sp.savol === "limit" ? "Bugun 3 ta savol yuborildi — ertaga yana yozishingiz mumkin." : null;
    const myIdx = rating.findIndex((r) => r.userId === userId);
    const steps = buildSteps(d);
    const topic = d.currentMaterial?.topic ?? d.currentTasks.find((t) => t.kind === "quiz")?.title ?? d.currentTasks[0]?.title ?? null;
    const custom = tasks.filter((a) => !d.courseIds.has(a.id));
    return (
      <div className="A sec-dars mx-auto max-w-lg space-y-3" data-live>
        <ConfettiOnce id={paymentCelebrationKey(paidRows ?? [])} />
        {preview && tg && (
          <Link href={`/ustoz?g=${tg.id}`} className="block rounded-[12px] px-3 py-2.5 text-center text-sm font-bold text-white" style={{ background: "#0f8f7e" }}><Ico e="👁" /> Talaba ko‘zi · faqat ko‘rish · ← Ustozga qaytish</Link>
        )}
        {preview && <p className="rounded-xl bg-cyan-soft px-4 py-2.5 text-sm font-semibold">Topshiriqlarni yechib ko‘rishingiz mumkin, lekin natijangiz reyting, davomat va hisobotlarga kirmaydi.</p>}
        {/* v6g Dars (binafsha): guruh belgisi + nomi; global liga yo'q — faqat guruh reytingi */}
        <div className="grp">
          <span className="ge">{(group.groups?.name ?? "G").trim().charAt(0).toUpperCase()}</span>
          <h3>{group.groups?.name ?? "Guruh"}<small>Imtihongacha {daysToExam()} kun{group.paid_until && ` · ${new Date(group.paid_until).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" })} gacha to‘langan`}</small></h3>
        </div>
        <div className="P" data-lg="off">
          <Classroom group={group.groups?.name ?? "Guruh"} board={topic ?? "Dars"}
            sub={d.current ? `${d.current === d.today ? "Bugungi dars" : "Oxirgi dars"} · ${dayLabel(d.current)}` : d.next ? `Keyingi dars: ${dayLabel(d.next)}` : "Dars kunlari 06:00 da ochiladi"}
            mates={rating.map((r) => ({ userId: r.userId, name: r.name }))} meId={userId} />
          <Envelopes items={custom.map((a) => ({ id: a.id, title: a.title, sub: `${a.group_name} · ${a.question_count} savol`, deadline: a.due_at ? fmtWhen(a.due_at) : null, done: a.finished }))} />
        </div>
        {sp.guruh === "ok" && <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">Guruhga qo‘shildingiz ✓ Bugungi dars va topshiriqlar shu yerda.</p>}
        {renew && left != null && (
          /* Kurs to'lovi — faqat to'lov yaqinlashganda (3 kun) yoki kechikkanda */
          <section id="tolov" className={`card space-y-3 ${left < 0 ? "border-no/60! bg-no-soft/40!" : "border-gold/60!"}`}>
            <p className={`font-bold ${left < 0 ? "text-no" : ""}`}>
              {left > 0 ? `Kurs to‘lovi — ${left === 1 ? "ertaga" : `${left} kundan keyin`}`
                : left === 0 ? "Bugun kurs to‘lovi kuni"
                : -left <= GRACE_DAYS ? `To‘lov ${-left} kun kechikdi — ${GRACE_DAYS + left > 0 ? `yana ${GRACE_DAYS + left} kun bor` : "bugun oxirgi kun"}`
                : `🔴 To‘lov ${GRACE_DAYS} kundan ortiq kechikdi — to‘lov qiling yoki ustozga so‘rov yuboring, aks holda guruhdan chetlashtirilasiz`}
            </p>
            {-left > GRACE_DAYS && (group.ext_requested_at
              ? <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm font-semibold text-amber">So‘rov ustozga yuborilgan — javobini kuting.</p>
              : <form action={askTeacher}><input type="hidden" name="group" value={group.group_id} /><button className="btn-ghost lg-b w-full">🙏 Ustozga so‘rov yuborish</button></form>)}
            <RequestForm {...renew} />
          </section>
        )}
        {d.current ? (
          <DayCard eyebrow={d.current === d.today ? "Bugungi dars" : "Oxirgi dars"} when={dayLabel(d.current)} topic={topic ?? "Dars"} steps={steps} />
        ) : (
          <section className="card text-sm text-mute">Kurs topshiriqlari dars kunlari 06:00 da shu yerda ochiladi.</section>
        )}
        {d.next && d.current !== d.today && <p className="px-1 text-sm text-mute">Keyingi dars: <b className="text-ink">{dayLabel(d.next)}</b>, 06:00 da ochiladi.</p>}
        <DebtCard items={d.debts.filter((t) => t.day !== d.current).map((t) => ({ assignmentId: t.assignmentId, title: `${dayLabel(t.day)} · ${taskTitle(t)}`, sub: lateNote(t.dueAt) }))} />
        <div className="P" data-lg="off">
          <Race rows={rating} meId={userId} />
          {myIdx >= 0 && <p className="sm" style={{ margin: "0 2px" }}>Siz: {myIdx + 1}-o‘rin · {fmtPts(rating[myIdx].total)} ball{myIdx > 0 ? ` · 1-o‘ringa ${fmtPts(rating[0].total - rating[myIdx].total)} ball` : ""}</p>}
          <Passport group={group.groups?.name ?? "Guruh"} days={att} />
          <Kinoteka items={d.pastDays.map((p) => ({ day: dayLabel(p.day).split(", ").pop() ?? p.day, title: p.material?.topic ?? p.tasks[0]?.title ?? "Dars", n: p.material?.materials.length ?? 0 }))} />
          {!preview && <QuestionBox items={asked} ask={askTeacherQuestion} vote={voteQuestion} note={savolNote} />}
        </div>
        <WeekStrip title="Shu hafta" sub={`${dayLabel(d.week[0].day).split(", ")[1]} – ${dayLabel(d.week[4].day).split(", ")[1]}`} days={d.week} href="/app/dars/hafta" />
        {d.pastDays.length > 0 && <LinkRow href="/app/dars/kunlar" icon={<BookOpen size={19} strokeWidth={1.7} aria-hidden />} title="O‘tgan kunlar" sub="Materiallar va natijalar" />}
        {!preview && <form action={joinCourseTelegram}>
          <button className="card flex w-full items-center gap-3 py-3.5! text-left">
            <span className="chip-icon"><Send size={18} strokeWidth={1.8} aria-hidden /></span>
            <span className="flex-1"><b className="block text-[.9062rem]">Telegram guruhga qo‘shilish</b><small className="text-mute">Yopiq guruh · havola faqat siz uchun</small></span>
          </button>
        </form>}
      </div>
    );
  }

  // Guruhsiz foydalanuvchi: darsga faqat ustoz biriktiradi — to'lov shartlari va so'rov
  const pre = z.coerce.number().int().positive().safeParse(Array.isArray(sp.guruh) ? sp.guruh[0] : sp.guruh);
  const admin = createSupabaseAdmin();
  const [{ data: openGroups }, { data: pay }, { data: me }, { data: reqs }, course] = await Promise.all([
    supabase.rpc("open_groups"),
    admin.from("app_settings").select("value").eq("key", "manual_payment").maybeSingle<{ value: ManualPaymentSettings }>(),
    supabase.from("profiles").select("full_name, phone").eq("id", userId).maybeSingle<{ full_name: string; phone: string | null }>(),
    supabase.from("group_requests").select("status, created_at, groups(name)").eq("user_id", userId).order("created_at", { ascending: false }).limit(1)
      .returns<{ status: string; created_at: string; groups: { name: string } | null }[]>(),
    groupCourseSettings(),
  ]);
  const [disc, credit, payme] = await Promise.all([activeDiscount(userId), premiumCredit(userId), paymeActive()]);
  const groupsList = (openGroups ?? []) as { id: number; name: string; teacher_name: string }[];
  const { data: own } = groupsList.length
    ? await admin.from("groups").select("id, options").in("id", groupsList.map((g) => g.id)).returns<{ id: number; options: typeof course.options | null }[]>()
    : { data: [] };
  const optionsByGroup = Object.fromEntries((own ?? []).filter((g) => g.options?.length).map((g) => [g.id, g.options!]));
  const last = reqs?.[0];
  const card = pay?.value;

  // To'lov ochiq: Payme (asosiy) yoki qo'lda karta sozlangan bo'lsa
  const open = groupsList.length > 0 && (payme || Boolean(card?.card?.trim()));
  return (
    <>
    <div className="mx-auto max-w-lg"><CoursePoster /></div>
    <DarsOffer
      status={last?.status === "pending" ? "pending" : !open ? "closed" : last?.status === "rejected" ? "rejected" : "open"}
      groupName={last?.groups?.name ?? null}
      form={open ? {
        options: darsPrices(course.options, disc, credit),
        optionsByGroup: Object.fromEntries(Object.entries(optionsByGroup).map(([k, v]) => [k, darsPrices(v, disc, credit)])),
        credit,
        groups: groupsList,
        card: card?.card?.trim() ? { number: card.card.trim(), holder: card.holder } : null,
        defaultGroup: pre.success && groupsList.some((g) => g.id === pre.data) ? pre.data : null,
        defaultName: me?.full_name ?? "",
        hasPhone: Boolean(me?.phone),
        payme,
      } : null}
    />
    </>
  );
}
