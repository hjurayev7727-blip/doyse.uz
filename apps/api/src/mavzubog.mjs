// 16.12 (P6): mavzu → darslik bobi → kodeks moddasi (mavzu sahifasidagi «Darslikda: …», «Moddalar: …» qatorlari).
import { MANBA } from './manba_data.mjs';
import { topics } from './sayt.mjs';

const FANLAR = ['dhn', 'jh', 'fh', 'mah', 'kh'];

// 16.12 (Sultan tasdiqladi): jh boblari darslik_data.mjs dagi t→b bog'lanishidan (Rustambayev, Nurmuhammedova «Jinoyat huquqi», 2026) —
// test shu fayl bilan solishtiradi. Qolgan mavzu va fanlar ataylab yo'q: boblarni egasi beradi, taxminiy bob yozilmaydi.
export const DARSLIK_BOB = {
  'jh-m01': '1-bob',
  'jh-m02': '2-bob',
  'jh-m03': '3-bob, 4-bob',
  'jh-m04': '5-bob, 6-bob',
  'jh-m05': '7-bob',
  'jh-m06': '8-bob',
  'jh-m07': '9-bob',
  'jh-m08': '10-bob',
  'jh-m09': '12-bob',
  'jh-m10': '11-bob',
};

const ENG_KOP = 12;

/** Savol manbalari → [{ q: 'JK', m: ['14', '15'] }]. jh banki «15:2;16», qolgan fanlar «FK 44-m. 4-q.; Konstitutsiya 12-m.» yozuvida. */
export function moddalar(manbalar, kodeks = '') {
  const M = new Map(); // «qonun|modda» → nechta savol tayangan
  for (const s of manbalar) {
    const bor = new Set();
    for (const x of String(s || '').split(/[;|]/)) {
      const y = x.trim();
      const f = kodeks && /^(\d+[⁰¹²³⁴-⁹]*)(?::\S+)?$/.exec(y);
      if (f) bor.add(kodeks + '|' + f[1]);
      const i = y.search(/\d+[⁰¹²³⁴-⁹]*-m(\.|odda)/);
      if (i < 1) continue; // qonun nomisiz modda kimniki ekani noma'lum — olinmaydi
      const q = y
        .slice(0, i)
        .replace(/[\s,.]+$/, '')
        .replace(/Respublikasi (?=\S)/, 'Respublikasining ') // bankda bitta qonun nomi ikki xil yozilgan
        .replace(/^O.zbekiston Respublikasining Konstitutsiyasi$/, 'Konstitutsiya');
      for (const [, n] of y.slice(i).matchAll(/(\d+[⁰¹²³⁴-⁹]*)-m(?:\.|odda)/g)) bor.add(q + '|' + n);
    }
    for (const k of bor) M.set(k, (M.get(k) || 0) + 1);
  }
  // bitta savolda yo'l-yo'lakay tilga olingan modda mavzuniki emas: kamida ikki savol tayangani olinadi (kichik banklarda — hammasi)
  let L = [...M].filter(([, n]) => n > 1);
  if (L.length < 3) L = [...M];
  const G = new Map();
  for (const [k] of L.sort((a, b) => b[1] - a[1]).slice(0, ENG_KOP)) {
    const [q, m] = k.split('|');
    G.set(q, [...(G.get(q) || []), m]);
  }
  const DR = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const son = m =>
    Number.parseInt(m, 10) +
    Number(
      [...m]
        .filter(c => DR.includes(c))
        .map(c => DR.indexOf(c))
        .join('') || 0,
    ) /
      1000;
  return [...G].map(([q, m]) => ({ q, m: m.sort((a, b) => son(a) - son(b)) }));
}

const KESH = new Map();
export function mavzuBog(fan, t) {
  const k = fan + '-' + t;
  if (KESH.has(k)) return KESH.get(k);
  const T = FANLAR.includes(fan) && topics(fan).find(x => x.t === t);
  if (!T) return null;
  const jh = fan === 'jh';
  const manba = T.mc.map(q => q.s);
  if (jh) for (const [id, s] of Object.entries(MANBA)) if (id.startsWith(t)) manba.push(s);
  const r = { bob: DARSLIK_BOB[k] || '', moddalar: moddalar(manba, jh ? 'JK' : '') };
  KESH.set(k, r);
  return r;
}

export const PUBLIC_MAVZUBOG = {
  async 'mavzu.bog'(_S, b) {
    const r = mavzuBog(String(b.fan || ''), String(b.t || ''));
    return r ? { ok: 1, ...r } : { err: 'id' };
  },
};
