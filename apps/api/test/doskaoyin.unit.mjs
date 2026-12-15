// 16.12: 11 doska o'yinining holati va balli — haqiqiy doska moduli (apps/sayt) haqiqiy worker ustida, 30 soxta o'yinchi.
// Brauzer yo'q: DOM o'rnida pastdagi kichik o'rinbosar, tugmalar ustozdek bosiladi.
// node --import ./test/_cfstub.mjs test/doskaoyin.unit.mjs
import assert from 'node:assert/strict';
import { N, GID, sorov, sur, xona, jadval } from './_sinf.mjs';

/* ---------- DOM o'rinbosari: h() va dgHub ishlatadigan qismi ---------- */
class Node {
  constructor(tag) {
    Object.assign(this, { tagName: tag, bolalar: [], ota: null, attr: {}, dataset: {}, tinglovchi: {} });
    this.style = { setProperty() {} };
    const C = new Set();
    this.classList = {
      add: c => C.add(c),
      remove: c => C.delete(c),
      toggle: (c, on) => (on ? C.add(c) : C.delete(c)),
      contains: c => C.has(c),
    };
  }
  append(...L) {
    for (const x of L) {
      x.remove?.();
      x.ota = this;
      this.bolalar.push(x);
    }
  }
  remove() {
    if (this.ota) this.ota.bolalar = this.ota.bolalar.filter(x => x !== this);
    this.ota = null;
  }
  replaceChildren(...L) {
    for (const x of [...this.bolalar]) x.remove();
    this.append(...L);
  }
  setAttribute(k, v) {
    this.attr[k] = v;
  }
  hasAttribute(k) {
    return k in this.attr;
  }
  addEventListener(t, f) {
    this.tinglovchi[t] = f;
  }
  get disabled() {
    return 'disabled' in this.attr;
  }
  set disabled(v) {
    v ? (this.attr.disabled = '') : delete this.attr.disabled;
  }
  get parentNode() {
    return this.ota;
  }
  get children() {
    return this.bolalar;
  }
  get isConnected() {
    return this === ildiz || !!this.ota?.isConnected;
  }
  get textContent() {
    return this.matn ?? this.bolalar.map(x => x.textContent).join('');
  }
  set textContent(v) {
    this.matn = v;
  }
}
const ildiz = new Node('main');
const yasa = t => new Node(t);
globalThis.Node = Node;
globalThis.document = {
  createElement: yasa,
  createElementNS: (_, t) => yasa(t),
  createTextNode: v => Object.assign(yasa('#'), { matn: v }),
  addEventListener() {},
  documentElement: yasa('html'),
  querySelector: () => null,
  head: yasa('head'),
  body: yasa('body'),
  hidden: true,
};
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.location = {
  search: '',
  hash: '',
  host: 'doyse.uz',
  hostname: 'doyse.uz',
  pathname: '/',
  href: 'https://doyse.uz/',
};
globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const xotira = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: k => xotira.get(k) ?? null,
    setItem: (k, v) => xotira.set(k, String(v)),
    removeItem: k => xotira.delete(k),
  },
});

/* ---------- vaqt va so'rovlar: animatsiya kutishlari qisqa, hammasi tugashi kuzatiladi ---------- */
const ST = setTimeout;
const SI = setInterval;
let band = 0;
let yozuv = 0;
globalThis.setTimeout = (f, t = 0, ...a) => {
  if (t < 1000) return ST(f, t, ...a);
  band++;
  return ST(() => (band--, f(...a)), 1);
};
globalThis.setInterval = (f, t) => SI(f, t / 10);
globalThis.fetch = async (_, o) => {
  band++;
  try {
    return await sorov(o.body);
  } finally {
    band--;
  }
};
const tinch = async () => {
  for (let n = 0; n < 3; n++) {
    await new Promise(r => setImmediate(r));
    if (band) n = -1;
  }
};

const { S } = await import('../../sayt/src/core/sessiya.js');
const { dgHub, dgQoshimcha, dgTozala, DOSKA_OYIN, jamoaBallari } = await import(
  '../../sayt/src/pages/doska-oyinlar.js'
);

