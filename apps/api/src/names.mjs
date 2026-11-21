// v10: talaba ismlari — kirill -> lotin, yagona ko'rinish, o'xshash ismlar, shtabda birlashtirish/qayta nomlash.
import { str, rateOk } from './util.mjs';
import { isGroup } from './game.mjs';
import { grSql, grMems, pkByName, memPatch } from './mem.mjs';

const CYR = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  ғ: 'gʻ',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  қ: 'q',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ў: 'oʻ',
  ф: 'f',
  х: 'x',
  ҳ: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: 'ʼ',
  ь: '',
  ы: 'i',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};
const VOW = 'аеёиоуўэюяaeiou';
export const hasCyr = s => /[Ѐ-ӿ]/.test(String(s));

// Kirill -> o'zbek lotin. «е» so'z boshida va unlidan keyin — «ye»
export function translit(s) {
  const t = String(s ?? '');
  let out = '';
  for (let i = 0; i < t.length; i++) {
    const ch = t[i],
      lo = ch.toLowerCase(),
      up = ch !== lo;
    let m = CYR[lo];
    if (m === undefined) {
      out += ch;
      continue;
    }
    if (lo === 'е' && (i === 0 || /[\s-]/.test(t[i - 1]) || VOW.includes(t[i - 1].toLowerCase()))) m = 'ye';
    out += up && m ? m[0].toUpperCase() + m.slice(1) : m;
  }
  return out;
}

// Yagona ko'rinish: lotin, tutuq belgilari (o‘ g‘ o' o` -> oʻ gʻ), har so'z bosh harf bilan
export function canonName(s) {
  const n = translit(s)
    .replace(/([oOgG])[‘’'`ʼ]/g, '$1ʻ')
    .replace(/[‘’`]/g, 'ʼ')
    .replace(/\s+/g, ' ')
    .trim();
  return n
    .split(' ')
    .map(w =>
      w
        .split('-')
        .map(p => (p ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p))
        .join('-'),
    )
    .join(' ');
}

// Solishtirish kaliti: kichik harf, tutuqlarsiz, so'zlar alifbo tartibida
export const simKey = s =>
  canonName(s)
    .toLowerCase()
    .replace(/[ʻʼ'‘’`]/g, '')
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ');
function lev(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++)
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[b.length];
}
export function similar(a, b) {
  const x = simKey(a),
    y = simKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return lev(x, y) <= Math.max(1, Math.floor(Math.min(x.length, y.length) / 8));
}

// Guruhdagi barcha ismlar: yakka mashq profillari + arxivdagi seminar qatnashchilari
async function groupNames(S, g) {
  const [gs, ...gb] = grSql('k', g),
    nm = new Map((await grMems(S, g)).map(m => [m.pk, m.name])); // v31: a'zolik + eski profillar
  const { results: pr } = await S.db
    .prepare(`SELECT k, ts, json, ph FROM prog WHERE ${gs}`)
    .bind(...gb)
    .all();
  const { results: ar } = await S.db.prepare('SELECT id, json FROM arch WHERE gr = ?').bind(g).all();
  const M = new Map();
  const add = (name, f) => {
    const k = String(name || '')
      .trim()
      .toLowerCase();
    if (!k) return;
    const x = M.get(k) || { name, prog: null, sem: 0, pts: 0 };
    f(x);
    M.set(k, x);
  };
  for (const r of pr) {
    let xp = 0;
    try {
      xp = JSON.parse(r.json).xp || 0;
    } catch {}
    add(nm.get(r.k) ?? r.k.slice(3 + g.length), x => {
      x.prog = { ts: r.ts, xp, pin: r.ph ? 1 : 0 };
    });
  }
  for (const r of ar) {
    let rec;
    try {
      rec = JSON.parse(r.json);
    } catch {
      continue;
    }
    for (const s of rec.studs || [])
      add(s.n, x => {
        x.name = s.n;
        x.sem++;
        x.pts = Math.round((x.pts + (Number(s.p) || 0)) * 10) / 10;
      });
  }
  return [...M.values()];
}

export async function similarInGroup(S, g, name) {
  const me = name.toLowerCase();
  const list = (await groupNames(S, g))
    .filter(x => x.name.toLowerCase() !== me && similar(x.name, name))
    .map(x => canonName(x.name));
  return [...new Set(list)].filter(x => x.toLowerCase() !== me).slice(0, 3);
}

export const PUBLIC_NAMES = {
  // Talaba ismini yozganda: shu guruhda o'xshash ism bormi? (faqat 3 ta, aniq mos kelganlar chiqmaydi)
  async 'names.similar'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    if (!rateOk('ns:' + (b._ip || ''), 20)) return { err: 'slow' };
    const name = canonName(str(b.name, 40));
    if (name.split(' ').length < 2) return { ok: 1, name, list: [] };
    const me = name.toLowerCase();
    const list = (await groupNames(S, g))
      .filter(x => x.name.toLowerCase() !== me && similar(x.name, name))
      .slice(0, 3)
      .map(x => canonName(x.name));
    return { ok: 1, name, list: [...new Set(list)].filter(x => x.toLowerCase() !== me) };
  },
};

function mergeBlob(a, b) {
  // b -> a (yakka mashq progressi)
  if (!a) return b;
  if (!b) return a;
  const prog6 = { ...a.prog6 };
  for (const [k, p] of Object.entries(b.prog6 || {})) {
    const q = prog6[k];
    prog6[k] = q ? { done: q.done || p.done, stars: Math.max(q.stars, p.stars), xp: Math.max(q.xp, p.xp) } : p;
  }
  const mist6 = { ...a.mist6 };
  for (const [k, m] of Object.entries(b.mist6 || {})) {
    const q = mist6[k];
    mist6[k] = !q || m.wrong > q.wrong ? m : q;
  }
  const out = { ...a, xp: (a.xp || 0) + (b.xp || 0), ts: Math.max(a.ts || 0, b.ts || 0), prog6, mist6 };
  if (a.wx && b.wx && a.wx.w === b.wx.w) out.wx = { w: a.wx.w, xp: a.wx.xp + b.wx.xp };
  else out.wx = a.wx || b.wx;
  if (!out.wx) delete out.wx;
  return out;
}
const orOk = (x, y) => {
  let s = '';
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const a = x[i] || '-',
      b = y[i] || '-';
    s += a === '1' || b === '1' ? '1' : a === '0' || b === '0' ? '0' : '-';
  }
  return s;
};

