"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { initialResponse, isComplete, QuestionView } from "@/components/question/question-view";
import type { SubmitResult } from "@/lib/practice";
import type { ClientQuestion, Response } from "@/lib/questions";
import { ReportButton } from "@/components/question/report-button";
import { answerQuestion, finishPractice, jokerFifty, jokerSource } from "../../actions";
import { AiPanel } from "./ai-panel";
import { I } from "@/components/v6/ui";
import { haptic } from "@/lib/haptic";
import { decodeTextDraft, draftKey, encodeTextDraft } from "@/lib/miniapp";
import { useHideTabs, useTelegramWebApp } from "@/components/mini-app/main-button";
import { cloudGet, cloudRemove, cloudSet } from "@/components/mini-app/cloud";
import { ChannelGate } from "@/components/v7/channel";
import { PremiumNudge } from "@/components/v7/premium-nudge";
import { Ico } from "@/components/ico";

type Props = {
  attemptId: string;
  topicTitle: string;
  questions: ClientQuestion[];
  answeredIds: number[];
  premium: boolean;
  aiEnabled: boolean;
  /** Blits: har savolga soniya (vaqt tugasa — tanlangan javob yuboriladi, tanlanmagan bo'lsa savol o'tkaziladi) */
  secondsPerQuestion?: number;
  /** urinish rejimi: "assignment" — Dars topshirig'i (pastga yopishgan tugma, yozma javob qoralamasi) */
  mode?: string;
  /** kanalga a'zo emas (Premium emas) — darvoza mashq TUGAGACH, natijadan oldin (egasi qarori 16.11, 2c) */
  channelGate?: boolean;
  /** duel — jokerlar yo'q (tangaga aniq javob sotib olinmasin) */
  noJokers?: boolean;
  /** faqat /dev/v6 namunasi: tayyor javob holati (tanlangan variant, server natijasi, kombo) */
  demo?: { pick: number; result: SubmitResult; combo: number };
};

const JOKER_ERR: Record<string, string> = {
  coins: "Tanga yetmaydi — to‘g‘ri javoblar tanga beradi.",
  nopk: "Tanga Doyse profilingizda: @doyse_uz_bot ni bir marta oching.",
  off: "Bu joker endi tanga bilan — tanga hozircha ishlamayapti.",
  net: "Doyse bilan aloqa yo‘q — birozdan keyin urinib ko‘ring.",
  arg: "Bu savolga joker ishlamaydi.",
};

const REASON_TEXT: Record<string, string> = {
  finished: "Bu mashq allaqachon yakunlangan.",
  duplicate: "Bu savolga javob berilgan.",
  invalid: "Javob noto'g'ri shaklda yuborildi.",
  not_found: "Savol topilmadi.",
  not_in_attempt: "Savol bu mashqqa tegishli emas.",
};

