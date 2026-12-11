// Jonli o'yin — yangi dizaynda (11.12.2026, X2/X8; eski #/live, #/ustoz/efir o'rniga).
// /jonli/yangi — xona ochish (ustoz yoki istalgan foydalanuvchi), /jonli/:kod — o'yinchi (telefon), /doska/:kod — oq doska + boshqaruv (proyektor va telefon pulti).
// Server o'zgarmaydi: web.live.new, live.join, live.state, live.ans, live.pu, live.exit, web.live.next; zanjir xonasi — live.hit, live.fin.
// Sahifalar v21-A; o'yin maydoni — Kahoot 4 rangi (mexanika.js shakllari) va harakat.
import './imtihon.css';
import './oyin.css';
import './jonli.css';
import { h, mount } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { MEX, TALAB, TAYYOR, shakl } from '../oyin/mexanika.js';
import { MEXANIKA } from '../data/katalog.js';
import { yukla } from './oyin.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];
const mex = k => MEXANIKA.find(x => x.id === k);
const XATO = {
  code: 'Bunday kod topilmadi yoki o‘yin tugagan.',
  member: 'Bu xona guruh a’zolari uchun.',
  name: 'Ismingizni yozing.',
  type: 'Tanlangan mavzuda savollar yetarli emas.',
  busy: 'Bu guruhda boshqa jonli o‘yin ochiq.',
  role: 'Bu guruhga xona ochish huquqingiz yo‘q.',
  own: 'Bu xona sizniki emas.',
  coins: 'Coin yetarli emas.',
};
const xm = e => XATO[e] || xatoMatni(e);
const auth = () => ({ token: S.token, stok: S.stok });
const PU_NOM = { ff: ['50/50', 'Ikki noto‘g‘ri javob olib tashlanadi'], x2: ['×2', 'Shu savolga ikki karra ball'], sh: ['2-imkon', 'Adashsangiz yana bir urinish'] };

export default async function jonli({ p, path }) {
  const doska = path.startsWith('/doska/');
  const kod = String(p.kod || '');
  if (kod === 'yangi') return yangi();
  const nom = doska ? 'Jonli o‘yin doskasi' : 'Jonli o‘yin';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak("Jonli o'yinga qo'shilish")) };
  if (!/^\d{6}$/.test(kod)) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), bosh({ ikonka: 'qr', nom: 'Kod noto‘g‘ri', matn: '6 ta raqamdan iborat kodni yozing.', amal: tugma('Kod bilan kirish', { href: '/kod' }) })) };
  return doska ? doskaSahifa(kod) : oyinchi(kod);
}

