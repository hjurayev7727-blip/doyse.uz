// Doysecha — Doyse maskoti (sariq papka). Chizma apps/web/site/doysecha.js (window.XD) dan o'zgarishsiz ko'chirilgan.
// 15.11 (egasi): A'lobek o'rniga. Komponent nomi va parametrlari eski — chaqiruvchi sahifalar o'zgarmaydi.
// Kayfiyat mosligi: normal→salom, joy→togri, sad→hechqisi, wow→hayrat, proud→golib; wink uchun alohida poza yo'q — salom.
export type Mood = "normal" | "joy" | "sad" | "wink" | "wow" | "proud";
type Pose = "salom" | "togri" | "hechqisi" | "hayrat" | "golib";
const POSE: Record<Mood, Pose> = { normal: "salom", joy: "togri", sad: "hechqisi", wink: "salom", wow: "hayrat", proud: "golib" };

const EM = "#F5B400", EMD = "#D99A00", INK = "#1D1C19", LIMB = "#F6F4EE", SH = "#E09A00";
const ln = (d: string, w = 3.4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const arm = (d: string, hx: number, hy: number) => ln(d, 10.5) + ln(d, 7, LIMB) + `<circle cx="${hx}" cy="${hy}" r="5.6" fill="${LIMB}" stroke="${INK}" stroke-width="1.8"/>`;
const spark = (x: number, y: number, s: number) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-9 2.4-2.4 9 0 2.4 2.4 0 9-2.4 2.4-9 0-2.4-2.4z" fill="${EM}"/>`;
const eye = (x: number, y: number, px: number, py: number, big = false) =>
  `<ellipse cx="${x}" cy="${y}" rx="${big ? 11 : 9}" ry="${big ? 12.5 : 10.5}" fill="#fff" stroke="${INK}" stroke-width="3.2"/>` +
  `<circle cx="${x + px}" cy="${y + py}" r="${big ? 5.6 : 4.8}" fill="${INK}"/><circle cx="${x + px + 1.7}" cy="${y + py - 1.9}" r="1.7" fill="#fff"/>`;
const happy = (x: number, y: number) => ln(`M${x - 8} ${y + 2}q8-10 16 0`, 4);
const L = 52, R = 88, EY = 72, MY = 91;
// [ko'zlar, qoshlar, og'iz]
const FACE: Record<Pose, [string, string, string]> = {
  salom: [eye(L, EY, 1, 1) + eye(R, EY, 1, 1), ln("M44 56q8-6 16-2") + ln("M80 54q8-4 16 2"), ln(`M61 ${MY}q9 8 18 0`, 3.6)],
  togri: [happy(L, EY) + happy(R, EY), ln("M44 55q8-6 16-2") + ln("M80 53q8-4 16 2"), `<path d="M59 ${MY - 3}h22q-2 13-11 13t-11-13z" fill="${INK}"/><path d="M64 ${MY + 6}q6 4 12 0" fill="#F37E6B"/>`],
  hechqisi: [eye(L, EY, 0, 2) + eye(R, EY, 0, 2), ln("M44 58l15-5") + ln("M96 58l-15-5"), ln(`M62 ${MY + 1}q8 5 16 0`, 3.4)],
  hayrat: [eye(L, EY - 1, 0, 0, true) + eye(R, EY - 1, 0, 0, true), ln("M42 52q9-7 18-1") + ln("M80 51q9-6 18 1"), `<ellipse cx="70" cy="${MY + 2}" rx="5" ry="6.5" fill="${INK}"/>`],
  golib: [happy(L, EY) + happy(R, EY), ln("M44 55q8-6 16-2") + ln("M80 53q8-4 16 2"), `<path d="M56 ${MY - 4}h28q-3 16-14 16t-14-16z" fill="${INK}"/><path d="M62 ${MY + 6}q8 5 16 0" fill="#F37E6B"/>`],
};
const ARMS: Record<Pose, string> = {
  salom: arm("M16 82q-12 8-10 22", 6, 104) + arm("M124 76q15-6 13-26", 137, 50),
  togri: arm("M16 78q-14-6-12-26", 4, 52) + arm("M124 78q14-6 12-26", 136, 52),
  hechqisi: arm("M16 82q-12 8-10 22", 6, 104) + arm("M124 72q16-14 2-30", 126, 42),
  hayrat: arm("M16 74q-16-2-14-24", 2, 50) + arm("M124 74q16-2 14-24", 138, 50),
  golib: arm("M16 76q-14-8-10-30", 6, 46) + arm("M124 76q14-8 10-30", 134, 46),
};
const FX: Record<Pose, string> = {
  salom: "", hechqisi: "",
  togri: spark(14, 30, 0.9) + spark(128, 26, 0.7),
  hayrat: ln("M18 30l-7-6M24 20l-3-8M122 30l7-6M116 20l3-8", 3),
  golib: spark(10, 28, 1) + spark(130, 22, 0.8) + spark(70, 4, 0.6),
};
function body(p: Pose) {
  const [eyes, brows, mouth] = FACE[p];
  const tilt = p === "hechqisi" ? ' transform="rotate(-6 70 100)"' : "";
  return FX[p] + `<g class="al-b"><g${tilt}>` +
    ln("M50 112v9", 11.5) + ln("M90 112v9", 11.5) + ln("M50 112v9", 8, LIMB) + ln("M90 112v9", 8, LIMB) +
    `<ellipse cx="47" cy="123" rx="8.5" ry="4.2" fill="${LIMB}" stroke="${INK}" stroke-width="1.8"/><ellipse cx="93" cy="123" rx="8.5" ry="4.2" fill="${LIMB}" stroke="${INK}" stroke-width="1.8"/>` +
    `<path d="M18 34a8 8 0 0 1 8-8h20a8 8 0 0 1 6.5 3.4L57 36h57a8 8 0 0 1 8 8v52H18z" fill="${EMD}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
    `<rect x="54" y="28" width="58" height="26" rx="3.5" fill="#fff" stroke="${INK}" stroke-width="3"/>` + ln("M62 37h36", 2.6, "#C9D3D1") + ln("M62 44h26", 2.6, "#C9D3D1") +
    `<rect x="13" y="44" width="114" height="70" rx="13" fill="${EM}" stroke="${INK}" stroke-width="4.5"/>` +
    `<path d="M15.5 92q54.5 13 109 0v9a11 11 0 0 1-11 11h-87a11 11 0 0 1-11-11z" fill="${SH}" opacity=".55"/>` +
    ln("M24 53h26", 3, "rgba(255,255,255,.55)") +
    ARMS[p] + `<g class="pups">${eyes}</g>` + brows + mouth + "</g></g>";
}

/**
 * @param calm — cheksiz animatsiyasiz (nafas/pirpirash yo'q); ekranda 2 tadan ortiq cheksiz bo'lmasligi uchun
 * @param noBreathe — faqat pirpirash (Tayyorlov: puls + pirpirash)
 */
export function Alobek({ mood = "normal", className = "", calm, noBreathe, label }: { mood?: Mood; className?: string; calm?: boolean; noBreathe?: boolean; label?: string }) {
  const cls = ["al", calm && "calm", noBreathe && "nobreathe", className].filter(Boolean).join(" ");
  return (
    <svg className={cls} viewBox="-6 -4 152 140" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: body(POSE[mood]) }} />
  );
}