export function PracticeRunner({ attemptId, topicTitle, questions, answeredIds, premium, aiEnabled, secondsPerQuestion, mode, channelGate, noJokers, demo }: Props) {
  const [gate, setGate] = useState(false);
  const [gatePassed, setGatePassed] = useState(!channelGate);
  const [done, setDone] = useState(() => new Set(answeredIds));
  const firstOpen = questions.findIndex((q) => !answeredIds.includes(q.id));
  const [pos, setPos] = useState(firstOpen === -1 ? questions.length - 1 : firstOpen);
  const q = questions[pos];
  const [response, setResponse] = useState<Response | null>(() => (demo ? { index: demo.pick } : q ? initialResponse(q) : null));
  const [result, setResult] = useState<SubmitResult | null>(demo?.result ?? null);
  // Ketma-ket to'g'ri javoblar (kombo): 5/10/15 da qo'shimcha kuchli tebranish (TOKENS.md, haptik)
  const [combo, setCombo] = useState(demo?.combo ?? 0);
  // v8: nuqtali yo'l uchun har savol natijasi; jokerlar (urinishda bir martadan)
  const [outcome, setOutcome] = useState<Record<number, boolean>>({});
  const [gone, setGone] = useState<Record<number, number[]>>({});
  const [hint, setHint] = useState<Record<number, string>>({});
  // jokerlar: birinchisi bepul, keyingisi tangaga (narx serverdan); jkMsg — tanga yetmasa va h.k.
  const [price50, setPrice50] = useState(0);
  const [priceM, setPriceM] = useState(0);
  const [jkMsg, setJkMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shownAt = useRef(0);
  // Sekin internet: javob 10 soniyadan ko'p kutilsa — ogohlantirish
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const t = window.setTimeout(() => setSlow(true), 10_000);
    return () => {
      window.clearTimeout(t);
      setSlow(false);
    };
  }, [pending]);
  const allDone = done.size >= questions.length;

  useEffect(() => {
    shownAt.current = performance.now();
  }, [pos]);

  // Blits taymeri: har savolga muddat (deadline); vaqt tugasa — tanlangan javob yuboriladi, aks holda savol o'tkaziladi
  const [deadline, setDeadline] = useState(() => (secondsPerQuestion ? Date.now() + secondsPerQuestion * 1000 : 0));
  const [now, setNow] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const live = useRef({ deadline, result, timedOut, pending, q, response, submit: () => {} });
  useEffect(() => {
    live.current = { deadline, result, timedOut, pending, q, response, submit };
  });
  useEffect(() => {
    if (!secondsPerQuestion) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const l = live.current;
      if (!l.q || l.result || l.timedOut || l.pending || t < l.deadline) return;
      if (isComplete(l.q, l.response)) l.submit();
      else {
        const qid = l.q.id;
        setTimedOut(true);
        setDone((d) => new Set(d).add(qid));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [secondsPerQuestion]);
  const secLeft = secondsPerQuestion ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;

  function submit() {
    if (!q || !isComplete(q, response) || pending) return;
    const elapsed = performance.now() - shownAt.current;
    haptic.tap();
    startTransition(async () => {
      const r = await answerQuestion(attemptId, q.id, response, elapsed);
      setResult(r);
      if (r.ok) {
        setDone((d) => new Set(d).add(q.id));
        setOutcome((o) => ({ ...o, [q.id]: r.correct }));
        if (r.correct) {
          const c = combo + 1;
          setCombo(c);
          haptic.success();
          if (c % 5 === 0 && c <= 15) haptic.heavy();
        } else {
          setCombo(0);
          haptic.error();
        }
        if (q.type === "open") cloudRemove(draftKey(attemptId, q.id)); // qoralama endi kerak emas
      } else haptic.warning();
    });
  }

  function next(force = false) {
    const n = questions.findIndex((x, i) => i > pos && !done.has(x.id));
    // kanal darvozasi — birinchi vazifa tugagach (natijaga o'tishdan oldin), savollar o'rtasida emas
    if (!force && !gatePassed && n === -1) return setGate(true);
    if (n === -1) {
      haptic.success(); // test yakunlandi
      return startTransition(() => finishPractice(attemptId));
    }
    setPos(n);
    setResponse(initialResponse(questions[n]));
    setResult(null);
    setTimedOut(false);
    if (secondsPerQuestion) setDeadline(Date.now() + secondsPerQuestion * 1000);
  }

  // Klaviatura: 1–4 / A–D — variant, Enter — yuborish / keyingi
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!q || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) (result?.ok ? next : submit)();
        return;
      }
      if (e.key === "Enter") return (result?.ok ? next : submit)();
      if (result || !("options" in q.payload)) return;
      const i = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (i >= 0 && i < q.payload.options.length) setResponse({ index: i });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ── Dars topshirig'i: yozma javob qoralamasi (CloudStorage / localStorage, 7 kun) ──
  const dars = mode === "assignment";
  const written = dars && q?.type === "open" && !result?.ok && !timedOut;
  const app = useTelegramWebApp();
  const qid = q?.id;
  const typed = response && "text" in response ? response.text : "";
  useEffect(() => {
    if (!written || qid == null) return;
    let alive = true;
    void cloudGet(draftKey(attemptId, qid)).then((raw) => {
      const text = decodeTextDraft(raw);
      if (!alive || !text) return;
      setResponse((cur) => (cur && "text" in cur && cur.text.trim() ? cur : { text }));
    });
    return () => {
      alive = false;
    };
  }, [written, qid, attemptId, app]);
  useEffect(() => {
    if (!written || qid == null) return;
    const key = draftKey(attemptId, qid);
    const t = window.setTimeout(() => (typed.trim() ? cloudSet(key, encodeTextDraft(typed)) : cloudRemove(key)), 800);
    return () => window.clearTimeout(t);
  }, [written, qid, attemptId, typed]);

  // Dars topshirig'i: sahifa tugmasi pastga yopishadi, menyu yashiriladi. Telegram MainButton ishlatilmaydi:
  // 06.11 ba'zi mijozlarda u chiqmay, talabalar javob bera olmadi (ko'rinmasligini JS bilib bo'lmaydi)
  useHideTabs(dars);

  if (!q) return null;
  if (gate) {
    return (
      <div className="A sec-tay mx-auto max-w-2xl" data-live>
        <ChannelGate onPass={() => { setGatePassed(true); setGate(false); next(true); }} />
      </div>
    );
  }
  const locked = pending || Boolean(result?.ok) || timedOut;
  const progress = Math.round((done.size / questions.length) * 100);
  const ok = result?.ok ? result : null;
  const correctText = ok && !ok.correct && "options" in q.payload && ok.answer && "index" in ok.answer ? q.payload.options[ok.answer.index] : null;
  const correctLetter = correctText && ok?.answer && "index" in ok.answer ? "ABCDEFGH"[ok.answer.index] : null;

  return (
    <div className="A sec-tay mx-auto max-w-2xl" data-live>
      <div className="qtop">
        <Link href="/app/mashq" className="x" aria-label={`${topicTitle} — chiqish`}><I id="close" /></Link>
        {questions.length <= 30 ? (
          <div className="v8-qpath" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            {questions.map((x, i) => <i key={x.id} className={i === pos && !(x.id in outcome) ? "cu" : x.id in outcome ? (outcome[x.id] ? "ok" : "no") : ""} />)}
          </div>
        ) : <div className="bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress}%` }} /></div>}
        <span className={`streak ${combo ? "" : "off"}`} aria-label={`${combo} tasi ketma-ket to'g'ri`}><I id={combo ? "flame" : "flame-off"} />{combo}</span>
      </div>
      <div className="mb-1 flex flex-wrap items-center">
        {combo >= 3 && <span key={combo} className="combo"><I id="flame" />{combo} tasi ketma-ket!</span>}
        <span className={`tag ${combo >= 3 ? "" : "solo"} num`}>{Math.min(pos + 1, questions.length)} / {questions.length}</span>
        {secondsPerQuestion ? (
          <span className={`tag ${combo >= 3 ? "" : "solo"} num ${secLeft <= 5 && !result && !timedOut ? "bg-no-soft! text-no!" : ""}`} style={{ marginLeft: 8 }}><Ico e="⏱" /> {result || timedOut ? "—" : secLeft}</span>
        ) : null}
        <span className="mb-3 ml-auto truncate pl-2 text-[.7812rem] font-bold text-mute">{topicTitle}</span>
      </div>

      {/* Bosilgan zahoti: tanlangan javob «tekshirilmoqda» to'lqini bilan; to'g'ri/xato — faqat server javobidan */}
      <div className={pending ? "q-pending" : undefined}>
        <QuestionView question={q} response={response} onChange={setResponse} reveal={ok ? ok.answer : null} disabled={locked}
          paper={`Ish varag‘i · № ${Math.min(pos + 1, questions.length)}`} gone={gone[q.id]} />
      </div>
      {hint[q.id] && !ok && <p className="v8-hint"><Ico e="📖" /> Modda: {hint[q.id]}</p>}
      {jkMsg && !ok && <p className="v8-hint" role="status">{jkMsg}</p>}
      {!ok && !timedOut && !dars && !secondsPerQuestion && !demo && !noJokers && (
        <div className="v8-jk">
          <button type="button" disabled={pending || Boolean(gone[q.id]) || !["single", "fill_blank", "case"].includes(q.type)}
            onClick={() => startTransition(async () => {
              const r = await jokerFifty(attemptId, q.id);
              if (r.err) return setJkMsg(JOKER_ERR[r.err] ?? "Joker ishlamadi.");
              setJkMsg(null); setPrice50(r.next);
              const g = r.gone ?? [];
              setGone((x) => ({ ...x, [q.id]: g }));
              if (response && "index" in response && g.includes(response.index)) setResponse(null);
            })}><Ico e="✂️" /> 50/50{price50 ? ` · 🪙${price50}` : " · bepul"}</button>
          <button type="button" disabled={pending || Boolean(hint[q.id])}
            onClick={() => startTransition(async () => {
              const r = await jokerSource(attemptId, q.id);
              if (r.err || !r.hint) return setJkMsg(JOKER_ERR[r.err ?? "arg"] ?? "Joker ishlamadi.");
              setJkMsg(null); setPriceM(r.next);
              setHint((x) => ({ ...x, [q.id]: r.hint! }));
            })}><Ico e="📖" /> Modda{priceM ? ` · 🪙${priceM}` : " · bepul"}</button>
        </div>
      )}

      {result && !result.ok && result.reason === "limit" && <><PremiumNudge kind="limit" /><LimitCard onFinish={() => startTransition(() => finishPractice(attemptId))} /></>}
      {result && !result.ok && result.reason !== "limit" && (
        <p role="alert" className="notice err mt-4">{REASON_TEXT[result.reason]}</p>
      )}
      {timedOut && <p role="status" className="mt-4 rounded-xl bg-amber-soft px-4 py-3 text-sm font-semibold text-amber"><Ico e="⏱" /> Vaqt tugadi — bu savol hisobga olinmadi.</p>}

      {!(result && !result.ok && result.reason === "limit") && !ok && (
        <div className={dars ? "test-cta" : "mt-5"}>
          {timedOut ? (
            <button type="button" onClick={() => next()} disabled={pending} className="btn acc">{allDone ? "Natijani ko'rish" : "Keyingi savol"}</button>
          ) : (
            <button type="button" onClick={submit} disabled={!isComplete(q, response) || pending} aria-busy={pending} className="btn acc">{dars && q.type === "open" ? "Javobni yuborish" : dars ? "Javobni tekshirish" : "Tekshirish"}</button>
          )}
          {slow && <p role="status" className="mt-2 text-center text-sm font-semibold text-amber">Internet sekin — javob yuborilmoqda, biroz kuting.</p>}
        </div>
      )}

      {ok && (
        <>
          {/* v8 (prototip): izoh savol ostida — ish varag'i davomi, pastki oyna emas */}
          <div className="v8-exp" role="status">
            <span className={`vd ${ok.correct ? "ok" : "no"}`}>
              {ok.correct ? "✅ To‘g‘ri!" : ok.score > 0 ? `🟡 Qisman to‘g‘ri (${Math.round(ok.score * 100)}%)` : "❌ Xato."}
              {!ok.correct && correctLetter ? ` To‘g‘ri javob: ${correctLetter}` : ""}
            </span>
            {!ok.correct && correctText && !correctLetter && <span>To‘g‘ri javob — <b>{correctText}</b>.</span>}
            {ok.explanation && <span>{ok.explanation}</span>}
            {!ok.correct && <span className="sm">Savol xatolar ro‘yxatiga qo‘shildi</span>}
            {ok.sourceNote && <span className="src"><Ico e="📚" /> Manba: {ok.sourceNote.replace(/^\s*manba\s*:\s*/i, "")}</span>}
            {ok.limit != null && ok.usedToday >= ok.limit - 3 && (
              <span className="warn">Bugungi bepul limitdan {ok.usedToday}/{ok.limit} ishlatildi.</span>
            )}
            <div className="extra">
              <AiPanel
                key={q.id}
                attemptId={attemptId}
                questionId={q.id}
                premium={premium}
                enabled={aiEnabled}
                canRegrade={!ok.correct && q.type === "open" && (q.payload as { kind?: string }).kind === "text"}
                onRegraded={() => {
                  setResult({ ...ok, correct: true, score: 1 });
                }}
              />
              <ReportButton questionId={q.id} />
            </div>
          </div>
          <button type="button" onClick={() => next()} disabled={pending} className="v8-next">
            {allDone ? (pending ? "Natija hisoblanmoqda…" : "Natijani ko‘rish") : "Keyingi →"}
          </button>
        </>
      )}
    </div>
  );
}

function LimitCard({ onFinish }: { onFinish: () => void }) {
  return (
    <div className="mt-5 overflow-hidden rounded-[18px] border-2 border-gold/70 bg-gold-soft p-4">
      <p className="text-[1.0625rem] font-extrabold">Bugungi bepul savollar tugadi</p>
      <p className="mt-1 text-sm">Premium bilan to‘xtamasdan davom eting:</p>
      <ul className="mt-2 space-y-0.5 text-sm font-semibold">
        <li><Ico e="✓" /> Cheksiz aqlli mashq — zaif mavzularingizdan</li>
        <li><Ico e="✓" /> 10 ta sertifikat formatidagi sinov varianti</li>
        <li><Ico e="✓" /> Har javobga izoh va qonun moddasi</li>
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/app/premium" className="btn gold flex-1" style={{ height: 50, fontSize: 15 }}>Premium — Doyse obunasi</Link>
        <button type="button" onClick={onFinish} className="btn-ghost lg-b">Natijani ko&apos;rish</button>
      </div>
      <p className="mt-2 text-xs text-mute">Yoki ertaga yana bepul savollar · kunlik test har kuni bepul</p>
    </div>
  );
}
