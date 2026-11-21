// v15: guruh ro'yxati (o'qituvchi tasdiqlagan jamoalar). cfg.roster = { simKey(ism): jamoa } — jonli seminarga qo'shilishda
// ro'yxatdagi talaba jamoasi qat'iy shu bo'ladi (talaba tanlay olmaydi; faqat shtabdan o'zgaradi).
// Matn formati (o'qituvchi yozgandek): «Tergovchilar: A, B, C;\nProkurorlar: D, E; ...»
import { canonName, simKey, ADMIN_NAMES } from './names.mjs';
import { groupCfg } from './group.mjs';
import { isGroup } from './game.mjs';
import { str, now } from './util.mjs';
import { moveProfile } from './tg.mjs';
import { stokDropFor } from './stok.mjs';
import { enqueue } from './outbox.mjs';
import { t } from './i18n.mjs';

const tUp = s =>
  String(s)
    .toUpperCase()
    .replace(/[^A-ZА-Я0-9ʻʼ]/g, '');
// «Tergovchilar» → «TERGOVCHILAR», «Prokurorlar» → «PROKUROR» (prefiks bo'yicha)
function teamOf(cfg, raw) {
  const r = tUp(raw);
  if (!r) return '';
  return (
    (cfg.teams || []).find(x => {
      const u = tUp(x);
      return u === r || u.startsWith(r) || r.startsWith(u);
    }) || ''
  );
}
export function parseRoster(cfg, text) {
  const out = { roster: {}, list: [], bad: [] };
  for (const part of String(text || '').split(/[;\n]+/)) {
    const m = part.match(/^\s*([^:]+):\s*(.+)$/);
    if (!m) {
      if (part.trim()) out.bad.push(part.trim().slice(0, 60));
      continue;
    }
    const team = teamOf(cfg, m[1]);
    if (!team) {
      out.bad.push(m[1].trim().slice(0, 40));
      continue;
    }
    for (const n of m[2].split(',')) {
      const name = canonName(str(n, 60));
      if (name.split(' ').length < 2) {
        if (name) out.bad.push(name);
        continue;
      }
      out.roster[simKey(name)] = team;
      out.list.push({ name, team });
    }
  }
  return out;
}
export const rosterTeam = (cfg, name) => (cfg.roster && name ? cfg.roster[simKey(name)] || '' : '');
export const hasRoster = cfg => !!((cfg.rosterList || []).length || Object.keys(cfg.roster || {}).length);

