// 30.10.2026 ochiq dars «Jinoiy to‘da izidan»: doyse.uz/od/ (Dars.html, proyektor) ↔ doyse.uz/od/pult.html (ustoz telefoni).
// Kanal — Dars.html yasagan tasodifiy kalit (pult QR ichida); faqat navigatsiya buyruqlari, hech qanday shaxsiy ma'lumot yo'q.
// Dars.html har ~0,7 s od.get so'raydi; pult — od.cmd yuboradi va od.get dagi st (joriy ekran) ni ko'rsatadi.
// 28.11: od_/odv_/ods_ qatorlari 30 kundan keyin kunlik cron'da o'chadi; yozuv amallari IP bo'yicha D1 limitida (index.mjs RL_IP).
// shortcut: boshqaruv kaliti QR dagi tasodifiy kalitning o'zi (ustoz login'i yo'q) — pult QR'ini ko'rgan kishi boshqara oladi; ustoz tokeni pult UX'i bilan birga.
import { now } from './util.mjs';

const key = k => (/^[a-z0-9]{16,40}$/.test(String(k || '')) ? 'od_' + k : null);
const CMD = new Set(['next', 'prev', 'go', 'tmr', 'rst', 'sx', 'add', 'sub', 'mute', 'kz', 'ball']); // go v — bosqich, tmr — taymer, rst — qayta, sx — sxema, add/sub — ±1 daq, kz/ball — ball (p bilan)
const int = (x, a, b) => Math.max(a, Math.min(b, Math.floor(+x || 0)));
// kz: {g, r, k: rol|har|asos, v: 0/1}; ball: {k: jig|sor|him|sav|blits, g, i, v}
const pay = p =>
  p && typeof p === 'object'
    ? {
        k: String(p.k || '')
          .replace(/[^a-z]/g, '')
          .slice(0, 6),
        g: int(p.g, 1, 4),
        r: int(p.r, 0, 3),
        i: int(p.i, 0, 3),
        v: Math.max(0, Math.min(100, Math.round((+p.v || 0) * 10) / 10)),
      }
    : null;

export const PUBLIC_OD = {
  async 'od.cmd'(S, b) {
    const k = key(b.k),
      c = String(b.c || '');
    if (!k || !CMD.has(c)) return { err: 'c' };
    const o = (await S.get(k)) || { s: 0 },
      t = now();
    if (t - (o.t || 0) < 120 && !['kz', 'ball'].includes(c)) return { err: 'slow' }; // ikki marta bosish (ball emas)
    const s = (o.s || 0) + 1;
    const q = [...(o.q || []), { s, c, v: int(b.v, 0, 99), p: pay(b.p) }].slice(-12); // navbat: ekran 0,7 s da bir so'raydi, oradagi buyruqlar yo'qolmasin
    await S.set(k, { s, q, t });
    return { ok: 1, s };
  },
  async 'od.get'(S, b) {
    const k = key(b.k);
    if (!k) return { err: 'k' };
    await S.load([k, 'ods_' + k.slice(3)]); // bitta D1 so'rovi
    const o = (await S.get(k)) || { s: 0 };
    return { ok: 1, s: o.s || 0, q: o.q || [], st: await S.get('ods_' + k.slice(3)) };
  },
  // Blits natijasi (Doyse seminari bilan bog'langan dars): har jamoa (akademik guruh) — a'zolar soni va 1-o'rindagi bosqichda to'g'ri javoblar
  async 'od.bl'(S, b) {
    const k = key(b.k);
    if (!k) return { err: 'k' };
    const room = await S.get('odr_' + k.slice(3)),
      r = room && (await S.get('rm_' + room));
    if (!r) return { err: 'room' };
    const ids = (r.stages?.a || []).slice(0, 60);
    if (!ids.length) return { ok: 1, n: 0, t: [] };
    const { results } = await S.db
      .prepare(`SELECT j.team t, COUNT(DISTINCT j.sid) m,
        (SELECT COUNT(*) FROM log a WHERE a.room = ?1 AND a.kind = 'ans' AND a.ok >= 0.5 AND a.q IN (${ids.map(() => '?').join(',')})
           AND a.sid IN (SELECT x.sid FROM log x WHERE x.room = ?1 AND x.kind = 'join' AND x.team = j.team)) ok
      FROM log j WHERE j.room = ?1 AND j.kind = 'join' GROUP BY j.team`)
      .bind(room, ...ids)
      .all();
    return { ok: 1, n: ids.length, t: results.map(x => ({ t: String(x.t || ''), m: x.m, ok: x.ok })) };
  },
  // Dars holati (ballar, ochilgan javoblar, joriy ekran) — serverda; noutbuk/brauzer almashsa ham yo'qolmaydi
  async 'od.sv'(S, b) {
    const k = key(b.k);
    if (!k || !b.v || typeof b.v !== 'object') return { err: 'v' };
    const v = JSON.stringify(b.v);
    if (v.length > 12000) return { err: 'big' };
    await S.set('odv_' + k.slice(3), { v: b.v, t: now() });
    return { ok: 1 };
  },
  async 'od.lv'(S, b) {
    const k = key(b.k);
    if (!k) return { err: 'k' };
    const x = await S.get('odv_' + k.slice(3));
    return { ok: 1, v: x?.v || null, t: x?.t || 0 };
  },
  // Dars.html: joriy ekran (pultda ko'rinadi) — faqat qisqa matn
  async 'od.st'(S, b) {
    const k = key(b.k);
    if (!k) return { err: 'k' };
    const x = b.st || {},
      st = {
        b: int(x.b, 0, 9),
        i: int(x.i, 0, 99),
        n: int(x.n, 0, 99),
        t: String(x.t || '').slice(0, 80),
        tm: String(x.tm || '').slice(0, 8),
        x: String(x.x || '').slice(0, 400),
        mu: x.mu ? 1 : 0,
        gm: x.gm ? 1 : 0,
        j: x.j ?? null,
        sc: x.sc ?? null,
        at: now(), // 28.11: kunlik cron 30 kundan eski kanallarni tozalaydi (ops.mjs kvTtl)
      }; // gm — ekran o'yin boshlanadigan joyda (pult «Keyingi» o'yinni boshlaydi)
    if (JSON.stringify(st).length > 3000) return { err: 'big' }; // javob kaliti (j) va ballar (sc) — kichik obyektlar
    await S.set('ods_' + k.slice(3), st); // alohida kalit — od.cmd bilan poyga yo'q
    return { ok: 1 };
  },
};
