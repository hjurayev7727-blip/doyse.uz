// A'lobek — A+ maskoti (dizayn/v6g/namuna.html, dizayn/logo-v6d/sertifikat-1*.svg). Inline SVG: ko'z va qo'l harakati CSS bilan
// (img ichida animatsiya ishlamaydi). Tana `#v6-al-body` — V6Sprite ichida.
export type Mood = "normal" | "joy" | "sad" | "wink" | "wow" | "proud";

const B = "#534F48";
const legs = (
  <>
    <path d="M78 174v14M122 174v14" fill="none" stroke={B} strokeWidth="6" strokeLinecap="round" />
    <ellipse cx="74" cy="190" rx="10" ry="5" fill={B} />
    <ellipse cx="126" cy="190" rx="10" ry="5" fill={B} />
  </>
);
const armDown = (
  <>
    <path d="M46 112q-16 10-18 28" fill="none" stroke={B} strokeWidth="6" strokeLinecap="round" />
    <circle cx="28" cy="144" r="8.5" fill="#fff" stroke={B} strokeWidth="2.5" />
  </>
);
const armsUp = (
  <>
    <path d="M46 102q-18-14-20-38" fill="none" stroke={B} strokeWidth="6" strokeLinecap="round" />
    <circle cx="26" cy="60" r="8.5" fill="#fff" stroke={B} strokeWidth="2.5" />
    <path d="M154 102q18-14 20-38" fill="none" stroke={B} strokeWidth="6" strokeLinecap="round" />
    <circle cx="174" cy="60" r="8.5" fill="#fff" stroke={B} strokeWidth="2.5" />
  </>
);
const wave = (
  <g className="al-wave">
    <path d="M154 112q20-2 24-26" fill="none" stroke={B} strokeWidth="6" strokeLinecap="round" />
    <rect x="173" y="66" width="6" height="12" rx="3" fill="#fff" stroke={B} strokeWidth="2.5" />
    <circle cx="176" cy="84" r="8.5" fill="#fff" stroke={B} strokeWidth="2.5" />
  </g>
);
const point = (
  <>
    <path d="M154 110q16-2 30-14" fill="none" stroke={B} strokeWidth="6" strokeLinecap="round" />
    <circle cx="186" cy="94" r="8.5" fill="#fff" stroke={B} strokeWidth="2.5" />
  </>
);
const whites = (
  <>
    <circle cx="82" cy="78" r="15" fill="#fff" />
    <circle cx="118" cy="78" r="15" fill="#fff" />
  </>
);
const pup = (x: number, y: number) => (
  <g className="pup">
    <circle cx={x} cy={y} r="7" fill="#171614" />
    <circle cx={x + 2.4} cy={y - 2.6} r="2.4" fill="#fff" />
  </g>
);
const eyes = (dx = 0, dy = 0, onlyLeft = false) => (
  <g className="pups">
    <g className="eye l">{pup(84 + dx, 80 + dy)}</g>
    {!onlyLeft && <g className="eye r">{pup(120 + dx, 80 + dy)}</g>}
  </g>
);
const winkR = <path d="M110 81q8 6 16 0" fill="none" stroke="#171614" strokeWidth="4.5" strokeLinecap="round" />;
const glasses = (
  <>
    <circle cx="82" cy="78" r="15" fill="none" stroke="#E0A23A" strokeWidth="5" />
    <circle cx="118" cy="78" r="15" fill="none" stroke="#E0A23A" strokeWidth="5" />
    <path d="M97 75q3-4 6 0" fill="none" stroke="#E0A23A" strokeWidth="4" />
    <circle cx="66" cy="96" r="6" fill="#FF8FB1" opacity=".55" />
    <circle cx="134" cy="96" r="6" fill="#FF8FB1" opacity=".55" />
  </>
);
const smile = (d: string) => <path d={d} fill="none" stroke="#171614" strokeWidth="4" strokeLinecap="round" />;
const happyEyes = (
  <>
    <path d="M73.5 82.5Q82 70 90.5 82.5" fill="none" stroke="#171614" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M109.5 82.5Q118 70 126.5 82.5" fill="none" stroke="#171614" strokeWidth="4.5" strokeLinecap="round" />
    <path fill="#171614" d="M91.95 100Q100 116.7 108.05 100z" />
    <ellipse cx="100" cy="108.65" rx="3.5" ry="2.24" fill="#FF8FB1" />
  </>
);

const PARTS: Record<Mood, React.ReactNode> = {
  normal: <>{armDown}{wave}<use href="#v6-al-body" />{whites}{eyes()}{smile("M93 102Q100 108.3 107 102")}</>,
  wow: <>{armDown}{point}<use href="#v6-al-body" />{whites}{eyes(1, 1)}{smile("M90 100Q100 112 110 100")}
    <path d="M72 62q9-6 18-2M128 62q-9-6-18-2" fill="none" stroke="#171614" strokeWidth="3.4" strokeLinecap="round" /></>,
  joy: <>{armsUp}<use href="#v6-al-body" />{whites}{happyEyes}</>,
  sad: <>{armDown}{wave}<use href="#v6-al-body" />{whites}{eyes(-3, 1.5)}
    <path d="M71 61l17-4M129 61l-17-4" stroke="#171614" strokeWidth="3.6" strokeLinecap="round" />{smile("M93 104q7 5 14 0")}</>,
  wink: <>{armDown}{point}<use href="#v6-al-body" />{whites}{eyes(0, 0, true)}{winkR}{smile("M91 100Q100 111 109 100")}</>,
  proud: <>{armsUp}<use href="#v6-al-body" />{whites}{eyes(0, 0, true)}{winkR}{smile("M91 100Q100 111 109 100")}</>,
};

/**
 * @param calm — cheksiz animatsiyasiz (nafas/pirpirash yo'q); ekranda 2 tadan ortiq cheksiz bo'lmasligi uchun
 * @param noBreathe — faqat pirpirash (Tayyorlov: puls + pirpirash)
 */
export function Alobek({ mood = "normal", className = "", calm, noBreathe, label }: { mood?: Mood; className?: string; calm?: boolean; noBreathe?: boolean; label?: string }) {
  const cls = ["al", mood === "normal" && "winky", calm && "calm", noBreathe && "nobreathe", className].filter(Boolean).join(" ");
  return (
    <svg className={cls} viewBox="0 0 200 200" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g className="al-b">{legs}{PARTS[mood]}{glasses}</g>
    </svg>
  );
}
