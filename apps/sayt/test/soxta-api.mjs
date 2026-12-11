// Sinov uchun soxta API (127.0.0.1:8787): server/bazasiz ko'rinish va avtotestlar (K26). Raqamlar — namunaviy.
// Yurgizish: node test/soxta-api.mjs   ·   rol: SOXTA_ROL=mehmon|talaba|ustoz
import { createServer } from 'node:http';

const ROL = process.env.SOXTA_ROL || 'talaba';
const FANLAR = [
  ['jh', 'Jinoyat huquqi', 2], ['fh', 'Fuqarolik huquqi', 2], ['kh', 'Konstitutsiyaviy huquq', 1], ['mh', "Ma'muriy huquq", 2],
  ['xoh', 'Xalqaro ommaviy huquq', 3], ['jph', 'Jinoyat-protsessual huquqi', 3], ['fph', 'Fuqarolik protsessual huquqi', 3], ['dnh', "Davlat va huquq nazariyasi", 1],
  ['mhq', 'Mehnat huquqi', 3], ['oh', 'Oila huquqi', 2], ['xh', "Xo'jalik protsessual huquqi", 4], ['th', 'Tadbirkorlik huquqi', 4],
].map(([id, n, kurs]) => ({ id, n, kurs, q: 400 + id.length * 37, m: 18 }));
const OYINLAR = FANLAR.flatMap(f => Array.from({ length: 6 }, (_, t) => ({ id: `${f.id}-${t + 1}-quiz`, fan: f.id, t: t + 1, type: 'quiz', title: `${f.n}: ${t + 1}-mavzu`, n: 20 })));
const stats = { n: { talaba: 18240, ustoz: 312, dars: 1460, javob: 2_140_000 }, p: { premium: 49000, vip: 149000 }, exam: '2027-03-15', fans: FANLAR };

const POST = {
  'web.fans': () => (ROL === 'mehmon' ? { err: 'auth' } : { ok: 1, name: 'Sardor Aliyev', prem: 1, my: [{ fan: 'jh' }, { fan: 'fh' }], last: 'jh', staff: ROL === 'ustoz' }),
  'web.use': () => ({ ok: 1, stok: 'S' }),
  'web.who': () => ({ ok: 1, name: 'Sardor Aliyev', creator: ROL === 'ustoz', staff: false, admin: false, groups: [{ id: 'g1', n: 'A+ 3-guruh' }] }),
  'v33.home': () => ({ ok: 1, xp: 4820, coins: 315, streak: { cur: 12 } }),
  'me.stats': () => ({ ok: 1, place: 87, javob: 1840, togri: 1422, aniq: 77, oyin: 96 }),
  'sert.home': () => ({ ok: 1, bestRasmiy: 128, kirgan: 1, qonunlar: [{ id: 'kons', n: 1, nom: 'Konstitutsiya', bolim: 'Asosiy', soni: { y1: 40, y2: 30, o: 70 }, best: 82 }, { id: 'jk', n: 2, nom: 'Jinoyat kodeksi', bolim: 'Asosiy', soni: { y1: 60, y2: 40, o: 100 }, best: 64 }] }),
  'dars.home': () => ({ ok: 1, tasks: [{ title: 'Jinoyat tarkibi', n: 20, deadline: Date.now() + 86400e3 }] }),
  'ses.liga': () => ({ ok: 1, list: [{ name: 'Madina', xp: 1200 }, { name: 'Sardor', xp: 980 }, { name: 'Jasur', xp: 870 }] }),
  'pay.list': () => ({ ok: 1, list: [] }),
};

createServer((q, s) => {
  const u = new URL(q.url, 'http://x');
  const yoz = o => (s.writeHead(200, { 'content-type': 'application/json' }), s.end(JSON.stringify(o)));
  if (q.method === 'GET') {
    const a = u.searchParams.get('action');
    if (a === 'stats') return yoz(stats);
    if (a === 'oyinlar') return yoz({ ok: 1, list: OYINLAR });
    return yoz({ err: 'unknown' });
  }
  let b = '';
  q.on('data', c => (b += c)).on('end', () => {
    let j = {};
    try { j = JSON.parse(b || '{}'); } catch {}
    const f = POST[j.a];
    yoz(f ? f(j) : { err: 'unknown' });
  });
}).listen(8787, '127.0.0.1', () => console.log('soxta API: http://127.0.0.1:8787  rol=' + ROL));
