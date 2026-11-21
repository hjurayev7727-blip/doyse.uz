// DHN Arena (09.10, 16-poll, docs/QARORLAR-DHN.md): DOYSE ichidagi 2-fan — «Davlat va huquq nazariyasi».
// Rejimlar: Blits (10 savol · 60 s, boshlanishda), Mavzu mashqi (15 mavzu × 10 savol), Diagnostika (har mavzudan 2), Xatolar, Kartochkalar.
// Premium — DOYSE umumiy obunasi; bepul: har rejim kuniga 1 marta (birinchi diagnostika va kartochkalar — bepul).
// Blits: 10 savol, har savolga 20 s (09.10 poll). Natija serverda baholanadi (savollar tartibi sessiyada saqlanadi) → haftalik TOP-10, mavzu statistikasi, xatolar.
// Sinf Blitsi (QR, Kahoot uslubi): ustoz doyse.uz/blits — savol proyektorda, hamma telefonda bir vaqtda; bitta QR — ko'p o'yin. dhc_<KOD>, dhcr_<KOD>_<pk>.
// kv kalitlari: dhs_<pk> joriy sessiya · dhp_<pk> mavzu statistikasi {dNN:[n,ok]} · dhx_<pk> xato savollar · dhd_<pk> diagnostika · dhw_<hafta> Blits reytingi
import { now, rateOk, rnd } from './util.mjs';
import { rng, shuf } from './gameq.mjs';
import { whoAuth, premiumOf } from './premium.mjs';
import { freeUse, usedToday } from './modes.mjs';
import { weekStart } from './engage.mjs';
import { ARENA, arenaOfGr, arenaOfFan, arenaOfId, arenaOfW } from './arena.mjs'; // 09.10 kech: DHN dvigateli — barcha arena fanlari (XOH, KH, FH)
import { GROUPS } from './game.mjs';
import { groupCfg } from './group.mjs';
import { getUser, saveUser } from './tg.mjs';
import { stokDropFor } from './stok.mjs';
import { ev } from './ph.mjs'; // 14.10: PostHog (serverdan)
import { fanBellSend } from './fan.mjs'; // v30: fan ochilganda «xabar ber» ro'yxatiga (aylanma import — faqat ish vaqtida chaqiriladi)

export const DHN = {
  BLITZ_N: 10,
  Q_SEC: 20,
  BLITZ_SEC: 200,
  TOPIC_N: 10,
  DIAG_PER: 2,
  MIST_N: 10,
  MIST_MAX: 200,
  TOP: 10,
  VAR_N: 10,
  VAR_PER: 2,
  VAR_MIN: 40,
  SMART_N: 10,
  SMART_WEAK: 6,
};
// Fan bankiga qarab nechta imtihon varianti bor: variant — har mavzudan VAR_PER ta, jami ≥ 5 mavzu × VAR_PER bo'lsa mavjud (kichik fanlarda V6–V10 bo'sh bo'lmasin)
const varsOf = A => {
  let n = 0;
  for (let v = 0; v < DHN.VAR_N; v++) {
    const c = A.TOPICS.reduce(
      (a, t) => a + Math.max(0, Math.min(DHN.VAR_PER, A.Q.filter(q => q.t === t).length - v * DHN.VAR_PER)),
      0,
    );
    if (c >= DHN.VAR_PER * 5) n++;
    else break;
  }
  return n || 1;
};
const FREE_KEY = { b: 'hb', t: 'ht', d: 'hd', x: 'hx', v: 'hv', s: 'hs' }; // 13.10: v — imtihon variantlari (V1–V10), s — aqlli mashq; har rejim kuniga 1 marta bepul (JH qoidasi)
const D = ARENA.dhn,
  BY = D.BY; // Sinf Blitsi (Kahoot) — faqat DHN
const AW = w => arenaOfW(w) || D; // talaba fani (11.10: stok dagi fan, PIN kirishda — guruhidan)
// O'tilgan mavzular (09.10: ustoz belgilaydi, standart — 1–3): Blits, Sinf Blitsi va Diagnostika shu mavzulardan. Har fanda alohida (A.openKey)
const cleanTs = (v, A = D) => [...new Set((Array.isArray(v) ? v : []).map(String).filter(t => A.T[t]))].sort();
export async function openTopics(S, A = D) {
  const v = cleanTs(await S.get(A.openKey), A);
  return v.length ? v : A.DEF_OPEN.slice();
}

// Variantlar aralashtiriladi (To'g'ri/Noto'g'ri tartibi doim bir xil); to'g'ri javob — o[0] (tn da c)
function pub(q, r) {
  if (q.k === 'tn') return { id: q.id, t: q.t, k: 'tn', q: q.q, o: q.o, c: q.c, e: q.e, s: q.s };
  const p = shuf(
    q.o.map((_, i) => i),
    r,
  );
  return { id: q.id, t: q.t, k: q.k, q: q.q, o: p.map(i => q.o[i]), c: p.indexOf(q.c || 0), e: q.e, s: q.s };
}
const level = pct => (pct >= 85 ? 'A+' : pct >= 70 ? 'A' : pct >= 55 ? 'B' : pct >= 40 ? 'C' : 'D');
const shortName = s => {
  const w = String(s || '')
    .trim()
    .split(/\s+/);
  return w.length > 1 ? w[1] + ' ' + w[0][0] + '.' : w[0] || '—';
};