/* ---------- doska: holat → dgHub → tugma ---------- */
const CHEK = 1e6;
const hamma = Array.from({ length: N }, (_, i) => i);
const topish = (el, f, L = []) => {
  if (f(el)) L.push(el);
  for (const x of el.bolalar) topish(x, f, L);
  return L;
};
const cls = c => topish(ildiz, x => x.classList.contains(c));
const matnli = m =>
  topish(ildiz, x => x.tagName === 'button' && (x.textContent.trim() === m || x.attr['aria-label'] === m))[0];

async function doska(g, o = {}) {
  dgTozala();
  const X = await xona({ gid: GID, o: { tm: 20, rj: 'dg', hodisa: 0, ...o }, dgs: { g } });
  S.token = X.T;
  X.tp = {};
  X.O = {}; // o'yinchi nomi → ustoz qo'ygan ball
  const amal = async (a, q) => {
    band++;
    yozuv++;
    try {
      return await X.amal(a, q);
    } finally {
      band--;
    }
  };
  X.ctx = {
    kod: X.code,
    bitta: 1,
    ildiz: () => ildiz,
    pauza: () => false,
    pick: (i, q = {}) => amal('web.live.pick', { i, ...q }),
    dgs: v => amal('web.live.cfg', { dgs: v }),
    add: q => amal('web.live.cfg', { add: q }),
    cut: () => amal('web.live.cut'),
    ism: L => amal('web.live.ism', { L }),
    tarqat: async di => {
      band++;
      try {
        return await X.host({ dist: 1, ...(di != null ? { di } : {}) });
      } finally {
        band--;
      }
    },
    ball: async q => {
      const r = await amal('web.live.ball', q);
      assert.ok(r.ok, 'ball: ' + JSON.stringify([q, r]));
      if (q.tm != null) X.tp[q.tm] = (X.tp[q.tm] || 0) + Math.max(-CHEK, Math.min(CHEK, q.d));
      else X.O[q.n] = Math.max(0, (X.O[q.n] || 0) + q.d);
      return r;
    },
  };
  /** Doska o'z so'rovidek: holat o'zgarishdan to'xtaguncha qayta chiziladi. */
  X.chiz = async () => {
    for (let n = 0; n < 20; n++) {
      await tinch();
      const oldin = yozuv;
      X.s = await X.host();
      ildiz.replaceChildren(X.s.ph === 'dg' ? dgHub(X.s, X.ctx) : dgQoshimcha(X.s, X.ctx) || yasa('div'));
      await tinch();
      if (yozuv === oldin) return X.s;
    }
    throw new Error(g + ': doska holati to‘xtamayapti');
  };
  /** Taymer o'zi ishlaydigan holat (navbat, portlash) kelguncha. */
  X.kut = async shart => {
    for (let n = 0; n < 200 && !shart(await X.chiz()); n++) await new Promise(r => ST(r, 30));
  };
  X.bos = async el => {
    assert.ok(el, g + ': tugma topilmadi');
    assert.ok(!el.disabled, g + ': tugma o‘chiq — ' + el.textContent);
    el.tinglovchi.click({ currentTarget: el, target: el, preventDefault() {} });
    await tinch();
    return X.chiz();
  };
  X.yubor = async v => {
    const f = topish(ildiz, x => x.tagName === 'form')[0];
    f.tinglovchi.submit({
      preventDefault() {},
      target: Object.fromEntries(Object.entries(v).map(([k, value]) => [k, { value }])),
    });
    await tinch();
    return X.chiz();
  };
  /** 30 telefon javob beradi (top(i) — to'g'rimi), natija ochiladi va o'yinga qaytiladi. Qaytaradi: to'g'ri topganlar. */
  X.savol = async (top, ball) => {
    assert.equal(X.s.ph, 'q', g + ': savol telefonlarda');
    const q = (await X.amal('web.live.cfg', { qq: X.s.i })).q1;
    const K = hamma.filter(i => X.s.nav == null || X.P[i].tm === X.s.nav);
    const R = await Promise.all(
      K.map(i => {
        const xato = q.o.map((_, j) => j).find(j => j !== q.c && !(X.s.cut || []).includes(j));
        return X.tel(i, 'live.ans', { j: top(i) ? q.c : xato });
      }),
    );
    let n = 0;
    R.forEach((r, j) => {
      assert.equal(r.right, top(K[j]) ? 1 : 0, g + ': ' + JSON.stringify(r));
      if (r.right && ball != null) assert.equal(r.d, ball, g + ': savol balli');
      X.O[X.P[K[j]].n] = (X.O[X.P[K[j]].n] || 0) + r.d;
      n += r.right;
    });
    if (X.s.nav != null)
      assert.equal(
        (
          await X.tel(
            hamma.find(i => !K.includes(i)),
            'live.ans',
            { j: 0 },
          )
        ).err,
        'nav',
      );
    assert.equal((await X.host()).ph, 'rev', g + ': hamma javob berdi');
    await X.keyingi();
    const s = await X.chiz();
    assert.equal(s.dgs.k, null, g + ': natija qo‘llandi');
    return n;
  };
  /** Og'zaki oynada variant bosiladi. */
  X.ogzaki = async ok => {
    const i = X.s.dgs.k?.i ?? X.s.dgs.o.q;
    const q = (await X.amal('web.live.cfg', { qq: i })).q1;
    const V = topish(cls('dg-ogz__v')[0], x => x.tagName === 'button');
    return X.bos(V[ok ? q.c : (q.c + 1) % q.o.length]);
  };
  X.tekshir = async () => {
    const s = await X.host();
    const J = jadval(s);
    for (const [n, b] of Object.entries(J)) assert.equal(b, X.O[n] || 0, g + ': ' + n + ' balli');
    assert.deepEqual(
      Object.fromEntries(Object.entries(s.tp || {}).filter(x => x[1])),
      Object.fromEntries(Object.entries(X.tp).filter(x => x[1])),
      g + ': jamoa qo‘shimcha balli',
    );
    assert.equal(
      jamoaBallari(s).reduce((a, x) => a + x, 0),
      [...Object.values(J), ...Object.values(X.tp)].reduce((a, x) => a + x, 0),
      g + ': tablo yig‘indisi',
    );
    return s;
  };
  await X.keyingi();
  await X.chiz();
  assert.equal(X.s.ph, 'dg');
  return X;
}
const sinaldi = new Set();
const uchdan = i => i % 3 > 0;

