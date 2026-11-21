// DOYSE — Doska (09.10 kech, docs/QARORLAR-DOSKA.md): o'qituvchi noutbukida oddiy Chrome → doyse.uz/doska → HDMI → interaktiv panel.
// Telegram ham, parol ham noutbukka yozilmaydi: doska 4 raqamli kod ko'rsatadi, ustoz telefonida (Panel → Profil → «Doskani ulash») kiritadi.
// Doska kaliti (tk_, {e, t, dk:1}) — faqat seminar yurituvchi amallar (DK_A): o'z guruhlari xonalari, savollar banki, guruh sozlamasi.
// Pul, odamlar, xabar, sozlamalar, arxiv — yopiq. Muddat — semestr oxiri; «Uzish» kalitni darhol o'chiradi.
// Boshqaruv telefondan: dk.cmd → xona markazi (RoomHub /rc) → doskadagi seminar yurituvchisi tugmani bosadi; holat — dk.state (/rcst).
// v33 (docs/QARORLAR-v33.md «Doska»): doska katta QR ko'rsatadi (dk.qr) → ustoz Mini App'da skanerlaydi (dk.pair {scan}) → FAQAT KO'RISH kaliti
//   (dkl yozuvida v:1): seminar amallari yopiq, RoomHub'da 'v' roli ({t:'bd'} holat). Doska nomi bilan eslab qolinadi («2-xona doskasi»);
//   ustoz seminar ochsa — dk.live.cur o'sha xonani beradi. Eski 4 raqamli juftlash (dk.new/dk.pair {code}) ham ishlaydi.
import { now, sha, rnd } from './util.mjs';
import { GROUPS } from './game.mjs';
import { openRoomOf, pendList } from './room.mjs';
import { topWeek } from './engage.mjs';
import { boardState } from './sem33.mjs';

const CODE_TTL = 10 * 60e3;
// Semestr oxiri: kuzgi — 1-fevral, bahorgi — 1-iyul (Toshkent)
export function semEnd(t = now()) {
  const d = new Date(t + 5 * 3600e3),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  const end = m >= 7 ? Date.UTC(y + 1, 1, 1) : m === 0 ? Date.UTC(y, 1, 1) : Date.UTC(y, 6, 1);
  return end - 5 * 3600e3;
}
// Doska kaliti bilan ruxsat etilgan amallar (qolgani — «role»)
export const DK_A = new Set([
  'whoami',
  'cfg',
  'bank.all',
  'dk.live',
  'ses.data',
  'ses.push',
  'ses.end',
  'ses.plan',
  'ses.unlock',
  'ses.buy',
  'ses.liga',
  'ses.approve',
  'ses.reject',
  'arch.list',
  'arch.add',
  'open.set',
  'dhn.topics.get',
  'logout',
]);
// v33: QR (faqat ko'rish) kaliti bilan — faqat shular
export const DKV_A = new Set(['whoami', 'dk.live', 'dk.view', 'logout']);
export async function isViewKey(S, au) {
  if (!au?.dk) return false;
  return !!((await S.get('dkl')) || []).find(x => x.id === au.dkid)?.v;
}
export async function dkGate(S, a, au) {
  return ((await isViewKey(S, au)) ? DKV_A : DK_A).has(a) ? null : { err: 'role' };
}
const owner = au => (au.admin ? '*' : String(au.t || ''));
const mineOf = au => (au.admin ? GROUPS.filter(g => g !== 'MEHMON') : au.groups || []);
const code6 = v =>
  String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
const hub = (S, room, path) =>
  S.env?.HUB
    ? S.env.HUB.get(S.env.HUB.idFromName(room)).fetch(
        'https://hub' + path + (path.includes('?') ? '&' : '?') + 'room=' + room,
      )
    : null;

