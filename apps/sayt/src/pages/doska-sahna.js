// L1-L10 (14.12.2026): jonli o'yin doskasining sahnalari — har o'yin turi o'zgacha ko'rinadi.
// 6 sahna oilasi: poyga, minora, xazina, akvarium, tarozi, arena. Har o'yinchi — avtomatik avatar (huquq belgisi + rang).
// Elementlar qayta yaratilmaydi: o'yinchi tuguni ism bo'yicha saqlanadi, faqat CSS o'zgaruvchilari (--v, --j) o'zgaradi — harakat silliq.
import { h } from '../core/dom.js';
import { bayrammi, shapka } from '../core/bayram.js';

/** Savol-javob xonasi uchun tanlanadigan 6 sahna (server: sc) → qaysi mexanika sahnasi ko'rinishida chiziladi. */
export const SAHNALAR = {
  poyga: { nom: 'Poyga', izoh: 'Mashinalar marraga yuguradi', k: 'race' },
  minora: { nom: 'Qal’a', izoh: 'Har to‘g‘ri javob — yangi qavat', k: 'tower' },
  xazina: { nom: 'Xazina', izoh: 'Oltin tangalar uyumi o‘sadi', k: 'gold' },
  akvarium: { nom: 'Baliq ovi', izoh: 'Qarmoq baliqni yuzaga tortadi', k: 'fish' },
  tarozi: { nom: 'Sud zali', izoh: 'Ustunlar adolat sari ko‘tariladi', k: 'court' },
  arena: { nom: 'Teleshou', izoh: 'Studiyada avatarlar kattalashadi', k: 'quiz' },
};

/**
 * L2 (14.12, Sultan: «har 23 mexanikaga o'z sahnasi»): har mexanika — o'z sahnasi.
 * l — joylashuv: yolak (chapdan marraga), ustun (pastdan yuqoriga), suzish (suvda/osmonda ko'tariladi), panjara (avatarlar kattalashadi).
 * nom — doskadagi sahna nomi, bezak — fon elementlari (sahna-bezak).
 */
export const MEX_SAHNA = {
  quiz: { l: 'panjara', nom: 'Teleshou studiyasi' },
  juft: { l: 'panjara', nom: 'Karta stoli' },
  xot: { l: 'panjara', nom: 'Xotira kartalari' },
  tas: { l: 'ustun', nom: 'Saralash idishlari' },
  ana: { l: 'panjara', nom: 'Harf taxtasi' },
  mill: { l: 'ustun', nom: 'Millioner narvoni' },
  mole: { l: 'panjara', nom: 'Ur-ur maydoni' },
  bal: { l: 'suzish', nom: 'Havo sharlari' },
  plane: { l: 'yolak', nom: 'Osmon yo‘li' },
  maze: { l: 'yolak', nom: 'Labirint' },
  hang: { l: 'panjara', nom: 'Bo‘r doska' },
  ord: { l: 'yolak', nom: 'Vaqt chizig‘i' },
  norma: { l: 'ustun', nom: 'Qonun varaqlari' },
  gold: { l: 'ustun', nom: 'Oltin xazina' },
  race: { l: 'yolak', nom: 'Poyga treki' },
  byuro: { l: 'ustun', nom: 'Ish jildlari' },
  tower: { l: 'ustun', nom: 'Qal’a devori' },
  fish: { l: 'suzish', nom: 'Baliq ovi' },
  court: { l: 'ustun', nom: 'Sud zali' },
  surv: { l: 'suzish', nom: 'Tog‘ cho‘qqisi' },
  yol: { l: 'yolak', nom: 'Arizadan hukmgacha' },
  dalil: { l: 'panjara', nom: 'Tergov devori' },
  kodeks: { l: 'ustun', nom: 'Kodekslar minorasi' },
};
export const mexSahna = k => (MEX_SAHNA[k] ? k : 'quiz');
const RANGI = { race: '#2b8a3e', plane: '#74c0fc', maze: '#82c91e', ord: '#f59f00', yol: '#1c7ed6', tower: '#868e96', kodeks: '#8b5a2b', mill: '#1b1f5e', gold: '#fab005', byuro: '#f08c00', tas: '#9775fa', norma: '#d0c3a8', court: '#b08d57', fish: '#1971c2', bal: '#74c0fc', surv: '#a9744f', quiz: '#3b2a7a', juft: '#2f7d4f', xot: '#364fc7', ana: '#c9a26b', hang: '#2b5d3e', mole: '#51cf66', dalil: '#c08552' };
/** Telefon (o'yinchi) ekrani uchun sahna rangi — k: mexanika yoki savol sahnasi. */
export const sahnaRangi = k => RANGI[SAHNALAR[k]?.k || mexSahna(k)];
export const sahnaNomi = k => SAHNALAR[k]?.nom || MEX_SAHNA[mexSahna(k)].nom;

