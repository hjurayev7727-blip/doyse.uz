"use client";
import type {
  Answer,
  ChoicePayload,
  ClientQuestion,
  MatchingAnswer,
  MultiAnswer,
  MatchingPayload,
  OpenPayload,
  OrderingAnswer,
  OrderingPayload,
  QuestionType,
  Response,
} from "@/lib/questions";

import { useState } from "react";
import { haptic } from "@/lib/haptic";

const LETTERS = "ABCDEFGHIJ";

const TYPE_LABEL: Record<QuestionType, string> = {
  single: "Test",
  multi: "Bir nechta to'g'ri javob",
  fill_blank: "Bo'sh joyni to'ldiring",
  case: "Amaliy vaziyat",
  matching: "Moslashtiring",
  ordering: "Tartiblang",
  open: "Yozma javob",
};

type Props = {
  question: ClientQuestion;
  response: Response | null;
  onChange: (r: Response) => void;
  /** javobdan keyin — to'g'ri javob (ko'rsatish rejimi) */
  reveal: Answer | null;
  disabled: boolean;
  /** v8: savol «ish varag'i»da — sarlavha matni (masalan «Ish varag‘i · № 3») */
  paper?: string;
  /** v8: 50/50 jokeri olib tashlagan variantlar */
  gone?: number[];
};

/** Javob to'liq kiritilganmi (yuborish tugmasini yoqish uchun) */
export function isComplete(q: ClientQuestion, r: Response | null): boolean {
  if (!r) return false;
  switch (q.type) {
    case "matching":
      return "map" in r && r.map.length === (q.payload as MatchingPayload).left.length && r.map.every((x) => x >= 0);
    case "ordering":
      return "order" in r;
    case "open":
      return "text" in r && r.text.trim().length > 0;
    case "multi":
      return "indexes" in r && r.indexes.length > 0;
    default:
      return "index" in r;
  }
}

/** Boshlang'ich javob holati (tartiblash — ko'rsatilgan tartib) */
export function initialResponse(q: ClientQuestion): Response | null {
  if (q.type === "ordering") return { order: (q.payload as OrderingPayload).items.map((_, i) => i) };
  if (q.type === "matching") return { map: (q.payload as MatchingPayload).left.map(() => -1) };
  return null;
}

export function QuestionView({ question: q, response, onChange, reveal, disabled, paper, gone }: Props) {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs text-mute">
        <span className="eyebrow">{TYPE_LABEL[q.type]}</span>
        <span aria-label={`Qiyinlik ${q.difficulty} / 3`} className="flex gap-0.5">
          {[1, 2, 3].map((l) => <span key={l} className={`h-1.5 w-3 rounded-full ${l <= q.difficulty ? "bg-gold" : "bg-line"}`} />)}
        </span>
      </p>

      <div className={paper ? "v8-paper" : undefined}>
        {paper && <div className="hd2"><span>{paper}</span><span>{TYPE_LABEL[q.type]}</span></div>}
        {q.context && (
          <p className="mt-4 whitespace-pre-line border-l-[3px] border-gold bg-gold-soft/60 px-4 py-3 text-[15.5px] leading-relaxed">{q.context}</p>
        )}
        <h2 className="mt-3 whitespace-pre-line font-sans text-[19px] font-extrabold leading-[1.3] tracking-[-.01em]">{q.stem}</h2>
      </div>

      <div className="mt-5">
        {(q.type === "single" || q.type === "fill_blank" || q.type === "case") && (
          <Choice payload={q.payload as ChoicePayload} value={response && "index" in response ? response.index : null}
            onPick={(index) => onChange({ index })} correct={reveal && "index" in reveal ? reveal.index : null} disabled={disabled} gone={gone} />
        )}
        {q.type === "multi" && (
          <Multi payload={q.payload as ChoicePayload} value={response && "indexes" in response ? response.indexes : []}
            onChange={(indexes) => onChange({ indexes })} correct={reveal && "indexes" in reveal ? (reveal as MultiAnswer).indexes : null} disabled={disabled} />
        )}
        {q.type === "matching" && (
          <Matching payload={q.payload as MatchingPayload} value={response && "map" in response ? response.map : []}
            onChange={(map) => onChange({ map })} reveal={reveal as MatchingAnswer | null} disabled={disabled} />
        )}
        {q.type === "ordering" && (
          <Ordering payload={q.payload as OrderingPayload} value={response && "order" in response ? response.order : []}
            onChange={(order) => onChange({ order })} reveal={reveal as OrderingAnswer | null} disabled={disabled} />
        )}
        {q.type === "open" && (
          <input
            className="w-full rounded-[14px] border border-line bg-card px-4 py-3.5 text-[15px] font-medium outline-none focus:border-navy focus:ring-4 focus:ring-navy/10 dark:focus:border-gold"
            placeholder={(q.payload as OpenPayload).kind === "article" ? "Modda raqami…" : (q.payload as OpenPayload).kind === "number" ? "Raqam…" : "Javobingiz…"}
            value={response && "text" in response ? response.text : ""}
            onChange={(e) => onChange({ text: e.target.value })}
            disabled={disabled}
            autoComplete="off"
            spellCheck={false}
          />
        )}
      </div>
    </div>
  );
}