/* ================= 1. Xona ochish ================= */
async function yangi() {
  const nom = 'Jonli o‘yin ochish';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak(nom)) };
  const L = (await apiGet('oyinlar', {}, { ttl: 3600_000 })).list || [];
  const MAV = new Map();
  for (const g of L) {
    const k = g.fan + '-' + g.t;
    if (!MAV.has(k)) MAV.set(k, { id: k, nom: g.title, fan: g.fan, tur: new Set() });
    MAV.get(k).tur.add(g.type);
  }
  const mavzular = [...MAV.values()].filter(m => m.tur.has('quiz'));
  const q = new URLSearchParams(location.search);
  const xabar = h('div');
  const tanlangan = new Set((q.get('set') || '').split(',').filter(x => MAV.has(x)));
  let rejim = 'zanjir';
  let tayyor = 'Avto';
  let jamoa = 0;
  const royxat = h('div.jl-mavzular');
  const tanlanganQ = h('p.kz-izoh');
  const qidir = h('input.kiritma', { type: 'search', placeholder: 'Mavzu yoki fan nomi', 'aria-label': 'Mavzu qidirish', oninput: () => chizM() });
  function chizM() {
    const s = qidir.value.trim().toLowerCase();
    const ko = mavzular.filter(m => !s || m.nom.toLowerCase().includes(s) || m.fan.includes(s)).slice(0, 60);
    mount(royxat, ko.map(m => h('label.jl-mavzu', h('input', { type: 'checkbox', checked: tanlangan.has(m.id), onchange: e => (e.target.checked ? tanlangan.size < 5 && tanlangan.add(m.id) : tanlangan.delete(m.id), chizM()) }), h('span', m.nom), h('small', m.fan.toUpperCase()))));
    tanlanganQ.textContent = tanlangan.size ? 'Tanlangan: ' + tanlangan.size + ' / 5 mavzu' : 'Kamida 1 ta, ko‘pi bilan 5 ta mavzu tanlang.';
  }
  const radio = (nomi, qiymat, joriy, matn, izoh, set) => h('label.jl-radio', h('input', { type: 'radio', name: nomi, value: qiymat, checked: joriy === qiymat, onchange: () => set(qiymat) }), h('span', h('strong', matn), izoh && h('small', izoh)));
  const ochish = async e => {
    if (!tanlangan.size) return mount(xabar, h('p.imt-ogoh', 'Avval mavzu tanlang.'));
    const b = e.currentTarget;
    b.disabled = true;
    const sets = [...tanlangan];
    const body = rejim === 'zanjir' ? { chain: TAYYOR[tayyor].map(k => ({ k, n: TALAB[k][1] })), sets, teams: jamoa || undefined } : { gids: sets.map(s => s + '-quiz'), gid: sets[0] + '-quiz' };
    const r = await api('web.live.new', { ...auth(), ...body });
    b.disabled = false;
    if (r.err) return mount(xabar, h('p.imt-ogoh', xm(r.err)));
    bor('/doska/' + r.code);
  };
  chizM();
  return {
    title: nom,
    node: h(
      'div.sahifa.jl-yangi',
      sarlavha({ yol: YOL, nom, izoh: 'Doskada ko‘rsating, o‘quvchilar telefonda kod bilan qo‘shiladi. Natijalar reyting va jurnalga tushadi.' }),
      h('section.karta.jl-qadam', h('h2.h3', '1. Mavzular'), qidir, tanlanganQ, royxat),
      h(
        'section.karta.jl-qadam',
        h('h2.h3', '2. O‘yin turi'),
        radio('rejim', 'zanjir', rejim, 'O‘yinlar zanjiri', 'Bir nechta o‘yin ketma-ket, oralig‘ida reyting. Har kim o‘z sur’atida.', v => (rejim = v)),
        radio('rejim', 'savol', rejim, 'Savol-javob (Kahoot uslubi)', 'Hamma bir savolga birga javob beradi, siz keyingisiga o‘tkazasiz.', v => (rejim = v)),
        h('label.kart-tanlov', h('span', 'Zanjir to‘plami'), h('select.kiritma', { onchange: e => (tayyor = e.target.value) }, Object.entries(TAYYOR).map(([k, v]) => h('option', { value: k }, k + ': ' + v.map(x => mex(x)?.nom || x).join(', '))))),
        h('label.kart-tanlov', h('span', 'Jamoalar'), h('select.kiritma', { onchange: e => (jamoa = Number(e.target.value)) }, h('option', { value: 0 }, 'Har kim o‘zi uchun'), h('option', { value: 2 }, '2 jamoa'), h('option', { value: 4 }, '4 jamoa'))),
      ),
      xabar,
      h('div.imt-ball__amal', tugma('Xonani ochish', { onclick: ochish, ikonka: 'oyinlar' })),
    ),
  };
}

