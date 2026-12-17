// Mikro-harakatlar (11.12.2026, Sultan yuborgan reel darslari: "Looks fine. Moves cheap" 1–2-qism).
// Dizayn o'zgarmaydi — faqat harakat: sirpanuvchi tab belgisi, sanab chiquvchi raqamlar, to'g'ri javobda uchqun,
// bosib turib tasdiqlash, tema almashganda silliq o'tish. prefers-reduced-motion — hammasi o'chadi (darhol holat).
const kam = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Sirpanuvchi tab belgisi (sliding tab highlight) ---------- */
const oxirgi = new Map(); // sahifa+tartib → oldingi joy, sahifa qayta chizilsa ham belgi eski joydan suriladi
const TANLOV = '.faol, [aria-current="page"], [aria-selected="true"]';
function tabJoyla() {
  const guruhlar = document.querySelectorAll('.ichki-tab, .tablar');
  guruhlar.forEach((g, i) => {
    const faol = g.querySelector(TANLOV);
    let b = g.querySelector(':scope > .sirpan');
    if (!faol) return b?.remove();
    if (!b) {
      b = document.createElement('span');
      b.className = 'sirpan';
      b.setAttribute('aria-hidden', 'true');
      g.prepend(b);
      g.classList.add('sirpanli');
    }
    const kalit = (g.classList.contains('tablar') ? 'tab' : location.pathname) + ':' + i;
    const yangi = { x: faol.offsetLeft, y: faol.offsetTop, w: faol.offsetWidth, h: faol.offsetHeight };
    const eski = oxirgi.get(kalit);
    const qoy = p => Object.assign(b.style, { transform: `translate(${p.x}px, ${p.y}px)`, width: p.w + 'px', height: p.h + 'px' });
    if (eski && !b.dataset.bor && !kam()) {
      b.style.transition = 'none';
      qoy(eski);
      void b.offsetWidth;
      b.style.transition = '';
    }
    b.dataset.bor = '1';
    qoy(yangi);
    oxirgi.set(kalit, yangi);
  });
}

