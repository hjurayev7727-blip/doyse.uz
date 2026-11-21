// v31 ko'chirish (docs/REJA-v31.md): tg_user + en_<tg> → mem (har Telegram + fan uchun bitta abadiy profil). Ma'lumot KO'CHIRILMAYDI —
// mavjud pk lar o'z joyida qoladi, faqat a'zolik yoziladi. Jamoa: ustoz ro'yxati (cfg_<gr>.roster) → tm_<pk> (10.10 tuzatish).
// Ishlatish:
//   D=doyse   (yoki doyse_v31p)
//   npx wrangler d1 execute $D --remote --json --command "select tg, r, st, gr, name, pk, ts from tg_user" > tgu.json
//   npx wrangler d1 execute $D --remote --json --command "select k, v from kv where k like 'en\_%' escape '\' or k like 'cfg\_%' escape '\' or k like 'tm\_%' escape '\' or k like 'pkt\_%' escape '\'" > kv.json
//   npx wrangler d1 execute $D --remote --json --command "select l.name, l.team, l.ts, COALESCE(json_extract(k.v,'$.gr'), a.gr) gr from log l left join kv k on k.k = 'rm_'||l.room left join arch a on json_extract(a.json,'$.room') = l.room where l.kind='join' and l.team <> ''" > log.json
//   node scripts/v31_migrate.mjs tgu.json kv.json log.json > v31_mem.sql   (hisobot — stderr)
//   npx wrangler d1 execute $D --remote --file migrate_v31.sql && npx wrangler d1 execute $D --remote --file v31_mem.sql
import fs from 'node:fs';
import { randomInt } from 'node:crypto';
import { simKey, similar } from '../src/names.mjs';

const [tguF, kvF, logF] = process.argv.slice(2); // logF (ixtiyoriy): seminar jurnali — jamoasi yozilmagan a'zoning oxirgi seminardagi jamoasi
const rows = f => JSON.parse(fs.readFileSync(f, 'utf8'))[0].results;
const tgu = rows(tguF),
  K = new Map(rows(kvF).map(r => [r.k, JSON.parse(r.v)])),
  LJ = logF ? rows(logF).sort((a, b) => b.ts - a.ts) : [];
const AR = { DHN: 'dhn', XOH: 'xoh', KH: 'kh', FH: 'fh', MOL: 'mol', MUL: 'mul', MH: 'mh' }; // src/arena.mjs: arena gr → fan
export const fanOf = g => (K.get('cfg_' + g) || {}).fan || AR[g] || 'jh';
export const homeOf = f => (f === 'jh' ? 'MEHMON' : Object.keys(AR).find(g => AR[g] === f));
function teamOf(pk, gr, name) {
  const c = K.get('cfg_' + gr) || {},
    T = c.teams || [];
  let t = (c.roster && c.roster[simKey(name)]) || K.get('tm_' + pk) || '';
  if (!T.includes(t)) {
    const k = simKey(name);
    for (const r of LJ)
      if (r.gr === gr && simKey(r.name) === k) {
        let x = r.team,
          h = 0;
        while (!T.includes(x) && (c.ren || {})[x] && h++ < 10) x = c.ren[x];
        if (T.includes(x)) {
          t = x;
          break;
        }
      }
  }
  return T.includes(t) ? t : '';
}
// 11.10 (egasi tasdiqladi): ustoz ro'yxatiga kiritilmay qolgan haqiqiy a'zolar — ro'yxatga qo'shiladi (guruhsiz qilinmaydi)
const ROSTER_ADD = { 105: [{ name: 'Abdumannonov Dilshod', team: 'TERGOVCHILAR' }] };
for (const [g, L] of Object.entries(ROSTER_ADD)) {
  const c = K.get('cfg_' + g);
  if (!c) continue;
  c.rosterList = c.rosterList || [];
  c.roster = c.roster || {};
  for (const x of L)
    if (!c.rosterList.some(r => simKey(r.name) === simKey(x.name))) {
      c.rosterList.push(x);
      c.roster[simKey(x.name)] = x.team;
    }
}
const q = v => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
const out = [],
  rep = { students: 0, mem: 0, fans: {}, groups: {}, teams: 0, skip: [] },
  seen = new Set();
