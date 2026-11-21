// v31 (10.10, docs/QARORLAR-PROFIL-v31.md, REJA-v31.md): profil = Telegram + fan — pk ABADIY (guruh o'zgarsa ham o'zgarmaydi).
// Seminar guruhi va jamoa — a'zolik (mem.gr, mem.team). Guruhsiz talaba fanning umumiy kodida o'qiydi (jh → MEHMON, arena → DHN/XOH/…) —
// bu kod UI da guruh sifatida ko'rinmaydi. Eski pk lar (a:<gr>:<ism>) o'zgarmas ID bo'lib qoladi; yangilari — u:<tg>:<fan>.
import { now } from './util.mjs';
import { simKey } from './names.mjs';
import { arenaOfFan, ARENAS } from './arena.mjs';

export const MEM_SQL = [
  'CREATE TABLE IF NOT EXISTS mem (pk TEXT PRIMARY KEY, tg INTEGER, fan TEXT NOT NULL, gr TEXT, name TEXT NOT NULL, team TEXT, nch INTEGER NOT NULL DEFAULT 0, ts INTEGER)',
  'CREATE UNIQUE INDEX IF NOT EXISTS mem_tf ON mem (tg, fan)',
  'CREATE INDEX IF NOT EXISTS mem_gr ON mem (gr)',
  // pk → Telegram akkaunt (har fan profili; tg_user.pk faqat joriy fanniki). gr — kontent guruhi (umumiy kod: jh → MEHMON, arena → katta harfli fan), sgr — seminar guruhi
  `CREATE VIEW IF NOT EXISTS tgu AS SELECT m.pk pk, u.tg tg, u.r r, u.lang lang, m.name name, u.phone phone, COALESCE(m.gr, CASE m.fan WHEN 'jh' THEN 'MEHMON' ELSE upper(m.fan) END) gr,
    m.gr sgr, m.fan fan, m.team team, u.st st, u.tmp tmp, u.opt opt, u.ts ts, u.seen seen, u.blocked blocked FROM mem m JOIN tg_user u ON u.tg = m.tg`,
];
// Fanning umumiy (guruhsiz) kodi: kontent, bank, Premium sozlamalari shu kod bo'yicha
export const homeGr = fan => arenaOfFan(fan)?.gr || 'MEHMON';
export const isHome = (fan, g) => !!g && g === homeGr(fan);
// Kontent guruhi: seminar guruhi bo'lsa — u, aks holda fanning umumiy kodi
export const contentGr = m => (m && (m.gr || homeGr(m.fan))) || '';
export const newPk = (tg, fan) => `u:${tg}:${fan}`;

// So'rov ichida kesh (S — har so'rovga yangi Store)
const cacheOf = S => S._mem || (S._mem = new Map());
export async function memOf(S, pk) {
  if (!pk) return null;
  const C = cacheOf(S);
  if (C.has(pk)) return C.get(pk);
  const m = (await S.db.prepare('SELECT * FROM mem WHERE pk = ?').bind(pk).first()) || null;
  C.set(pk, m);
  return m;
}
export async function memByTg(S, tg, fan) {
  const m = (await S.db.prepare('SELECT * FROM mem WHERE tg = ? AND fan = ?').bind(tg, fan).first()) || null;
  if (m) cacheOf(S).set(m.pk, m);
  return m;
}
export async function memsOfTg(S, tg) {
  const { results } = await S.db.prepare('SELECT * FROM mem WHERE tg = ? ORDER BY ts DESC').bind(tg).all();
  return results;
}
// Guruh a'zolari (seminar guruhi) yoki fanning guruhsiz talabalari (umumiy kod)
export async function grMems(S, gr, fan) {
  fan = fan || homeFan(gr);
  const G = S._gm || (S._gm = new Map()),
    ck = gr + '|' + (fan || '');
  if (G.has(ck)) return G.get(ck);
  const q =
    fan && isHome(fan, gr)
      ? S.db.prepare('SELECT * FROM mem WHERE fan = ? AND gr IS NULL').bind(fan)
      : S.db.prepare('SELECT * FROM mem WHERE gr = ?').bind(gr);
  const L = (await q.all()).results;
  G.set(ck, L);
  return L;
}
export const grPks = async (S, gr, fan) => (await grMems(S, gr, fan)).map(m => m.pk);
// Guruhdagi talaba ismi bo'yicha (seminar ro'yxati, MVP, uy vazifasi): bir xil ism bo'lsa — birinchisi
export async function pkByName(S, gr, name, fan) {
  const k = simKey(name);
  if (!k) return null;
  return (await grMems(S, gr, fan)).find(m => simKey(m.name) === k)?.pk || null;
}
// Ism → pk: a'zolikdan, topilmasa — eski kalit a:<gr>:<ism> (seminar ro'yxati, MVP, uy vazifasi)
export async function pkOfName(S, gr, name) {
  const p = await pkByName(S, gr, name);
  if (p) return p;
  const { progKeyOf } = await import('./group.mjs');
  return progKeyOf(gr, name);
}
export async function memSet(S, m) {
  const x = { team: null, nch: 0, ts: now(), gr: null, ...m };
  await S.db
    .prepare(`INSERT INTO mem (pk, tg, fan, gr, name, team, nch, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
    ON CONFLICT(pk) DO UPDATE SET tg = ?2, fan = ?3, gr = ?4, name = ?5, team = ?6, nch = ?7, ts = ?8`)
    .bind(x.pk, x.tg ?? null, x.fan, x.gr || null, x.name, x.team || null, x.nch ? 1 : 0, x.ts)
    .run();
  cacheOf(S).set(x.pk, x);
  S._gm?.clear();
  return x;
}
export async function memPatch(S, pk, p) {
  const m = await memOf(S, pk);
  if (!m) return null;
  return memSet(S, { ...m, ...p });
}
// Eski pk dan guruh/ism (mem da yo'q yozuvlar uchun zaxira): a:<gr>:<ism>
export const legacyGr = pk => /^a:([^:]+):/.exec(String(pk || ''))?.[1] || '';
export const legacyName = pk =>
  String(pk || '')
    .split(':')
    .slice(2)
    .join(':');
