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
import { FO, onFO } from './fo.mjs'; // 19.10 (QARORLAR-FAN-OYIN): JH uslubidagi quiz/duel/bo'ron → bank, moslashtirish → kartochkalar   // 10.10: Mehnat huquqi (yangi Mehnat kodeksi), mavzular w01–w10

// 14.11 (8-poll): malaka talabi katalogidagi 21 fan — minimal bank (5 mavzu × 6 savol, lex.uz bilan tekshirilgan); quiz/<fan>/ → node quiz/build.mjs <fan>
import * as N_DHT from './dht_data.mjs';
import * as N_HAT from './hat_data.mjs';
import * as N_HKM from './hkm_data.mjs';
import * as N_MAH from './mah_data.mjs';
import * as N_KOH from './koh_data.mjs';
import * as N_EKH from './ekh_data.mjs';
import * as N_IH from './ih_data.mjs';
import * as N_JPH from './jph_data.mjs';
import * as N_FPH from './fph_data.mjs';
import * as N_KOS from './kos_data.mjs';
import * as N_IPH from './iph_data.mjs';
import * as N_MAJ from './maj_data.mjs';
import * as N_MSI from './msi_data.mjs';
import * as N_KIH from './kih_data.mjs';
import * as N_ASM from './asm_data.mjs';
import * as N_KJH from './kjh_data.mjs';
import * as N_RDE from './rde_data.mjs';
import * as N_YT from './yt_data.mjs';
import * as N_SHH from './shh_data.mjs';
import * as N_XXH from './xxh_data.mjs';
import * as N_XKR from './xkr_data.mjs';
const mk = (id, gr, p, idp, short, n, ic, T, Q, K, wk, openKey, st = '') => {
  // st: 'open' — admin ochmasa ham ochiq (14.11 dagi 21 fan)
  Q = Q.slice();
  K = K.slice(); // FO (R2) yuklangach shu massivlarga joyida qo'shiladi — modul eksportlari o'zgarmaydi
  const a = { id, gr, lab: gr + '-1', p, idp, short, n, ic, T, Q, K, wk, openKey, st };
  a.TOPICS = Object.keys(T);
  a.BY = new Map(Q.map(q => [q.id, q]));
  a.DEF_OPEN = id === 'dhn' ? a.TOPICS.slice(0, 3) : a.TOPICS.slice(); // v30: ustozsiz fanlarda (mustaqil o'rganish) hamma mavzu ochiq; DHN — ustoz ochadi
  return a;
};
export const ARENA = {
  dhn: mk('dhn', 'DHN', 'd', 'dh_', 'DHN', 'Davlat va huquq nazariyasi', '🏛', DHN_T, DQ, DK, 'dhw_', 'dhn_open'),
  xoh: mk('xoh', 'XOH', 'x', 'xo_', 'XOH', 'Xalqaro ommaviy huquq', '🌐', XOH.T, XOH.Q, XOH.K, 'xow_', 'xoh_open'),
  kh: mk('kh', 'KH', 'k', 'kh_', 'KH', 'Konstitutsiyaviy huquq', '🇺🇿', KH.T, KH.Q, KH.K, 'khw_', 'kh_open'),
  fh: mk('fh', 'FH', 'f', 'fh_', 'FH', 'Fuqarolik huquqi', '📜', FH.T, FH.Q, FH.K, 'fhw_', 'fh_open'),
  mol: mk('mol', 'MOL', 'q', 'mo_', 'Moliya', 'Moliya huquqi', '💰', MOL.T, MOL.Q, MOL.K, 'mow_', 'mol_open'), // 09.10 kech: TSUL kurslari
  mul: mk('mul', 'MUL', 'u', 'mu_', 'Mulk', 'Mulk huquqi', '🏠', MUL.T, MUL.Q, MUL.K, 'muw_', 'mul_open'),
  mh: mk('mh', 'MH', 'w', 'mh_', 'Mehnat', 'Mehnat huquqi', '👷', MH.T, MH.Q, MH.K, 'mhw_', 'mh_open'),
  dht: mk(
    'dht',
    'DHT',
    'b',
    'dht_',
    'Tarix',
    'Davlat va huquq tarixi',
    '📜',
    N_DHT.T,
    N_DHT.Q,
    N_DHT.K,
    'dhtw_',
    'dht_open',
    'open',
  ),
  hat: mk(
    'hat',
    'HAT',
    'h',
    'hat_',
    'LegalTech',
    'Huquqiy axborot texnologiyalari',
    '💻',
    N_HAT.T,
    N_HAT.Q,
    N_HAT.K,
    'hatw_',
    'hat_open',
    'open',
  ),
  hkm: mk(
    'hkm',
    'HKM',
    'n',
    'hkm_',
    'Ko‘nikma',
    'Huquqiy ko‘nikmalar va metodologiya',
    '🧭',
    N_HKM.T,
    N_HKM.Q,
    N_HKM.K,
    'hkmw_',
    'hkm_open',
    'open',
  ),
  mah: mk(
    'mah',
    'MAH',
    'a',
    'mah_',
    'Ma’muriy',
    'Ma’muriy huquq',
    '🏢',
    N_MAH.T,
    N_MAH.Q,
    N_MAH.K,
    'mahw_',
    'mah_open',
    'open',
  ),
  koh: mk(
    'koh',
    'KOH',
    'c',
    'koh_',
    'Korporativ',
    'Korporativ huquq',
    '🏦',
    N_KOH.T,
    N_KOH.Q,
    N_KOH.K,
    'kohw_',
    'koh_open',
    'open',
  ),
  ekh: mk(
    'ekh',
    'EKH',
    'e',
    'ekh_',
    'Ekologiya',
    'Ekologiya huquqi',
    '🌿',
    N_EKH.T,
    N_EKH.Q,
    N_EKH.K,
    'ekhw_',
    'ekh_open',
    'open',
  ),
  ih: mk('ih', 'IH', 'i', 'ih_', 'Inson h.', 'Inson huquqlari', '🕊', N_IH.T, N_IH.Q, N_IH.K, 'ihw_', 'ih_open', 'open'),
  jph: mk(
    'jph',
    'JPH',
    'j',
    'jph_',
    'JPH',
    'Jinoyat-protsessual huquqi',
    '🔎',
    N_JPH.T,
    N_JPH.Q,
    N_JPH.K,
    'jphw_',
    'jph_open',
    'open',
  ),
  fph: mk(
    'fph',
    'FPH',
    'p',
    'fph_',
    'FPH',
    'Fuqarolik protsessual huquqi',
    '📑',
    N_FPH.T,
    N_FPH.Q,
    N_FPH.K,
    'fphw_',
    'fph_open',
    'open',
  ),
  kos: mk(
    'kos',
    'KOS',
    's',
    'kos_',
    'KOS',
    'Konstitutsiyaviy odil sudlov',
    '⚖',
    N_KOS.T,
    N_KOS.Q,
    N_KOS.K,
    'kosw_',
    'kos_open',
    'open',
  ),
  iph: mk(
    'iph',
    'IPH',
    'z',
    'iph_',
    'IPH',
    'Iqtisodiy protsessual huquq',
    '📊',
    N_IPH.T,
    N_IPH.Q,
    N_IPH.K,
    'iphw_',
    'iph_open',
    'open',
  ),
  maj: mk(
    'maj',
    'MAJ',
    'o',
    'maj_',
    'Majburiyat',
    'Majburiyat huquqi',
    '🤝',
    N_MAJ.T,
    N_MAJ.Q,
    N_MAJ.K,
    'majw_',
    'maj_open',
    'open',
  ),
  msi: mk(
    'msi',
    'MSI',
    'g',
    'msi_',
    'MSI',
    'Ma’muriy sud ish yurituvi',
    '🏛',
    N_MSI.T,
    N_MSI.Q,
    N_MSI.K,
    'msiw_',
    'msi_open',
    'open',
  ),
  kih: mk(
    'kih',
    'KIH',
    'y',
    'kih_',
    'Kiber',
    'Kiber huquq',
    '🛡',
    N_KIH.T,
    N_KIH.Q,
    N_KIH.K,
    'kihw_',
    'kih_open',
    'open',
  ),
  asm: mk(
    'asm',
    'ASM',
    'l',
    'asm_',
    'Shaxsiy m.',
    'Axborot va shaxsiy ma’lumotlarni himoya qilish huquqi',
    '🔐',
    N_ASM.T,
    N_ASM.Q,
    N_ASM.K,
    'asmw_',
    'asm_open',
    'open',
  ),
  kjh: mk(
    'kjh',
    'KJH',
    'r',
    'kjh_',
    'Kiberjinoyat',
    'Kiberjinoyat va huquq',
    '🕵',
    N_KJH.T,
    N_KJH.Q,
    N_KJH.K,
    'kjhw_',
    'kjh_open',
    'open',
  ),
  rde: mk(
    'rde',
    'RDE',
    'v',
    'rde_',
    'Raqamli d.',
    'Raqamli dalillar va elektron kashfiyotlar',
    '🧬',
    N_RDE.T,
    N_RDE.Q,
    N_RDE.K,
    'rdew_',
    'rde_open',
    'open',
  ),
  yt: mk(
    'yt',
    'YT',
    't',
    'yt_',
    'Yur. texnika',
    'Yuridik texnika',
    '✍',
    N_YT.T,
    N_YT.Q,
    N_YT.K,
    'ytw_',
    'yt_open',
    'open',
  ),
  shh: mk(
    'shh',
    'SHH',
    'S',
    'shh_',
    'Shartnoma',
    'Shartnoma huquqi',
    '📝',
    N_SHH.T,
    N_SHH.Q,
    N_SHH.K,
    'shhw_',
    'shh_open',
    'open',
  ),
  xxh: mk(
    'xxh',
    'XXH',
    'X',
    'xxh_',
    'XXH',
    'Xalqaro xususiy huquq',
    '🌍',
    N_XXH.T,
    N_XXH.Q,
    N_XXH.K,
    'xxhw_',
    'xxh_open',
    'open',
  ),
  xkr: mk(
    'xkr',
    'XKR',
    'R',
    'xkr_',
    'Kiberhuquq',
    'Xalqaro kiberhuquq va raqamli suverenitet',
    '🛰',
    N_XKR.T,
    N_XKR.Q,
    N_XKR.K,
    'xkrw_',
    'xkr_open',
    'open',
  ),
};
export const ARENAS = Object.values(ARENA);
// 19.11: FO R2 dan kelgach — Q/K/BY joyida to'ldiriladi (boshqa modullar ushlab turgan havolalar ham yangilanadi)
onFO(() => {
  for (const a of ARENAS) {
    const F = FO[a.id];
    if (!F || a.fo) continue;
    a.fo = 1;
    a.Q.push(...F.Q);
    a.K.push(...F.K);
    for (const q of F.Q) a.BY.set(q.id, q);
  }
});
export const arenaOfGr = g => ARENAS.find(a => a.gr === String(g || '')) || null;
export const arenaOfFan = f => ARENA[String(f || '')] || null;
export const arenaOfTopic = t => ARENAS.find(a => a.T[t]) || null; // d01 → dhn, x05 → xoh
export const arenaOfMid = m => {
  const s = String(m || '');
  return ARENAS.find(a => s === a.p + 'mx' || a.T[s]) || null;
};
export const arenaOfId = id => {
  const s = String(id || '');
  return ARENAS.find(a => s.startsWith(a.idp)) || null;
};
export const isArenaGr = g => !!arenaOfGr(g);
export const arenaReady = a => !!a && a.Q.length > 0; // savollar bor — fan ochiq
export const ARENA_GRS = ARENAS.map(a => a.gr);
// Talabaning (whoAuth) fani: stok dagi fan ustun (gr — seminar guruhi bo'lishi mumkin); PIN kirishda — guruhdan. JH → null
export const arenaOfW = w => (w?.fan ? arenaOfFan(w.fan) : arenaOfGr(w?.gr));