/* ================= 2. O'yinchi (telefon) ================= */
async function oyinchi(kod) {
  const kalit = 'dy_lv_' + kod;
  let pid = sessionStorage.getItem(kalit);
  let title = '';
  if (!pid) {
    const j = await api('live.join', { code: kod, ...auth(), name: S.ism });
    if (j.err) return { title: 'Jonli o‘yin', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Jonli o‘yin' }), bosh({ ikonka: 'qr', nom: 'Qo‘shilib bo‘lmadi', matn: xm(j.err), amal: tugma('Boshqa kod', { href: '/kod', tur: 'oq' }) })) };
    pid = j.pid;
    title = j.title;
    sessionStorage.setItem(kalit, pid);
  }
  const ildiz = h('div.o-ekran.jl');
  const maydon = h('div.o-maydon.jl-maydon');
  const nomEl = h('strong', title || 'Jonli o‘yin');
  const ballEl = h('span.jl-ball');
  document.documentElement.classList.add('toliq-ekran');
  mount(ildiz, h('header.o-yuqori', h('button.o-yop', { type: 'button', 'aria-label': 'Chiqish', onclick: () => (stop(), bor('/')) }, ikon('yop', { o: 20 })), h('div.o-yuqori__nom', nomEl, h('span', 'Kod ' + kod)), ballEl), maydon);

  let st = null;
  let kalitChiz = '';
  let soroq = null;
  let D = null; // zanjir ma'lumotlari
  let oyinBosqich = -1;
  let taymerlar = new Set();
  const tozala = () => {
    for (const t of taymerlar) (clearTimeout(t), clearInterval(t));
    taymerlar = new Set();
  };
  const stop = () => (clearInterval(soroq), tozala());

  async function yangila() {
    if (!ildiz.isConnected) return stop();
    const s = await api('live.state', { code: kod, pid });
    if (s.err === 'code') {
      sessionStorage.removeItem(kalit);
      stop();
      return mount(maydon, h('div.jl-xabar', h('h1', 'O‘yin tugadi'), h('p', 'Bu xona yopilgan.'), h('button.o-katta', { type: 'button', onclick: () => bor('/') }, 'Bosh sahifa')));
    }
    if (s.err) return;
    st = s;
    nomEl.textContent = s.title || 'Jonli o‘yin';
    ballEl.textContent = s.me ? s.me.s + ' ball' : '';
    s.mode === 'chain' ? zanjir(s) : savolXona(s);
  }

  /* --- savol-javob xonasi --- */
  let tanlov = null;
  let kesilgan = [];
  function savolXona(s) {
    const me = s.me || {};
    const k = [s.ph, s.i, me.a, JSON.stringify(me.u || {}), JSON.stringify(me.pu || {}), s.ph === 'lobby' ? (s.board || []).length : ''].join('|');
    if (k === kalitChiz) return;
    kalitChiz = k;
    if (s.ph === 'lobby') return mount(maydon, kutish('Ustoz o‘yinni boshlashini kuting', (s.board || []).map(x => x.n)));
    if (s.ph === 'q') {
      const q = s.q;
      if (me.a != null) return mount(maydon, h('div.jl-xabar', h('div.imt-kutish__aylana'), h('h1', 'Javob qabul qilindi'), h('p', 'Javob ochilishini kuting.')));
      kesilgan = me.u?.cut || [];
      if (q.len) {
        const inp = h('input.kiritma.jl-soz', { maxLength: q.len, autocomplete: 'off', 'aria-label': 'So‘z', placeholder: '_ '.repeat(q.len).trim() });
        const yub = async () => {
          const r = await api('live.ans', { code: kod, pid, w: inp.value });
          if (r.no) (inp.classList.add('jl-soz--xato'), setTimeout(() => inp.classList.remove('jl-soz--xato'), 600));
          else ((kalitChiz = ''), yangila());
        };
        return mount(maydon, h('div.o-savol', h('p.o-savol__matn', q.q), h('p.jl-izoh', q.len + ' harf'), inp, h('button.o-katta', { type: 'button', onclick: yub }, 'Yuborish')));
      }
      const tug = q.o.map((o, j) => h('button.o-jav', { type: 'button', class: 'o-k' + (j % 4), disabled: kesilgan.includes(j), onclick: () => javob(j) }, shakl(j), h('span', o)));
      const pu = me.pu ? h('div.jl-pu', Object.entries(PU_NOM).map(([key, [n, iz]]) => h('button.jl-pu__b', { type: 'button', title: iz, disabled: !!me.u?.[key], onclick: () => kuch(key) }, h('strong', n), h('small', me.pu[key] > 0 ? '×' + me.pu[key] : (me.narx || 15) + ' coin')))) : null;
      const chiziq = h('i');
      const node = h('div.o-savol', h('p.o-savol__matn', q.q), s.ends ? h('div.o-taymer', chiziq) : null, h('div.o-javoblar', tug), pu);
      mount(maydon, node);
      if (s.ends) {
        const jami = Math.max(1, s.ends - Date.now());
        const t = setInterval(() => (node.isConnected ? (chiziq.style.width = Math.max(0, ((s.ends - Date.now()) / jami) * 100) + '%') : clearInterval(t)), 250);
        taymerlar.add(t);
      }
      return;
    }
    if (s.ph === 'rev') {
      const q = s.q || {};
      const ok = q.w ? me.a === 1 : me.a === q.c;
      const urin = s.board?.findIndex(x => x.n === S.ism);
      return mount(
        maydon,
        h(
          'div.jl-xabar',
          { class: ok ? 'jl-xabar--ok' : 'jl-xabar--xato' },
          h('h1', ok ? "To'g'ri!" : me.a == null ? 'Javob berilmadi' : "Noto'g'ri"),
          h('p', 'To‘g‘ri javob: ', h('strong', q.w || q.o?.[q.c] || '')),
          q.e && h('p.jl-izoh', q.e),
          me.gift && h('p.jl-sovga', ikon('uchqun', { o: 16 }), 'Sovg‘a: ' + (PU_NOM[me.gift]?.[0] || me.gift)),
          h('p.jl-orin', urin >= 0 ? urin + 1 + '-o‘rin · ' + me.s + ' ball' : me.s + ' ball'),
        ),
      );
    }
    if (s.ph === 'end') return yakun(s);
  }
  async function javob(j) {
    if (tanlov === st.i) return;
    tanlov = st.i;
    for (const b of maydon.querySelectorAll('.o-jav')) b.disabled = true;
    const r = await api('live.ans', { code: kod, pid, j });
    if (r.again) {
      tanlov = null;
      kalitChiz = '';
      st.me = { ...st.me, u: { ...(st.me.u || {}), cut: r.cut } };
      return savolXona(st);
    }
    kalitChiz = '';
    yangila();
  }
  async function kuch(key) {
    const r = await api('live.pu', { code: kod, pid, k: key });
    if (r.err) return;
    kalitChiz = '';
    yangila();
  }

  /* --- zanjir xonasi: o'yin mijozda, javoblar live.hit --- */
  async function zanjir(s) {
    const me = s.me || {};
    if (s.ph === 'lobby') {
      const k = 'l' + (s.board || []).length;
      if (k !== kalitChiz) ((kalitChiz = k), mount(maydon, kutish('Ustoz o‘yinni boshlashini kuting', (s.board || []).map(x => x.n), s.chain)));
      return;
    }
    if (s.ph === 'end') return yakun(s);
    if (s.ph === 'gap') {
      const k = 'g' + s.st + Math.ceil(s.left / 1000);
      if (k === kalitChiz) return;
      kalitChiz = k;
      tozala();
      return mount(maydon, h('div.jl-xabar', h('h1', 'Oraliq reyting'), h('p', 'Keyingi o‘yin ' + Math.ceil(s.left / 1000) + ' soniyadan keyin'), jadval(s.board, S.ism)));
    }
    // play
    if (me.d) {
      const k = 'd' + s.st;
      if (k !== kalitChiz) ((kalitChiz = k), tozala(), mount(maydon, h('div.jl-xabar', h('div.imt-kutish__aylana'), h('h1', 'Barakalla!'), h('p', 'Boshqalar tugatishini kuting.'), jadval(s.board, S.ism))));
      return;
    }
    if (oyinBosqich === s.st) return; // o'yin davom etmoqda
    oyinBosqich = s.st;
    kalitChiz = 'p' + s.st;
    tozala();
    const { k: key, n } = s.chain[s.st];
    if (!D) {
      mount(maydon, h('div.o-yuklash', h('div.imt-kutish__aylana'), h('p', 'Savollar tayyorlanmoqda…')));
      const L = (await apiGet('oyinlar', {}, { ttl: 3600_000 })).list || [];
      D = { q: [], p: [], t: [], w: [], o: [], i: {} };
      const kerak = [...new Set(s.chain.map(x => x.k))];
      for (const set of s.sets || []) {
        const [fan, ...t] = set.split('-');
        const tur = new Set(L.filter(g => g.fan + '-' + g.t === set).map(g => g.type));
        const d = await yukla({ id: set, fan, t: t.join('-'), tur }, new Map(), kerak);
        for (const x of ['q', 'p', 't', 'w', 'o']) D[x].push(...d[x]);
      }
    }
    const take = (t, m) => {
      const a = D[t];
      const out = [];
      for (let j = 0; a.length && j < m; j++) {
        const c = D.i[t] || 0;
        out.push(a[c % a.length]);
        D.i[t] = c + 1;
      }
      return out;
    };
    const sahna = h('div.o-sahna-ichi');
    mount(maydon, h('div.jl-bosqich', h('span.o-chip', "O'yin ", s.st + 1, ' / ', s.chain.length, ' · ', mex(key)?.nom || key)), sahna);
    const X = {
      el: sahna,
      later: (fn, ms) => {
        const t = setTimeout(() => (taymerlar.delete(t), sahna.isConnected && fn()), ms);
        taymerlar.add(t);
      },
      tick: (fn, ms) => {
        const t = setInterval(() => (sahna.isConnected ? fn() : clearInterval(t)), ms);
        taymerlar.add(t);
      },
      take,
      hit: g => {
        maydon.classList.remove('o-hit--ok', 'o-hit--xato');
        void maydon.offsetWidth;
        maydon.classList.add(g ? 'o-hit--ok' : 'o-hit--xato');
        api('live.hit', { code: kod, pid, st: s.st, ok: g ? 1 : 0 }).then(r => r.ok && (ballEl.textContent = r.s + ' ball'));
      },
      fin: () => {
        tozala();
        api('live.fin', { code: kod, pid, st: s.st }).then(() => ((kalitChiz = ''), yangila()));
        mount(maydon, h('div.jl-xabar', h('div.imt-kutish__aylana'), h('h1', 'Bosqich tugadi'), h('p', 'Natijalar yig‘ilmoqda…')));
      },
    };
    MEX[key](X, n || TALAB[key][1]);
  }

  function yakun(s) {
    if (kalitChiz === 'end') return;
    kalitChiz = 'end';
    stop();
    sessionStorage.removeItem(kalit);
    document.documentElement.classList.remove('toliq-ekran');
    const urin = (s.board || []).findIndex(x => x.n === S.ism);
    mount(
      ildiz,
      h(
        'div.sahifa.imt-natija',
        sarlavha({ yol: YOL, nom: 'Natija: ' + (s.title || 'Jonli o‘yin') }),
        h('section.karta.imt-ball', h('div.imt-ball__halqa', { style: { '--f': urin >= 0 ? Math.max(5, 100 - urin * 10) : 0 } }, h('strong', urin >= 0 ? urin + 1 + '' : '—'), h('span', 'o‘rin')), h('div.imt-ball__matn', h('h2.h2', urin === 0 ? 'G‘olib!' : 'O‘yin tugadi'), h('p', (s.me?.s || 0) + ' ball'), h('div.imt-ball__amal', tugma('Bosh sahifa', { href: '/' }), tugma('Boshqa kod', { href: '/kod', tur: 'oq' })))),
        h('section.karta.imt-tahlil-blok', h('h2.h3', 'Reyting'), jadval(s.board, S.ism)),
        s.mine?.length
          ? h('section.karta.imt-tahlil-blok', h('h2.h3', 'Xatolaringiz'), h('ol.imt-tahlil', s.mine.map(x => h('li.imt-tahlil__qator.imt-tahlil__qator--xato', h('div.imt-tahlil__ichi', h('p.imt-tahlil__savol', x.q), h('p.imt-tahlil__togri', "To'g'ri javob: ", h('strong', x.w || x.o?.[x.c])), x.e && h('p.imt-tahlil__izoh', x.e))))))
          : null,
      ),
    );
  }

  const chiqdi = () => document.hidden && st?.ph === 'q' && api('live.exit', { code: kod, pid });
  document.addEventListener('visibilitychange', chiqdi);
  mount(maydon, h('div.o-yuklash', h('div.imt-kutish__aylana'), h('p', 'Xonaga ulanmoqda…')));
  await yangila();
  soroq = setInterval(() => (ildiz.isConnected ? yangila() : (stop(), document.removeEventListener('visibilitychange', chiqdi))), 1500);
  return { title: 'Jonli o‘yin', node: ildiz };
}

function kutish(matn, ismlar = [], chain) {
  return h(
    'div.jl-xabar',
    h('div.imt-kutish__aylana'),
    h('h1', 'Siz o‘yindasiz!'),
    h('p', matn),
    chain && h('p.jl-izoh', chain.map(x => mex(x.k)?.nom || x.k).join(' → ')),
    ismlar.length ? h('ul.jl-ismlar', ismlar.slice(0, 40).map(n => h('li', n))) : null,
  );
}

function jadval(board = [], men) {
  return h(
    'ol.jl-jadval',
    board.slice(0, 10).map((x, i) => h('li', { class: x.n === men ? 'jl-jadval--men' : '' }, h('span.jl-jadval__o', String(i + 1)), h('span.jl-jadval__n', x.n), x.t != null ? h('small', x.t + 1 + '-jamoa') : null, h('strong', String(x.s)))),
  );
}

/* ================= 3. Oq doska (X8) + boshqaruv ================= */
async function doskaSahifa(kod) {
  const ildiz = h('div.jl-doska');
  document.documentElement.classList.add('toliq-ekran');
  let st = null;
  let kalitChiz = '';
  let soroq = null;
  const stop = () => clearInterval(soroq);
  const havola = location.origin + '/jonli/' + kod;

  async function keyingi(e) {
    const b = e?.currentTarget;
    if (b) b.disabled = true;
    const r = await api('web.live.next', { ...auth(), code: kod });
    if (b) b.disabled = false;
    if (r.err) return mount(ildiz.querySelector('.jl-doska__xato') || ildiz, h('p.imt-ogoh', xm(r.err)));
    kalitChiz = '';
    yangila();
  }

  async function yangila() {
    if (!ildiz.isConnected) return stop();
    const s = await api('live.state', { code: kod, host: 1, ...auth() });
    if (s.err) {
      stop();
      return mount(ildiz, h('div.sahifa', bosh({ ikonka: 'qr', nom: 'Xona topilmadi', matn: xm(s.err), amal: tugma('Yangi xona', { href: '/jonli/yangi' }) })));
    }
    st = s;
    chiz(s);
  }

  function boshqaruv(s) {
    const zan = s.mode === 'chain';
    const matn = s.ph === 'lobby' ? 'Boshlash' : s.ph === 'end' ? null : zan ? (s.ph === 'play' ? 'Bosqichni yopish' : 'Keyingi o‘yin') : s.ph === 'q' ? 'Javobni ochish' : s.i + 1 < s.n ? 'Keyingi savol' : 'Yakunlash';
    return h(
      'div.jl-boshqaruv',
      h('button.jl-chiq', { type: 'button', onclick: () => (stop(), bor('/studiya')), 'aria-label': 'Doskadan chiqish' }, ikon('yop', { o: 20 })),
      h('div.jl-kod', h('span', 'Kod'), h('strong', kod.slice(0, 3) + ' ' + kod.slice(3))),
      h('span.jl-boshqaruv__nom', s.title),
      matn ? tugma(matn, { onclick: keyingi, ikonka: 'strelka' }) : tugma('Yangi o‘yin', { href: '/jonli/yangi' }),
    );
  }

  function chiz(s) {
    const k = [s.ph, s.i, s.st, (s.board || []).length, s.ph === 'gap' ? Math.ceil(s.left / 1000) : '', s.mode === 'chain' && s.ph === 'play' ? JSON.stringify(s.board.map(x => x.ss + ':' + x.d)) : '', s.ph === 'q' ? (s.board || []).filter(x => x.ok + x.no > s.i).length : ''].join('|');
    if (k === kalitChiz) return;
    kalitChiz = k;
    const pl = s.board || [];
    let tana;
    if (s.ph === 'lobby')
      tana = h(
        'div.jl-lobby',
        h('p.jl-lobby__u', 'Telefoningizda oching: ', h('strong', location.host + '/kod'), ' va kodni yozing'),
        h('div.jl-katta-kod', kod.slice(0, 3) + ' ' + kod.slice(3)),
        h('p.jl-lobby__s', pl.length + ' ta o‘yinchi'),
        h('ul.jl-ismlar.jl-ismlar--katta', pl.map(x => h('li', x.n))),
        h('p.kz-izoh', havola),
      );
    else if (s.mode === 'chain') {
      const bos = s.chain[s.st] || {};
      tana =
        s.ph === 'end'
          ? podium(s, pl)
          : h(
              'div.jl-zanjir',
              h('div.jl-zanjir__bosh', h('span.o-chip', "O'yin " + (s.st + 1) + ' / ' + s.chain.length), h('h1', s.ph === 'gap' ? 'Oraliq reyting' : mex(bos.k)?.nom || bos.k), s.ph === 'gap' && h('p', 'Keyingi o‘yin ' + Math.ceil(s.left / 1000) + ' soniyadan keyin')),
              s.ph === 'play' && h('p.jl-lobby__s', pl.filter(x => x.d).length + ' / ' + pl.length + ' tugatdi'),
              jadval(pl),
            );
    } else if (s.ph === 'q' || s.ph === 'rev') {
      const q = s.q || {};
      const javobN = pl.filter(x => x.ok + x.no > s.i).length;
      tana = h(
        'div.jl-savol',
        h('div.jl-savol__bosh', h('span.o-chip', s.i + 1 + ' / ' + s.n), s.ph === 'q' && s.ends ? soat(s.ends) : null, h('span.o-chip', javobN + ' javob')),
        h('p.jl-savol__matn', q.q),
        q.o ? h('div.o-javoblar.jl-javoblar', q.o.map((o, j) => h('div.o-jav', { class: 'o-k' + (j % 4) + (s.ph === 'rev' ? (j === q.c ? ' o-jav--togri' : ' o-jav--sokin') : '') }, shakl(j), h('span', o)))) : h('p.jl-katta-kod', s.ph === 'rev' ? q.w : '_ '.repeat(q.len || 5)),
        s.ph === 'rev' && q.e ? h('p.jl-izoh', q.e) : null,
        s.ph === 'rev' ? jadval(pl) : null,
      );
    } else if (s.ph === 'end') tana = podium(s, pl);
    mount(ildiz, boshqaruv(s), h('div.jl-doska__xato'), h('main.jl-doska__tana', tana));
  }

  function soat(ends) {
    const el = h('span.o-chip.jl-soat');
    const t = setInterval(() => (el.isConnected ? (el.textContent = Math.max(0, Math.ceil((ends - Date.now()) / 1000)) + ' s') : clearInterval(t)), 250);
    el.textContent = Math.max(0, Math.ceil((ends - Date.now()) / 1000)) + ' s';
    return el;
  }

  function podium(s, pl) {
    const uch = pl.slice(0, 3);
    return h(
      'div.jl-yakun',
      h('h1', 'G‘oliblar'),
      h('div.jl-podium', [1, 0, 2].map(i => uch[i] && h('div.jl-podium__u', { class: 'jl-podium__u--' + (i + 1) }, h('strong', uch[i].n), h('span', uch[i].s + ' ball'), h('div.jl-podium__t', String(i + 1))))),
      jadval(pl),
      s.hard?.length ? h('section.jl-qiyin', h('h2.h3', 'Eng ko‘p adashilgan savollar'), h('ol', s.hard.map(x => h('li', x.q, h('small', ' · ' + x.n + ' kishi'))))) : null,
      s.rep?.hard?.length ? h('section.jl-qiyin', h('h2.h3', 'Eng qiyin savollar'), h('ol', s.rep.hard.map(x => h('li', x.q || '', h('small', ' · ' + x.p + '% to‘g‘ri'))))) : null,
      s.rep?.rows?.some(x => x.f) ? h('p.kz-izoh', 'Savol paytida ilovadan chiqqanlar: ' + s.rep.rows.filter(x => x.f).map(x => x.n + ' (' + x.f + ')').join(', ')) : null,
      h('div.imt-ball__amal', tugma('Yangi o‘yin', { href: '/jonli/yangi' }), tugma('Studiya', { href: '/studiya', tur: 'oq' })),
    );
  }

  await yangila();
  soroq = setInterval(yangila, 1500);
  return { title: 'Jonli o‘yin doskasi', node: ildiz };
}