function Choice({ payload, value, onPick, correct, disabled, gone }: {
  payload: ChoicePayload; value: number | null; onPick: (i: number) => void; correct: number | null; disabled: boolean; gone?: number[];
}) {
  return (
    <>
      {payload.statements && (
        <ol className="mb-4 space-y-2 border-l border-line pl-4 text-[15.5px] leading-relaxed">
          {payload.statements.map((s, i) => (
            <li key={i}>{/^\s*\d+[).]/.test(s) ? s : <><b className="font-semibold text-gold-text">{i + 1})</b> {s}</>}</li>
          ))}
        </ol>
      )}
      <div className="grid gap-2.5" role="radiogroup">
        {payload.options.map((opt, i) => {
          // v6g: to'g'ri tanlangan — «ok», xato — «no» (silkinadi), tanlanmagan to'g'ri javob — «right» (uzuq hoshiya)
          const state = correct == null ? (value === i ? "picked" : "idle")
            : i === correct ? (value === i ? "ok" : "right") : value === i ? "no" : "idle";
          return (
            <button key={i} type="button" role="radio" aria-checked={value === i} disabled={disabled || (correct == null && gone?.includes(i))} onClick={() => onPick(i)} className={`v6-opt opt${correct == null && gone?.includes(i) ? " v8-gone" : ""}`} data-s={state}>
              <span className="l">{LETTERS[i]}</span>
              <span className="flex-1">{opt}</span>
              {(state === "ok" || state === "right") && <Mark ok />}
              {state === "no" && <Mark />}
            </button>
          );
        })}
      </div>
    </>
  );
}

