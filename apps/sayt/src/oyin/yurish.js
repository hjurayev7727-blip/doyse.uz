// 21.12 (Sultan: «savollar va testlar ham o'yin ichida chiqishi kerak, o'zi yurishi kerak — realistik o'yindek»).
// 3D o'yinlar uchun umumiy: qahramonni yurgizish (telefonda chap joystik + o'ngda kamera, kompyuterda WASD/strelkalar
// + sichqoncha bilan burish) va o'yin dunyosidagi lavha/bayroq matnlari (CanvasTexture).
import { CanvasTexture, SRGBColorSpace } from 'three';
import { h } from '../core/dom.js';
import './yurish.css';

/** Javob ranglari — o'yinlardagi tugmalar bilan bir xil (--q0..--q3). */
export const JAVOB_RANG = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'];
export const HARF = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Boshqaruv. el — sahna elementi (canvas ustidagi qatlam shu yerga qo'shiladi).
 * Qaytaradi: { yon, old } — joystik/klaviatura (-1..1, ekranga nisbatan), burilish() — yig'ilgan burish (radian),
 * bosildi(fn) — qisqa bosish (x, y piksel, el ichida), raqam(fn) — klaviaturada 1..4, yop().
 */
export function boshqaruv(el, { nishon = 'bayrog‘iga' } = {}) {
  const holat = { yon: 0, old: 0 };
  let burish = 0;
  let egish = 0;
  let bosFn = null;
  let raqamFn = null;
  const tugmalar = new Set();
  const qatlam = h('div.o-yur');
  const tayanch = h('div.o-yur__tayanch', h('i.o-yur__dasta'));
  const dasta = tayanch.firstChild;
  qatlam.append(tayanch, h('p.o-yur__yoriq', matnYoriq(nishon)));
  el.append(qatlam);
  setTimeout(() => qatlam.classList.add('o-yur--korindi'), 6000);

  // ----- barmoq / sichqoncha -----
  const R = 46; // joystik radiusi (px)
  let joyId = null;
  let joy0 = null;
  const kam = new Map(); // pointerId → {x, y, t, x0, y0}
  const joyQoy = (dx, dy) => {
    const d = Math.hypot(dx, dy);
    const k = d > R ? R / d : 1;
    dasta.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const m = Math.min(1, d / R);
    holat.yon = d > 4 ? (dx / d) * m : 0;
    holat.old = d > 4 ? (-dy / d) * m : 0;
  };
  const down = e => {
    if (e.button > 0) return;
    const b = el.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    const sensor = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (sensor && joyId === null && x < b.width * 0.42 && y > b.height * 0.28) {
      joyId = e.pointerId;
      joy0 = { x, y, t: performance.now() };
      tayanch.style.left = x + 'px';
      tayanch.style.top = y + 'px';
      tayanch.classList.add('faol');
      joyQoy(0, 0);
    } else kam.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
    el.setPointerCapture?.(e.pointerId);
  };
  const move = e => {
    if (e.pointerId === joyId) {
      const b = el.getBoundingClientRect();
      return joyQoy(e.clientX - b.left - joy0.x, e.clientY - b.top - joy0.y);
    }
    const p = kam.get(e.pointerId);
    if (!p) return;
    const kuch = e.pointerType === 'mouse' ? 0.006 : 0.009;
    burish -= (e.clientX - p.x) * kuch;
    egish += (e.clientY - p.y) * kuch * 0.6;
    p.x = e.clientX;
    p.y = e.clientY;
  };
  const up = e => {
    if (e.pointerId === joyId) {
      // joystikni qisqa bosish ham bosish hisoblanadi (masalan, bayroqqa)
      const qisqa = performance.now() - joy0.t < 260 && Math.abs(holat.yon) + Math.abs(holat.old) < 0.2;
      joyId = null;
      tayanch.classList.remove('faol');
      joyQoy(0, 0);
      if (qisqa) bosFn?.(joy0.x, joy0.y);
      return;
    }
    const p = kam.get(e.pointerId);
    kam.delete(e.pointerId);
    if (p && performance.now() - p.t < 350 && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 10) {
      const b = el.getBoundingClientRect();
      bosFn?.(e.clientX - b.left, e.clientY - b.top);
    }
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  // ----- klaviatura -----
  const KEY = { KeyW: 'old', ArrowUp: 'old', KeyS: 'orqa', ArrowDown: 'orqa', KeyA: 'chap', ArrowLeft: 'chap', KeyD: 'ong', ArrowRight: 'ong', KeyQ: 'bchap', KeyE: 'bong' };
  const klav = () => {
    if (joyId !== null) return;
    holat.yon = (tugmalar.has('ong') ? 1 : 0) - (tugmalar.has('chap') ? 1 : 0);
    holat.old = (tugmalar.has('old') ? 1 : 0) - (tugmalar.has('orqa') ? 1 : 0);
  };
  const yozyapti = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable;
  const kd = e => {
    if (!el.isConnected) return yop();
    if (yozyapti(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = KEY[e.code];
    if (k) {
      e.preventDefault();
      tugmalar.add(k);
      klav();
    } else if (/^Digit[1-6]$/.test(e.code) || /^Numpad[1-6]$/.test(e.code)) raqamFn?.(Number(e.code.slice(-1)) - 1);
  };
  const ku = e => {
    const k = KEY[e.code];
    if (!k) return;
    tugmalar.delete(k);
    klav();
  };
  const blur = () => (tugmalar.clear(), klav());
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  addEventListener('blur', blur);

  function yop() {
    removeEventListener('keydown', kd);
    removeEventListener('keyup', ku);
    removeEventListener('blur', blur);
  }
  return {
    holat,
    /** Oxirgi chaqiruvdan beri yig'ilgan burish (Q/E tugmalari ham). */
    burilish(dt) {
      const b = burish + ((tugmalar.has('bchap') ? 1 : 0) - (tugmalar.has('bong') ? 1 : 0)) * dt * 1.8;
      burish = 0;
      return b;
    },
    egilish() {
      const e = egish;
      egish = 0;
      return e;
    },
    bosildi: fn => (bosFn = fn),
    raqam: fn => (raqamFn = fn),
    qatlam,
    yop,
  };
}

function matnYoriq(nishon) {
  const sensor = matchMedia('(pointer: coarse)').matches;
  return sensor ? `Chap barmoq — yurish, o‘ng barmoq — atrofga qarash. Javob ${nishon} bosish ham mumkin` : 'WASD / ← ↑ → ↓ — yurish, sichqoncha bilan surib — qarash. Javobga bosish yoki 1–4';
}

/** Matnni kenglikka sig'diradi: shrift kichrayib boradi, qatorlar soʻz boʻyicha. */
export function sigdir(g, matn, w, hh, { max = 64, min = 18, qalin = 700, oila = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', oraliq = 1.2 } = {}) {
  const sozlar = String(matn || '').split(/\s+/).filter(Boolean);
  for (let f = max; f >= min; f -= 2) {
    g.font = `${qalin} ${f}px ${oila}`;
    const qatorlar = [];
    let q = '';
    let sigmadi = false;
    for (const s of sozlar) {
      const sinov = q ? q + ' ' + s : s;
      if (g.measureText(sinov).width <= w) q = sinov;
      else {
        if (q) qatorlar.push(q);
        q = s;
        if (g.measureText(s).width > w) sigmadi = true;
      }
    }
    if (q) qatorlar.push(q);
    if (!sigmadi && qatorlar.length * f * oraliq <= hh) return { f, qatorlar, qh: f * oraliq };
    if (f - 2 < min) {
      // eng kichik shriftda ham sig'madi — oxirgi qator «…» bilan kesiladi
      const n = Math.max(1, Math.floor(hh / (f * oraliq)));
      const k = qatorlar.slice(0, n);
      if (qatorlar.length > n) k[n - 1] = k[n - 1].replace(/\s*\S*$/, '') + '…';
      return { f, qatorlar: k, qh: f * oraliq };
    }
  }
  return { f: min, qatorlar: [], qh: min };
}

export function kanvasTex(w, hh, chiz) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hh;
  chiz(c.getContext('2d'), w, hh);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Matnni markazda chizadi (sigdir natijasi bilan). */
export function matnChiz(g, s, cx, cy, rang = '#fff', soya = 'rgba(0,0,0,0.45)') {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const y0 = cy - ((s.qatorlar.length - 1) * s.qh) / 2;
  s.qatorlar.forEach((q, k) => {
    if (soya) {
      g.fillStyle = soya;
      g.fillText(q, cx + 2, y0 + k * s.qh + 3);
    }
    g.fillStyle = rang;
    g.fillText(q, cx, y0 + k * s.qh);
  });
}

/** Mato teksturasi: to'qima chiziqlari va chetlarda soya — bayroq/lavha «haqiqiy mato» ko'rinsin. */
export function matoIzi(g, w, hh, kuch = 0.07) {
  g.save();
  g.globalAlpha = kuch;
  g.fillStyle = '#000';
  for (let y = 0; y < hh; y += 3) g.fillRect(0, y, w, 1);
  g.globalAlpha = kuch * 0.6;
  for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, hh);
  g.restore();
  const v = g.createRadialGradient(w / 2, hh / 2, Math.min(w, hh) * 0.3, w / 2, hh / 2, Math.max(w, hh) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, hh);
}