/* ---------- avatar (L4): ism → doimiy belgi va rang ---------- */
const RANG = ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#864cbf', '#0aa3a3', '#e8590c', '#c2255c', '#2f9e44', '#3b5bdb', '#9c36b5', '#f08c00'];
const BELGI = [
  'M12 3v18M6 21h12M4 7h16M7 7l-3 7h6zM17 7l-3 7h6z', // tarozi
  'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11', // kitob
  'M13 4l7 7M10 7l7 7M9 6l8-2-2 8M11 13l-7 7', // bolg'a
  'M3 9l9-5 9 5zM5 20h14M6 18v-8M10 18v-8M14 18v-8M18 18v-8', // ustun
  'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', // qalqon
  'M14 10a4 4 0 1 0-3.4 3.9L4 20.5V17h3v-3h3', // kalit
  'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', // qalam
  'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1-4.4-4.3 6.1-.9z', // yulduz
  'M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l6 6', // lupa
  'M5 21V4h11l-2 4 2 4H5', // bayroq
];
const hash = s => {
  let x = 2166136261;
  for (const c of String(s)) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  return x >>> 0;
};
export const avatarRang = n => RANG[hash(n) % RANG.length];
export function avatar(n, cls = '') {
  const x = hash(n);
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<path d="${BELGI[(x >>> 4) % BELGI.length]}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return h('span.ds-av' + (cls ? '.' + cls : ''), { style: { '--av': RANG[x % RANG.length] }, title: n }, s, bayrammi() ? shapka() : null); // Y11: Qorbobo shapkasi
}

/* ---------- sahna ---------- */
const SIG = { yolak: 10, ustun: 12, suzish: 16, panjara: 36 };

/**
 * sahna(k) — k: mexanika kaliti (race, tower, ...) yoki savol sahnasi (poyga, minora, ...).
 * → { node, yangila(players) }. players: [{ n, v (0..1), s (ball), d (tugatdi), ok (shu savolga javob berdi) }], ball bo'yicha tartiblangan.
 */
