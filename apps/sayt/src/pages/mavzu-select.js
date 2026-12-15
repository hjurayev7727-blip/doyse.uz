// Fan → mavzu tanlovi (Studiya dars ustasi, AI formasi va savollar bazasi uchun bitta kod).
import { h } from '../core/dom.js';
import { apiGet } from '../core/api.js';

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
