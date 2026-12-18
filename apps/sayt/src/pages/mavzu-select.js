// Fan → mavzu tanlovi (Studiya dars ustasi, AI formasi va savollar bazasi uchun bitta kod).
import { h } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import './mavzu-select.css';

/** F — fanlar; boshFan — oldindan tanlangan fan; yoq(fanNomi) — mavzusi yo'q fanda ko'rsatiladigan blok; ozgar — mavzu almashganda. */
export function mavzuTanlov(F, { boshFan, yoq, ozgar } = {}) {
  const mavzu = h('select.kiritma', { name: 'set', required: true, disabled: true, 'aria-label': 'Mavzu', onchange: () => ozgar?.() }, h('option', { value: '' }, 'Avval fanni tanlang'));
  const bosh0 = h('div.g-bosh');
  const toldir = async fanId => {
    const R = await apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}));
    const kor = new Set();
    const L = (R.list || []).filter(g => g.fan === fanId && !kor.has(g.t) && kor.add(g.t));
    mavzu.replaceChildren(h('option', { value: '' }, L.length ? 'Mavzuni tanlang' : 'Bu fanda mavzu yo‘q'), ...L.map(g => h('option', { value: g.fan + '-' + g.t }, g.title)));
    mavzu.disabled = !L.length;
    bosh0.replaceChildren(...(L.length || !fanId || !yoq ? [] : [yoq(F.find(f => f.id === fanId)?.n || '')]));
    ozgar?.();
  };
  const fan = h('select.kiritma', { name: 'fan', required: true, 'aria-label': 'Fan', onchange: e => toldir(e.target.value) }, h('option', { value: '' }, 'Fanni tanlang'), ...F.map(f => h('option', { value: f.id, selected: f.id === boshFan }, f.n)));
  if (F.some(f => f.id === boshFan)) toldir(boshFan);
  return { mavzu, node: [h('div.g-ikki', h('label', h('span', 'Fan'), fan), h('label', h('span', 'Mavzu'), mavzu)), bosh0] };
}

/** Mavzuning test savollari (bazadan). */
export async function mavzuSavollari(set) {
  const R = await apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}));
  const g = (R.list || []).find(x => x.fan + '-' + x.t === set && x.type === 'quiz');
  const r = g ? await apiGet('oyin', { id: g.id }, { ttl: 3600_000 }).catch(() => ({})) : {};
  return (r.items || []).filter(x => x.q && x.o?.length >= 2);
}

/** 16.12 (47 karta, 25A): bitta qidiruv maydoni «Mavzu yozing…» — fan o'zi aniqlanadi.
    Qaytaradi: { node, val() → set ('fan-t'), nom() → mavzu nomi, fan() → fan id, qoy(set) }. */
export function mavzuQidiruv(F, { bosh: set0, ozgar, filtr, soni = false, limit = 8, placeholder, aralash, yuklandi } = {}) {
  let L = [];
  let tanlangan = null;
  const fanN = id => F.find(f => f.id === id)?.n || '';
  const kiritma = h('input.kiritma.mq__kirit', { type: 'search', placeholder: placeholder || 'Mavzu yozing… (masalan: jazo tayinlash)', 'aria-label': 'Mavzu', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'mq-ruyxat' });
  const ruyxat = h('ul.mq__ruyxat#mq-ruyxat', { role: 'listbox', hidden: true });
  const belgi = h('small.mq__fan');
  const qoy = x => {
    tanlangan = x;
    kiritma.value = x ? x.nom : '';
    belgi.textContent = x ? fanN(x.fan) : '';
    yop();
    ozgar?.();
  };
  const yop = () => ((ruyxat.hidden = true), kiritma.setAttribute('aria-expanded', 'false'));
  const kichik = s => s.toLocaleLowerCase('uz').replace(/[‘’ʻʼ`']/g, "'");
  const izla = () => {
    const q = kichik(kiritma.value.trim());
    const T = (q && !(aralash && kiritma.value === aralash) ? L.filter(x => kichik(x.nom + ' ' + fanN(x.fan)).includes(q)) : L).slice(0, limit);
    // 18.12 (O'yinlar karta 13): ro'yxat boshida «Aralash: butun fandan» — tanlansa val() bo'sh qaytadi
    const ar = aralash ? [h('li.mq__aralash', { role: 'option', onpointerdown: e => (e.preventDefault(), qoy(null), (kiritma.value = aralash)) }, h('span', aralash), h('small', 'barcha mavzular'))] : [];
    ruyxat.replaceChildren(...ar, ...(T.length ? T.map(x => h('li', { role: 'option', onpointerdown: e => (e.preventDefault(), qoy(x)) }, h('span', x.nom), h('small', soni ? (x.n ? x.n + ' savol' : '') : fanN(x.fan)))) : [h('li.mq__yoq', 'Topilmadi')]));
    ruyxat.hidden = false;
    kiritma.setAttribute('aria-expanded', 'true');
  };
  kiritma.addEventListener('input', () => {
    if (tanlangan && kiritma.value !== tanlangan.nom) ((tanlangan = null), (belgi.textContent = ''), ozgar?.());
    izla();
  });
  kiritma.addEventListener('focus', izla);
  kiritma.addEventListener('blur', () => setTimeout(yop, 150));
  kiritma.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const b = ruyxat.querySelector('li[role=option]');
      if (b && !ruyxat.hidden) b.dispatchEvent(new Event('pointerdown'));
    } else if (e.key === 'Escape') yop();
  });
  apiGet('oyinlar', {}, { ttl: 3600_000 })
    .catch(() => ({}))
    .then(R => {
      const kor = new Set();
      const fanlar = new Set(F.map(f => f.id));
      // 17.12 (Sultan karta 10): savollar soni — mavzudagi eng katta to'plam; filtr — o'yin uchun mos mavzular
      const n = new Map();
      for (const g of R.list || []) n.set(g.fan + '-' + g.t, Math.max(n.get(g.fan + '-' + g.t) || 0, g.jami || g.n || 0)); // 17.12: bazadagi jami savol
      L = (R.list || []).filter(g => fanlar.has(g.fan) && !kor.has(g.fan + '-' + g.t) && kor.add(g.fan + '-' + g.t)).map(g => ({ set: g.fan + '-' + g.t, fan: g.fan, nom: g.title, n: n.get(g.fan + '-' + g.t) }));
      if (filtr) L = L.filter(filtr);
      if (soni) L = L.filter(x => x.n > 0);
      const x = L.find(y => y.set === set0);
      if (x) qoy(x);
      yuklandi?.();
    });
  return {
    node: h('div.mq' + (soni ? '.mq--soni' : ''), kiritma, belgi, ruyxat),
    val: () => tanlangan?.set || '',
    nom: () => tanlangan?.nom || '',
    son: () => tanlangan?.n || 0, // 18.12: mavzudagi savollar soni (O'yinlar: savol soni tanlovi)
    jami: () => L.reduce((a, x) => a + (x.n || 0), 0), // 18.12: ro'yxatdagi barcha mavzular savollari (aralash uchun)
    fan: () => tanlangan?.fan || '',
    matn: () => kiritma.value.trim(), // 17.12: ro'yxatda yo'q mavzu (AI va «O'zim yozaman» uchun)
    qoy: set => qoy(L.find(y => y.set === set) || null),
    ochiq: () => (kiritma.focus(), izla()),
  };
}