/* ---------- 12 katak ---------- */
{
  const X = await doska('katak');
  for (let j = 0; j < 12; j++) {
    const o = X.s.dgs.o;
    const c = o.c[j];
    const oldin = jamoaBallari(X.s);
    const tp = { ...X.tp };
    await X.bos(cls('dg-k')[j]);
    if (c.v === 'a') {
      if (Math.max(...oldin) - Math.min(...oldin) <= CHEK) {
        assert.deepEqual([...jamoaBallari(X.s)].sort(), [...oldin].sort(), 'almashtirishda ball yo‘qolmaydi');
        assert.equal(jamoaBallari(X.s)[o.nav], Math.max(...oldin), 'navbatdagi jamoa yetakchi ballini oldi');
      }
    } else {
      assert.equal(X.s.nav, o.nav);
      const top = j % 4 ? uchdan : () => false;
      const n = await X.savol(top, c.v === 'x' ? 600 : c.v);
      assert.equal(X.s.dgs.o.c[j].o, n ? o.nav + 1 : -1, 'katak rangi');
      if (c.v === 'x' && !n) assert.equal((X.tp[o.nav] || 0) - (tp[o.nav] || 0), -300, 'xavfli katak jarimasi');
    }
    assert.equal(X.s.dgs.o.nav, 1 - o.nav, 'navbat o‘tdi');
    if (j === 5) {
      dgTozala(); // doska yangilandi (yoki boshqa qurilmada ochildi)
      const oldingi = JSON.stringify(X.s.dgs.o.c);
      await X.chiz();
      assert.equal(JSON.stringify(X.s.dgs.o.c), oldingi, 'ochilgan kataklar joyida');
    }
    await X.tekshir();
  }
  assert.ok(
    cls('dg-k').every(x => x.disabled),
    'hamma katak ochildi',
  );
  // navbat taymeri: 30 soniyada jamoa tanlamasa navbat o'tadi
  const nav = X.s.dgs.o.nav;
  sur(31_000);
  await X.kut(s => s.dgs.o.nav !== nav);
  assert.equal(X.s.dgs.o.nav, 1 - nav, 'navbat taymeri');
  sinaldi.add('katak');
}

/* ---------- Sirli quti ---------- */
{
  const X = await doska('quti');
  for (let j = 0; j < 9; j++) {
    const c = X.s.dgs.o.c[j];
    await X.bos(cls('dg-quti')[j]);
    const n = await X.savol(j === 4 ? () => false : uchdan, c.g ? 2000 : 1000);
    assert.equal(X.s.dgs.o.c[j].o, n ? 1 : -1);
  }
  await X.tekshir();
  sinaldi.add('quti');
}