export function sahna(k, o = {}) {
  k = SAHNALAR[k]?.k || mexSahna(k);
  const l = o.joy || MEX_SAHNA[k].l; // D2 (15.12): lobbyda hamma sahna — kod ostida tekis qatorlar
  const sig = l === 'yolak' && o.yolak ? o.yolak : SIG[l]; // savol ostidagi past sahnada yo'laklar kamroq — ustma-ust tushmaydi
  const maydon = h('div.ds-maydon');
  const qolgan = h('div.ds-qolgan'); // M4: sahnaga sig'maganlar — pastda kichik avatarlar
  const node = h('div.ds-sahna.ds-l-' + l + '.ds-s-' + k, bezak(k), maydon, qolgan);
  const tugun = new Map();
  let qolganK = '';
  let birinchi = true;
  function yangila(pl) {
    const top = pl.slice(0, sig);
    const kor = new Set(top.map(x => x.n));
    for (const [n, t] of tugun) if (!kor.has(n)) (t.el.remove(), tugun.delete(n));
    let togriBor = false;
    top.forEach(x => {
      let t = tugun.get(x.n);
      if (!t) {
        const av = avatar(x.n);
        // 15.12 (silkinish): har o'yinchiga doimiy katak — eng kichik bo'sh raqam; boshqalar hech qachon surilmaydi
        const band = new Set([...tugun.values()].map(u => u.j));
        let j = 0;
        while (band.has(j)) j++;
        t = { el: h('div.ds-o.ds-o--yangi', { style: { '--av': avatarRang(x.n) } }, l === 'ustun' || l === 'suzish' ? h('i.ds-ustun') : null, av, h('b.ds-o__n', x.n), h('small.ds-o__s')), j, s: x.s, to: x.t, xo: x.x, ser: 0 };
        if (o.chiqar) {
          // M8: avatarga bosilsa «Chiqarish» tugmasi chiqadi (brauzer oynasi ishlatilmaydi)
          av.style.cursor = 'pointer';
          av.addEventListener('click', () => {
            if (t.el.querySelector('.ds-chiqar')) return;
            const b = h('button.ds-chiqar', { type: 'button', onclick: e => (e.stopPropagation(), o.chiqar(x.n), b.remove()) }, 'Chiqarish');
            t.el.append(b);
            setTimeout(() => b.remove(), 4000);
          });
        }
        tugun.set(x.n, t);
        maydon.append(t.el);
        setTimeout(() => t.el.classList.remove('ds-o--yangi'), 650);
      }
      const v = Math.max(0, Math.min(1, x.v || 0));
      t.el.style.setProperty('--v', v.toFixed(3));
      t.el.querySelector('.ds-o__s').textContent = x.s != null ? String(x.s) : '';
      t.el.classList.toggle('ds-o--tayyor', !!x.d);
      if (x.ok && !t.ok) qayta(t.el, 'ds-o--sakra');
      t.ok = !!x.ok;
      t.el.classList.toggle('ds-o--javob', !!x.ok);
      if (!birinchi) {
        // M2: ball qo'shilsa avatar ustida «+850» pufakchasi
        if (x.s > (t.s ?? x.s)) pufak(t.el, '+' + (x.s - t.s).toLocaleString('ru-RU'));
        // M1 + M3: xato — qizil silkinish (joyida qoladi); ketma-ket to'g'ri — olov seriyasi
        if (x.t != null && x.t > (t.to ?? x.t)) ((t.ser += x.t - t.to), (togriBor = true));
        if (x.x != null && x.x > (t.xo ?? x.x)) ((t.ser = 0), qayta(t.el, 'ds-o--xato'));
      }
      t.s = x.s;
      t.to = x.t;
      t.xo = x.x;
      olov(t);
    });
    if (togriBor) o.ovoz?.(k);
    birinchi = false;
    // 15.12 (silkinish): joylar o'yinchilar soniga bog'liq emas — katak soni doimiy (sig), har kim o'z katagida.
    // panjara — ball bo'yicha tartib (teng ballda — katak raqami, shuning uchun lobbyda hech kim surilmaydi);
    // ustun/suzish — kataklar markazdan chetga to'ladi (6, 5, 7, 4, ...), yo'lak — yuqoridan pastga.
    if (l === 'panjara') {
      const tart = top.map(x => tugun.get(x.n)).sort((a, b) => (b.s || 0) - (a.s || 0) || a.j - b.j);
      tart.forEach((t, i) => t.el.style.setProperty('order', String(i)));
    } else for (const t of tugun.values()) t.el.style.setProperty('--j', String(l === 'yolak' ? t.j : markazdan(t.j, sig)));
    node.style.setProperty('--n', String(sig));
    node.classList.toggle('ds-sahna--bosh', !tugun.size);
    const qol = pl.slice(sig);
    const qk = qol.map(x => x.n).join('|');
    if (qk !== qolganK) {
      // faqat oxiriga qo'shilgan bo'lsa — mavjudlari qayta chizilmaydi
      const ok = qolganK && qk.startsWith(qolganK + '|') && qol.length <= 60;
      const eski = qolganK ? qolganK.split('|').length : 0;
      qolganK = qk;
      if (ok) qolgan.append(...qol.slice(eski).map(x => avatar(x.n, 'ds-av--kichik')));
      else qolgan.replaceChildren(...qol.slice(0, 60).map(x => avatar(x.n, 'ds-av--kichik')), qol.length > 60 ? h('small', '+' + (qol.length - 60)) : '');
      node.classList.toggle('ds-sahna--qolgan', !!qol.length);
    }
  }
  return { node, yangila };
}
/** Katak raqami → markazdan chetga joy: 12 katakda 0→6, 1→5, 2→7, 3→4, ... */
function markazdan(j, n) {
  const m = Math.floor(n / 2);
  return Math.max(0, Math.min(n - 1, j % 2 ? m - (j + 1) / 2 : m + j / 2));
}
function qayta(el, c) {
  el.classList.remove(c);
  void el.offsetWidth;
  el.classList.add(c);
}
function pufak(el, matn) {
  const p = h('span.ds-pufakcha', matn);
  el.append(p);
  setTimeout(() => p.remove(), 1600);
}
function olov(t) {
  let b = t.el.querySelector('.ds-olov');
  if (t.ser >= 3) {
    if (!b) t.el.append((b = h('span.ds-olov')));
    b.textContent = '🔥' + t.ser;
  } else b?.remove();
}

