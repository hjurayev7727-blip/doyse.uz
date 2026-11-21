// O'yinlar v3 — Mini App adapteri + umumiy dvigatel (site/o3mini.js + site/oyin3core.js), soxta DOM bilan: node test/o3mini.unit.mjs
// Tekshiradi: katalog, «+» bilan aralashtirish, zanjir boshlanishida web.play (faqat stok), limit varag'i, natija web.result (mix-<tur>, stok),
// Jonli → web.live.new (stok, zanjir) + xost belgisi + /#/live/<kod>, PIN: 6 raqam — jonli xona, 5 belgi — seminar (joinRoom).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const el = () => {
  // har qanday so'rovga javob beradigan element
  const e = {
    innerHTML: '',
    textContent: '',
    hidden: false,
    dataset: {},
    style: { setProperty() {} },
    appendChild() {},
    addEventListener() {},
    querySelector: () => el(),
    querySelectorAll: () => [],
    classList: { on: new Set() },
  };
  e.classList.add = (...c) => {
    for (const x of c) e.classList.on.add(x);
  };
  e.classList.remove = (...c) => {
    for (const x of c) e.classList.on.delete(x);
  };
  e.classList.contains = c => e.classList.on.has(c);
  return e;
};
const L = {},
  doc = {
    ...el(),
    body: el(),
    documentElement: el(),
    createElement: el,
    addEventListener: (t, f) => {
      L[t] = f;
    },
  };
const O3M = el();
doc.getElementById = id => (id === 'o3m' ? O3M : null);
const sheet = el();
doc.querySelector = s => (s === '#o3ov' ? sheet : el());
const calls = [],
  loc = { href: '', hash: '' },
  ls = new Map(),
  ss = new Map(),
  joined = [];
let playRes = { ok: 1, left: 2 };
const items = [0, 1, 2, 3].map(i => ({ q: 'S' + i, o: ['a', 'b', 'c'], c: 0 })); // 3 variant — «Labirint» savolsiz, darrov natija beradi
const list = [
  { id: 'jh-m01-quiz', fan: 'jh', t: 'm01', title: 'Jinoyat tushunchasi', type: 'quiz', n: 10 },
  { id: 'jh-m02-quiz', fan: 'jh', t: 'm02', title: 'Jinoyat tarkibi', type: 'quiz', n: 12 },
];
const ctx = {
  document: doc,
  location: loc,
  navigator: {},
  console,
  localStorage: { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v) },
  sessionStorage: { setItem: (k, v) => ss.set(k, v) },
  setTimeout: f => {
    queueMicrotask(f);
    return 1;
  },
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {},
  requestAnimationFrame: f => f(),
  fetch: async u => ({ json: async () => (u.includes('action=oyinlar') ? { list } : { items }) }),
  ME: { stok: 'st'.repeat(20), gr: 'MEHMON', fan: 'JH', name: 'Talaba' },
  api: async o => {
    calls.push(o);
    return o.a === 'web.play'
      ? playRes
      : o.a === 'web.live.new'
        ? { ok: 1, code: '123456' }
        : { ok: 1, left: 2, prem: 0 };
  },
  joinRoom: c => joined.push(c),
  toast() {},
  yPrem() {
    calls.push({ a: 'prem' });
  },
  Telegram: { WebApp: { initData: 'user=1&hash=x' } },
};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['../web/site/oyin3core.js', '../web/site/o3mini.js'])
  vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
const tick = () => new Promise(r => setTimeout(r, 5));
const click = async (k, v = '') => {
  L.click({ target: { closest: () => ({ dataset: { [k]: v } }) } });
  await tick();
};

ctx.o3miniPaint();
await tick(); // katalog yuklanadi → qayta chiziladi
assert.match(O3M.innerHTML, /data-o3ck="jh-m01"/, 'katalog: to‘plam kartasi');
assert.match(O3M.innerHTML, /Jinoyat tarkibi/);
assert.ok(
  calls.some(c => c.a === 'web.play.home' && c.stok === ctx.ME.stok),
  'limit holati stok bilan so‘raladi',
);
assert.ok(
  calls.every(c => !('gr' in c) && !('token' in c)),
  'Mini App faqat stok yuboradi (gr yo‘q — web.live.new guruh xonasi ochmasin)',
);