/* ---------- Millioner: yordamlar, xavfsiz pog'ona, g'alaba ---------- */
{
  const X = await doska('millioner', { tm: 30 });
  const ZINA = [100, 200, 300, 500, 1000, 2000, 3000, 4000, 5000, 5000, 5000, 5000];
  for (let p = 0; p < 7; p++) {
    await X.bos(cls('dg-katta')[0]);
    if (p === 1) {
      await X.bos(matnli('50:50'));
      const q = (await X.amal('web.live.cfg', { qq: X.s.i })).q1;
      assert.equal(X.s.cut.length, Math.min(2, q.o.length - 2), '50:50 xato variantlarni oladi, bittasi qoladi');
      assert.ok(!X.s.cut.includes(q.c));
      assert.equal((await X.tel(0, 'live.ans', { j: X.s.cut[0] })).err, 'j');
      await X.bos(matnli('Sinfdan so‘rash'));
      await X.bos(matnli('Ustoz maslahati'));
    }
    await X.savol(p < 6 ? uchdan : () => false, ZINA[p]);
    if (p < 6) assert.equal(X.s.dgs.o.p, p + 1);
    if (p >= 1) assert.deepEqual(X.s.dgs.o.yo, { ff: 1, so: 1, us: 1 }, 'yordam bir marta');
  }
  assert.deepEqual([X.s.dgs.o.p, X.s.dgs.o.tug], [5, 'x'], 'xato — xavfsiz pog‘onaga qaytish');
  await X.bos(matnli('Qaytadan'));
  for (let p = 0; p < 12; p++) {
    await X.bos(cls('dg-katta')[0]);
    await X.savol(uchdan, ZINA[p]);
  }
  assert.equal(X.s.dgs.o.tug, 'g', '12 savol — g‘alaba');
  await X.tekshir();
  sinaldi.add('millioner');
}

/* ---------- Tergov: dalillar va gumondor ovozi ---------- */
{
  const X = await doska('tergov');
  for (let j = 0; j < 6; j++) {
    await X.bos(cls('dg-dalil')[j]);
    await X.savol(j === 2 ? () => false : uchdan, 800);
    assert.equal(X.s.dgs.o.c[j].o, j === 2 ? -1 : 1);
  }
  assert.ok(cls('dg-dalil')[0].textContent.length > 1, 'ochilgan dalil matni');
  await X.bos(matnli('Kim aybdor?'));
  await Promise.all(hamma.map(i => X.tel(i, 'live.ans', { j: i % 3 ? 1 : 0 })));
  await X.host();
  await X.keyingi();
  await X.chiz();
  assert.deepEqual(X.s.dgs.o.ay, [10, 20, 0], 'gumondor ovozlari');
  await X.tekshir();
  sinaldi.add('tergov');
}

/* ---------- Arqon: telefonda g'alaba, doskada navbat, vaqt tugashi ---------- */
{
  const X = await doska('arqon');
  await X.bos(matnli('Boshlash'));
  let n = 0;
  while (!X.s.dgs.o.yut && n++ < 9) {
    await X.bos(matnli('Tort!'));
    await X.savol(i => X.P[i].tm === 1, 300);
  }
  assert.deepEqual([X.s.dgs.o.yut, X.s.dgs.o.p, n], [2, 5, 3], 'hammasi topgan jamoa uch savolda yutadi');
  assert.deepEqual(X.tp, { 1: 1000 }, 'g‘olibga bir marta +1000');
  await X.tekshir();
  await X.bos(matnli('Qaytadan'));
  await X.bos(matnli('Doskada'));
  await X.bos(matnli('Boshlash'));
  for (const [j, ok] of [1, 0, 1].entries()) {
    assert.equal(X.s.dgs.o.nav || 0, j % 2);
    await X.bos(matnli('Tort!'));
    await X.ogzaki(ok);
  }
  assert.equal(X.s.dgs.o.p, -2);
  assert.equal(X.tp[0], 600, 'og‘zaki to‘g‘ri javob — navbatdagi jamoaga 300');
  sur(5 * 60_000 + 1000);
  await X.chiz();
  assert.equal(X.s.dgs.o.yut, 1, 'vaqt tugadi — oldindagi jamoa yutdi');
  assert.deepEqual(X.tp, { 0: 1600, 1: 1000 });
  await X.tekshir();
  sinaldi.add('arqon');
}

