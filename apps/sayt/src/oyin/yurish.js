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

/**
 * 21.12 (Sultan: «savollarni o'qish qiyin bo'lmasin, qorong'i bo'lmasin»): qahramon tepasidagi savol —
 * och qog'oz o'ram (ikki yonida yog'och dasta), to'q katta yozuv, pastida vaqt chizig'i.
 * Kanvas 1024×470; q — savol, qoldi/sek — vaqt.
 */
export function savolOram(g, w, hh, q, qoldi, sek) {
  const x0 = 44;
  const x1 = w - 44;
  const y0 = 18;
  const y1 = hh - 64;
  // soya
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath();
  g.roundRect(x0 + 6, y0 + 10, x1 - x0, y1 - y0, 14);
  g.fill();
  // qog'oz
  const qg = g.createLinearGradient(0, y0, 0, y1);
  qg.addColorStop(0, '#f3e9d2');
  qg.addColorStop(0.5, '#efe2c4');
  qg.addColorStop(1, '#e6d2a6');
  g.fillStyle = qg;
  g.beginPath();
  g.roundRect(x0, y0, x1 - x0, y1 - y0, 10);
  g.fill();
  // chetlari biroz qoraygan (eski qog'oz)
  const v = g.createRadialGradient(w / 2, (y0 + y1) / 2, (y1 - y0) * 0.45, w / 2, (y0 + y1) / 2, w * 0.55);
  v.addColorStop(0, 'rgba(160,110,40,0)');
  v.addColorStop(1, 'rgba(160,110,40,0.22)');
  g.fillStyle = v;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  // oltin hoshiya
  g.strokeStyle = '#c99a2e';
  g.lineWidth = 4;
  g.strokeRect(x0 + 16, y0 + 14, x1 - x0 - 32, y1 - y0 - 28);
  // yog'och dastalar
  for (const x of [x0 - 8, x1 + 8]) {
    const dg = g.createLinearGradient(x - 22, 0, x + 22, 0);
    dg.addColorStop(0, '#5a3418');
    dg.addColorStop(0.5, '#a0622e');
    dg.addColorStop(1, '#4a2a12');
    g.fillStyle = dg;
    g.beginPath();
    g.roundRect(x - 20, y0 - 12, 40, y1 - y0 + 24, 18);
    g.fill();
    g.fillStyle = '#d8a524';
    for (const y of [y0 - 14, y1 + 2]) {
      g.beginPath();
      g.roundRect(x - 24, y, 48, 12, 6);
      g.fill();
    }
  }
  // ko'rsatkich (qahramonga)
  g.fillStyle = '#e6d2a6';
  g.beginPath();
  g.moveTo(w / 2 - 28, y1 - 1);
  g.lineTo(w / 2, hh - 12);
  g.lineTo(w / 2 + 28, y1 - 1);
  g.fill();
  // matn
  const s = sigdir(g, q.q, x1 - x0 - 90, y1 - y0 - 86, { max: 56, min: 22, qalin: 800 });
  matnChiz(g, s, w / 2, y0 + (y1 - y0 - 30) / 2 + 2, '#24170b', null);
  // vaqt chizig'i
  const u = Math.max(0, qoldi / sek);
  g.fillStyle = 'rgba(90,60,20,0.18)';
  g.beginPath();
  g.roundRect(x0 + 40, y1 - 40, x1 - x0 - 80, 12, 6);
  g.fill();
  g.fillStyle = u > 0.3 ? '#2e9e44' : '#e21b3c';
  g.beginPath();
  g.roundRect(x0 + 40, y1 - 40, Math.max(12, (x1 - x0 - 80) * u), 12, 6);
  g.fill();
}

// ---------------------------------------------------------------------------
// 22.12 (Sultan: «savollarni ham, javoblarni ham o'qib bo'lmaydi — to'liq ekranga, o'ynovchi xohlagandek
// kattalashtira olsin»). Umumiy o'yin paneli (HUD): to'liq ekran (avtomatik + tugma), A−/A+ matn o'lchami,
// savol ekran tepasida (yoki qahramon tepasida — o'yinchi tanlaydi), pastda 4 ta katta javob.
const HUD_K = [0.85, 1, 1.2, 1.45, 1.75];
const xotira = (k, d) => {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
};
const saqla = (k, v) => {
  try {
    localStorage.setItem(k, String(v));
  } catch {}
};

/**
 * ildiz — to'liq ekranga yoyiladigan o'ram (sahna + o'yin tugmalari), sahna — canvas qatlami.
 * tanla(k) — pastdagi javob bosilganda (o'yin qahramonni o'sha javobga yurgizadi).
 * Qaytaradi: { savol(q), vaqt(qoldi, sek), yaqin(k), yashir(), rejim() → 'tepa' | 'qahramon', yop() }.
 */