await click('o3ck', 'jh-m01');
await click('o3ck', 'jh-m02');
assert.match(O3M.innerHTML, /2 mavzu · 22 savol/, 'aralash: ikki mavzu');
await click('o3selgo');
assert.match(sheet.innerHTML, /Aralash: 2 mavzu/);

// Yakka zanjir: 1 ta o'yin (Labirint) → web.play → natija web.result
await click('o3clr');
await click('o3tl', 'maze');
await click('o3go');
await tick();
await tick();
const play = calls.find(c => c.a === 'web.play');
assert.ok(play && play.stok === ctx.ME.stok, 'web.play: stok bilan', play);
const res = calls.find(c => c.a === 'web.result');
assert.ok(res, 'web.result yuborildi');
assert.deepEqual(
  { id: res.id, fan: res.fan, n: res.n, ok: res.ok, stok: res.stok },
  { id: 'mix-maze', fan: 'jh', n: 1, ok: 0, stok: ctx.ME.stok },
);

// limit: 4-zanjir
playRes = { err: 'limit', left: 0 };
const n0 = calls.filter(c => c.a === 'web.result').length;
await click('o3exit');
await click('o3go');
await tick();
assert.match(sheet.innerHTML, /3 ta bepul oʻyin tugadi/, 'limit varag‘i');
assert.equal(calls.filter(c => c.a === 'web.result').length, n0, 'limitda o‘yin boshlanmaydi');
await click('o3prem');
assert.ok(
  calls.some(c => c.a === 'prem'),
  'Premium — Mini App oynasi (yPrem)',
);

// Jonli (24-poll): zanjir panelidan to'g'ridan-to'g'ri — bitta xona butun zanjirga, oraliq oyna yo'q
await click('o3set', 'jh-m01');
await click('o3tl', 'bal');
await click('o3n', '1,1');
await click('o3jn');
await click('o3tm', '2');
assert.match(sheet.innerHTML, /data-o3open/, 'Jonli qatori: jamoa tanlash va «Doskani ochish»');
assert.ok(!calls.some(c => c.a === 'web.live.new'), 'tanlash xona ochmaydi');
await click('o3open');
await tick();
const lv = calls.find(c => c.a === 'web.live.new');
assert.equal(
  JSON.stringify({ sets: lv.sets, chain: lv.chain, teams: lv.teams, stok: lv.stok, gr: lv.gr }),
  JSON.stringify({
    sets: ['jh-m01'],
    chain: [
      { k: 'maze', n: 3 },
      { k: 'bal', n: 5 },
    ],
    teams: 2,
    stok: ctx.ME.stok,
  }),
  'zanjir, jamoa, stok; guruh yo‘q',
);
assert.equal(loc.href, '/#/live/123456');
assert.equal(ls.get('lh_123456'), '1', 'sayt pleyerida xost');
assert.equal(ss.get('tg_init'), 'user=1&hash=x', 'sayt sessiyasi Telegram imzosidan');
// cheklov yo'q: «Hammasi» — to'plamda ishlaydigan har o'yin zanjirga
await click('o3set', 'jh-m01');
await click('o3all');
assert.ok((sheet.innerHTML.match(/class="o3cp"/g) || []).length >= 15, '8 talik chegara olib tashlangan');

// PIN
const pin = async v => {
  doc.querySelector = s => (s === '#o3pinIn' ? { value: v, classList: { add() {} } } : s === '#o3ov' ? sheet : el());
  await click('o3join');
};
loc.href = '';
await pin('654321');
assert.equal(loc.href, '/#/live/654321', 'PIN 6 raqam — jonli xona');
loc.href = '';
await pin('AB12C');
assert.deepEqual(joined, ['AB12C'], 'PIN 5 belgi — seminar');
assert.equal(loc.href, '');
console.log('o3mini unit: OK');
