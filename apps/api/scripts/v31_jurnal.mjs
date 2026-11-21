// 11.10 (egasi qarori): rasmiy davomat jurnallari (103/104/105) — seminar guruhi a'zolari faqat shular; qolgan JH a'zolari guruhsiz (natija saqlanadi).
// Jurnal ismlari: scripts/v31_jurnal_names.json (PDF dan). Ilovadagi ism boshqacha yozilgan bo'lsa — moslash (tartib, harf farqi) + ALIAS (egasi tasdiqlagan).
// Ishlatish: node scripts/v31_jurnal.mjs mem.json cfg.json > v31_jurnal.sql
//   mem.json: select pk, tg, fan, gr, name, team from mem where fan = 'jh'   ·   cfg.json: select k, v from kv where k in ('cfg_103','cfg_104','cfg_105')
import fs from 'node:fs';
import { translit, simKey } from '../src/names.mjs';

const [memF, cfgF] = process.argv.slice(2);
const rows = f => JSON.parse(fs.readFileSync(f, 'utf8'))[0].results;
const J = JSON.parse(fs.readFileSync(new URL('./v31_jurnal_names.json', import.meta.url), 'utf8'));
const M = rows(memF).filter(m => m.fan === 'jh' && !/^u:9000/.test(m.pk)),
  C = new Map(rows(cfgF).map(r => [r.k.slice(4), JSON.parse(r.v)]));
// egasi tasdiqlagan juftliklar (ilovadagi ism → jurnaldagi ism)
const ALIAS = {
  'Tileubaev Nurmuxammed': 'Telyuboyev Nurmuhammed',
  'Usmonov Jafarbek': 'Usmonov Jafarxon',
  'Madaliyev Bekali': 'Mardaliyev Bekali',
  'Usmonova Robiya': 'Ikromova Robiya',
};
const norm = s =>
  translit(String(s))
    .toLowerCase()
    .replace(/[ʻʼ'‘’`]/g, '')
    .replace(/kh/g, 'x')
    .replace(/yev\b/g, 'ev')
    .replace(/yeva\b/g, 'eva')
    .split(/\s+/)
    .filter(Boolean);
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const tok = (a, b) =>
  a === b ||
  (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) ||
  (Math.min(a.length, b.length) >= 5 && lev(a, b) <= 2);
const fam = (a, b) => a === b || lev(a, b) <= (Math.min(a.length, b.length) >= 8 ? 2 : 1);
const score = (jn, an) => {
  const a = norm(an),
    [f, i] = norm(jn);
  const fi = a.findIndex(y => fam(f, y));
  if (fi < 0) return 0;
  if (!a.some((y, k) => k !== fi && tok(i, y))) return 0;
  return (a[fi] === f ? 2 : 1.5) + (a.some(y => y === i) ? 0.5 : 0);
};
const q = v => (v == null ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'");
const out = [],
  rep = { inGroup: {}, toNull: [], moved: [], notInApp: [] },
  used = new Set(),
  plan = new Map();
for (const m of M) {
  let best = null;
  const al = ALIAS[m.name];
  for (const [g, L] of Object.entries(J))
    for (const n of L) {
      const s0 = al ? (simKey(al) === simKey(n) ? 1.9 : 0) : score(n, m.name),
        s = s0 + (s0 && m.gr === g ? 0.3 : 0);
      if (s0 > 0 && (!best || s > best.s)) best = { g, n, s };
    }
  if (best) {
    used.add(best.g + '|' + best.n);
    plan.set(m.pk, best);
    rep.inGroup[best.g] = (rep.inGroup[best.g] || 0) + 1;
    if (m.gr !== best.g) rep.moved.push((m.gr || '—') + '→' + best.g + ' ' + m.name);
  } else if (m.gr) rep.toNull.push(m.gr + ' ' + m.name);
}
// bitta jurnal ismi — bitta profil (ikkinchi akkaunt guruhsiz qoladi): eng yuqori ball (shu guruh a'zosi ustun)
for (const [pk, b] of [...plan]) {
  const rival = [...plan].find(([p2, b2]) => p2 !== pk && b2.g === b.g && b2.n === b.n && b2.s > b.s);
  if (rival) {
    plan.delete(pk);
    rep.inGroup[b.g]--;
    rep.moved = rep.moved.filter(x => !x.endsWith(' ' + M.find(m => m.pk === pk).name));
    (rep.dup = rep.dup || []).push(M.find(m => m.pk === pk).name + ' (ikkinchi akkaunt)');
  }
}
for (const [g, L] of Object.entries(J)) for (const n of L) if (!used.has(g + '|' + n)) rep.notInApp.push(g + ' ' + n);
// ro'yxat (cfg.rosterList/roster): jurnal tartibida; ilovada bo'lsa — ilovadagi ism (jamoa avtomatik topilsin), jamoa: a'zolik → eski ro'yxat
for (const [g, L] of Object.entries(J)) {
  const c = C.get(g) || { teams: [] },
    old = c.rosterList || [],
    list = [];
  for (const n of L) {
    const e = [...plan].find(([, b]) => b.g === g && b.n === n),
      m = e && M.find(x => x.pk === e[0]),
      name = m ? m.name : n;
    const team = (m && m.gr === g && m.team) || old.find(r => score(n, r.name) > 0)?.team || '';
    list.push({ name, team });
  }
  const roster = Object.fromEntries(list.filter(x => x.team).map(x => [simKey(x.name), x.team]));
  out.push(
    `UPDATE kv SET v = json_set(v, '$.rosterList', json(${q(JSON.stringify(list))}), '$.roster', json(${q(JSON.stringify(roster))})) WHERE k = ${q('cfg_' + g)};`,
  );
  for (const [pk, b] of plan)
    if (b.g === g) {
      const tm = list.find(x => simKey(x.name) === simKey(M.find(y => y.pk === pk).name))?.team || null;
      out.push(
        `UPDATE mem SET gr = ${q(g)}, team = COALESCE(CASE WHEN gr = ${q(g)} THEN team END, ${q(tm)}) WHERE pk = ${q(pk)};`,
      );
    }
}
for (const m of M)
  if (m.gr && !plan.has(m.pk)) out.push(`UPDATE mem SET gr = NULL, team = NULL WHERE pk = ${q(m.pk)};`);
out.push(
  `UPDATE tg_user SET gr = COALESCE((SELECT m.gr FROM mem m WHERE m.pk = tg_user.pk), 'MEHMON') WHERE pk IN (SELECT pk FROM mem WHERE fan = 'jh');`,
);
process.stdout.write(out.join('\n') + '\n');
process.stderr.write(JSON.stringify(rep, null, 1) + '\n');