// v30 (audit poll «takrorlanish»): avval ko'rilmagan savollar — kv dhsn_<pk> (oxirgi ko'rilganlar, ≤ 70% bank); hammasi ko'rilsa eng eskilari qaytadi
const fresh = (arr, r, seen) => {
  const s = shuf(arr, r);
  if (!seen || !seen.size) return s;
  return s.filter(q => !seen.has(q.id)).concat(s.filter(q => seen.has(q.id)));
};
function pick(A, m, w, b, r, mist, ts = A.TOPICS, seen) {
  const DQ = A.Q,
    BY = A.BY;
  if (m === 'b') {
    // Blits: 4 ta To'g'ri/Noto'g'ri + 6 ta 4 variantli, o'tilgan mavzulardan
    const pool = DQ.filter(q => ts.includes(q.t));
    const tn = fresh(
        pool.filter(q => q.k === 'tn'),
        r,
        seen,
      ).slice(0, 4),
      mc = fresh(
        pool.filter(q => q.k !== 'tn'),
        r,
        seen,
      ).slice(0, DHN.BLITZ_N - tn.length);
    return shuf(tn.concat(mc), r);
  }
  if (m === 't')
    return fresh(
      DQ.filter(q => q.t === b.t),
      r,
      seen,
    ).slice(0, DHN.TOPIC_N);
  if (m === 'd')
    return ts.flatMap(t =>
      shuf(
        DQ.filter(q => q.t === t && q.k !== 'tn'),
        r,
      ).slice(0, DHN.DIAG_PER),
    );
  if (m === 'x') return shuf(mist.map(id => BY.get(id)).filter(Boolean), r).slice(0, DHN.MIST_N);
  if (m === 'v') {
    // Imtihon varianti Vn: har mavzudan 2 ta, barcha foydalanuvchilarga bir xil (mavzu bo'yicha qat'iy aralashtirish, n-variant — o'z kesimi)
    const v = Math.min(DHN.VAR_N, Math.max(1, Number(b.v) || 1)) - 1;
    return shuf(
      A.TOPICS.flatMap(t =>
        shuf(
          DQ.filter(q => q.t === t).sort((x, y) => (x.id < y.id ? -1 : 1)),
          rng('dhv' + t),
        ).slice(v * DHN.VAR_PER, v * DHN.VAR_PER + DHN.VAR_PER),
      ),
      rng('dhvo' + v),
    );
  }
  if (m === 's') {
    // Aqlli mashq: zaif mavzular (aniqlik past) + xatolar jildi; ma'lumot yo'q bo'lsa — o'tilgan mavzulardan aralash
    const P = b._prog || {},
      acc = t => {
        const p = P[t];
        return p && p[0] ? p[1] / p[0] : 0.5;
      };
    const weak = [...ts].sort((x, y) => acc(x) - acc(y)).slice(0, 2),
      used = new Set();
    const take = arr => arr.filter(q => !used.has(q.id)).map(q => (used.add(q.id), q));
    const w = take(
      shuf(
        DQ.filter(q => weak.includes(q.t)),
        r,
      ),
    ).slice(0, DHN.SMART_WEAK);
    const m2 = take(shuf(mist.map(id => BY.get(id)).filter(Boolean), r)).slice(0, DHN.SMART_N - w.length);
    const rest = take(
      shuf(
        DQ.filter(q => ts.includes(q.t)),
        r,
      ),
    ).slice(0, DHN.SMART_N - w.length - m2.length);
    return shuf(w.concat(m2, rest), r);
  }
  return [];
}

async function weekTop(S, A = D) {
  const ws = weekStart(),
    all = (await S.get(A.wk + ws)) || {};
  const rows = Object.entries(all)
    .map(([pk, x]) => ({ pk, ...x }))
    .sort((a, c) => c.s - a.s || a.ms - c.ms);
  return { ws, all, rows };
}

const CLS_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  CLS_TTL = 4 * 3600e3;
export const DHN_GR = 'DHN'; // 09.10 poll: DHN talabalari uchun alohida bitta guruh (JH guruhlaridan ajratilgan, 1 jamoa)
const clsCode = v =>
  String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
// Sessiya: { ts, exp, open, by, t, round, rounds:[{ids, ts}] } (eski: ids — 1-raund). Natija: dhcr_<KOD>_<pk> { nm (to'liq ism), gr, ts, r:{ "1":{st:'p'|'f', s, ms} } }
// ===== Sinf Blitsi v3 — KAHOOT uslubi (09.10 poll): savol proyektorda, hamma bir vaqtda; holat server vaqtidan hisoblanadi (qayta ulanishga chidamli) =====
// dhc_<KOD> = { ts, exp, open, by, t, g: o'yin raqami, games: [{ ids, tp, ts, qi (-1 = kutish zali), qts (savol boshlanishi), rts (natija boshlanishi), pz (pauza), end, rk }] }
// dhcr_<KOD>_<pk> = { nm (to'liq ism), gr, ts, g: { "<o'yin>": { a: [javoblar], t: [ms], done } } }
const Q_MS = DHN.Q_SEC * 1000,
  REV_MS = 8000,
  PRE_MS = 4000;
const clsGame = c => (c && c.games ? c.games[c.g - 1] : null);
const phase = (g, t) =>
  !g ? 'none' : g.end ? 'end' : g.qi < 0 ? 'lobby' : g.pz ? 'pause' : t < g.qts ? 'pre' : !g.rts ? 'q' : 'r';
