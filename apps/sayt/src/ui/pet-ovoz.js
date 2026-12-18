// 17.12 22:06 (Sultan karta: «Multfilm ovozi»): Doysecha gapirganda multfilm qahramonidek g'o'ldiraydi.
// Fayl yuklanmaydi — WebAudio sintezi: har bo'g'in «unli» (ikki formant filtrli to'lqin), ohang kayfiyatga qarab.
// Ovoz o'chirilgan bo'lsa (dy_ovoz_yoq, Sozlamalar) jim turadi.
import { ovozYoqmi } from '../core/ovoz.js';

// p — asosiy balandlik (Hz), o — bo'g'in davomi (s), t — to'lqin, k — balandlik (0..1), e — ohang yo'nalishi (+ ko'tariladi, − pasayadi), tit — titrash
const KAY = {
  salom: { p: 340, o: 0.085, t: 'triangle', k: 0.16, e: 0.12 },
  quvonch: { p: 420, o: 0.075, t: 'triangle', k: 0.17, e: 0.3 },
  kuladi: { p: 470, o: 0.07, t: 'triangle', k: 0.18, e: -0.1, kul: 1 },
  uyaladi: { p: 360, o: 0.1, t: 'sine', k: 0.09, e: -0.25 },
  xafa: { p: 200, o: 0.07, t: 'sawtooth', k: 0.1, e: -0.15 },
  oylayapti: { p: 300, o: 0.11, t: 'triangle', k: 0.12, e: 0.2 },
  qorqdi: { p: 520, o: 0.06, t: 'sine', k: 0.13, e: 0.1, tit: 1 },
};
// unlilar formantlari (taxminiy): a, e, i, o, u
const UNLI = { a: [800, 1200], e: [500, 1900], i: [320, 2300], o: [500, 900], u: [350, 800] };

let ctx;
let oxirgi = 0;

function bogin(t0, f, dav, kay, unli, bal) {
  const o = ctx.createOscillator();
  o.type = kay.t;
  o.frequency.setValueAtTime(f, t0);
  o.frequency.linearRampToValueAtTime(f * (1 + kay.e * 0.35), t0 + dav);
  if (kay.tit) {
    const l = ctx.createOscillator();
    const lg = ctx.createGain();
    l.frequency.value = 22;
    lg.gain.value = f * 0.06;
    l.connect(lg).connect(o.frequency);
    l.start(t0);
    l.stop(t0 + dav + 0.02);
  }
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(bal, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dav);
  const [f1, f2] = UNLI[unli];
  for (const [fc, q, b] of [[f1, 6, 1], [f2, 9, 0.6]]) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = fc;
    bp.Q.value = q;
    const bg = ctx.createGain();
    bg.gain.value = b * 3;
    o.connect(bp).connect(bg).connect(g);
  }
  g.connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dav + 0.02);
}

/** Matnni «o'qiydi»: unlilar soniga qarab bo'g'inlar (≤14), kayfiyat ohangida. Kulganda «ha-ha-ha». */
export function petOvoz(matn, kayNom = 'salom') {
  if (!ovozYoqmi() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const now = performance.now();
  if (now - oxirgi < 250) return; // ketma-ket bosishda ovozlar ustma-ust tushmasin
  oxirgi = now;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const kay = KAY[kayNom] || KAY.salom;
    let unlilar = (String(matn).toLowerCase().match(/[aeiou]/g) || []);
    if (kay.kul) unlilar = ['a', 'a', 'a', 'a'];
    unlilar = unlilar.slice(0, 14);
    if (!unlilar.length) unlilar = ['a', 'o'];
    let t = ctx.currentTime + 0.02;
    unlilar.forEach((u, i) => {
      const oxir = i === unlilar.length - 1;
      // jumla ohangi: boshida baland, oxirida kayfiyat yo'nalishida; har bo'g'in tasodifiy ±8%
      const f = kay.p * (1 + (Math.random() - 0.5) * 0.16 + (oxir ? kay.e * 0.5 : 0) + (kay.kul ? -i * 0.04 : 0));
      const dav = kay.o * (oxir ? 1.8 : 0.8 + Math.random() * 0.5);
      bogin(t, f, dav, kay, u, kay.k);
      t += dav + (kay.kul ? 0.06 : 0.018 + Math.random() * 0.03);
    });
  } catch {}
}