// Guruh (kontent) va ism: avval mem, keyin eski pk
export async function grOfPk(S, pk) {
  const m = await memOf(S, pk);
  return m ? contentGr(m) : legacyGr(pk);
}
export async function nameOfPk(S, pk) {
  const m = await memOf(S, pk);
  return m ? m.name : legacyName(pk);
}
// Ko'p pk uchun bitta so'rov (tsikllardan oldin), keyin sinxron o'qish: grOfS / nameOfS / teamOfS
export async function memLoad(S, pks) {
  const C = cacheOf(S),
    need = [...new Set(pks)].filter(p => p && !C.has(p));
  for (let i = 0; i < need.length; i += 90) {
    const ch = need.slice(i, i + 90);
    const { results } = await S.db
      .prepare(`SELECT * FROM mem WHERE pk IN (${ch.map(() => '?').join(',')})`)
      .bind(...ch)
      .all();
    const got = new Map(results.map(r => [r.pk, r]));
    for (const p of ch) C.set(p, got.get(p) || null);
  }
}
export const grOfS = (S, pk) => {
  const m = cacheOf(S).get(pk);
  return m ? contentGr(m) : legacyGr(pk);
};
export const sgrOfS = (S, pk) => {
  const m = cacheOf(S).get(pk);
  return m ? m.gr || '' : legacyGr(pk);
}; // faqat seminar guruhi
export const nameOfS = (S, pk) => {
  const m = cacheOf(S).get(pk);
  return m ? m.name : legacyName(pk);
};
export const teamOfS = (S, pk) => cacheOf(S).get(pk)?.team || '';
export const memCache = (S, pk) => cacheOf(S).get(pk) || null;
export const memPut = (S, m) => {
  cacheOf(S).set(m.pk, m.none ? null : m);
};
// Umumiy kod qaysi fanniki (MEHMON → jh, DHN → dhn …); seminar guruhi uchun null
export const homeFan = g => (g === 'MEHMON' ? 'jh' : ARENAS.find(a => a.gr === g)?.id || null);
// SQL: «col — shu guruh a'zosi» (a'zolik + hali mem ga kirmagan eski a:<gr>: profillar). Qaytadi: [sql, ...binds]
// mem jadvali (alias a) uchun shart: [sql, bind]
export const memCond = (gr, a = 'm') =>
  homeFan(gr) ? [`${a}.fan = ? AND ${a}.gr IS NULL`, homeFan(gr)] : [`${a}.gr = ?`, gr];
export function grSql(col, gr) {
  const f = homeFan(gr),
    m = f ? 'fan = ? AND gr IS NULL' : 'gr = ?';
  return [
    `(${col} IN (SELECT pk FROM mem WHERE ${m}) OR (${col} >= ? AND ${col} < ? AND ${col} NOT IN (SELECT pk FROM mem)))`,
    f || gr,
    'a:' + gr + ':',
    'a:' + gr + ';',
  ];
}