export function oyinHud(ildiz, sahna, { tanla, rang = JAVOB_RANG, rejimFn } = {}) {
  const toxta = e => e.stopPropagation();
  let k = Math.max(0, Math.min(HUD_K.length - 1, +xotira('dy_hud_k', 1) || 1));
  let rejim = xotira('dy_hud_savol', 'tepa') === 'qahramon' ? 'qahramon' : 'tepa';
  const olcham = () => ildiz.style.setProperty('--hk', HUD_K[k]);
  olcham();

  const savolMatn = h('p.o-hud__savol-matn');
  const chiziq = h('i.o-hud__chiziq');
  const savolP = h('div.o-hud__savol', { hidden: true }, savolMatn, h('span.o-hud__vaqt', chiziq));
  const javoblar = h('div.o-hud__javoblar', { hidden: true });
  const tugma = (belgi, nom, fn) => h('button.o-hud__t', { type: 'button', 'aria-label': nom, title: nom, onpointerdown: toxta, onclick: fn }, belgi);
  const kichik = tugma('A−', 'Matnni kichraytirish', () => {
    k = Math.max(0, k - 1);
    saqla('dy_hud_k', k);
    olcham();
  });
  const katta = tugma('A+', 'Matnni kattalashtirish', () => {
    k = Math.min(HUD_K.length - 1, k + 1);
    saqla('dy_hud_k', k);
    olcham();
  });
  const joy = tugma('', 'Savol joyi', () => {
    rejim = rejim === 'tepa' ? 'qahramon' : 'tepa';
    saqla('dy_hud_savol', rejim);
    joyYoz();
    rejimFn?.(rejim);
  });
  const joyYoz = () => {
    joy.replaceChildren(rejim === 'tepa' ? '📌' : '🧍', h('span.o-hud__joy-matn', rejim === 'tepa' ? ' Tepada' : ' Qahramonda'));
    ildiz.classList.toggle('o-hud--qahramon', rejim === 'qahramon');
  };
  joyYoz();
  const ekran = tugma('', 'To‘liq ekran', () => toliq(!ildiz.classList.contains('o-hud--toliq')));
  // to'liq ekranda sahifaning ✕ tugmasi ostida qoladi — o'zimizdagi ✕ o'shani bosadi
  const chiq = tugma('✕', 'O‘yindan chiqish', () => document.querySelector('.o-yop')?.click());
  chiq.classList.add('o-hud__chiq');
  const panel = h('div.o-hud__panel', kichik, katta, joy, ekran, chiq);
  sahna.append(savolP, javoblar, panel);

  // to'liq ekranda sahifa sarlavhasidagi jon (❤) va ball ko'rinmaydi — nusxasi o'yin chiplari qatorida
  const asl = document.querySelector('.o-yuqori .o-hud');
  const nusxa = h('span.o-hud__nusxa');
  const nusxala = () => nusxa.replaceChildren(...[...(asl?.childNodes || [])].map(n => n.cloneNode(true)));
  nusxala();
  const kuzat = asl ? new MutationObserver(nusxala) : null;
  kuzat?.observe(asl, { childList: true, subtree: true, characterData: true });
  const chiplar = sahna.querySelector('[class$=__chiplar]');
  (chiplar || sahna).append(nusxa);
  // savol paneli chiplar ostidan boshlansin (telefonda chiplar ikki qatorga tushishi mumkin)
  const joyla = () => chiplar && (savolP.style.top = Math.max(52, chiplar.offsetTop + chiplar.offsetHeight + 8) + 'px');

  // ----- to'liq ekran: CSS bilan (Telegram iOS'da Fullscreen API div uchun ishlamaydi).
  // Ota elementlarda transform bo'lishi mumkin (position: fixed buziladi) — shuning uchun o'ram body'ga ko'chiriladi,
  // o'rnida belgi qoladi; sahifa almashsa (belgi uzilsa) o'yin buni joyda() orqali biladi va tozalanadi.
  let uy = null;
  let belgi = null;
  const kochir = yoq => {
    if (yoq && !uy) {
      belgi = document.createComment('o-hud');
      ildiz.before(belgi);
      uy = h('div.o-hud-uy');
      uy.className = (belgi.parentElement?.className || '') + ' o-hud-uy';
      uy.append(ildiz);
      document.body.append(uy);
    } else if (!yoq && uy) {
      if (belgi.isConnected) belgi.replaceWith(ildiz);
      uy.remove();
      uy = belgi = null;
    }
  };
  const toliq = yoq => {
    kochir(yoq);
    ildiz.classList.toggle('o-hud--toliq', yoq);
    document.documentElement.classList.toggle('o-hud-band', yoq);
    ekran.textContent = yoq ? '⤡' : '⛶';
    ekran.title = yoq ? 'Kichraytirish' : 'To‘liq ekran';
    if (yoq) globalThis.Telegram?.WebApp?.expand?.();
    saqla('dy_hud_toliq', yoq ? 1 : 0);
  };
  toliq(xotira('dy_hud_toliq', '1') !== '0');

  let joriy = null;
  const savol = q => {
    joriy = q;
    savolMatn.textContent = q.q;
    javoblar.replaceChildren(
      ...q.o.map((o, j) =>
        h(
          'button.o-hud__javob',
          { type: 'button', style: { '--jr': rang[j % rang.length] }, onpointerdown: toxta, onclick: () => tanla?.(j) },
          h('b', HARF[j]),
          h('span', o),
        ),
      ),
    );
    savolP.hidden = false;
    javoblar.hidden = false;
    joyla();
  };
  const vaqt = (qoldi, sek) => {
    const u = Math.max(0, qoldi / sek);
    chiziq.style.transform = `scaleX(${u})`;
    chiziq.classList.toggle('kam', u < 0.3);
    joyla();
  };
  const yaqin = j => {
    javoblar.querySelectorAll('.o-hud__javob').forEach((b, n) => b.classList.toggle('yaqin', n === j));
  };
  const yashir = () => {
    joriy = null;
    savolP.hidden = true;
    javoblar.hidden = true;
  };
  return {
    savol,
    vaqt,
    yaqin,
    yashir,
    rejim: () => rejim,
    bormi: () => !!joriy,
    joyda: () => !belgi || belgi.isConnected,
    yop: () => {
      kuzat?.disconnect();
      document.documentElement.classList.remove('o-hud-band');
      uy?.remove();
      belgi?.remove();
      uy = belgi = null;
    },
  };
}
