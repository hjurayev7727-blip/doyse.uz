// Arena — DHN dvigatelining umumiy shakli (09.10 kech, docs/QARORLAR-FANLAR-v2.md): har fan o'z banki bilan bir xil rejimlarda ishlaydi
// (Blits, mavzu mashqi, diagnostika, xatolar, kartochkalar, jonli seminar). JH (Jinoyat huquqi) — alohida, o'z dvigateli.
// Har fan: bitta guruh (gr), mavzu kodlari p+NN (d01, x01, k01, f01), seminar savol id si idp+id, kv kalitlari dhp_/dhx_/dhd_<pk> (pk fanga xos).
import { DHN_T, DQ, DK } from './dhn_data.mjs';
import * as XOH from './xoh_data.mjs';
import * as KH from './kh_data.mjs';
import * as FH from './fh_data.mjs';
import * as MOL from './mol_data.mjs';
import * as MUL from './mul_data.mjs';
import * as MH from './mh_data.mjs';
import { FO } from './fanoyin_data.mjs';   // 19.10 (QARORLAR-FAN-OYIN): JH uslubidagi quiz/duel/bo'ron → bank, moslashtirish → kartochkalar   // 10.10: Mehnat huquqi (yangi Mehnat kodeksi), mavzular w01–w10

const mk = (id, gr, p, idp, short, n, ic, T, Q, K, wk, openKey) => {
  if (FO[id]) { Q = Q.concat(FO[id].Q); K = K.concat(FO[id].K); }
  const a = { id, gr, lab: gr + '-1', p, idp, short, n, ic, T, Q, K, wk, openKey };
  a.TOPICS = Object.keys(T); a.BY = new Map(Q.map(q => [q.id, q]));
  a.DEF_OPEN = id === 'dhn' ? a.TOPICS.slice(0, 3) : a.TOPICS.slice();   // v30: ustozsiz fanlarda (mustaqil o'rganish) hamma mavzu ochiq; DHN — ustoz ochadi
  return a;
};
export const ARENA = {
  dhn: mk('dhn', 'DHN', 'd', 'dh_', 'DHN', 'Davlat va huquq nazariyasi', '🏛', DHN_T, DQ, DK, 'dhw_', 'dhn_open'),
  xoh: mk('xoh', 'XOH', 'x', 'xo_', 'XOH', 'Xalqaro ommaviy huquq', '🌐', XOH.T, XOH.Q, XOH.K, 'xow_', 'xoh_open'),
  kh: mk('kh', 'KH', 'k', 'kh_', 'KH', 'Konstitutsiyaviy huquq', '🇺🇿', KH.T, KH.Q, KH.K, 'khw_', 'kh_open'),
  fh: mk('fh', 'FH', 'f', 'fh_', 'FH', 'Fuqarolik huquqi', '📜', FH.T, FH.Q, FH.K, 'fhw_', 'fh_open'),
  mol: mk('mol', 'MOL', 'q', 'mo_', 'Moliya', 'Moliya huquqi', '💰', MOL.T, MOL.Q, MOL.K, 'mow_', 'mol_open'),   // 09.10 kech: TSUL kurslari
  mul: mk('mul', 'MUL', 'u', 'mu_', 'Mulk', 'Mulk huquqi', '🏠', MUL.T, MUL.Q, MUL.K, 'muw_', 'mul_open'),
  mh: mk('mh', 'MH', 'w', 'mh_', 'Mehnat', 'Mehnat huquqi', '👷', MH.T, MH.Q, MH.K, 'mhw_', 'mh_open')
};
export const ARENAS = Object.values(ARENA);
export const arenaOfGr = g => ARENAS.find(a => a.gr === String(g || '')) || null;
export const arenaOfFan = f => ARENA[String(f || '')] || null;
export const arenaOfTopic = t => ARENAS.find(a => a.T[t]) || null;                      // d01 → dhn, x05 → xoh
export const arenaOfMid = m => { const s = String(m || ''); return ARENAS.find(a => s === a.p + 'mx' || a.T[s]) || null; };
export const arenaOfId = id => { const s = String(id || ''); return ARENAS.find(a => s.startsWith(a.idp)) || null; };
export const isArenaGr = g => !!arenaOfGr(g);
export const arenaReady = a => !!a && a.Q.length > 0;                                    // savollar bor — fan ochiq
export const ARENA_GRS = ARENAS.map(a => a.gr);
// Talabaning (whoAuth) fani: stok dagi fan ustun (gr — seminar guruhi bo'lishi mumkin); PIN kirishda — guruhdan. JH → null
export const arenaOfW = w => w?.fan ? arenaOfFan(w.fan) : arenaOfGr(w?.gr);
