"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { initialResponse, isComplete, QuestionView } from "@/components/question/question-view";
import type { ClientQuestion, Response } from "@/lib/questions";
import { blockCopy, ExamRules, LeaveWarning, TelegramSdk, useLeaveWatch, Watermark } from "@/components/question/exam-guard";
import { LEAVE_GRACE_MS, MAX_LEAVES } from "@/lib/anti-cheat";
import { finishMockExam, markSeen, recordLeave, saveAnswer } from "../actions";
import { haptic } from "@/lib/haptic";
import { useHideTabs } from "@/components/mini-app/main-button";
import { useSuppressBack } from "@/components/mini-app/back-button";
import { Ico } from "@/components/ico";

export type MockItem = { label: string; question: ClientQuestion };

type SaveState = "saving" | "saved" | "error" | "locked";

type Props = {
  attemptId: string;
  title: string;
  deadlineMs: number;
  serverNowMs: number;
  items: MockItem[];
  saved: Record<number, Response>;
  /** faqat /dev sahifasi uchun: serverga murojaat qilinmaydi */
  demo?: boolean;
  /** musobaqa kabi boshqa rejimlar uchun o'z server action'lari (standart — sinov imtihoni) */
  saveAction?: (attemptId: string, questionId: number, response: unknown) => Promise<{ ok: boolean; reason?: string }>;
  finishAction?: (attemptId: string) => Promise<void>;
  /** navigator izohi */
  hint?: string;
  /** Ko'chirishga qarshi himoya: suv belgisi, chiqishni sanash; perQuestionSec — har savolga vaqt (faqat oldinga) */
  guard?: { watermark: string; leaves: number; perQuestionSec?: number; seen?: Record<number, string> };
  leaveAction?: (attemptId: string, ms: number) => Promise<{ leaves: number; flagged: boolean }>;
  seenAction?: (attemptId: string, questionId: number) => Promise<string | null>;
};