async function ipSlow(S, b) {
  // bitta IP dan 10 daqiqada ≤ 30 ta kod
  const ik = 'dki_' + String(b._ip || 'x').slice(0, 64),
    L = (await S.get(ik)) || { n: 0, t0: 0 },
    t = now();
  if (t - L.t0 > CODE_TTL) Object.assign(L, { n: 0, t0: t });
  if (++L.n > 30) return true;
  await S.set(ik, L);
  return false;
}
export const PUBLIC_DOSKA = {
  // v33: doska ochilganda — katta QR uchun bir martalik juftlash satri (10 daqiqa). q — QR ichidagi matn: Telegram havolasi
  // (t.me/<bot>?startapp=dk_<kod>; oddiy kamera bilan skanerlansa ham Mini App ochiladi) — ustoz ilovasi undan dk_<kod> ni topadi.
  async 'dk.qr'(S, b) {
    const dev = String(b.dev || '');
    if (!/^[a-z0-9]{24,64}$/.test(dev)) return { err: 'dev' };
    if (await ipSlow(S, b)) return { err: 'slow' };
    const d = await sha('dk|' + dev),
      dk = 'dkqd_' + d.slice(0, 24),
      old = await S.get(dk);
    if (old) await S.del('dkq_' + old); // shu doskaning eski kodi — bekor
    const code = rnd(20, 'abcdefghijklmnopqrstuvwxyz0123456789'),
      t = now(),
      bot = S.env?.BOT_USERNAME;
    await S.set('dkq_' + code, { d, exp: t + CODE_TTL });
    await S.set(dk, code);
    return {
      ok: 1,
      code,
      exp: t + CODE_TTL,
      q: bot
        ? 'https://t.me/' + bot + '?startapp=dk_' + code
        : (S.env?.APP_URL || 'https://doyse.uz') + '/panel?dk=' + code,
    };
  },
  // Doska ochilganda: qurilma id (brauzerda tasodifiy) → 4 raqamli kod (10 daqiqa)
  async 'dk.new'(S, b) {
    const dev = String(b.dev || '');
    if (!/^[a-z0-9]{24,64}$/.test(dev)) return { err: 'dev' };
    if (await ipSlow(S, b)) return { err: 'slow' };
    const t = now();
    let code;
    for (let i = 0; i < 20; i++) {
      code = String(1000 + Math.floor(Math.random() * 9000));
      const x = await S.get('dkc_' + code);
      if (!x || x.exp < t) break;
    }
    await S.set('dkc_' + code, { d: await sha('dk|' + dev), exp: t + CODE_TTL, ...(b.v ? { v: 1 } : {}) }); // 30.10: v33 doska (b.v) kod bilan ham faqat-ko'rish kalitini oladi — eski shtab yo'liga tushmaydi
    return { ok: 1, code, exp: t + CODE_TTL };
  },
  // Doska har 3 s so'raydi: ustoz kodni kiritdimi? Kalit bir marta beriladi va o'chiriladi
  async 'dk.poll'(S, b) {
    const dev = String(b.dev || '');
    if (!/^[a-z0-9]{24,64}$/.test(dev)) return { err: 'dev' };
    const k = 'dkt_' + (await sha('dk|' + dev)),
      x = await S.get(k);
    if (!x) return { ok: 1, wait: 1 };
    await S.del(k);
    return x.exp > now()
      ? { ok: 1, tok: x.tok, exp: x.exp, name: x.nm, who: x.who, ...(x.v ? { v: 1 } : {}) }
      : { ok: 1, wait: 1 };
  },
};