// 05.10: ro'yxatga bitta talaba qo'shish / olib tashlash (shtab va jonli seminardagi «ustoz tasdig'i»).
// cfg.roster dagi boshqa kalitlar (ism variantlari — taxalluslar) saqlanadi; rosterText parseRoster bilan mos qoladi.
const cleanRN = v => canonName(str(v, 60).replace(/[,;:\n\r<>"`\\{}]/g, ' ')).trim();
function textDel(text, k) {
  // matndan shu kalitli ismlarni olib tashlash (qolgan format o'zgarmaydi)
  return String(text || '')
    .split(/([;\n]+)/)
    .map(part => {
      if (/^[;\n]+$/.test(part)) return part;
      const m = part.match(/^(\s*[^:]+:\s*)(.+)$/);
      if (!m) return part;
      const names = m[2].split(','),
        keep = names.filter(n => simKey(cleanRN(n)) !== k);
      return keep.length === names.length ? part : keep.length ? m[1] + keep.map(x => x.trim()).join(', ') : '';
    })
    .join('')
    .replace(/^[\s;]+/, '')
    .replace(/;\s*(?=;)/g, '');
}
export async function rosterAddOne(S, g, name0, team0) {
  if (!isGroup(g)) return { err: 'gr' };
  const c = await groupCfg(S, g),
    name = cleanRN(name0);
  if (name.split(' ').length < 2) return { err: 'name' };
  const team = (c.teams || []).includes(team0) ? team0 : teamOf(c, team0);
  if (!team) return { err: 'team' };
  const k = simKey(name),
    L = c.rosterList || [],
    old = L.find(x => simKey(x.name) === k);
  const text = old ? textDel(c.rosterText, k) : String(c.rosterText || '');
  c.rosterList = L.filter(x => simKey(x.name) !== k).concat([{ name, team }]);
  c.roster = { ...(c.roster || {}), [k]: team };
  c.rosterText = (text.trim() ? text.replace(/[\s;]+$/, '') + ';\n' : '') + team + ': ' + name;
  await S.set('cfg_' + g, c);
  return { ok: 1, name, team, n: c.rosterList.length, upd: old ? 1 : 0, text: c.rosterText };
}
export async function rosterDel(S, g, name0) {
  if (!isGroup(g)) return { err: 'gr' };
  const c = await groupCfg(S, g),
    k = simKey(cleanRN(name0)),
    L = c.rosterList || [];
  if (!k || (!L.some(x => simKey(x.name) === k) && !(c.roster || {})[k])) return { err: 'nf' };
  c.rosterList = L.filter(x => simKey(x.name) !== k);
  c.roster = { ...(c.roster || {}) };
  delete c.roster[k];
  c.rosterText = textDel(c.rosterText, k);
  await S.set('cfg_' + g, c);
  return { ok: 1, n: c.rosterList.length, text: c.rosterText };
}

export const ADMIN_ROSTER = {
  async 'roster.get'(S, b) {
    const c = await groupCfg(S, String(b.gr || ''));
    return { ok: 1, text: c.rosterText || '', list: c.rosterList || [] };
  },
  async 'roster.set'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const c = await groupCfg(S, g),
      p = parseRoster(c, str(b.text, 6000));
    if (b.text && !p.list.length) return { err: 'empty', bad: p.bad };
    c.roster = p.roster;
    c.rosterList = p.list;
    c.rosterText = str(b.text, 6000);
    await S.set('cfg_' + g, c);
    return { ok: 1, n: p.list.length, bad: p.bad };
  },
  'roster.addOne': (S, b) => rosterAddOne(S, String(b.gr || ''), b.name, String(b.team || '')),
  'roster.del': (S, b) => rosterDel(S, String(b.gr || ''), b.name),
  // Bir martalik tartiblash (reja aniq: birlashtirish, boshqa guruhga ko'chirish, PIN'ni nolga tushirish + botda yangi PIN)
  async 'roster.apply'(S, b) {
    return rosterApply(S, b.plan, !!b.dry);
  },
  // 05.10: 103/104 ro'yxatlari + liga qayta hisoblash (103, 104, 105) — bir marta (kv roster_v2)
  async 'roster.runV2'(S, b) {
    return runV2(S, !!b.dry);
  },
  // 05.10: 105 rejasi — shtab tugmasi (bir marta; cron bilan takrorlanmaydi)
  async 'roster.run105'(S) {
    const { PLAN105 } = await import('./roster105.mjs');
    const r = await S.db
      .prepare(
        "INSERT INTO kv (k, v) VALUES ('roster105_v1', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v WHERE kv.v = 'hold'",
      )
      .bind(String(now()))
      .run();
    if (!r.meta.changes) return { err: 'done', rep: await S.get('roster105_rep') };
    const rep = await rosterApply(S, PLAN105, false);
    await S.set('roster105_rep', rep);
    return rep;
  },
};

export async function rosterApply(S, plan, dry) {
  // plan.pin === false — PIN'larga tegilmaydi, xabar yuborilmaydi
  const g = plan.gr,
    rep = { merged: [], moved: [], pin: 0, asked: 0 };
  // 1) takroriy profillar → ro'yxatdagi ism (stud.merge: natija, arxiv, Premium, to'lov, faollik, Telegram bog'lanishi)
  for (const [to, froms] of Object.entries(plan.merge || {}))
    for (const from of froms) {
      if (dry) {
        rep.merged.push(from + ' → ' + to);
        continue;
      }
      const r = await ADMIN_NAMES['stud.merge'](S, { gr: g, from, to });
      rep.merged.push(from + ' → ' + to + (r.err ? ' ✗' + r.err : ''));
      if (!r.err)
        await S.db
          .prepare('UPDATE log SET name = ? WHERE lower(name) = ?')
          .bind(canonName(to), from.toLowerCase())
          .run(); // arxivlanmagan xonalar jurnali ham
    }
  // 2) ro'yxatda yo'q Telegram talabalari → boshqa guruh (masalan MEHMON)
  for (const pk of plan.move || []) {
    const u = await S.db.prepare('SELECT tg, name, lang FROM tgu WHERE pk = ?').bind(pk).first();
    if (!u) {
      rep.moved.push(pk + ' ✗yo‘q');
      continue;
    }
    const to = plan.moveTo; // v31: profil ko'chirilmaydi — a'zolikda guruh o'zgaradi (MEHMON / umumiy kod — guruhsiz)
    if (dry) {
      rep.moved.push(pk + ' → ' + to);
      continue;
    }
    const { memPatch, homeFan } = await import('./mem.mjs');
    await memPatch(S, pk, { gr: homeFan(to) ? null : to, team: null });
    await S.db.prepare('UPDATE tg_user SET gr = ? WHERE tg = ? AND pk = ?').bind(to, u.tg, pk).run();
    await stokDropFor(S, u.tg).catch(() => {});
    enqueue(S, [
      { m: 'sendMessage', p: { chat_id: u.tg, text: t(u.lang, 'movedGr', { g: plan.moveTo }), parse_mode: 'HTML' } },
    ]);
    rep.moved.push(pk + ' → ' + to);
  }
  // 3) ro'yxat → cfg.roster; PIN nolga; Telegram'dagilarga «yangi PIN yozing»
  const c = await groupCfg(S, g),
    p = parseRoster(c, plan.text);
  if (!dry) {
    c.roster = p.roster;
    c.rosterList = p.list;
    c.rosterText = plan.text;
    await S.set('cfg_' + g, c);
  }
  for (const x of plan.pin === false ? [] : p.list) {
    const k = 'a:' + g + ':' + x.name.toLowerCase();
    if (!dry) rep.pin += (await S.db.prepare('UPDATE prog SET ph = NULL WHERE k = ?').bind(k).run()).meta.changes;
    const { results } = await S.db
      .prepare('SELECT tg, lang, tmp FROM tg_user WHERE pk = ? AND blocked = 0')
      .bind(k)
      .all();
    for (const u of results) {
      rep.asked++;
      if (dry) continue;
      let tm = {};
      try {
        tm = JSON.parse(u.tmp || '{}');
      } catch {}
      tm.setpin = now();
      await S.db
        .prepare('UPDATE tg_user SET tmp = ?, name = ? WHERE tg = ?')
        .bind(JSON.stringify(tm), x.name, u.tg)
        .run();
      await stokDropFor(S, u.tg).catch(() => {});
      enqueue(S, [
        {
          m: 'sendMessage',
          p: { chat_id: u.tg, text: t(u.lang, 'rosterPin', { g, team: x.team, n: x.name }), parse_mode: 'HTML' },
        },
      ]);
    }
  }
  rep.roster = p.list.length;
  rep.bad = p.bad;
  return { ok: 1, dry: dry ? 1 : 0, ...rep };
}

export async function runV2(S, dry) {
  const { PLAN103, PLAN104 } = await import('./roster105.mjs');
  const { ADMIN_ACTIVITY } = await import('./activity.mjs');
  if (
    !dry &&
    !(await S.db.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('roster_v2', ?)").bind(String(now())).run()).meta
      .changes
  )
    return { err: 'done' };
  const rep = { r103: await rosterApply(S, PLAN103, dry), r104: await rosterApply(S, PLAN104, dry), liga: {} };
  for (const gr of ['103', '104', '105']) {
    const r = await ADMIN_ACTIVITY['liga.rebuild'](S, { gr, dry });
    rep.liga[gr] = r && (r.diff || r.teams || r);
  }
  if (!dry) await S.set('roster_v2_rep', rep);
  return { ok: 1, dry: dry ? 1 : 0, ...rep };
}