const SAVE_DELAY = 600;

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function MockRunner({
  attemptId, title, deadlineMs, serverNowMs, items, saved, demo = false,
  saveAction = saveAnswer, finishAction = finishMockExam, hint = "1–35 — yopiq, 36–45 — yozma (a, b qismlar)",
  guard, leaveAction = recordLeave, seenAction = markSeen,
}: Props) {
  const perQ = guard?.perQuestionSec ?? 0;
  const [seen, setSeen] = useState<Record<number, string>>(guard?.seen ?? {});
  // Har savolga vaqt bo'lsa — ko'rilib, vaqti tugagan savollardan keyingisidan davom etiladi
  const [pos, setPos] = useState(() => {
    if (!perQ) return 0;
    const i = items.findIndex((it) => {
      const at = guard?.seen?.[it.question.id];
      return !at || Date.parse(at) + perQ * 1000 > serverNowMs;
    });
    return i === -1 ? items.length - 1 : i;
  });
  const [qLeft, setQLeft] = useState<number | null>(null);
  const [accepted, setAccepted] = useState(!guard);
  const [leaves, setLeaves] = useState(guard?.leaves ?? 0);
  const [warning, setWarning] = useState(false);
  const [responses, setResponses] = useState<Record<number, Response>>(saved);
  const [status, setStatus] = useState<Record<number, SaveState>>(() =>
    Object.fromEntries(Object.keys(saved).map((k) => [k, "saved" as SaveState])),
  );
  const [left, setLeft] = useState(() => deadlineMs - serverNowMs);
  const [confirming, setConfirming] = useState(false);
  const [finishing, startFinish] = useTransition();
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const finishedRef = useRef(false);
  const offset = useRef(0);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (demo) return void alert("DEV: sinov yakunlandi (baholash serverda bo'ladi)");
    haptic.success(); // test yakunlandi
    // kutilayotgan saqlashlarni kutmasdan yakunlaymiz: server bazadagi so'nggi javoblarni baholaydi
    startFinish(() => finishAction(attemptId));
  }, [attemptId, demo, finishAction]);

  // Qoidalar bir marta qabul qilinadi; qayta ochish ham chiqish sifatida sanaladi
  useEffect(() => {
    if (!guard) return;
    let ok = false;
    try { ok = localStorage.getItem(`qoida:${attemptId}`) === "1"; } catch {}
    if (!ok) return;
    // localStorage faqat brauzerda — server render bilan mos kelishi uchun effect ichida o'qiladi
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAccepted(true);
    if (demo) return;
    void leaveAction(attemptId, LEAVE_GRACE_MS).then((r) => {
      setLeaves(r.leaves);
      setWarning(true);
      if (r.leaves >= MAX_LEAVES) finish();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function accept() {
    try { localStorage.setItem(`qoida:${attemptId}`, "1"); } catch {}
    setAccepted(true);
  }

  const onReturn = useCallback((ms: number) => {
    if (ms < LEAVE_GRACE_MS || finishedRef.current) return;
    if (demo) return void (setLeaves((n) => n + 1), setWarning(true));
    void leaveAction(attemptId, ms).then((r) => {
      setLeaves(r.leaves);
      setWarning(true);
      if (r.leaves >= MAX_LEAVES) finish();
    });
  }, [attemptId, demo, leaveAction, finish]);
  useLeaveWatch(Boolean(guard) && accepted, onReturn);

  // Har savolga vaqt: savol ochilganda server birinchi ko'rilgan vaqtni yozadi
  const curId = items[pos]?.question.id;
  useEffect(() => {
    if (!perQ || !accepted || curId == null || seen[curId]) return;
    const local = new Date(Date.now() + offset.current).toISOString();
    setSeen((m) => ({ ...m, [curId]: local }));
    if (!demo) void seenAction(attemptId, curId).then((at) => at && setSeen((m) => ({ ...m, [curId]: at })));
  }, [perQ, accepted, curId, seen, demo, seenAction, attemptId]);

  useEffect(() => {
    if (!perQ || !accepted || curId == null) return;
    const tick = () => {
      const at = seen[curId];
      if (!at) return;
      const l = Date.parse(at) + perQ * 1000 - (Date.now() + offset.current);
      setQLeft(l);
      if (l <= 0) {
        if (pos < items.length - 1) setPos((p) => Math.max(p, pos + 1));
        else finish();
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [perQ, accepted, curId, seen, pos, items.length, finish]);

  // Taymer — server vaqtiga moslangan (foydalanuvchi soatini o'zgartirsa ham to'g'ri)
  useEffect(() => {
    offset.current = serverNowMs - Date.now();
    const tick = () => {
      const l = deadlineMs - (Date.now() + offset.current);
      setLeft(l);
      if (l <= 0) finish();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadlineMs, serverNowMs, finish]);

  const persist = useCallback(
    async (qid: number, r: Response) => {
      setStatus((s) => ({ ...s, [qid]: "saving" }));
      try {
        const res = demo ? { ok: true, reason: undefined } : await saveAction(attemptId, qid, r);
        if (res.ok) setStatus((s) => ({ ...s, [qid]: "saved" }));
        else if (res.reason === "expired" || res.reason === "finished") finish();
        else if (res.reason === "locked") setStatus((s) => ({ ...s, [qid]: "locked" }));
        else setStatus((s) => ({ ...s, [qid]: "error" }));
      } catch {
        setStatus((s) => ({ ...s, [qid]: "error" }));
      }
    },
    [attemptId, finish, demo, saveAction],
  );

  function change(qid: number, r: Response) {
    setResponses((prev) => ({ ...prev, [qid]: r }));
    const old = timers.current.get(qid);
    if (old) clearTimeout(old);
    const q = items.find((x) => x.question.id === qid)!.question;
    if (!isComplete(q, r)) return;
    setStatus((s) => ({ ...s, [qid]: "saving" }));
    timers.current.set(qid, setTimeout(() => persist(qid, r), SAVE_DELAY));
  }

  const item = items[pos];
  const answeredCount = items.filter((it) => isComplete(it.question, responses[it.question.id] ?? null)).length;
  const unsaved = Object.values(status).some((s) => s === "saving" || s === "error");
  const watermark = guard?.watermark;
  const warn = left < 5 * 60_000;
  const current = responses[item.question.id] ?? initialResponse(item.question);
  const st = status[item.question.id];

  // Telegram: test davomida BackButton yo'q (tasodifan chiqib ketmaslik); yakunlash — sahifa tugmasi (MainButton ba'zi mijozlarda chiqmaydi)
  useSuppressBack(accepted && !demo);
  useHideTabs(accepted);
  // Tasdiq oynasi sahifa boshida: pastga aylantirgan talaba ham ko'rsin
  useEffect(() => {
    if (confirming) document.getElementById("fin-t")?.scrollIntoView({ block: "center" });
  }, [confirming]);

  if (!accepted) return <ExamRules title={title} perQuestion={perQ > 0} onAccept={accept} />;

  return (
    <div className="mx-auto max-w-5xl" data-exam={guard ? "" : undefined} {...(guard ? blockCopy : {})}>
      {guard && <TelegramSdk />}
      {warning && <LeaveWarning leaves={leaves} onClose={() => setWarning(false)} />}
      {/* Yuqori panel: nom, taymer, yakunlash */}
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex items-center justify-between gap-3 border-b border-line bg-bg/95 px-4 py-3 backdrop-blur">
        <div className="min-w-0">
          <p className="truncate font-display text-base font-bold text-navy ">{title}</p>
          <p className="text-xs text-mute">{answeredCount} / {items.length} javob berildi</p>
        </div>
        <div className="flex items-center gap-3">
          <span role="timer" aria-live="off" className={`whitespace-nowrap rounded-xl px-3 py-1.5 font-bold tabular-nums ${warn ? "bg-no-soft text-no" : "bg-card text-ink"}`}>
            {fmt(left)}
          </span>
          <button type="button" className="btn-primary px-4! py-2! text-sm!" onClick={() => setConfirming(true)} disabled={finishing}>
            Yakunlash
          </button>
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-labelledby="fin-t" className="card mb-4 border-gold!">
          <p id="fin-t" className="font-display text-lg font-bold">Sinovni yakunlaysizmi?</p>
          <p className="mt-1 text-sm text-mute">
            {items.length - answeredCount > 0
              ? `${items.length - answeredCount} ta topshiriqqa javob berilmagan — ular 0 ball.`
              : "Barcha topshiriqlarga javob berildi."}
            {unsaved && " Ba'zi javoblar hali saqlanmoqda — bir soniya kuting."}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn-primary" disabled={finishing || unsaved} onClick={finish}>
              {finishing ? "Baholanmoqda…" : "Ha, yakunlash"}
            </button>
            <button type="button" className="btn-ghost lg-b" onClick={() => setConfirming(false)}>Davom etish</button>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="card relative overflow-hidden">
          {watermark && <Watermark text={watermark} />}
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="font-display text-base font-bold text-gold-text">{item.label}-topshiriq</span>
            {perQ > 0 && qLeft != null && (
              <span role="timer" className={`rounded-lg px-2 py-0.5 font-bold tabular-nums ${qLeft < 30_000 ? "bg-no-soft text-no" : "bg-bg text-ink"}`}>
                <Ico e="⏱" /> {fmt(qLeft)}
              </span>
            )}
            <span className="text-xs text-mute" aria-live="polite">
              {st === "saving" ? "Saqlanmoqda…" : st === "saved" ? "Saqlandi" : st === "error" ? "Saqlanmadi — qayta urinib ko'ring" : st === "locked" ? "Vaqt tugagan — javob qabul qilinmadi" : ""}
            </span>
          </div>
          <QuestionView
            question={item.question}
            response={current}
            onChange={(r) => change(item.question.id, r)}
            reveal={null}
            disabled={finishing}
          />
          {st === "error" && (
            <button type="button" className="btn-ghost lg-b mt-3 text-sm!" onClick={() => persist(item.question.id, current!)}>
              Qayta saqlash
            </button>
          )}
          <div className="mt-6 flex justify-between gap-2">
            <button type="button" className="btn-ghost lg-b" disabled={pos === 0 || perQ > 0} onClick={() => setPos(pos - 1)}><Ico e="←" /> Oldingi</button>
            <button type="button" className="btn-ghost lg-b" disabled={pos === items.length - 1} onClick={() => setPos(pos + 1)}>Keyingi →</button>
          </div>
        </div>

        <nav aria-label="Topshiriqlar" className="card h-fit">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-mute">Topshiriqlar</p>
          <div className="grid grid-cols-7 gap-1.5 lg:grid-cols-5">
            {items.map((it, i) => {
              const done = isComplete(it.question, responses[it.question.id] ?? null);
              return (
                <button
                  key={it.question.id}
                  type="button"
                  onClick={() => setPos(i)}
                  disabled={perQ > 0}
                  aria-current={i === pos ? "step" : undefined}
                  aria-label={`${it.label}-topshiriq${done ? ", javob berilgan" : ""}`}
                  className={`h-9 rounded-lg text-xs font-bold tabular-nums transition
                    ${i === pos ? "ring-2 ring-gold ring-offset-2 ring-offset-card" : ""}
                    ${done ? "bg-navy text-white " : "bg-bg text-mute hover:bg-gold-soft"}`}
                >
                  {it.label}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-mute">{hint}</p>
        </nav>
      </div>
    </div>
  );
}