/* ---------- Qaynoq bomba ---------- */
{
  const X = await doska('bomba');
  await X.bos(matnli('Boshlash'));
  for (const ok of [1, 0, 1, 1]) {
    const h = X.s.dgs.o.h;
    const b = X.O[h] || 0;
    await X.ogzaki(ok);
    assert.equal(X.O[h] || 0, b + (ok ? 100 : 0));
    assert.equal(X.s.dgs.o.h !== h, !!ok, 'to‘g‘ri javob — bomba uzatiladi');
  }
  sur(61_000);
  await X.kut(s => s.dgs.o.bum);
  assert.equal(X.s.dgs.o.bum, 1, 'portladi');
  await X.tekshir();
  sinaldi.add('bomba');
}

/* ---------- Rasm ochish ---------- */
{
  const X = await doska('rasm');
  let och = 0;
  while (och < 16) {
    await X.bos(matnli('Savol'));
    const n = await X.savol(och === 4 ? () => false : i => i % 2, 500);
    const yangi = new Set(X.s.dgs.o.och);
    assert.equal(yangi.size, X.s.dgs.o.och.length, 'bo‘lak ikki marta ochilmaydi');
    if (!n) assert.equal(yangi.size, 4), (och = 4.5);
    else assert.equal(yangi.size, Math.min(16, Math.floor(och) + 2)), (och = yangi.size);
  }
  await X.tekshir();
  sinaldi.add('rasm');
}

/* ---------- Savol g'ildiragi ---------- */
{
  const X = await doska('gildirak');
  for (let n = 0; n < 22; n++) {
    // 20 savol tugagach ham o'yin to'xtamaydi
    await X.bos(matnli('Aylantirish'));
    if (n % 2) {
      await X.bos(matnli('Bir talabaga'));
      const kim = X.s.dgs.k.x.kim;
      const b = X.O[kim] || 0;
      await X.ogzaki(1);
      assert.equal(X.O[kim], b + 500, 'og‘zaki javob balli shu talabaga');
    } else {
      await X.bos(matnli('Hammaga'));
      await X.savol(uchdan);
    }
  }
  await X.tekshir();
  sinaldi.add('gildirak');
}

/* ---------- Omad g'ildiragi ---------- */
{
  const X = await doska('omad');
  const chiqdi = new Set();
  for (let n = 0; n < N; n++) {
    await X.bos(matnli('Aylantirish'));
    const kim = X.s.dgs.o.spin.n;
    chiqdi.add(kim);
    if (n % 5) continue;
    await X.bos(matnli('Savol'));
    await X.ogzaki(n % 10 ? 0 : 1);
    assert.equal(X.O[kim] || 0, n % 10 ? 0 : 500);
  }
  assert.equal(chiqdi.size, N, '30 aylanishda 30 talaba — hech kim qaytarilmaydi');
  await X.bos(matnli('Aylantirish'));
  assert.ok(X.s.dgs.o.spin.n, 'hamma chiqqach aylana boshidan');
  await X.bos(matnli('Jamoalar'));
  await X.bos(matnli('Aylantirish'));
  const t = X.s.dgs.o.spin.j;
  await X.bos(matnli('Savol'));
  await X.ogzaki(1);
  assert.deepEqual(X.tp, { [t]: 500 }, 'jamoa g‘ildiragi — ball jamoaga');
  await X.tekshir();
  sinaldi.add('omad');
}

/* ---------- Bahs ---------- */
{
  const X = await doska('bahs');
  const ovoz = async f => {
    assert.equal(X.s.ph, 'q');
    const R = await Promise.all(hamma.map(i => X.tel(i, 'live.ans', { j: f(i) })));
    assert.ok(
      R.every(r => r.ok && r.d === 0),
      'ovoz ballsiz',
    );
    await X.host();
    await X.keyingi();
    await X.chiz();
  };
  await X.yubor({ t: 'O‘lim jazosi qaytarilishi kerak', bt: '60' });
  await ovoz(i => i % 3);
  assert.deepEqual([X.s.dgs.o.q, X.s.dgs.o.d1], [2, [10, 10, 10]]);
  await X.bos(matnli('Qayta ovoz'));
  await ovoz(i => (i < 20 ? 0 : 2));
  assert.deepEqual([X.s.dgs.o.q, X.s.dgs.o.d1, X.s.dgs.o.d2], [4, [10, 10, 10], [20, 0, 10]], 'fikr siljishi');
  await X.tekshir();
  sinaldi.add('bahs');
}