export const ADMIN_DOSKA = {
  // Telefon: «Doskani ulash» — doskadagi 4 raqam (code) yoki v33: QR skaner natijasi (scan) → faqat ko'rish kaliti
  async 'dk.pair'(S, b) {
    const au = b._au || {};
    if (au.dk) return { err: 'role' };
    let c,
      view = 0;
    if (b.scan != null) {
      const m = /dk[_=]([a-z0-9]{20})(?![a-z0-9])/.exec(String(b.scan).slice(0, 500)),
        k = m && 'dkq_' + m[1];
      c = k && (await S.get(k));
      if (!c || c.exp < now()) return { err: 'code' };
      await S.del(k);
      view = 1;
    } else {
      const code = String(b.code || '')
          .replace(/\D/g, '')
          .slice(0, 4),
        k = 'dkc_' + code;
      c = code.length === 4 && (await S.get(k));
      if (!c || c.exp < now()) return { err: 'code' };
      await S.del(k);
      view = c.v ? 1 : 0;
    }
    const own = owner(au),
      L = (await S.get('dkl')) || [],
      n = L.filter(x => x.own === own).length + 1;
    const tok = rnd(48, 'abcdefghijklmnopqrstuvwxyz0123456789'),
      exp = semEnd(),
      h = await sha(tok),
      id = h.slice(0, 12);
    const nm =
      String(b.name || '')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, 30) || 'Doska ' + n;
    await S.set('tk_' + h, { e: exp, t: own, dk: 1, id, ...(view ? { v: 1 } : {}) });
    L.push({ id, own, nm, ts: now(), exp, h, ...(view ? { v: 1 } : {}) });
    await S.set('dkl', L);
    await S.set('dkt_' + c.d, {
      tok,
      exp,
      nm,
      who: au.admin ? 'Admin' : au.name || '',
      ts: now(),
      ...(view ? { v: 1 } : {}),
    });
    return { ok: 1, id, name: nm, exp, ...(view ? { v: 1 } : {}) };
  },
  // v33: doska nomini o'zgartirish («2-xona doskasi»)
  async 'dk.name'(S, b) {
    const au = b._au || {};
    if (au.dk) return { err: 'role' };
    const L = (await S.get('dkl')) || [],
      x = L.find(y => y.id === String(b.id || '') && y.own === owner(au));
    if (!x) return { err: 'none' };
    x.nm =
      String(b.name || '')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, 30) || x.nm;
    await S.set('dkl', L);
    return { ok: 1, name: x.nm };
  },
  async 'dk.list'(S, b) {
    const au = b._au || {},
      own = owner(au),
      t = now();
    const L = ((await S.get('dkl')) || []).filter(x => x.own === own && x.exp > t);
    await S.load(L.map(x => 'tk_' + x.h));
    const out = [];
    for (const x of L)
      if (await S.get('tk_' + x.h)) {
        const { h, ...y } = x;
        out.push(y);
      } // doskaning o'zida «uzish» bosilgan bo'lsa — ro'yxatda yo'q
    return { ok: 1, list: out };
  },
  async 'dk.del'(S, b) {
    const au = b._au || {};
    if (au.dk) return { err: 'role' };
    const own = owner(au),
      L = (await S.get('dkl')) || [],
      x = L.find(y => y.id === String(b.id || '') && y.own === own);
    if (!x) return { err: 'none' };
    await S.del('tk_' + x.h);
    await S.set(
      'dkl',
      L.filter(y => y !== x),
    );
    return { ok: 1 };
  },
  // Doska: hozir jonli seminar bormi (egasi guruhlarida) + ekran saqlovchi uchun haftalik TOP-10
  // v33: cur — doska egasi (ustoz) o'zi ochgan eng so'nggi xona (bo'lmasa — birinchisi): doska unga o'zi ulanadi; nm — doska nomi, v — faqat ko'rish
  async 'dk.live'(S, b) {
    const au = b._au || {},
      G = mineOf(au),
      rooms = [],
      own = owner(au);
    for (const g of G) {
      const room = (await openRoomOf(S, g)) || (await openRoomOf(S, g, 'orl_'));
      if (room && !rooms.some(x => x.room === room)) {
        const r = await S.get('rm_' + room);
        rooms.push({
          gr: r?.gr || g,
          room,
          ...(r?.by && r.by === own ? { mine: 1 } : {}),
          ...(r?.fan ? { fan: r.fan } : {}),
          c: r?.c || 0,
        });
      }
    } // 22.10: ma'ruza xonasi ham (guruhlari bitta xonada)
    const cur = (rooms.filter(x => x.mine).sort((x, y) => y.c - x.c)[0] || rooms[0] || {}).room || '';
    const me = au.dk ? ((await S.get('dkl')) || []).find(x => x.id === au.dkid) : null;
    let top = [];
    if (b.top) {
      try {
        const all = [];
        for (const g of G.slice(0, 6)) all.push(...(await topWeek(S, g, 10)));
        top = all
          .sort((x, y) => (y.p || y.s || 0) - (x.p || x.s || 0))
          .slice(0, 10)
          .map(({ pk, ...x }) => x);
      } catch {
        top = [];
      }
    }
    const hm = await S.get('dkhm_' + owner(au));
    return {
      ok: 1,
      rooms,
      cur,
      top,
      name: au.admin ? 'Admin' : au.name || '',
      home: hm && now() - hm.ts < 30 * 60e3 ? hm.room : '',
      ...(me ? { nm: me.nm, v: me.v ? 1 : 0 } : {}),
    };
  },
  // v33: doska holati HTTP orqali (WebSocket uzilganda zaxira; {t:'bd'} bilan bir xil shakl)
  async 'dk.view'(S, b) {
    return boardState(S, code6(b.room));
  },
  // Telefon pulti: buyruq doskaga (go — asosiy tugma, pz — pauza, t15 — +15 s, qr — katta QR, end — yakunlash, home — ekran saqlovchi)
  async 'dk.cmd'(S, b) {
    const room = code6(b.room),
      c = String(b.c || '');
    if (!['go', 'pz', 't15', 'qr', 'end', 'home', 'lock'].includes(c)) return { err: 'c' };
    if (c === 'home') await S.set('dkhm_' + owner(b._au || {}), { room, ts: now() }); // seminar tugagach doska WebSocket'i yopiq — doska buni dk.live orqali oladi
    const x = String(b.x || '').slice(0, 120); // telefonda ko'ringan holat: doska boshqa holatda bo'lsa «go» bajarilmaydi (kechikkan bosish)
    const r = await hub(S, room, '/rc?c=' + c + (x ? '&x=' + encodeURIComponent(x) : ''));
    if (!r) return { err: 'hub' };
    const j = await r.json().catch(() => ({}));
    return { ok: 1, n: j.n || 0 };
  },
  async 'dk.state'(S, b) {
    const room = code6(b.room),
      rm = await S.get('rm_' + room);
    if (!rm) return { err: 'room' };
    const r = await hub(S, room, '/rcst');
    const j = r ? await r.json().catch(() => ({})) : {};
    return {
      ok: 1,
      ended: rm.ended ? 1 : 0,
      ph: rm.ph,
      gr: rm.gr,
      mid: rm.mid,
      fan: rm.fan || '',
      dk: j.dk || 0,
      s: j.s || null,
      age: j.ts ? now() - j.ts : null,
      pend: rm.ended ? [] : await pendList(S, room),
    };
  },
};