for (const u of tgu) {
  if (u.r !== 's' || u.st !== 'ok') continue;
  rep.students++;
  const L = (Array.isArray(K.get('en_' + u.tg)) ? K.get('en_' + u.tg) : []).slice();
  if (u.pk && !L.some(e => e.pk === u.pk)) L.unshift({ gr: u.gr, pk: u.pk, name: u.name, ts: u.ts });
  // pkt_<pk> = tg: en_ dan tushib qolgan profillar (masalan Mehmon → boshqa fan ko'chishida JH profili) — shu fanda profil bo'lmasa qo'shiladi
  for (const [k, v] of K)
    if (k.startsWith('pkt_') && Number(v) === Number(u.tg) && !L.some(e => e.pk === k.slice(4))) {
      const pk = k.slice(4),
        g = pk.split(':')[1];
      if (pk.startsWith('a:') && g) L.push({ gr: g, pk, name: u.name, ts: u.ts, late: 1 });
    }
  const byFan = new Map();
  for (const e of L) {
    if (!e.pk || !e.gr) continue;
    const fan = e.fan || fanOf(e.gr);
    if (byFan.has(fan)) {
      if (e.pk === u.pk) byFan.set(fan, e);
      else rep.skip.push(u.tg + ' ' + fan + ' ' + e.pk);
      continue;
    } // bir fanda ikki profil: joriysi ustun (10.10 da 0 ta)
    byFan.set(fan, e);
  }
  for (const [fan, e] of byFan) {
    if (seen.has(e.pk)) {
      rep.skip.push('pk takror ' + e.pk);
      continue;
    }
    seen.add(e.pk);
    let gr = e.gr === homeOf(fan) || e.gr === 'MEHMON' ? null : e.gr;
    const name = (e.pk === u.pk ? u.name : e.name) || u.name;
    // 11.10 (egasi qarori): ustoz ro'yxatida yo'q yoki ro'yxati kiritilmagan guruhdagi a'zo — guruhsiz (natija saqlanadi; haqiqiy a'zo ustoz havolasi bilan qaytadi)
    if (gr) {
      const RL = (K.get('cfg_' + gr) || {}).rosterList || [];
      if (!RL.some(r => simKey(r.name) === simKey(name) || similar(r.name, name))) {
        (rep.noRoster = rep.noRoster || []).push(gr + ': ' + name);
        gr = null;
      }
    }
    const team = gr ? teamOf(e.pk, gr, name) : '';
    out.push(
      `INSERT OR IGNORE INTO mem (pk, tg, fan, gr, name, team, nch, ts) VALUES (${q(e.pk)}, ${u.tg}, ${q(fan)}, ${q(gr)}, ${q(name)}, ${q(team || null)}, 0, ${Number(e.ts || u.ts) || 0});`,
    );
    rep.mem++;
    rep.fans[fan] = (rep.fans[fan] || 0) + 1;
    rep.groups[gr || '—'] = (rep.groups[gr || '—'] || 0) + 1;
    if (team) rep.teams++;
  }
}
for (const g of Object.keys(ROSTER_ADD)) {
  const c = K.get('cfg_' + g);
  if (c)
    out.push(
      `UPDATE kv SET v = json_set(v, '$.rosterList', json(${q(JSON.stringify(c.rosterList))}), '$.roster', json(${q(JSON.stringify(c.roster))})) WHERE k = ${q('cfg_' + g)};`,
    );
}
// har seminar guruhiga ustoz havolasi kodi (jtok) — eski g_<gr> havolalari endi guruhga qo'shmaydi (poll #7)
const rnd = n => {
  const a = 'abcdefghijkmnpqrstuvwxyz23456789';
  let x = '';
  for (let i = 0; i < n; i++) x += a[randomInt(a.length)];
  return x;
};
for (const [k, c] of K) {
  const g = k.slice(4);
  if (!k.startsWith('cfg_') || !c || c.jtok || homeOf(fanOf(g)) === g || g === 'MEHMON') continue;
  const t = rnd(10);
  out.push(
    `UPDATE kv SET v = json_set(v, '$.jtok', ${q(t)}) WHERE k = ${q(k)};`,
    `INSERT OR IGNORE INTO kv (k, v) VALUES (${q('jt_' + t)}, ${q(JSON.stringify(g))});`,
  );
  (rep.links = rep.links || []).push(g);
}
// v32 (poll #20): faqat JH va DHN ochiq — qolgan fanlar egasi ochmaguncha «Tez orada»
out.push(
  `INSERT INTO kv (k, v) VALUES ('fanlar', '{"xoh":{"st":"soon"},"kh":{"st":"soon"},"fh":{"st":"soon"},"mol":{"st":"soon"},"mul":{"st":"soon"},"mh":{"st":"soon"}}') ON CONFLICT(k) DO UPDATE SET v = excluded.v;`,
);
process.stdout.write(out.join('\n') + '\n');
process.stderr.write(JSON.stringify(rep, null, 1) + '\n');
