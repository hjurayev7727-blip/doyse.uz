// m6y.js tutun testi: soxta W.m6k bilan 8 ta ekran ochiladi, server javobi shakli bilan HTML yig'iladi (brauzersiz).
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const otm = { tdyu: 'TDYU' };
const R = {
  'y8.kz.get': { ok: 1, day: 'd', sec: 60, el: -1, done: false, q: { t: 'Kazus?', o: ['A', 'B'] } },
  'y8.kz.start': { ok: 1, sec: 60, el: 0, done: false, q: { t: 'Kazus?', o: ['A', 'B'] } },
  'y8.kz.ans': { ok: 1, day: 'd', done: true, pick: 1, right: 0, good: 0, s: 9, n: 10, okN: 4, q: { t: 'Kazus?', o: ['A', 'B'] } },
  'y8.prog': { ok: 1, n: 120, right: 90, best: 70, min: 50, f: { pct: 73, lv: 'A' } },
  'y8.pas': { ok: 1, id: 'a'.repeat(20), name: '<b>Ali', rank: 'Kumush', sc: { score: 2100 }, st: { streak: 4 }, badges: ['x'], best: 70, otm: 'TDYU' },
  'y8.liga': { ok: 1, my: 'tdyu', otm, rows: [{ name: 'TDYU', n: 3, xp: 240 }] },
  'y8.qonun': { ok: 1, admin: 1, list: [{ id: 'q', t: 'O‘zgarish', d: 'D', url: 'https://lex.uz/x', qs: [{ q: 'S?', o: ['a', 'b'], c: 0 }] }] },
  'y8.ai.info': { ok: 1, on: 1, left: 1, hujjat: { ariza: { t: 'Ariza', v: 'V' } }, sud: { ogirlik: { t: 'Telefon', f: 'F' } } },
};
let html = '';
const LAST = {};
const el = { set innerHTML(v) { html = v; }, textContent: '' };
const A = {};
const window = {
  m6k: {
    E: s => String(s ?? '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'),
    ic: () => '', toast: t => assert.fail('toast: ' + t), over: (_t, h) => { html = h; }, closeOver() {},
    call: async (a, o) => ((LAST[a] = o), R[a] || { err: 'x' }), busy: async (_e, f) => f(), errT: r => r.err, share() {}, botU: () => 'https://t.me/bot',
    paySheet() {},
    pro: () => false,
    openL() {},
    topics: () => [{ id: 'm01', name: 'Mavzu 1' }],
    fanId: () => 'jh',
    sheet() {},
    closeSheet() {}, qrSvg: () => '<svg></svg>', R: () => ({ querySelector: s => (s === '.y4stage' ? null : el) }), A,
  },
};
vm.runInNewContext(fs.readFileSync(new URL('./src/m6y.js', import.meta.url), 'utf8'), { window, document: { addEventListener() {} }, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {} });
assert.equal(['m6yHome', 'm6yGrid', 'm6yMashq', 'm6yProfil'].map(f => window[f]()).join('').match(/data-a="y(8|9|10)/g).length, 12);
assert.ok(window.m6yYarat().includes('y11go') && window.m6yYarat().includes('Hamma turlar'));
const want = { y8kz: 'Boshlash', y8prog: '73% · A', y8pas: '&#60;b&#62;Ali', y8liga: '240 XP', y8qonun: 'O‘zgarish', y8huj: 'Ariza', y8sud: 'Himoyachi', y8ustoz: 'Men AI ustozman' };
R['web.ai.ask'] = { ok: 1, answer: 'Sinov javobi', m: 'JK 37-modda', next: '', left: 9 };
for (const [a, w] of Object.entries(want)) {
  html = '';
  await A[a]();
  assert.ok(html.includes(w), a + ': ' + html.slice(0, 200));
}
const btn = d => ({ dataset: d, textContent: '' });
await A.y8kzgo(btn({}));
assert.ok(html.includes('data-a="y8kza"'));
await A.y8kza(btn({ i: '1' }));
assert.ok(html.includes('Natijani ulashish'));
A.y8qopen(btn({ i: '0' }));
assert.ok(html.includes('lex.uz'));
await A.y8ex(btn({ i: '0' }));
assert.ok(html.includes('Sinov javobi') && html.includes('JK 37-modda'), html.slice(0, 200));
R['y9.shop'] = { ok: 1, yb: 30, goal: 1e6, packs: [{ k: '1k', n: 1000, p: 19900 }], admin: 1, items: [{ id: 'g', n: 'iPhone 18', d: '', p: 0, q: 0, grand: 1 }, { id: 'k', n: 'Kitob', d: 'd', p: 20, q: 1 }], orders: [{ id: 'o', item: 'Kitob', st: 'new', name: 'Ali' }], season: { name: 'Bahor', until: 2e12, mine: 30, place: 1, top: [{ name: 'Ali', yb: 30, me: 1 }] } };
R['y9.chat'] = { ok: 1, admin: 0, list: [{ id: 'm', n: 'Bek', t: '<img>', me: 0 }] };
await A.y9shop();
assert.ok(html.includes('iPhone 18') && html.includes('20') && !html.includes('Topshirildi') && !html.includes('y9admin') && html.includes('y4pod') && html.includes('y9top'));
// 28.11: «+» — coin olish (paketlar + bepul topish), coin — hamyon
await A.y9top();
assert.ok(html.includes('y9pack') && /19\s900/.test(html) && html.includes('Bepul topish'));
await A.y9wal();
assert.ok(html.includes('Balans') && html.includes('data-a="y9gift"') && html.includes('data-a="y9shop"'));
assert.ok(!A.y9admin && !A.y9mod && !A.y8qform, 'admin amallari Mini App’da yo‘q (admin.doyse.uz)');
await A.y9gift();
assert.ok(html.includes('y9send'));
await A.y9chat();
await new Promise(z => setTimeout(z, 10));
assert.ok(html.includes('&#60;img&#62;') && !html.includes('Shikoyat'), html.slice(0, 200));
A.y9msg(btn({ id: 'm' }));
assert.ok(html.includes('Shikoyat') && html.includes('data-a="y9reply"') && html.includes('data-a="y9rx"'), 'xabar bosilsa — reaksiya, javob, shikoyat: ' + html.slice(0, 300));
R['y10.home'] = { ok: 1, quests: [{ id: 'ans', t: '100 savol', need: 100, have: 100, coin: 50, got: 0 }], pass: { name: 'Bahor', yb: 40, level: 1, step: 30, max: 30, free: 3, prem: 7, price: 29900, claimed: { f: 0, p: 0 }, premium: 0 }, goal: null };
await A.y10home();
assert.ok(html.includes('+50 coin') && html.includes('1-pog') && html.includes('y10buy'), html.slice(0, 300));
// 26.11: o'yin kartasi, statistika, jonli o'yin (ustoz va talaba)
A.y11card(btn({ id: 'u-ab12' }));
assert.ok(html.includes('y11stat') && html.includes('startapp=u_ab12'), html.slice(0, 200));
R['web.ug.stats'] = { ok: 1, game: { title: 'O‘yin', p: 3, k: 0 }, rows: [{ n: 'Ali', ok: 4, nn: 8, tries: 2 }] };
await A.y11stat(btn({ id: 'ab12' }));
assert.ok(html.includes('50%') && html.includes('4 / 8') && html.includes('Ali'), html.slice(0, 300));
R['web.live.new'] = { ok: 1, code: '123456' };
R['live.state'] = { ok: 1, title: 'T', ph: 'lobby', i: -1, n: 3, board: [{ n: 'Bek', s: 0 }] };
await A.y11live(btn({ id: 'ab12' }));
await new Promise(z => setTimeout(z, 10));
assert.equal(LAST['web.live.new'].gr, '');
assert.ok(html.includes('123456') && html.includes('y11lnext') && html.includes('Bek'), html.slice(0, 300));
R['live.state'] = { ok: 1, title: 'T', ph: 'rev', i: 0, n: 3, q: { q: 'S?', o: ['a', 'b'], c: 1 }, board: [] };
R['web.live.next'] = { ok: 1 };
await A.y11lnext(btn({}));
await new Promise(z => setTimeout(z, 10));
assert.ok(html.includes('To‘g‘ri javob: <b>b') && html.includes('Keyingi savol'), html.slice(0, 300));
A.y11lx();
R['live.join'] = { ok: 1, pid: 'p1' };
R['live.state'] = { ok: 1, title: 'T', ph: 'q', i: 0, n: 3, q: { q: 'S?', o: ['a', 'b'] }, me: { s: 0, a: null } };
window.m6yLive('lv_123456');
await new Promise(z => setTimeout(z, 10));
assert.ok(html.includes('data-a="y11la"'), html.slice(0, 300));
R['live.ans'] = { ok: 1 };
await A.y11la(btn({ k: '1' }));
assert.ok(html.includes('Javob qabul qilindi'), html.slice(0, 300));
A.y11lx();
console.log('✅ m6y: ekranlar ochildi, kazus oqimi va qonun yozuvi chizildi');
// 26.11: yangi imkoniyatlar A+ («Milliy sertifikat») rejimida ham — Bosh, Mashq, Doyse
{
  const m6 = fs.readFileSync(new URL('./src/m6.js', import.meta.url), 'utf8');
  assert.ok(/function ligaOpen[\s\S]{0,600}vDoyse\(\)/.test(m6), 'Liga ekranida vDoyse');   // 28.11: liga alohida ekran, ikkala rejimda bitta
  // 01.12 (egasi 20-poll): sert Bosh qisqa — reja, kun savoli, dastur xaritasi; sovrin va garderob Profil → sertifikatda
  assert.ok(/function sxBosh\(\)\{[\s\S]{0,1500}sxPlanCard\(\)\+sxKun\(\)\+sxMsCard\(\)/.test(m6), 'sxBosh qisqa emas');
  assert.ok(/PT==='sert'\)[^\n]*m6yPrize/.test(m6), 'sovrin Profil → sertifikatda yo‘q');
  // 30.11 (egasi 11-poll): sertifikat Mashq'ida faqat sert kontenti — fan o'yinlari (m6yMashq) yo'q
  assert.ok(!/function sxPlay\(\)\{[\s\S]{0,1500}m6yMashq/.test(m6), 'sert O‘yinlarda fan o‘yinlari yo‘q');
  assert.ok(m6.includes("call('m6.near',{fan:''})") && !m6.includes("apCall('rating')"), 'reyting ikkala rejimda bitta (umumiy)');
}
// 26.11: A+ rejimi Mashq'ida 4 ta sertifikat mashqi (blits, duel, aqlli, diag) — sertifikat banki bilan
{
  const m6 = fs.readFileSync(new URL('./src/m6.js', import.meta.url), 'utf8');
  for (const k of ["'diag.start',bk", "'m6.duel.rand',bk", "call('sert.xk'", "bank:'sert'"]) assert.ok(m6.includes(k), 'sert mashq: ' + k);
}

// 28.11: bosh sovrin kartasi — mavsum ochilmagan bo'lsa ham chiziladi
{ const src = (await import('node:fs')).readFileSync(new URL('./src/m6y.js', import.meta.url), 'utf8');
  assert.match(src, /Tez orada boshlanadi/);
  assert.match(window.m6yPrize(), /class="k-pzw"/); }