// stud.merge: tg_user.pk yagona — ikkala profilda ham Telegram akkaunt bo'lsa, ko'proq javob bergani qoladi, ikkinchisi ajratiladi (qayta ro'yxatdan o'tadi)
async function tgKeep(S, kf, kt, to) {
  const a = await S.db
    .prepare('SELECT tg, (SELECT COUNT(*) FROM qans q WHERE q.tg = u.tg) n FROM tg_user u WHERE pk = ?')
    .bind(kf)
    .first();
  const b = await S.db
    .prepare('SELECT tg, (SELECT COUNT(*) FROM qans q WHERE q.tg = u.tg) n FROM tg_user u WHERE pk = ?')
    .bind(kt)
    .first();
  if (!a) return [];
  if (!b) return [S.db.prepare('UPDATE tg_user SET pk = ?, name = ? WHERE tg = ?').bind(kt, to, a.tg)];
  const [keep, drop] = a.n >= b.n ? [a, b] : [b, a];
  return [
    S.db.prepare("UPDATE tg_user SET pk = NULL, st = 'group', gr = NULL WHERE tg = ?").bind(drop.tg),
    S.db.prepare('DELETE FROM mem WHERE tg = ? AND pk IN (?, ?)').bind(drop.tg, kf, kt),
    S.db.prepare('UPDATE tg_user SET pk = ?, name = ? WHERE tg = ?').bind(kt, to, keep.tg),
  ];
}
export const ADMIN_NAMES = {
  // Guruh talabalari ro'yxati + tekshirish belgilari
  async 'stud.list'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const L = await groupNames(S, g);
    for (const x of L) {
      const f = [];
      if (hasCyr(x.name)) f.push('cyr');
      if (x.name.trim().split(/\s+/).length < 2) f.push('one');
      if (x.sem && canonName(x.name) !== x.name) f.push('fmt');
      const sim = L.filter(y => y !== x && similar(x.name, y.name)).map(y => (y.sem ? y.name : canonName(y.name)));
      if (sim.length) {
        f.push('sim');
        x.sim = sim;
      }
      x.flags = f;
      x.canon = canonName(x.name);
    }
    L.sort((a, b) => a.canon.localeCompare(b.canon, 'uz'));
    return { ok: 1, list: L };
  },

  // Birlashtirish yoki qayta nomlash: from -> to (to mavjud bo'lsa ma'lumotlar qo'shiladi)
  async 'stud.merge'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const from = str(b.from, 40).trim(),
      to = canonName(str(b.to, 40));
    if (!from || to.split(' ').length < 2 || to.length < 5) return { err: 'name' };
    if (from === to) return { ok: 1, same: 1 };
    // v31: a'zolikdagi talaba — faqat ism o'zgaradi (pk abadiy); arxiv va jurnal quyida yangilanadi
    const mf = await pkByName(S, g, from),
      mt = await pkByName(S, g, to);
    if (mf && mt && mf !== mt) return { err: 'twotg' }; // ikki Telegram akkaunt — admin «akkaunt ko'chirish» bilan
    const kf = mf || 'a:' + g + ':' + from.toLowerCase().replace(/\s+/g, ' '),
      kt = mf || mt || 'a:' + g + ':' + to.toLowerCase();
    const st = [];
    if (mf) {
      await memPatch(S, mf, { name: to });
      st.push(
        S.db.prepare('UPDATE tg_user SET name = ? WHERE pk = ?').bind(to, mf),
        S.db.prepare('UPDATE pay SET name = ? WHERE pk = ?').bind(to, mf),
      );
    }
    // 1) yakka mashq progressi
    const rf = await S.db.prepare('SELECT ts, json, ph FROM prog WHERE k = ?').bind(kf).first();
    if (rf && kf !== kt) {
      const rt = await S.db.prepare('SELECT ts, json, ph FROM prog WHERE k = ?').bind(kt).first();
      const blob = mergeBlob(rt ? JSON.parse(rt.json) : null, JSON.parse(rf.json));
      st.push(
        S.db
          .prepare(
            'INSERT INTO prog (k, ts, json, ph) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET ts = excluded.ts, json = excluded.json, ph = excluded.ph',
          )
          .bind(
            kt,
            Math.max(rt?.ts || 0, rf.ts || 0),
            JSON.stringify(blob),
            rt?.ph || (rf.ph ? (rf.ph.includes('@') ? rf.ph : rf.ph + '@' + kf) : null),
          ),
      );
      st.push(S.db.prepare('DELETE FROM prog WHERE k = ?').bind(kf));
    }
    // 1b) Premium, to'lovlar, faollik, nishonlar, referal va Telegram bog'lanishi ham yangi nomga (aks holda to'lagan talaba Premiumdan ajraladi)
    if (kf !== kt) {
      const sa = await S.db.prepare('SELECT until, trial, src, ts FROM sub WHERE pk = ?').bind(kf).first(),
        sb = await S.db.prepare('SELECT until FROM sub WHERE pk = ?').bind(kt).first();
      if (sa && (!sb || sa.until > sb.until))
        st.push(
          S.db
            .prepare(
              'INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, ?, ?, ?) ON CONFLICT(pk) DO UPDATE SET until = excluded.until, trial = excluded.trial, src = excluded.src, ts = excluded.ts',
            )
            .bind(kt, sa.until, sa.trial, sa.src, sa.ts),
        );
      if (sa) st.push(S.db.prepare('DELETE FROM sub WHERE pk = ?').bind(kf));
      st.push(
        S.db.prepare('UPDATE pay SET pk = ?, name = ? WHERE pk = ?').bind(kt, to, kf),
        S.db.prepare('UPDATE OR IGNORE act SET pk = ? WHERE pk = ?').bind(kt, kf),
        S.db.prepare('DELETE FROM act WHERE pk = ?').bind(kf),
        S.db.prepare('UPDATE OR IGNORE badge SET pk = ? WHERE pk = ?').bind(kt, kf),
        S.db.prepare('DELETE FROM badge WHERE pk = ?').bind(kf),
        S.db.prepare('UPDATE OR IGNORE ref SET pk = ? WHERE pk = ?').bind(kt, kf),
        ...(await tgKeep(S, kf, kt, to)),
      );
    }
    // 2) arxivdagi seminarlar
    const { results } = await S.db.prepare('SELECT id, json FROM arch WHERE gr = ?').bind(g).all();
    const rooms = [];
    let nArch = 0;
    for (const r of results) {
      let rec;
      try {
        rec = JSON.parse(r.json);
      } catch {
        continue;
      }
      const fl = from.toLowerCase(),
        i = (rec.studs || []).findIndex(s => String(s.n).toLowerCase() === fl);
      if (i < 0) continue; // kalitdagi (kichik harfli) ism ham mos keladi
      rooms.push(rec.room);
      const fromN = rec.studs[i].n,
        j = rec.studs.findIndex(s => s.n === to),
        s = rec.studs[i];
      if (j >= 0) {
        const t = rec.studs[j];
        t.p = Math.max(t.p, s.p);
        t.ok = orOk(t.ok, s.ok);
        rec.studs.splice(i, 1);
      } else s.n = to;
      if (rec.votes && rec.votes[fromN] !== undefined) {
        if (rec.votes[to] === undefined) rec.votes[to] = rec.votes[fromN];
        delete rec.votes[fromN];
      }
      if (rec.att && rec.att[fromN] !== undefined) {
        rec.att[to] = rec.att[fromN];
        delete rec.att[fromN];
      }
      st.push(S.db.prepare('UPDATE arch SET json = ? WHERE id = ?').bind(JSON.stringify(rec), r.id));
      nArch++;
    }
    // 3) jonli xonalar jurnali (shu guruh xonalari)
    for (const room of rooms)
      st.push(
        S.db.prepare('UPDATE log SET name = ? WHERE room = ? AND lower(name) = ?').bind(to, room, from.toLowerCase()),
      );
    if (st.length) await S.db.batch(st);
    return { ok: 1, to, prog: rf ? 1 : 0, arch: nArch };
  },
};