// Vaqt bo'yicha holatni oldinga surish: 20 s yoki hamma javob bergan → natija (8 s) → keyingi savol; o'zgarsa — true
// allInQi — hamma javob bergan savol raqami: erta natija FAQAT shu savolga (09.10 xato: keyingi savolga o'tib, savol ochilmasdan natija chiqardi)
function adv(g, t, allInQi = -1) {
  if (!g || g.end || g.qi < 0 || g.pz) return false;
  let ch = false;
  for (let k = 0; k < 40; k++) {
    if (!g.rts) {
      const due = g.qts + Q_MS;
      if (t >= due || (g.qi === allInQi && t >= g.qts + 1500)) {
        g.rts = Math.min(t, due);
        ch = true;
      } else break;
    } else if (t >= g.rts + REV_MS) {
      if (g.qi + 1 >= g.ids.length) {
        g.end = g.rts + REV_MS;
        ch = true;
        break;
      }
      g.qi++;
      g.qts = g.rts + REV_MS;
      g.rts = 0;
      ch = true;
    } else break;
  }
  return ch;
}
// Hamma telefonda va proyektorda variantlar tartibi BIR XIL (rang/diagramma mos bo'lishi uchun) — o'yin+savol bo'yicha aralashtiriladi
function kq(code, gn, qi, id) {
  const q = BY.get(id);
  if (!q) return null;
  if (q.k === 'tn') return { id, t: q.t, k: 'tn', q: q.q, o: q.o, c: q.c, e: q.e, s: q.s };
  const r = rng('kq' + code + gn + qi),
    p = shuf(
      q.o.map((_, i) => i),
      r,
    );
  return { id, t: q.t, k: q.k, q: q.q, o: p.map(i => q.o[i]), c: p.indexOf(q.c || 0), e: q.e, s: q.s };
}
async function clsRows(S, code) {
  const p = 'dhcr_' + code + '_',
    { results } = await S.db
      .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
      .bind(p, p + '￿')
      .all();
  return results
    .map(r => {
      try {
        return { pk: r.k.slice(p.length), ...JSON.parse(r.v) };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}
// O'yin natijasi: to'g'ri javoblar soni, teng bo'lsa — javob vaqtlari yig'indisi (09.10 poll: faqat to'g'ri soni)
function standings(code, c, gn, rows) {
  const g = c.games[gn - 1],
    key = c.games.map((x, i) => i + 1),
    L = [];
  for (const x of rows) {
    const my = x.g && x.g[gn];
    if (!my) continue;
    let s = 0,
      ms = 0;
    g.ids.forEach((id, qi) => {
      const a = my.a[qi];
      if (a == null || g.qi < qi || (g.qi === qi && !g.rts && !g.end)) return;
      const q = kq(code, gn, qi, id);
      ms += my.t[qi] || 0;
      if (a === q.c) s++;
    });
    L.push({ pk: x.pk, nm: x.nm, gr: x.gr, s, ms });
  }
  return L.sort((a, b) => b.s - a.s || a.ms - b.ms);
}
async function clsLoad(S, code) {
  const c = await S.get('dhc_' + code);
  return c && c.games ? c : null;
}
// 16.11: Sinf Blitsini faqat uni ochgan ustoz (yoki admin) boshqaradi va ko'radi
const notMine = (b, c) => !!(b._au && !b._au.admin && c.t !== (b._au.t || ''));

function clsIds(code, used, ts) {
  // yangi raund: tanlangan mavzulardan; oldingi raund savollari iloji boricha takrorlanmaydi
  const r = rng('dc' + code + now() + used.size),
    all = D.Q.filter(q => ts.includes(q.t)),
    fresh = all.filter(q => !used.has(q.id));
  const take = (k, n) => {
    const f = shuf(fresh.filter(k), r).slice(0, n);
    return f.length >= n
      ? f
      : f.concat(
          shuf(
            all.filter(q => k(q) && !f.includes(q)),
            r,
          ).slice(0, n - f.length),
        );
  };
  const tn = take(q => q.k === 'tn', 4),
    mc = take(q => q.k !== 'tn', DHN.BLITZ_N - tn.length);
  return shuf(tn.concat(mc), r).map(q => q.id);
}

// JH guruhiga adashib yozilgan DHN talabasini «DHN» guruhiga ko'chirish: yangi profil kaliti, obuna/faollik (moveProfile), DHN natijalari
export async function toDhn(S, tg) {
  // v31: profil ko'chirilmaydi — DHN fani profili ochiladi (JH natijalari JH da qoladi) va DHN joriy fan bo'ladi
  const u = await getUser(S, tg);
  if (!u || u.r !== 's' || u.st !== 'ok' || u.gr === DHN_GR || !u.name) return null;
  const { fanEnsure, useEnroll, enrollments } = await import('./fan.mjs');
  const m = await fanEnsure(S, u, 'dhn'),
    e = (await enrollments(S, tg)).find(x => x.pk === m.pk);
  if (!e) return { err: 'mem', name: u.name };
  const from = u.pk,
    to = m.pk;
  if (from && from !== to) {
    // JH profilida ishlangan DHN natijalari — DHN profiliga (faqat DHN kalitlari)
    for (const k of ['dhp_', 'dhx_', 'dhd_']) {
      const v = await S.get(k + from);
      if (v != null && (await S.get(k + to)) == null) {
        await S.set(k + to, v);
        await S.del(k + from);
      }
    }
    const ws = weekStart(),
      w = await S.get('dhw_' + ws);
    if (w && w[from]) {
      w[to] = { ...w[from], gr: DHN_GR };
      delete w[from];
      await S.set('dhw_' + ws, w);
    }
    for (const x of (await S.get('dhcl')) || []) {
      const k = 'dhcr_' + x.code + '_' + from,
        v = await S.get(k);
      if (v) {
        await S.set('dhcr_' + x.code + '_' + to, { ...v, gr: DHN_GR });
        await S.del(k);
      }
    }
  }
  await stokDropFor(S, tg).catch(() => {});
  await useEnroll(S, u, e);
  return { ok: 1, name: u.name, from: from || '', to };
}

// Bir martalik avtomatik sozlash (09.10 poll «avtomatik ko'chir»): soatlik cron yoki ustozning birinchi Sinf Blitsi/shtab so'rovida
export async function dhnAutoSetup(S) {
  if (await S.get('dhn_setup_v1')) return;
  await S.set('dhn_setup_v1', now());
  try {
    const r = await ADMIN_DHN['dhn.setup'](S, {});
    await S.set('dhn_setup_v1', { ts: now(), moved: r.moved, skip: r.skip });
  } catch (e) {
    console.error('dhnAutoSetup', e?.stack || e);
  }
}

// Yangi arena fanlari (XOH, KH, FH): admin ochgan (kv fanlar) va banki bor fan uchun cfg_<GR> (1 jamoa, cfg.fan) — 15.11: guruhlar ro'yxatiga QO'SHILMAYDI (tizim kodi, SYS_GRS). Har isolate da bir marta tekshiriladi.
export async function arenaAutoSetup(S) {
  const on = (await S.get('fanlar')) || {};
  for (const A of Object.values(ARENA)) {
    if (A.id === 'dhn' || !A.Q.length || !['open', 'test'].includes(on[A.id]?.st || A.st) || globalThis['__ar_' + A.id])
      continue; // A.st — kodda ochiq fan (14.11)
    const cfg = await groupCfg(S, A.gr);
    if (JSON.stringify(cfg.teams) !== JSON.stringify([A.gr]) || cfg.fan !== A.id) {
      cfg.teams = [A.gr];
      cfg.fan = A.id;
      await S.set('cfg_' + A.gr, cfg);
    }
    globalThis['__ar_' + A.id] = 1;
  }
}

// DHN jonli seminari yakuni (room.mjs ses.end): har talabaning javoblari DHN mavzu statistikasi va xatolar jildiga (bir marta)
export async function dhnSeminarEnd(S, rec) {
  const A = arenaOfFan(rec && rec.fan);
  if (!A || !Array.isArray(rec.ids) || !(await markDone(S, 'dhse_' + rec.id))) return;
  const { results } = await S.db
    .prepare("SELECT pk, name FROM tgu WHERE r = 's' AND gr = ? AND pk IS NOT NULL")
    .bind(rec.gr)
    .all();
  const by = new Map(results.map(u => [normN(u.name), u.pk]));
  for (const st of rec.studs) {
    const pk = by.get(normN(st.n));
    if (!pk) continue;
    const prog = (await S.get('dhp_' + pk)) || {},
      mist = new Set((await S.get('dhx_' + pk)) || []);
    rec.ids.forEach((id, i) => {
      const ch = st.ok[i],
        q = A.BY.get(String(id).slice(A.idp.length));
      if (!q || (ch !== '0' && ch !== '1')) return;
      const p = prog[q.t] || (prog[q.t] = [0, 0]);
      p[0]++;
      if (ch === '1') {
        p[1]++;
        mist.delete(q.id);
      } else mist.add(q.id);
    });
    await S.set('dhp_' + pk, prog);
    await S.set('dhx_' + pk, [...mist].slice(-DHN.MIST_MAX));
  }
}
const normN = s =>
  String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
async function markDone(S, k) {
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, String(now())).run();
  return r.meta.changes > 0;
}

export const ADMIN_DHN = {
  // Fanni ochish/yopish (faqat admin): { fan: 'xoh', on: 1 } → kv fanlar; guruh avtomatik yaratiladi
  async 'fan.open'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const A = arenaOfFan(b.fan);
    if (!A || A.id === 'dhn') return { err: 'fan' };
    if ((b.on || b.test) && !A.Q.length) return { err: 'empty' };
    const st = b.test ? 'test' : b.on ? 'open' : 'soon'; // test — «faqat menga» (guruh bor, talabaga ko'rinmaydi)
    const o = (await S.get('fanlar')) || {};
    o[A.id] = { ...(o[A.id] || {}), st };
    await S.set('fanlar', o);
    await S.set('fanv', now()); // stats keshi versiyasi (index.mjs)
    globalThis['__ar_' + A.id] = 0;
    await arenaAutoSetup(S);
    const bell = st === 'open' ? await fanBellSend(S, A.id) : 0; // v30: «🔔 Xabar ber» bosganlarga
    return { ok: 1, fan: A.id, st: o[A.id].st, groups: GROUPS.slice(), bell };
  },
  async 'dhn.cls.new'(S, b) {
    await dhnAutoSetup(S);
    const tp = cleanTs(b.ts).length ? cleanTs(b.ts) : await openTopics(S),
      code = rnd(5, CLS_ABC),
      ids = clsIds(code, new Set(), tp);
    await S.set('dhc_' + code, {
      ts: now(),
      exp: now() + CLS_TTL,
      open: 1,
      by: b._au?.name || 'Admin',
      t: b._au?.t || '',
      g: 1,
      games: [{ ids, tp, ts: now(), qi: -1, qts: 0, rts: 0, pz: 0, end: 0 }],
    });
    const L = (await S.get('dhcl')) || [];
    L.unshift({ code, ts: now(), by: b._au?.name || 'Admin', t: b._au?.t || '' });
    await S.set('dhcl', L.slice(0, 60));
    return { ok: 1, code, n: ids.length, qsec: DHN.Q_SEC, exp: now() + CLS_TTL, tp };
  },
  // Ustoz boshqaruvi: start (kutish zalidan) · pause · resume · skip (keyingi bosqich) · newgame (shu QR bilan yangi 10 savol) · end
  async 'dhn.cls.go'(S, b) {
    const code = clsCode(b.code),
      c = await clsLoad(S, code);
    if (!c) return { err: 'cls' };
    if (notMine(b, c)) return { err: 'role' };
    const t = now(),
      act = String(b.act || '');
    let g = clsGame(c);
    if (act === 'start' && g.qi < 0) {
      g.qi = 0;
      g.qts = t + PRE_MS;
      g.rts = 0;
    } else if (act === 'pause' && !g.pz && g.qi >= 0 && !g.end) g.pz = t;
    else if (act === 'resume' && g.pz) {
      const d = t - g.pz;
      g.qts += d;
      if (g.rts) g.rts += d;
      g.pz = 0;
    } else if (act === 'skip' && g.qi >= 0 && !g.end && !g.pz) {
      adv(g, t);
      if (!g.rts) g.rts = Math.max(t, g.qts);
      else g.rts = t - REV_MS;
      adv(g, t);
    } else if (act === 'newgame') {
      const tp = cleanTs(b.ts).length ? cleanTs(b.ts) : g.tp || (await openTopics(S)),
        used = new Set(c.games.flatMap(x => x.ids));
      c.games.push({ ids: clsIds(code, used, tp), tp, ts: t, qi: -1, qts: 0, rts: 0, pz: 0, end: 0 });
      c.g = c.games.length;
      c.open = 1;
      c.exp = Math.max(c.exp, t + 2 * 3600e3);
      g = clsGame(c);
    } else if (act === 'end') c.open = 0;
    else return { err: 'act' };
    await S.set('dhc_' + code, c);
    return { ok: 1, g: c.g, ph: phase(g, t) };
  },
  // Proyektor (har 1 s): holat, savol, javoblar soni/diagramma, TOP-5, javob bermaganlar, podium. Hamma javob bersa — natija darhol.
  async 'dhn.cls.res'(S, b) {
    await dhnAutoSetup(S);
    const code = clsCode(b.code),
      c = await clsLoad(S, code);
    if (!c) return { err: 'cls' };
    if (notMine(b, c)) return { err: 'role' };
    const t = now(),
      gn = c.g,
      g = clsGame(c),
      rows = await clsRows(S, code),
      act = rows.filter(x => x.g && x.g[gn]);
    const allIn = act.length > 0 && g.qi >= 0 && act.every(x => x.g[gn].a[g.qi] != null);
    let ch = adv(g, t, allIn ? g.qi : -1),
      ph = phase(g, t);
    if ((ph === 'r' || ph === 'end') && g.rkq !== (ph === 'end' ? 'end' : g.qi)) {
      // har natija bosqichida bir marta: o'rinlar (telefonlar shu yerdan o'qiydi)
      const st = standings(code, c, gn, rows);
      g.prev = g.rk || {};
      g.rk = Object.fromEntries(st.map((x, i) => [x.pk, [i + 1, x.s]]));
      g.rkq = ph === 'end' ? 'end' : g.qi;
      ch = true;
    }
    if (ch) await S.set('dhc_' + code, c);
    const out = {
      ok: 1,
      code,
      now: t,
      open: c.open && t < c.exp ? 1 : 0,
      g: gn,
      games: c.games.length,
      ph,
      qi: g.qi,
      n: g.ids.length,
      qts: g.qts,
      rts: g.rts,
      pz: g.pz,
      qsec: DHN.Q_SEC,
      rev: REV_MS,
      tp: g.tp,
      joined: rows.length,
      active: act.length,
      lobby: rows.map(x => x.nm),
    };
    if (g.qi >= 0 && !g.end && ph !== 'lobby') {
      const q = kq(code, gn, g.qi, g.ids[g.qi]),
        showC = ph === 'r';
      out.q = { k: q.k, q: q.q, o: q.o, t: q.t, ...(showC ? { c: q.c, e: q.e, s: q.s } : {}) };
      out.answered = act.filter(x => x.g[gn].a[g.qi] != null).length;
      if (showC) {
        out.dist = q.o.map((_, j) => act.filter(x => x.g[gn].a[g.qi] === j).length);
        out.miss = act.filter(x => x.g[gn].a[g.qi] == null).map(x => x.nm);
      }
    }
    if (ph === 'r' || ph === 'end') {
      const st = standings(code, c, gn, rows),
        prev = g.prev || {};
      out.top = st
        .slice(0, ph === 'end' ? 200 : 5)
        .map((x, i) => ({ nm: x.nm, gr: x.gr, s: x.s, ms: x.ms, pl: i + 1, was: prev[x.pk]?.[0] || 0 }));
    }
    if (b.all)
      out.all = c.games.map((x, i) => ({
        g: i + 1,
        n: x.ids.length,
        st: standings(code, c, i + 1, rows).map(y => ({ nm: y.nm, gr: y.gr, s: y.s, ms: y.ms })),
      }));
    return out;
  },

  async 'dhn.cls.list'(S, b) {
    await dhnAutoSetup(S);
    let L = (await S.get('dhcl')) || [];
    if (b._au && !b._au.admin) L = L.filter(x => x.t === b._au.t);
    L = L.slice(0, 20);
    for (const x of L) {
      const c = await clsLoad(S, x.code),
        rows = await clsRows(S, x.code);
      x.j = rows.length;
      x.rounds = c ? c.games.length : 1;
      const st = c ? standings(x.code, c, c.g, rows) : [];
      x.avg = st.length ? Math.round((st.reduce((a, r) => a + r.s, 0) * 10) / st.length) / 10 : null;
      delete x.t;
    }
    return { ok: 1, list: L };
  },
  // shtab «🏛 DHN»: guruh talabalarining DHN natijalari (mavzular, diagnostika, xatolar, haftalik Blits) + guruhning mavzular kesimi
  async 'dhn.report'(S, b) {
    await dhnAutoSetup(S);
    const g = String(b.gr || '');
    if (!g) return { err: 'gr' };
    const { results: us } = await S.db
      .prepare("SELECT pk, name FROM tgu WHERE gr = ? AND pk IS NOT NULL AND pk != '' AND r = 's'")
      .bind(g)
      .all();
    const pks = [...new Set(us.map(u => u.pk))],
      keys = pks.flatMap(pk => ['dhp_' + pk, 'dhx_' + pk, 'dhd_' + pk]);
    for (let i = 0; i < keys.length; i += 90) await S.load(keys.slice(i, i + 90));
    const A = arenaOfGr(g) || D,
      { all } = await weekTop(S, A),
      byT = {};
    const rows = [];
    for (const u of us) {
      const prog = (await S.get('dhp_' + u.pk)) || {},
        mist = (await S.get('dhx_' + u.pk)) || [],
        d = await S.get('dhd_' + u.pk),
        w = all[u.pk];
      let n = 0,
        ok = 0,
        done = 0;
      for (const [t, [tn, tok]] of Object.entries(prog)) {
        n += tn;
        ok += tok;
        if (tn >= 5 && tok / tn >= 0.8) done++;
        const a = byT[t] || (byT[t] = [0, 0]);
        a[0] += tn;
        a[1] += tok;
      }
      rows.push({
        name: u.name,
        n,
        acc: n ? Math.round((ok * 100) / n) : null,
        done,
        level: d?.level || null,
        dpct: d?.pct ?? null,
        mist: mist.length,
        bs: w ? w.s : null,
        bms: w ? w.ms : null,
        tp: Object.fromEntries(Object.entries(prog).map(([t, [tn, tok]]) => [t, Math.round((tok * 100) / tn)])),
      });
    }
    const topics = A.TOPICS.map(t => ({
      t,
      n: A.T[t],
      q: byT[t]?.[0] || 0,
      acc: byT[t] ? Math.round((byT[t][1] * 100) / byT[t][0]) : null,
    }));
    return { ok: 1, gr: g, rows, topics, active: rows.filter(r => r.n).length };
  },
  // b.fan (yoki b.gr) — qaysi fan (standart DHN)
  async 'dhn.topics.get'(S, b = {}) {
    const A = arenaOfFan(b.fan) || arenaOfGr(b.gr) || D;
    return { ok: 1, fan: A.id, open: await openTopics(S, A), all: A.TOPICS.map(t => ({ t, n: A.T[t] })) };
  },
  async 'dhn.topics.set'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' }; // 16.11: fanning umumiy kaliti — hamma guruhga ta'sir qiladi, faqat admin
    const A = arenaOfFan(b.fan) || arenaOfGr(b.gr) || D,
      v = cleanTs(b.ts, A);
    if (!v.length) return { err: 'ts' };
    await S.set(A.openKey, v);
    return { ok: 1, fan: A.id, open: v };
  },
  async 'dhn.cls.end'(S, b) {
    const code = clsCode(b.code),
      c = await clsLoad(S, code);
    if (!c) return { err: 'cls' };
    if (notMine(b, c)) return { err: 'role' };
    c.open = 0;
    await S.set('dhc_' + code, c);
    return { ok: 1 };
  },
  // Bir martalik sozlash (faqat admin): «DHN» guruhi (1 jamoa) + bugun Sinf Blitsi orqali JH guruhlariga yozilganlarni DHN ga ko'chirish
  async 'dhn.setup'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const cfg = await groupCfg(S, DHN_GR);
    if (JSON.stringify(cfg.teams) !== JSON.stringify([DHN_GR])) {
      cfg.teams = [DHN_GR];
      await S.set('cfg_' + DHN_GR, cfg);
    }
    const since = Number(b.since) || now() - 24 * 3600e3,
      L = ((await S.get('dhcl')) || []).filter(x => x.ts >= since),
      moved = [],
      skip = [];
    for (const x of L) {
      for (const r of await clsRows(S, x.code)) {
        const u = await S.db.prepare("SELECT tg, gr, ts FROM tgu WHERE pk = ? AND r = 's'").bind(r.pk).first();
        if (!u || u.gr === DHN_GR || u.ts < x.ts) continue; // faqat QR ochilgandan keyin ro'yxatdan o'tganlar (QR tufayli kelgan)
        if (b.dry) {
          moved.push({ name: r.nm, gr: u.gr });
          continue;
        }
        const m = await toDhn(S, u.tg);
        if (m?.ok) moved.push({ name: m.name, gr: u.gr });
        else if (m) skip.push(m);
      }
    }
    return { ok: 1, groups: GROUPS.slice(), moved, skip };
  },
};