/** M5: jamoa rejimi — har jamoa sahnada bitta katta element (ball yig'indisi, qadam o'rtachasi). */
export function jamoala(qiymat, pl) {
  if (!pl.some(x => x.t != null)) return qiymat;
  const J = new Map();
  qiymat.forEach((q, i) => {
    const t = pl[i]?.t;
    if (t == null) return;
    const g = J.get(t) || { n: t + 1 + '-jamoa', s: 0, v: 0, d: true, k: 0, tt: 0, xx: 0 };
    g.s += q.s || 0;
    g.v += q.v || 0;
    g.k++;
    g.d &&= !!q.d;
    g.tt += q.t || 0;
    g.xx += q.x || 0;
    J.set(t, g);
  });
  return [...J.values()].map(g => ({ n: g.n, s: g.s, v: g.v / g.k, d: g.d, t: g.tt, x: g.xx })).sort((a, b) => b.s - a.s);
}

/** Har sahnaning fon bezaklari — tekis shakllar (gradient yo'q). */
function bezak(k) {
  const n = (c, m = 1, f) => Array.from({ length: m }, (_, i) => h('i.' + c, { style: { '--i': i } }, f ? f(i) : null));
  const B = {
    race: () => [n('ds-marra'), h('span.ds-bezak__y', 'MARRA')],
    plane: () => [n('ds-bulut', 4), n('ds-nishon')],
    maze: () => [n('ds-devor', 7), n('ds-eshik')],
    ord: () => [n('ds-yil', 6, i => String(1945 + i * 12))],
    yol: () => ['Ariza', 'Tergov', 'Sud', 'Hukm'].map((t, i) => h('span.ds-bekat', { style: { '--i': i } }, t)),
    tower: () => [n('ds-bulut', 2), n('ds-yer'), n('ds-bayroq')],
    kodeks: () => [n('ds-yer'), n('ds-javon', 3)],
    mill: () => [n('ds-pog', 6, i => ['1 mln', '500 ming', '100 ming', '32 ming', '4 ming', '500'][i]), n('ds-yer')],
    gold: () => [n('ds-yer'), n('ds-sandiq')],
    byuro: () => [n('ds-yer'), n('ds-soat')],
    tas: () => [n('ds-yer')],
    norma: () => [n('ds-yer'), n('ds-qator', 8)],
    court: () => [n('ds-yer'), n('ds-tom'), n('ds-tarozi-b')],
    fish: () => [n('ds-pufak', 9), n('ds-yer'), n('ds-qayiq')],
    bal: () => [n('ds-bulut', 3), n('ds-yer')],
    surv: () => [n('ds-tog'), n('ds-qor'), n('ds-quyosh')],
    quiz: () => [n('ds-nur', 5), n('ds-sahnapol')],
    juft: () => [n('ds-karta-b', 6)],
    xot: () => [n('ds-karta-b', 8)],
    ana: () => n('ds-harf', 8, i => 'HUQUQIYD'[i]),
    hang: () => n('ds-borh', 6, i => 'ADOLAT'[i]),
    mole: () => [n('ds-teshik', 8)],
    dalil: () => [n('ds-ip', 5), n('ds-igna', 6)],
  };
  return h('div.ds-bezak', B[k]?.() || []);
}