/* ---------- Muhrlangan konvert ---------- */
{
  const X = await doska('konvert');
  await X.yubor({ q: 'Qaysi jamoa yutadi?', v: 'Prokurorlar\nAdvokatlar' });
  await Promise.all(hamma.map(i => X.tel(i, 'live.ans', { j: i < 12 ? 0 : 1 })));
  await X.host();
  await X.keyingi();
  await X.chiz();
  assert.equal(X.s.dgs.kv.d, undefined, 'bashorat ochilguncha ko‘rinmaydi');
  await X.bos(matnli('Konvertni ochish'));
  assert.deepEqual(X.s.dgs.kv.d, [12, 18]);
  sinaldi.add('konvert');
}

/* ---------- hodisa kartalari ---------- */
{
  const X = await doska('katak');
  await X.ctx.ball({ tm: 1, d: 900 });
  for (const [hd, kutilgan] of [
    ['bonus', { 0: 300, 1: 900 }],
    ['hamma', { 0: 400, 1: 1000 }],
    ['almash', { 0: 1000, 1: 400 }],
    ['x2'],
    ['otkaz'],
  ]) {
    await X.chiz();
    await X.ctx.dgs({ ...X.s.dgs, hd });
    await X.chiz();
    await X.bos(cls('dg-hodisa')[0]);
    if (kutilgan) assert.deepEqual(X.tp, kutilgan, hd);
    assert.equal(X.s.dgs.hd, null);
  }
  assert.deepEqual([X.s.dgs.o.x2, X.s.dgs.o.nav], [1, 1]);
  const j = X.s.dgs.o.c.findIndex(c => c.v === 300);
  await X.bos(cls('dg-k')[j]);
  await X.savol(uchdan, 600);
  assert.equal(X.s.dgs.o.x2, 0, '×2 bitta savolga');
  await X.tekshir();
}

/* ---------- telefonsiz doska: ro'yxat va og'zaki javob ---------- */
{
  const X = await doska('katak', { tel0: 1 });
  await X.ctx.ism(hamma.map(i => 'Talaba ' + (i + 1)));
  await X.chiz();
  assert.equal(X.s.board.length, N);
  for (let j = 0; j < 12; j++) {
    const { nav, c } = X.s.dgs.o;
    const b = X.tp[nav] || 0;
    await X.bos(cls('dg-k')[j]);
    if (c[j].v === 'a') continue;
    await X.ogzaki(j % 3);
    const ball = c[j].v === 'x' ? 600 : c[j].v;
    assert.equal((X.tp[nav] || 0) - b, j % 3 ? ball : c[j].v === 'x' ? -300 : 0);
  }
  await X.tekshir();
}

/* ---------- ikki doska ochiq: natija bir marta yoziladi, katta farq ham almashadi ---------- */
{
  const X = await doska('arqon');
  const te = Date.now() - 1000;
  await X.ctx.dgs({ g: 'arqon', o: { p: 3, te, s: 1, rej: 'tel' } });
  const D2 = await import('../../sayt/src/pages/doska-oyinlar.js?ikkinchi');
  const s = await X.host();
  const s2 = structuredClone(s); // ikkinchi doska eski holatni ko'rib turibdi (so'rovlar orasi 1,5 soniya)
  ildiz.replaceChildren(dgHub(s, X.ctx));
  await tinch();
  ildiz.replaceChildren(D2.dgHub(s2, X.ctx));
  await tinch();
  assert.deepEqual((await X.host()).tp, { 1: 1000 }, 'arqon g‘olibiga ikki doskadan ham bir marta +1000');
  await X.amal('web.live.ball', { tm: 0, d: 25000 });
  assert.equal((await X.host()).tp[0], 25000, 'katta farq qirqilmaydi');
}

assert.deepEqual([...sinaldi].sort(), Object.keys(DOSKA_OYIN).sort(), 'har doska o‘yinining sinovi bor');
console.log('doskaoyin.unit: hammasi o‘tdi');
process.exit(0);
