// Kichik DOM yordamchilari: h() — element yasash (matn har doim xavfsiz, innerHTML ishlatilmaydi), $ / $$ — qidirish.

/**
 * h('a.btn.btn--sariq', { href: '/fanlar', onclick }, 'Fanlar', ikonka)
 * Teg nomida .class va #id yozish mumkin. Bola: Node, matn, son, massiv, null/false (tashlab ketiladi).
 */
export function h(sel, attrs, ...kids) {
  if (attrs == null || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) {
    if (attrs != null && attrs !== false) kids.unshift(attrs);
    attrs = {};
  }
  const m = /^([a-z0-9-]+)?((?:[.#][\w-]+)*)$/i.exec(sel);
  const tag = (m && m[1]) || 'div';
  const svg = tag === 'svg' || attrs.__svg;
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  if (m && m[2])
    for (const part of m[2].match(/[.#][\w-]+/g)) {
      if (part[0] === '.') el.classList.add(part.slice(1));
      else el.id = part.slice(1);
    }
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false || k === '__svg') continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') String(v).split(/\s+/).filter(Boolean).forEach(c => el.classList.add(c));
    else if (k === 'style' && typeof v === 'object') for (const [p, q] of Object.entries(v)) p.startsWith('--') ? el.style.setProperty(p, q) : (el.style[p] = q);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'html') throw new Error('h(): html ruxsat etilmagan — matnni bola sifatida bering');
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  // ekran pastidagi rasmlar kechikib yuklanadi (lazy-load); birinchi ekrandagilar uchun loading:'eager' bering
  if (tag === 'img') {
    if (!el.hasAttribute('loading')) el.setAttribute('loading', 'lazy');
    if (!el.hasAttribute('decoding')) el.setAttribute('decoding', 'async');
  }
  append(el, kids);
  return el;
}

export function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false || k === true) continue;
    el.append(k instanceof Node ? k : document.createTextNode(qtozala(String(k))));
  }
  return el;
}

// P17 + Q22 (12.12): qo'shtirnoq hamma joyda bir xil — «"…"», ««…»», ""…"" → «…»; juft "…" → «…» (harf bilan boshlansa)
export const tirnoq = s =>
  /["“”„«»]/.test(s)
    ? s
        .replace(/«\s*["“„]+/g, '«')
        .replace(/["”“]+\s*»/g, '»')
        .replace(/«{2,}/g, '«')
        .replace(/»{2,}/g, '»')
        .replace(/["“„]{2,}/g, '"')
        .replace(/["”]{2,}/g, '"')
        .replace(/«([^«»]*)»/g, (_, x) => '«' + x.replace(/["“”„]/g, '') + '»')
        .replace(/(^|[\s(\[—–-])["“„]([^"“”„\n]{1,200}?)["”“](?=$|[\s.,;:!?)\]—–-])/g, '$1«$2»')
    : s;
const qtozala = tirnoq;

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Elementni bo'shatib, yangi bolalarni qo'yadi. */
export function mount(el, ...kids) {
  el.replaceChildren();
  return append(el, kids);
}

/** Son formati: 12345 → "12 345", 12000 → "12 ming" (qisqa=true). */
export function son(n, qisqa = false) {
  n = Number(n) || 0;
  if (qisqa && n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '').replace('.', ',') + ' mln';
  if (qisqa && n >= 1e4) return Math.round(n / 1e3) + ' ming';
  return n.toLocaleString('ru-RU').replace(/ /g, ' ');
}

/** Q8 (12.12): ism hamma joyda to'liq — "Sultan Jurayev Akmalovich" → "Sultan Jurayev" (otasining ismi tushadi) */
export const ism = s => String(s || '').trim().split(/\s+/).slice(0, 2).join(' ');

const OY = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
/** Sana: «13 dek» (yil boshqa bo'lsa «13 dek 2027»). Brauzer uz lokalini to'g'ri bilmaydi — o'zimiz yozamiz. */
export function sana(v) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d)) return '';
  return `${d.getDate()} ${OY[d.getMonth()]}` + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
}
