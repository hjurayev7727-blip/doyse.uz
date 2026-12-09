// Suyuq shisha: kampus sahnasi ustidagi [data-shisha] elementlar ostidagi suratni linza kabi sindiradi.
// Bitta yashirin WebGL2 tuval hammasini chizadi, bo'laklari elementlarga ko'chiriladi. WebGL2 bo'lmasa — kampus.css dagi oddiy shisha.
// Kutubxona: shu papka (MIT, LICENSE). Usul Femida loyihasidan olingan.
import { LiquidGlassWebGLV2 } from './v2.js';

const KICHIK = 0.5, // ostki surat yarim o'lchamda yig'iladi
  H = document.documentElement,
  gl = document.createElement('canvas'),
  ost = document.createElement('canvas'),
  c = ost.getContext('2d', { alpha: false }),
  bolak = new WeakMap();
// tuval sahifaga qo'shilmaydi, o'lchamini kutubxona shu yerdan oladi
Object.defineProperty(gl, 'clientWidth', { get: () => innerWidth });
Object.defineProperty(gl, 'clientHeight', { get: () => innerHeight });
let lg = null,
  gacha = 0,
  raf = 0,
  oxirgi = 0,
  sekin = 0;
const ochir = () => {
  H.classList.remove('shisha-gl');
  lg = null;
};
try {
  if (LiquidGlassWebGLV2.isSupported())
    lg = new LiquidGlassWebGLV2(gl, {
      compositeMode: 'overlay',
      autoResize: false,
      material: {
        refraction: 96,
        edgeReach: 0.2,
        edgeWidth: 0.26,
        dispersion: 3,
        body: 0.2,
        absorption: 0.12,
        rim: 0.4,
        reflection: 0.42,
        highlight: 0.7,
        echo: 0.4,
      },
      onContextLost: ochir,
    });
    lg.lightWorkerUnavailable = true; // CSP blob-worker'ni to'sadi, yorug'lik asosiy oqimda hisoblanadi
} catch {
  /* WebGL yo'q */
}

const sahna = () => document.querySelector('.kmp-st');
const korinadi = (e, r) =>
  r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && e.checkVisibility({ visibilityProperty: true });

function ostini(st) {
  const w = Math.round(innerWidth * KICHIK),
    h = Math.round(innerHeight * KICHIK);
  if (ost.width !== w || ost.height !== h) {
    ost.width = w;
    ost.height = h;
    lg.setBackdrop(ost, { update: 'static', autoStart: false, shouldRender: false });
  }
  c.setTransform(KICHIK, 0, 0, KICHIK, 0, 0);
  c.fillStyle = '#e9eef2';
  c.fillRect(0, 0, innerWidth, innerHeight);
  const r = st.getBoundingClientRect(),
    i = st.querySelector('img');
  if (i?.naturalWidth && i.checkVisibility()) c.drawImage(i, r.left, r.top, r.width, r.height);
}

function chiz(st) {
  const l = [];
  for (const e of document.querySelectorAll('[data-shisha]')) {
    const r = e.getBoundingClientRect();
    if (korinadi(e, r)) l.push([e, r]);
  }
  if (!l.length) return;
  ostini(st);
  lg.updateBackdrop(false);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  lg.setElements(
    l.map(([e, r], i) => {
      const xira = e.dataset.shisha === 'xira'; // matnli katta oyna xiraroq
      return {
        id: `s${i}`,
        shape: 'rect',
        x: r.left,
        y: r.top,
        width: r.width,
        height: r.height,
        radius: Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, r.width / 2, r.height / 2),
        tint: xira ? 1.5 : 1.05,
        frost: xira ? 0.3 : 0.12,
      };
    }),
    false,
  );
  lg.render({ force: true, dpr });
  if (!lg || lg.contextLost) return;
  for (const [e, r] of l) {
    let b = bolak.get(e);
    if (!b) {
      b = document.createElement('canvas');
      b.className = 'lgb';
      b.setAttribute('aria-hidden', 'true');
      bolak.set(e, b);
    }
    if (b.parentNode !== e) e.append(b);
    const w = Math.round(r.width * dpr),
      h = Math.round(r.height * dpr);
    if (b.width !== w || b.height !== h) {
      b.width = w;
      b.height = h;
    }
    const t = b.getContext('2d');
    t.clearRect(0, 0, w, h);
    t.drawImage(gl, r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr, 0, 0, w, h);
  }
  H.classList.add('shisha-gl');
}

function kadr(t) {
  raf = 0;
  const st = lg && sahna();
  if (!st) return;
  const faol = performance.now() < gacha;
  if (faol || t - oxirgi > 32) {
    oxirgi = t;
    const b = performance.now();
    try {
      chiz(st);
    } catch (e) {
      console.warn('shisha', e);
      ochir();
      return;
    }
    // kuchsiz qurilma: ketma-ket 30 kadr 20 ms dan sekin bo'lsa, oddiy shishaga o'tiladi
    sekin = performance.now() - b > 20 ? sekin + 1 : 0;
    if (sekin > 30) {
      ochir();
      return;
    }
  }
  if (faol) raf = requestAnimationFrame(kadr);
}
export function uygot(ms = 600) {
  if (!lg) return;
  gacha = Math.max(gacha, performance.now() + ms);
  raf ||= requestAnimationFrame(kadr);
}
for (const t of ['scroll', 'resize', 'transitionrun', 'load', 'playing', 'visibilitychange', 'pointerover'])
  addEventListener(t, () => sahna() && uygot(400), true);