/* ---------- 2. Sanab chiquvchi raqamlar (numbers that count up) ---------- */
const SANOQ = '.jl-kp strong, .kp strong, .stat strong, .stat__son, .raqam, .imt-ball__halqa strong, .ut-b strong, .imt-ball__foiz strong, .sert-yol__kun, [data-sanoq]';
const sanaldi = new WeakSet();
const ko = 'IntersectionObserver' in window ? new IntersectionObserver(e => e.forEach(x => x.isIntersecting && (ko.unobserve(x.target), sana(x.target)))) : null;
function sana(el) {
  const m = /^(\D*?)(\d[\d\s ,]*)(.*)$/s.exec(el.textContent || '');
  if (!m) return;
  const raqamlar = m[2].replace(/[\s ,]/g, '');
  const n = Number(raqamlar);
  if (!Number.isFinite(n) || n < 2 || el.children.length) return;
  const ajrat = /[\s ,]/.test(m[2]);
  const yoz = v => (el.textContent = m[1] + (ajrat ? v.toLocaleString('ru-RU') : String(v)) + m[3]);
  const t0 = performance.now();
  const dav = Math.min(900, 400 + n * 2);
  const qadam = t => {
    const k = Math.min(1, (t - t0) / dav);
    yoz(Math.round(n * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(qadam);
  };
  yoz(0);
  requestAnimationFrame(qadam);
}
function sanoqlar(ildiz) {
  if (kam() || !ko) return;
  ildiz.querySelectorAll(SANOQ).forEach(el => {
    if (sanaldi.has(el)) return;
    sanaldi.add(el);
    ko.observe(el);
  });
}

/* ---------- 3. To'g'ri javobda uchqun (particle burst feedback) ---------- */
const TOGRI = '.imt-v--togri, .o-jav--togri, .o-hit--ok, .ef-ustun--togri, [data-togri]';
let bosish = null;
/** 15.12: mashqda to'g'ri javob — kichik konfetti (son ko'p, rangli). Sinov imtihonida chaqirilmaydi. */
export const konfetti = (x, y) => uchqun(x, y, ['#ffc800', '#d6283a', '#1f6fd6', '#2c9a3e', '#8a5ad6'], 26);
export function uchqun(x, y, rang = ['#ffc800', '#17803d', '#ffe27a'], n = 14) {
  if (kam()) return;
  const joy = document.createElement('div');
  joy.className = 'uchqun';
  joy.style.left = x + 'px';
  joy.style.top = y + 'px';
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
    const r = 28 + Math.random() * (n > 14 ? 80 : 34);
    s.style.setProperty('--x', Math.cos(a) * r + 'px');
    s.style.setProperty('--y', Math.sin(a) * r + 'px');
    s.style.background = rang[i % rang.length];
    joy.append(s);
  }
  document.body.append(joy);
  setTimeout(() => joy.remove(), 700);
}
function javobKuzat(e) {
  const b = e.target.closest?.('button');
  if (!b) return;
  bosish = { x: e.clientX, y: e.clientY, t: performance.now() };
  // javob tekshiruvi sinxron yoki biroz kechikib chiziladi — ikki marta qaraymiz
  for (const kech of [30, 260]) setTimeout(tekshir, kech);
}
function tekshir() {
  if (!bosish || performance.now() - bosish.t > 600 || !bosish.x) return;
  const el = document.elementFromPoint(bosish.x, bosish.y)?.closest(TOGRI);
  if (!el || el.dataset.uchqun) return;
  el.dataset.uchqun = '1';
  uchqun(bosish.x, bosish.y);
  bosish = null;
}

/* ---------- 4. Bosib turib tasdiqlash (hold-to-confirm) ---------- */
/** O'chirish/yakunlash kabi qaytarib bo'lmaydigan amal: tugmani 0,9 s bosib turish. Klaviatura: ikki marta bosish. */
export function ushlab(tugma, amal, { matn = 'Bosib turing' } = {}) {
  let tm = 0;
  let klav = 0;
  tugma.classList.add('ushla');
  tugma.title = matn;
  const toxta = () => {
    clearTimeout(tm);
    tugma.classList.remove('ushla--bos');
  };
  tugma.addEventListener('pointerdown', e => {
    if (e.button) return;
    tugma.classList.add('ushla--bos');
    tm = setTimeout(
      () => {
        toxta();
        navigator.vibrate?.(20);
        amal();
      },
      kam() ? 0 : 900,
    );
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) tugma.addEventListener(ev, toxta);
  tugma.addEventListener('click', e => {
    if (e.detail !== 0) return; // sichqoncha/barmoq — ushlab turish orqali
    if (klav && Date.now() - klav < 2500) return amal();
    klav = Date.now();
    tugma.dataset.eslat = 'Tasdiqlash uchun yana bosing';
  });
  return tugma;
}

/* ---------- 5. Tema almashishi (animated theme switching) ---------- */
export function temaQoy(qoy) {
  if (kam() || !document.startViewTransition) return qoy();
  document.documentElement.classList.add('tema-otish');
  const o = document.startViewTransition(qoy);
  o.finished.finally(() => document.documentElement.classList.remove('tema-otish'));
}

/* ---------- ishga tushirish ---------- */
export function harakatlar(asosiy) {
  let rej = 0;
  const yangila = () => {
    if (rej) return;
    rej = requestAnimationFrame(() => {
      rej = 0;
      tabJoyla();
      sanoqlar(asosiy);
    });
  };
  new MutationObserver(yangila).observe(document.getElementById('app') || document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'aria-selected', 'aria-current'],
  });
  addEventListener('resize', yangila, { passive: true });
  document.addEventListener('pointerdown', javobKuzat, true);
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => temaQoy(() => document.documentElement.classList.toggle('tema-ozgardi')));
  yangila();
}