function Multi({ payload, value, onChange, correct, disabled }: {
  payload: ChoicePayload; value: number[]; onChange: (v: number[]) => void; correct: number[] | null; disabled: boolean;
}) {
  const toggle = (i: number) => onChange(value.includes(i) ? value.filter((x) => x !== i) : [...value, i].sort((a, b) => a - b));
  return (
    <>
      <p className="mb-3 text-sm text-mute">Barcha to&apos;g&apos;ri javoblarni belgilang.</p>
      <div className="grid gap-2.5 sm:grid-cols-2" role="group">
        {payload.options.map((opt, i) => {
          const picked = value.includes(i);
          const state = correct == null ? (picked ? "picked" : "idle")
            : correct.includes(i) ? (picked ? "ok" : "missed") : picked ? "no" : "idle";
          return (
            <button key={i} type="button" role="checkbox" aria-checked={picked} disabled={disabled} onClick={() => toggle(i)} className="v6-opt opt" data-s={state}>
              <span className="l">{LETTERS[i]}</span>
              <span className="flex-1">{opt}</span>
              {state === "missed" && <span className="text-xs font-semibold text-ok">to&apos;g&apos;ri edi</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

// juft ranglari: yashil/qizil yo'q — ular natija uchun band
const PAIR = ["#706c62", "#d99a00", "#807b6f", "#12a47c", "#ec4899", "#f97316", "#787268", "#1db884"];

/** Ikki ustun: chapdan bandni, o'ngdan javobni bosib juftlanadi (native <select> Telegram Android'da ochilmaydi) */
function Matching({ payload, value, onChange, reveal, disabled }: {
  payload: MatchingPayload; value: number[]; onChange: (m: number[]) => void; reveal: MatchingAnswer | null; disabled: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const map = payload.left.map((_, i) => value[i] ?? -1);
  const leftOf = (j: number) => map.indexOf(j);

  if (reveal) {
    return (
      <div className="space-y-2">
        {payload.left.map((l, i) => {
          const ok = reveal.map[i] === map[i];
          return (
            <div key={i} className={`rounded-[14px] border-2 px-3 py-2.5 ${ok ? "border-ok bg-ok-soft" : "border-no bg-no-soft"}`}>
              <p className="text-[15px] font-bold">{l}</p>
              <p className="mt-0.5 text-[14px] font-semibold">→ {map[i] >= 0 ? payload.right[map[i]] : "—"}</p>
              {!ok && <p className="mt-0.5 text-sm font-semibold text-ok">To&apos;g&apos;ri: {payload.right[reveal.map[i]]}</p>}
            </div>
          );
        })}
      </div>
    );
  }

  const pickLeft = (i: number) => {
    haptic.select();
    if (map[i] >= 0) onChange(map.map((x, k) => (k === i ? -1 : x))); // juftni bekor qilib, qayta tanlash
    setActive(active === i ? null : i);
  };
  const pickRight = (j: number) => {
    const owner = leftOf(j);
    if (active == null) {
      if (owner >= 0) { haptic.select(); onChange(map.map((x, k) => (k === owner ? -1 : x))); }
      return;
    }
    haptic.tap();
    onChange(map.map((x, k) => (k === active ? j : x === j ? -1 : x)));
    setActive(null);
  };
  const tile = (pair: number, isActive: boolean) => ({
    className: `relative flex min-h-[54px] w-full items-center rounded-[14px] border-2 border-b-4 px-3 py-2 text-left text-[14px] font-bold leading-snug transition-colors ${isActive ? "border-navy bg-cyan-soft dark:border-gold" : pair < 0 ? "border-line bg-card" : "bg-card"}`,
    style: pair >= 0 ? { borderColor: PAIR[pair % PAIR.length], background: `${PAIR[pair % PAIR.length]}14` } : undefined,
  });
  const badge = (pair: number) => pair >= 0 && (
    <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: PAIR[pair % PAIR.length] }}>{pair + 1}</span>
  );

  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold text-mute">Chapdan bandni, so&apos;ng o&apos;ngdan unga mos javobni bosing</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-2">
          {payload.left.map((l, i) => (
            <button key={i} type="button" disabled={disabled} aria-pressed={active === i} onClick={() => pickLeft(i)} {...tile(map[i] >= 0 ? i : -1, active === i)}>
              {l}{badge(map[i] >= 0 ? i : -1)}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {payload.right.map((r, j) => {
            const owner = leftOf(j);
            return (
              <button key={j} type="button" disabled={disabled} onClick={() => pickRight(j)} {...tile(owner, false)}>
                {r}{badge(owner)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Ordering({ payload, value, onChange, reveal, disabled }: {
  payload: OrderingPayload; value: number[]; onChange: (o: number[]) => void; reveal: OrderingAnswer | null; disabled: boolean;
}) {
  const move = (pos: number, dir: -1 | 1) => {
    const next = [...value];
    const to = pos + dir;
    if (to < 0 || to >= next.length) return;
    [next[pos], next[to]] = [next[to], next[pos]];
    onChange(next);
  };
  return (
    <ol className="space-y-2">
      {value.map((itemIdx, pos) => {
        const state = reveal ? (reveal.order[pos] === itemIdx ? "ok" : "no") : "idle";
        return (
          <li key={itemIdx} className={`flex items-center gap-3 rounded-[14px] border px-3 py-2.5 ${state === "ok" ? "border-ok bg-ok-soft" : state === "no" ? "border-no bg-no-soft" : "border-line bg-card"}`}>
            <span className="flex h-[26px] min-w-[26px] items-center justify-center rounded-lg bg-bg text-[13px] font-semibold text-navy dark:text-ink">{pos + 1}</span>
            <span className="flex-1 text-[15px] font-semibold">{payload.items[itemIdx]}</span>
            {!disabled && (
              <span className="flex flex-col">
                <button type="button" onClick={() => move(pos, -1)} disabled={pos === 0} aria-label="Yuqoriga" className="px-2 leading-none text-mute enabled:hover:text-cyan-2 disabled:opacity-30">▲</button>
                <button type="button" onClick={() => move(pos, 1)} disabled={pos === value.length - 1} aria-label="Pastga" className="px-2 leading-none text-mute enabled:hover:text-cyan-2 disabled:opacity-30">▼</button>
              </span>
            )}
          </li>
        );
      })}
      {reveal && value.some((v, i) => reveal.order[i] !== v) && (
        <li className="pt-1 text-sm font-semibold text-ok">To&apos;g&apos;ri tartib: {reveal.order.map((i) => payload.items[i]).join(" → ")}</li>
      )}
    </ol>
  );
}

/** To'g'ri (✓) yoki xato (✕) belgisi — sprite ikonkasi */
function Mark({ ok = false }: { ok?: boolean }) {
  return (
    <svg className="mk" aria-label={ok ? "to'g'ri" : "xato"} role="img">
      <use href={ok ? "#v6-check" : "#v6-x3"} />
    </svg>
  );
}
