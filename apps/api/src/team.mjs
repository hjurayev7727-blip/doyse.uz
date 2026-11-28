// 28.11 (egasi 18-poll, 7): do'stlar jamoasi — 5 kishigacha, haftalik umumiy ball bo'yicha reyting, jamoa chati.
// kv: tm_<id> { id, name, pks: [] } · tmof_<pk> id · tm_index [id]
// shortcut: reyting tm_index dan to'liq hisoblanadi; jamoalar 200 dan oshsa — alohida jadval.
import { whoAuth } from './premium.mjs';
import { isKo } from './panel.mjs';
import { botName, weekStart } from './engage.mjs';
import { shortName } from './mini6.mjs';
import { rl } from './sayt4.mjs';
import { chatBad } from './y9.mjs';
import { dayTK, kvUpdate, rnd, str } from './util.mjs';

export const TEAM_MAX = 5;
const me = async (S, b) => {
  const w = await whoAuth(S, b);
  return w && !isKo(w.pk) ? w : null;
};
export async function teamOf(S, pk) {
  const id = await S.get('tmof_' + pk);
  return id ? await S.get('tm_' + id) : null;
}
// haftalik ball: 2 XP har to'g'ri javobga
async function weekXp(S, pks) {
  if (!pks.length) return new Map();
  const { results } = await S.db
    .prepare(`SELECT pk, SUM(ok) ok FROM act WHERE pk IN (${pks.map(() => '?')}) AND day >= ? GROUP BY pk`)
    .bind(...pks, dayTK(weekStart()))
    .all();
  return new Map(results.map(r => [r.pk, 2 * (Number(r.ok) || 0)]));
}
async function view(S, w) {
  const ids = ((await S.get('tm_index')) || []).slice(-200),
    teams = (await Promise.all(ids.map(id => S.get('tm_' + id)))).filter(t => t?.pks?.length),
    xp = await weekXp(S, [...new Set(teams.flatMap(t => t.pks))].slice(0, 90)),
    score = t => t.pks.reduce((a, p) => a + (xp.get(p) || 0), 0),
    top = [...teams].sort((a, b) => score(b) - score(a)),
    mine = await teamOf(S, w.pk);
  let team = null;
  if (mine) {
    const { results } = await S.db
        .prepare(`SELECT pk, name FROM mem WHERE pk IN (${mine.pks.map(() => '?')})`)
        .bind(...mine.pks)
        .all(),
      nm = new Map(results.map(r => [r.pk, r.name]));
    team = {
      name: mine.name,
      place: top.findIndex(t => t.id === mine.id) + 1,
      xp: score(mine),
      link: 'https://t.me/' + botName(S.env || {}) + '?startapp=team_' + mine.id,
      members: mine.pks.map(p => ({
        name: nm.get(p) ? shortName(nm.get(p)).name : 'Talaba',
        xp: xp.get(p) || 0,
        ...(p === w.pk ? { me: 1 } : {}),
      })),
    };
  }
  return {
    ok: 1,
    max: TEAM_MAX,
    team,
    top: top.slice(0, 10).map(t => ({ name: t.name, xp: score(t), n: t.pks.length })),
  };
}
export const PUBLIC_TEAM = {
  async 'team.home'(S, b) {
    const w = await me(S, b);
    return w ? view(S, w) : { err: 'auth' };
  },
  async 'team.new'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const name = str(b.name, 24).trim();
    if (name.length < 3 || chatBad(name)) return { err: 'name' };
    if (await teamOf(S, w.pk)) return { err: 'in' };
    if (!(await rl(S, 'tmnew:' + w.pk, 3, 86400))) return { err: 'slow' };
    const id = rnd(8, 'abcdefghijkmnpqrstuvwxyz23456789');
    await S.set('tm_' + id, { id, name, pks: [w.pk] });
    await S.set('tmof_' + w.pk, id);
    await kvUpdate(S, 'tm_index', [], L => [...L, id]);
    return view(S, w);
  },
  async 'team.join'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const id = String(b.id || '').slice(0, 8);
    if (!/^[a-z0-9]{8}$/.test(id) || !(await S.get('tm_' + id))?.pks?.length) return { err: 'none' };
    const cur = await teamOf(S, w.pk);
    if (cur) return cur.id === id ? view(S, w) : { err: 'in' };
    let full = false;
    await kvUpdate(S, 'tm_' + id, null, t => {
      full = !t || t.pks.length >= TEAM_MAX;
      return full ? undefined : { ...t, pks: [...new Set([...t.pks, w.pk])] };
    });
    if (full) return { err: 'full' };
    await S.set('tmof_' + w.pk, id);
    return view(S, w);
  },
  async 'team.leave'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    const t = await teamOf(S, w.pk);
    if (t) {
      await kvUpdate(S, 'tm_' + t.id, null, x => (x ? { ...x, pks: x.pks.filter(p => p !== w.pk) } : undefined));
      await S.del('tmof_' + w.pk);
    }
    return view(S, w);
  },
};