/* ---------- reyting paneli (L3): top-10 (savol orasida top-5, qatorda), o'rin almashsa silliq siljiydi ---------- */
export function reytingPanel(sarlavha = 'Reyting', soni = 10) {
  const ol = h('ol.ds-reyting');
  const qator = new Map();
  const node = h('aside.ds-panel' + (soni === 5 ? '.ds-panel--qator' : ''), h('h2.ds-panel__s', sarlavha), ol);
  function yangila(pl) {
    const eski = new Map([...qator].map(([n, q]) => [n, q.li.getBoundingClientRect().top]));
    const top = pl.slice(0, soni);
    const kor = new Set(top.map(x => x.n));
    for (const [n, q] of qator) if (!kor.has(n)) (q.li.remove(), qator.delete(n));
    top.forEach((x, i) => {
      let q = qator.get(x.n);
      if (!q) {
        q = { o: h('span.ds-reyting__o'), ball: h('strong.ds-reyting__b') };
        q.li = h('li', q.o, avatar(x.n, 'ds-av--kichik'), h('span.ds-reyting__n', x.n), q.ball);
        qator.set(x.n, q);
      }
      q.o.textContent = String(i + 1);
      q.li.dataset.o = String(i + 1);
      sana(q.ball, x.s || 0);
      if (ol.children[i] !== q.li) ol.insertBefore(q.li, ol.children[i] || null);
    });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const [n, q] of qator) {
      const t = eski.get(n);
      if (t == null) continue;
      const d = t - q.li.getBoundingClientRect().top;
      if (d) q.li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.3,1.25,.5,1)' });
    }
  }
  return { node, yangila };
}

export function sana(el, q) {
  const a = Number(el.dataset.v || 0);
  el.dataset.v = q;
  if (a === q || matchMedia('(prefers-reduced-motion: reduce)').matches) return void (el.textContent = q.toLocaleString('ru-RU'));
  const t0 = performance.now();
  const qadam = t => {
    const f = Math.min(1, (t - t0) / 700);
    el.textContent = Math.round(a + (q - a) * (1 - (1 - f) ** 3)).toLocaleString('ru-RU');
    if (f < 1 && el.isConnected) requestAnimationFrame(qadam);
  };
  requestAnimationFrame(qadam);
}

/* ---------- katta aylana taymer (L5) ---------- */
export function taymer(ends) {
  const R = 44;
  const C = 2 * Math.PI * R;
  const jami = Math.max(1000, ends - Date.now());
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.innerHTML = `<circle cx="50" cy="50" r="${R}" class="ds-taymer__iz"/><circle cx="50" cy="50" r="${R}" class="ds-taymer__ch" stroke-dasharray="${C}"/>`;
  const ch = svg.lastChild;
  const son = h('strong');
  const el = h('div.ds-taymer', svg, son);
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
    qadam();
  }, 200);
  function qadam() {
    const qol = Math.max(0, ends - Date.now());
    ch.style.strokeDashoffset = String(C * (1 - qol / jami));
    son.textContent = String(Math.ceil(qol / 1000));
    el.classList.toggle('ds-taymer--oz', qol < 5000 && qol > 0);
  }
  qadam();
  return el;
}

/* ---------- konfetti (L10) — tekis rangli bo'laklar ---------- */
export function konfetti(n = 90) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return h('div');
  return h(
    'div.ds-konfetti',
    { 'aria-hidden': 'true' },
    Array.from({ length: n }, (_, i) =>
      h('i', {
        style: {
          left: Math.random() * 100 + '%',
          background: RANG[i % RANG.length],
          animationDelay: (2.6 + Math.random() * 1.6).toFixed(2) + 's',
          animationDuration: (2.4 + Math.random() * 2).toFixed(2) + 's',
          '--r': Math.round(Math.random() * 720 - 360) + 'deg',
          '--x': Math.round(Math.random() * 160 - 80) + 'px',
          width: 6 + Math.round(Math.random() * 8) + 'px',
        },
      }),
    ),
  );
}