export const PUBLIC_DHN = {
  // Talaba telefoni (har ~1.5 s): qo'shilish + o'yin holati. Javob to'g'riligi faqat natija bosqichida ochiladi.
  async 'dhn.cls.st'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const code = clsCode(b.code),
      c = await clsLoad(S, code);
    if (!c) return { err: 'cls' };
    const t = now(),
      gn = c.g,
      g = clsGame(c),
      key = 'dhcr_' + code + '_' + w.pk;
    let me = await S.get(key);
    if (!me || !me.g || !me.g[gn]) {
      if (!c.open || t > c.exp) return { err: 'cls' };
      me = me && me.g ? me : { nm: w.name, gr: w.gr || '', ts: t, g: {} };
      me.nm = w.name;
      me.gr = w.gr || '';
      me.g[gn] = { a: [], t: [] };
      await S.set(key, me);
    }
    adv(g, t); // faqat hisoblanadi — talaba so'rovlari sessiyani yozmaydi (yuk va to'qnashuv kamayadi)
    const ph = !c.open && phase(g, t) !== 'end' ? 'closed' : phase(g, t),
      my = me.g[gn];
    const out = {
      ok: 1,
      now: t,
      g: gn,
      ph,
      qi: g.qi,
      n: g.ids.length,
      qts: g.qts,
      rts: g.rts,
      qsec: DHN.Q_SEC,
      rev: REV_MS,
      by: c.by,
      nm: w.name,
    };
    if (g.qi >= 0 && (ph === 'q' || ph === 'r' || ph === 'pause')) {
      const q = kq(code, gn, g.qi, g.ids[g.qi]);
      out.q = { k: q.k, q: q.q, o: q.o, t: q.t };
      out.a = my.a[g.qi] ?? null;
      if (ph === 'r') Object.assign(out.q, { c: q.c, e: q.e, s: q.s });
    }
    if (ph === 'r' || ph === 'end') {
      const rk = g.rk && g.rk[w.pk];
      out.pl = rk ? rk[0] : 0;
      out.of = g.rk ? Object.keys(g.rk).length : 0;
    }
    if (ph === 'end') {
      let s = 0;
      out.rev = g.ids.map((id, qi) => {
        const q = kq(code, gn, qi, id),
          a = my.a[qi] ?? null;
        if (a === q.c) s++;
        return { q: q.q, k: q.k, o: q.o, c: q.c, a, e: q.e, s: q.s };
      });
      out.s = s;
      if (!my.done) {
        // bir marta: mavzu statistikasi va xatolar jildi
        my.done = 1;
        await S.set(key, me);
        const prog = (await S.get('dhp_' + w.pk)) || {},
          mist = new Set((await S.get('dhx_' + w.pk)) || []);
        out.rev.forEach((x, qi) => {
          const id = g.ids[qi],
            q = BY.get(id);
          if (!q) return;
          const p = prog[q.t] || (prog[q.t] = [0, 0]);
          p[0]++;
          if (x.a === x.c) {
            p[1]++;
            mist.delete(id);
          } else if (x.a != null) mist.add(id);
        });
        await S.set('dhp_' + w.pk, prog);
        await S.set('dhx_' + w.pk, [...mist].slice(-DHN.MIST_MAX));
      }
    }
    return out;
  },
  async 'dhn.cls.ans'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const code = clsCode(b.code),
      c = await clsLoad(S, code);
    if (!c) return { err: 'cls' };
    const t = now(),
      gn = c.g,
      g = clsGame(c),
      qi = Number(b.qi),
      j = Number(b.j);
    adv(g, t);
    if (phase(g, t) !== 'q' || g.qi !== qi || !Number.isInteger(j) || j < 0 || j > 3)
      return { err: 'late', ph: phase(g, t), qi: g.qi };
    const key = 'dhcr_' + code + '_' + w.pk,
      me = await S.get(key);
    if (!me || !me.g || !me.g[gn]) return { err: 'join' };
    const my = me.g[gn];
    if (my.a[qi] != null) return { ok: 1, dup: 1 };
    my.a[qi] = j;
    my.t[qi] = Math.max(0, t - g.qts);
    await S.set(key, me);
    return { ok: 1 };
  },

  async 'dhn.home'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const A = AW(w),
      p = await premiumOf(S, w.gr, w.pk),
      u = await usedToday(S, w.pk, w.tg);
    const prog = (await S.get('dhp_' + w.pk)) || {},
      mist = (await S.get('dhx_' + w.pk)) || [],
      diag = await S.get('dhd_' + w.pk);
    const { rows } = await weekTop(S, A),
      mine = rows.findIndex(x => x.pk === w.pk);
    const open = await openTopics(S, A);
    return {
      ok: 1,
      fan: A.id,
      fn: A.n,
      short: A.short,
      open,
      prem: p.on ? 1 : 0,
      used: { b: u.hb ? 1 : 0, t: u.ht ? 1 : 0, d: u.hd ? 1 : 0, x: u.hx ? 1 : 0, v: u.hv ? 1 : 0, s: u.hs ? 1 : 0 },
      vars: varsOf(A),
      prog,
      mist: mist.length,
      diag: diag || null,
      topics: A.TOPICS.map(t => ({
        t,
        n: A.T[t],
        q: A.Q.filter(q => q.t === t).length,
        k: A.K.filter(k => k.t === t).length,
      })),
      top: rows.slice(0, DHN.TOP).map(x => ({ nm: x.nm, gr: x.gr, s: x.s, ms: x.ms, me: x.pk === w.pk ? 1 : 0 })),
      me: mine >= 0 ? { place: mine + 1, s: rows[mine].s, ms: rows[mine].ms } : null,
    };
  },
  async 'dhn.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const A = AW(w),
      m = String(b.m || '');
    if (!FREE_KEY[m]) return { err: 'mode' };
    if (m === 't' && !A.T[b.t]) return { err: 'topic' };
    if (m === 'v' && Math.max(1, Number(b.v) || 1) > varsOf(A)) return { err: 'empty' }; // yo'q variant — bepul limit sarflanmasin
    if (!rateOk('dh:' + w.pk, 8)) return { err: 'slow' };
    const mist = m === 'x' || m === 's' ? (await S.get('dhx_' + w.pk)) || [] : [];
    if (m === 's') b._prog = (await S.get('dhp_' + w.pk)) || {};
    if (m === 'x' && !mist.length) return { err: 'empty' };
    if (!(m === 'd' && !(await S.get('dhd_' + w.pk)))) {
      const f = await freeUse(S, w, FREE_KEY[m]);
      if (f.err) return f;
    } // birinchi diagnostika — bepul
    const seen = new Set((await S.get('dhsn_' + w.pk)) || []),
      r = rng('dh' + m + w.pk + now()),
      qs = pick(A, m, w, b, r, mist, await openTopics(S, A), seen).map(q => pub(q, r));
    if (m === 'b' || m === 't') {
      const L = [...seen].filter(id => !qs.some(q => q.id === id)).concat(qs.map(q => q.id));
      await S.set('dhsn_' + w.pk, L.slice(-Math.floor(A.Q.length * 0.7)));
    }
    ev(S, w, 'practice.started', { mode: 'dhn_' + m, subject: A.id });
    await S.set('dhs_' + w.pk, {
      m,
      t: m === 'v' ? 'V' + Math.min(DHN.VAR_N, Math.max(1, Number(b.v) || 1)) : b.t || '',
      ts: now(),
      qs: qs.map(q => [q.id, q.c]),
    });
    return { ok: 1, m, qsec: m === 'b' ? DHN.Q_SEC : 0, ...(m === 'v' ? { tmin: DHN.VAR_MIN } : {}), qs };
  },
  // ans — har savolga tanlangan variant indeksi (-1 / null — javobsiz). Baholash faqat sessiya bo'yicha.
  async 'dhn.finish'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const A = AW(w),
      BY = A.BY,
      ss = await S.get('dhs_' + w.pk);
    if (!ss || !Array.isArray(ss.qs)) return { err: 'nosess' };
    await S.del('dhs_' + w.pk);
    const a = Array.isArray(b.ans) ? b.ans : [],
      ms = Math.max(1000, Math.min(now() - ss.ts, ss.m === 'b' ? DHN.BLITZ_SEC * 1000 + 5000 : 3600e3));
    const prog = (await S.get('dhp_' + w.pk)) || {},
      mist = new Set((await S.get('dhx_' + w.pk)) || []),
      per = {};
    let ok = 0;
    ss.qs.forEach(([id, c], i) => {
      const q = BY.get(id);
      if (!q) return;
      const good = Number.isInteger(a[i]) && a[i] === c;
      if (good) ok++;
      const p = prog[q.t] || (prog[q.t] = [0, 0]);
      p[0]++;
      if (good) p[1]++;
      const d = per[q.t] || (per[q.t] = [0, 0]);
      d[0]++;
      if (good) d[1]++;
      if (good) mist.delete(id);
      else if (a[i] != null || ss.m !== 'b') mist.add(id); // blitsda ulgurmagan savol xato hisoblanmaydi
    });
    await S.set('dhp_' + w.pk, prog);
    await S.set('dhx_' + w.pk, [...mist].slice(-DHN.MIST_MAX));
    const n = ss.qs.length,
      pct = n ? Math.round((ok * 100) / n) : 0,
      res = { ok: 1, m: ss.m, n, right: ok, pct, ms, mist: mist.size };
    ev(S, w, 'practice.completed', { mode: 'dhn_' + ss.m, subject: A.id, total: n, correct_count: ok, score_pct: pct });
    if (ss.m === 'b' && !String(w.pk).startsWith('ko_')) {
      const { ws, all } = await weekTop(S, A),
        cur = all[w.pk];
      res.best = !cur || ok > cur.s || (ok === cur.s && ms < cur.ms);
      if (res.best) {
        all[w.pk] = { nm: shortName(w.name), gr: w.gr || '', s: ok, ms, ts: now() };
        await S.set(A.wk + ws, all);
      }
      const rows = Object.entries(all)
        .map(([pk, x]) => ({ pk, ...x }))
        .sort((x, y) => y.s - x.s || x.ms - y.ms);
      res.place = rows.findIndex(x => x.pk === w.pk) + 1;
      res.week = rows.length;
    }
    if (ss.m === 'd') {
      const weak = Object.entries(per)
        .filter(([, x]) => x[1] < x[0])
        .sort((x, y) => x[1][1] / x[1][0] - y[1][1] / y[1][0])
        .slice(0, 3)
        .map(([t]) => ({ t, n: A.T[t] }));
      const d = { ts: now(), n, ok, pct, level: level(pct), weak, per };
      await S.set('dhd_' + w.pk, d);
      Object.assign(res, { level: d.level, weak, per });
    }
    return res;
  },
  async 'dhn.cards'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const A = AW(w),
      t = String(b.t || '');
    if (!A.T[t]) return { err: 'topic' };
    return { ok: 1, t, n: A.T[t], cards: A.K.filter(k => k.t === t).map(k => ({ f: k.f, b: k.b, s: k.s })) };
  },
};
