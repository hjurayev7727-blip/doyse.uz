// Jonli o'yin — yangi dizaynda (11.12.2026, X2/X8; eski #/live, #/ustoz/efir o'rniga).
// /jonli/yangi — xona ochish (ustoz yoki istalgan foydalanuvchi), /jonli/:kod — o'yinchi (telefon), /doska/:kod — oq doska + boshqaruv (proyektor va telefon pulti).
// Server o'zgarmaydi: web.live.new, live.join, live.state, live.ans, live.pu, live.exit, web.live.next; zanjir xonasi — live.hit, live.fin.
// Sahifalar v21-A; o'yin maydoni — Kahoot 4 rangi (mexanika.js shakllari) va harakat.
import { chal, oyinOvoz, musiqa, ovozYoqmi, ovozAlmashtir, qoshiqlarYukla } from '../core/ovoz.js';
import './imtihon.css';
import './oyin.css';
import './jonli.css';
import { slaydKorinish, mp4Url, sertifikat } from './maruza-slayd.js';
import './efir.css';
import './doska.css';
import './doska-oyin.css';
import '@fontsource-variable/fredoka/wght.css';
import './doska-vau.css';
import { sahna, jamoala, mexSahna, sahnaNomi, sahnaRangi, MEX_SAHNA, reytingPanel, avatar, taymer, konfetti, SAHNALAR } from './doska-sahna.js';
import { sahna3d, tel3d, SAHNA_3D } from './doska-3d.js';
import { QAH_RANG, QAH_KALIT, qahSaqlangan } from '../oyin/qahramon.js';
import { h, mount, son, append } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma, xabarnoma } from '../ui/komponent.js';
import { xatoTugma } from '../ui/ishonch.js';
import { ikon } from '../ui/ikon.js';
import { MEX, TALAB, TAYYOR } from '../oyin/mexanika.js';
import { shakl } from '../oyin/shakl.js';
import { MEXANIKA } from '../data/katalog.js';
import { yukla } from './oyin.js';
import { renderSVG } from 'uqr';
import { temaQo } from './doska-tema.js';
import { ozFon } from './doska-tema.js';
import { harakatli, yolda } from '../oyin/yolda.js';
import { javobMaydon, taxta, poygaQator } from './doska-turlar.js';
import { telTartib } from '../oyin/telTartib.js';
import { telYaqin } from '../oyin/telYaqin.js';
import { transportOyna, transportRasm } from '../ui/transport.js';
import { oyinJavob, telefonOyin, OYIN_QOIDA, oyinIchi, ishtirokchiPoyga, ipTuri, telefonSahna } from './doska-oyinjavob.js';
import { sozlamaPanel, oyinchilarPanel } from './doska-sozlama.js';
import { dgHub, dgQoshimcha, dgFon, dgRoyxat, dgTozala, DOSKA_OYIN, jNom, jRang } from './doska-oyinlar.js';
import { bayrammi, girlyanda, salyut } from '../core/bayram.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];
const mex = k => MEXANIKA.find(x => x.id === k);
const savolSoni = b => b.n || TALAB[b.k]?.[1] || 6;
const XATO = {
  code: 'Bunday kod topilmadi yoki o‘yin tugagan.',
  member: 'Bu xona guruh a’zolari uchun.',
  name: 'Ismingizni yozing.',
  type: 'Tanlangan mavzuda savollar yetarli emas.',
  busy: 'Bu guruhda boshqa jonli o‘yin ochiq.',
  role: 'Bu guruhga xona ochish huquqingiz yo‘q.',
  own: 'Bu xona sizniki emas.',
  coins: 'Coin yetarli emas.',
  ban: 'Ustoz sizni bu xonadan chiqargan.',
  late: 'O‘yin boshlangan — keyingisida qo‘shilasiz.',
};
const xm = e => XATO[e] || xatoMatni(e);
// 16.12 (talabalar: «savol telefonga sekin keladi, javobni bossa natija chiqmaydi»): sinfdagi sekin yoki uzilib qolgan internetda
// so'rov javobsiz osilib qolmasin — 8 soniyada bekor qilinadi ({ err: 'abort' }), keyingi so'rov qayta yuboriladi
const apiT = (a, b, ms = 8000) => {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  return api(a, b, { signal: c.signal }).finally(() => clearTimeout(t));
};
const auth = () => ({ token: S.token, stok: S.stok });
const PU_NOM = { ff: ['50/50', 'Ikki noto‘g‘ri javob olib tashlanadi'], x2: ['×2', 'Shu savolga ikki karra ball'], sh: ['2-imkon', 'Adashsangiz yana bir urinish'] };


export default async function jonli({ p, path }) {
  const doska = path.startsWith('/doska/');
  const kod = String(p.kod || '');
  if (kod === 'yangi') return (await import('./jonli-yangi.js')).default();
  const nom = doska ? 'Jonli o‘yin doskasi' : 'Jonli o‘yin';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak("Jonli o'yinga qo'shilish")) };
  if (!/^\d{6}$/.test(kod)) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), bosh({ ikonka: 'qr', nom: 'Kod noto‘g‘ri', matn: '6 ta raqamdan iborat kodni yozing.', amal: tugma('Kod bilan kirish', { href: '/kod' }) })) };
  return doska ? doskaSahifa(kod) : oyinchi(kod);
}

/* ================= 2. O'yinchi (telefon) ================= */
async function oyinchi(kod) {
  const kalit = 'dy_lv_' + kod;
  let pid = sessionStorage.getItem(kalit);
  let title = '';
  if (!pid) {
    // 16.12: sekin internetda kirish so'rovi osilib qolmasin — 3 martagacha qayta (server bir xil ism uchun o'sha o'yinchini qaytaradi)
    let j;
    for (let u = 0; u < 3; u++) if (!['net', 'abort', 'srv'].includes((j = await apiT('live.join', { code: kod, ...auth(), name: S.ism }, 6000)).err)) break;
    // S10: mehmon kira olmaydi — kirish sahifasiga, qaytib shu kodga
    if (j.err === 'auth') return { title: 'Jonli o‘yin', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Jonli o‘yin' }), kirishKerak('O‘yinga qo‘shilish')) };
    if (j.err) return { title: 'Jonli o‘yin', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Jonli o‘yin' }), bosh({ ikonka: 'qr', nom: 'Qo‘shilib bo‘lmadi', matn: xm(j.err), amal: tugma('Boshqa kod', { href: '/kod', tur: 'oq' }) })) };
    pid = j.pid;
    title = j.title;
    sessionStorage.setItem(kalit, pid);
  }
  const ildiz = h('div.o-ekran.jl');
  const maydon = h('div.o-maydon.jl-maydon');
  const nomEl = h('strong', title || 'Jonli o‘yin');
  const ballEl = h('span.jl-ball');
  // 16.12 (Sultan: «telefon o'yin rangida»): o'yin paytida tepada — o'yin nomi, o'rin va ball
  const kodEl = h('span', 'Kod ' + kod);
  const orinChip = h('span.jl-orin-chip', { hidden: true });
  let avEl = avatar(S.ism, 'ds-av--kichik');
  // M10 (14.12): telefonda o'z o'rni va doskadagi holati (jadval ko'rinadigan bosqichlarda)
  const orinEl = h('div.ds-orin', { hidden: true });
  const men = s => s.me?.n || S.ism; // ismdoshlar xonada raqam oladi («… 2»)
  function orin(s) {
    const B = s.board || [];
    const i = B.findIndex(x => x.n === men(s));
    orinChip.hidden = i < 0 || s.ph === 'lobby';
    if (i >= 0) orinChip.textContent = i + 1 + '-o‘rin';
    if (i < 0 || B.length < 2 || s.ph === 'lobby') return void (orinEl.hidden = true);
    const eng = Math.max(1, ...B.map(x => x.s || 0));
    const old = B[i - 1];
    orinEl.hidden = false;
    mount(orinEl, h('span', i + 1 + '-o‘rin / ' + B.length + (old ? ' · oldingizda ' + old.n + ' (+' + son(Math.max(0, (old.s || 0) - (B[i].s || 0))) + ')' : ' · siz birinchisiz!')), h('span.ds-orin__iz', { style: { '--v': ((B[i].s || 0) / eng).toFixed(3) } }, h('i')));
  }
  const sahnaTel = telefonSahna();
  let t3 = null; // 22.12: o'z tezligida 3D Labirint/Qal'a — telefonda o'z qahramoni
  let qahYubor = '';
  document.documentElement.classList.add('toliq-ekran');
  mount(ildiz, h('header.o-yuqori', h('button.o-yop', { type: 'button', 'aria-label': 'Chiqish', onclick: () => (stop(), bor('/')) }, ikon('yop', { o: 20 })), avEl, h('div.o-yuqori__nom', nomEl, kodEl), orinChip, ballEl, bayrammi() ? girlyanda(16) : null), orinEl, maydon, sahnaTel.node);

  let st = null;
  let sahnaBall = 0;
  // 17.12 (Sultan: «telda zoom bo'lsin»): savol va javob matni o'lchami — telefonda eslab qolinadi
  const ZOOM = [0.85, 1, 1.2, 1.45];
  const zoomQoy = n => {
    ildiz.dataset.zoom = String(n);
    ildiz.style.setProperty('--zm', String(ZOOM[n]));
    for (const b of maydon.querySelectorAll('.jl-zoom__b')) b.disabled = +b.dataset.d < 0 ? n === 0 : n === ZOOM.length - 1;
  };
  let zoomN = 1;
  try {
    const z = Number(localStorage.getItem('dy_tel_zoom') ?? 1);
    if (ZOOM[z]) zoomN = z;
  } catch {}
  zoomQoy(zoomN);
  const zoomTugma = d =>
    h(
      'button.jl-zoom__b',
      {
        type: 'button',
        'data-d': String(d),
        'aria-label': d < 0 ? 'Matnni kichraytirish' : 'Matnni kattalashtirish',
        disabled: d < 0 ? zoomN === 0 : zoomN === ZOOM.length - 1,
        onclick: () => {
          zoomQoy((zoomN = Math.min(ZOOM.length - 1, Math.max(0, zoomN + d))));
          try {
            localStorage.setItem('dy_tel_zoom', String(zoomN));
          } catch {}
        },
      },
      d < 0 ? 'A−' : 'A+',
    );
  let jadval = []; // savol paytida server jadval bermaydi — oxirgisi saqlanadi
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

  // 16.12 (talabalar: «savol sekin keladi»): sekin tarmoqda so'rovlar bir-birini kutmaydi, lekin kech kelgan eski javob
  // yangi holatni bosib ketmaydi; javob yuborilishidan oldin ketgan so'rovning holati ham chizilmaydi
  let sorovN = 0;
  let chizilganN = 0;
  let javobDavr = 0;
  async function yangila() {
    if (!ildiz.isConnected && st) return stop(); // birinchi chizish — sahifa ulanmasdan oldin
    const n = ++sorovN;
    const davr = javobDavr;
    const s = await apiT('live.state', { code: kod, pid }, 6000);
    if (n < chizilganN || davr !== javobDavr) return;
    chizilganN = n;
    if (s.err === 'code') {
      sessionStorage.removeItem(kalit);
      stop();
      return mount(maydon, h('div.jl-xabar', h('h1', 'O‘yin tugadi'), h('p', 'Bu xona yopilgan.'), h('button.o-katta', { type: 'button', onclick: () => bor('/') }, 'Bosh sahifa')));
    }
    if (s.err || dars.tugadi) return; // dars yakunlangach kechikib kelgan javob shaxsiy natijani bosib ketmasin
    if (s.chiq) return chiqarildi();
    if (kalitChiz === 'end' && s.ph !== 'end') ((kalitChiz = ''), (oyinBosqich = -1), (D = null), tozala()); // S1: xona yangi o'yin bilan qayta ochildi
    st = s;
    // L11 (14.12): telefon tepasi doskadagi sahna rangida
    ildiz.style.setProperty('--sahna', sahnaRangi(s.mode === 'chain' ? (s.chain?.[s.st] || {}).k : s.sc || 'arena'));
    // 16.12 (Sultan: «telefon o'yin rangida»): savol-javob xonasida telefon foni — o'yin rangi va muqovasi (doskadagi «vau» sahna kabi)
    const oyinda = !dars.faol && s.mode !== 'chain' && ['lobby', 'tan', 'q', 'rev'].includes(s.ph);
    const sk = SAHNALAR[s.sc]?.k || mexSahna(s.sc || 'arena');
    ildiz.classList.toggle('jl--oyin', oyinda);
    if (oyinda) ildiz.style.setProperty('--sahna-rasm', `url("/rasm/oyin/${sk}.webp")`);
    // 17.12: o'yin ichidagi javobli o'yinlarda tiniq fon va pastda o'yinchi + yaqin raqiblari
    if (s.board) jadval = s.board;
    // 17.12 (Sultan: «harakatlar javobni sotib qo'ymasin»): javob berilgach transport javob ochilguncha joyida turadi
    if (s.ph !== 'q' || s.me?.a == null) sahnaBall = s.me?.s || 0;
    const turi = oyinda && s.ph !== 'lobby' ? oyinIchi(sk) : '';
    for (const c of [...ildiz.classList]) if (c.startsWith('jl--ts-') && c !== 'jl--ts-' + turi) ildiz.classList.remove(c);
    if (turi) ildiz.classList.add('jl--ts-' + turi);
    sahnaTel.chiz(sk, turi && s.me && s.o?.pt !== 0 ? telYaqin(jadval, men(s), sahnaBall).map(x => (s.o?.ul === 0 ? { ...x, u: '' } : x)) : null);
    if (dars.faol) return; // dars bosqichi (kazus, taqdimot, javob) ekranda — o'yin chizilmaydi
    nomEl.textContent = oyinda ? sahnaNomi(s.sc || 'arena') : s.title || 'Jonli o‘yin';
    ballEl.textContent = s.me ? s.me.s + ' ball' : '';
    const av = avatar(men(s), 'ds-av--kichik');
    if (avEl.title !== av.title) (avEl.replaceWith(av), (avEl = av)); // laqab yoki ustoz tuzatgan ism — doskadagi belgi bilan bir xil
    orin(s);
    // 22.12 (Sultan karta: «ikkalasida ham»): telefonda savol ustida o'z qahramoni o'yin dunyosida yuradi
    const uch = s.mode !== 'chain' && s.o?.rj === 'self' && SAHNA_3D[s.sc] ? s.sc : '';
    if (uch && s.me) {
      const qh = qahSaqlangan();
      if (qh && s.me.qh !== qh && qahYubor !== qh) ((qahYubor = qh), api('live.qah', { code: kod, pid, qh }));
    }
    const uchKor = uch && s.ph === 'q' && s.me && !s.me.out;
    if (uchKor && !t3) {
      t3 = tel3d(uch);
      if (t3) maydon.before(t3.node);
    }
    ildiz.classList.toggle('jl--3d', !!(t3 && uchKor));
    if (t3 && uchKor) t3.yangila({ n: men(s), v: Math.min(1, (s.me.qi || 0) / (s.n || 1)), d: !!s.me.fin, s: s.me.s || 0, t: s.me.s || 0, qh: s.me.qh || qahSaqlangan() });
    pauzaOyna(ildiz, s.pz);
    s.mode === 'chain' ? zanjir(s) : savolXona(s);
  }

  // 16.12: ustoz chiqargan bo'lsa — xabar; pid eskirgan bo'lsa (ro'yxat yangilangan) — jimgina qayta kiradi
  async function chiqarildi() {
    sessionStorage.removeItem(kalit);
    const j = await api('live.join', { code: kod, ...auth(), name: S.ism });
    if (j.pid) return sessionStorage.setItem(kalit, (pid = j.pid));
    if (j.err !== 'ban') return;
    stop();
    clearInterval(darsT);
    orinEl.hidden = true;
    mount(maydon, h('div.jl-xabar', h('h1', 'Siz o‘yindan chiqarildingiz'), h('button.o-katta', { type: 'button', onclick: () => bor('/') }, 'Bosh sahifa')));
  }
  // 16.12: ball nimadan yig'ilgani — server hisoblagan tarkib
  let tar = null;
  const tarkib = t =>
    t && (t.tez || t.ser || t.kar > 1)
      ? h('p.jl-tarkib', [['Javob', t.asos], t.tez && ['Tezlik', '+' + t.tez], t.kar > 1 && ['Karra', '×' + t.kar], t.ser && ['Seriya', '+' + t.ser]].filter(Boolean).map(([n, v]) => h('span', n + ' ', h('b', String(v)))))
      : null;
  // 16.12 (Sultan: «telefon o'yin rangida»): to'g'ri/xato kartasi — katta belgi, olingan ball, yangi o'rin
  let oxir = null; // oxirgi javobda olingan ball: { i, d }
  const natija = (ok, sar, ichi, cls = '') =>
    h('div.jl-xabar.jl-natija' + cls, { class: ok ? 'jl-xabar--ok' : 'jl-xabar--xato' }, h('div.jl-belgi', ikon(ok ? 'tasdiq' : 'yop', { o: 56 })), h('h1', sar || (ok ? 'To‘g‘ri!' : 'Xato')), ...ichi);
  const plus = d => (d > 0 ? h('p.jl-plus', '+' + son(d) + ' ball') : null);
  function orinQator(s) {
    const B = s.board || [];
    const i = B.findIndex(x => x.n === men(s));
    const ball = son(s.me?.s || 0) + ' ball';
    if (i < 0) return [h('p.jl-orin', ball)];
    const old = B[i - 1];
    return [
      h('p.jl-orin.jl-orin--katta', h('b', i + 1 + '-o‘rin'), h('span', ball)),
      B.length > 1 ? h('p.jl-izoh.jl-oldin', old ? 'Oldingizda ' + old.n + ' · +' + son(Math.max(0, (old.s || 0) - (B[i].s || 0))) : 'Siz birinchisiz!') : null,
    ];
  }
  // 16.12: laqabli xonada o'yinchi laqabini o'zi tanlaydi
  function laqabMaydon(s) {
    if (s.o?.ism !== 'laqab') return null;
    const inp = h('input.kiritma', { maxlength: 24, autocomplete: 'off', placeholder: 'Boshqa laqab', 'aria-label': 'Laqab' });
    const ogoh = h('p.imt-ogoh', { role: 'status' });
    return h(
      'form.jl-laqab',
      {
        onsubmit: async e => {
          e.preventDefault();
          if (!inp.value.trim()) return;
          const r = await api('live.laqab', { code: kod, pid, n: inp.value.trim() });
          if (r.err) return void (ogoh.textContent = r.err === 'band' ? 'Bu laqab band.' : r.err === 'slow' ? 'Birozdan keyin urinib ko‘ring.' : 'Boshqa laqab tanlang.');
          yangila();
        },
      },
      h('div', inp, h('button.btn.btn--sariq', { type: 'submit' }, 'Saqlash')),
      ogoh,
    );
  }
  const kutOyna = s => kutish('Ustoz o‘yinni boshlashini kuting', (s.board || []).map(x => x.n), { chain: s.chain, men: men(s), jamoa: (s.me?.tm ?? s.me?.t) != null ? jamoaBelgi(s.me.tm ?? s.me.t) : null, laqab: laqabMaydon(s), ulov: s.o?.ul !== 0 && !(s.o?.rj === 'self' && SAHNA_3D[s.sc]) ? transportTugma(s) : null, qah: s.o?.rj === 'self' && SAHNA_3D[s.sc] ? qahTanlov(s) : null });

  // 22.12 (Sultan: «labirintda nega mashina tanlayapti»): 3D Labirint/Qal'ada transport yo'q — o'rniga qahramon.
  // 22.12 (Sultan karta: «o'quvchi qahramonini telefonda tanlaydi»): 3D Labirintda yigit/qiz, ikkalasida ham rang — doskada ham shu
  function qahTanlov(s) {
    const labirint = SAHNA_3D[s.sc] === 'maze';
    let qh = s.me?.qh || qahSaqlangan() || 'y' + (Math.abs([...men(s)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 8);
    const el = h('div.jl-qah');
    const qoy = async yangi => {
      qh = yangi;
      try {
        localStorage.setItem(QAH_KALIT, qh);
      } catch {}
      chiz();
      qahYubor = qh;
      await api('live.qah', { code: kod, pid, qh });
    };
    const chiz = () =>
      mount(
        el,
        h('p.jl-qah__sar', labirint ? 'Qahramoningiz' : 'Bayrog‘ingiz rangi'),
        labirint
          ? h(
              'div.jl-qah__jins',
              [
                ['y', '🧑‍🎓 Yigit'],
                ['q', '👩‍🎓 Qiz'],
              ].map(([k, n]) => h('button', { type: 'button', class: qh[0] === k ? 'on' : '', onclick: () => qoy(k + qh[1]) }, n)),
            )
          : null,
        h(
          'div.jl-qah__rang',
          QAH_RANG.map((r, i) => h('button', { type: 'button', 'aria-label': 'Rang ' + (i + 1), class: +qh[1] === i ? 'on' : '', style: { background: r }, onclick: () => qoy(qh[0] + i) })),
        ),
        h('p.jl-izoh', 'Doskada ham shu qahramon yuradi'),
      );
    chiz();
    return el;
  }

  // 17.12 (Sultan, do'kon 1A): kutish ekranida «Transportim» — tanlash/sotib olish shu yerda, keyin o'yinchi yozuvi yangilanadi
  function transportTugma(s) {
    const joriy = () => (s.board || []).find(x => x.n === men(s))?.u || s.me?.u || '';
    const tugmaEl = h('button.jl-transport', { type: 'button', onclick: () => och() });
    const belgila = u => mount(tugmaEl, u ? h('img', { src: transportRasm(u), alt: '' }) : h('img', { src: transportRasm('kart'), alt: '' }), h('span', u ? 'Transportim' : 'Transport tanlash'));
    belgila(joriy());
    async function och() {
      if (!S.stok) return bor('/coin/transport');
      const uy = await api('v33.home', { stok: S.stok });
      if (uy.err) return bor('/coin/transport');
      let D = uy;
      const oyna = h('div.tr-oyna', { role: 'dialog', 'aria-label': 'Transportim' });
      const chiz = () =>
        mount(
          oyna,
          h('header', h('b', 'Transportim · ', son(D.coins ?? 0), ' coin'), h('button.dz-x', { type: 'button', 'aria-label': 'Yopish', onclick: () => oyna.remove() }, ikon('yop', { o: 20 }))),
          transportOyna({ own: D.own || [], ul: D.ul || '', amal }),
        );
      async function amal(x, tur, e) {
        const btn = e.currentTarget;
        btn.disabled = true;
        if (tur === 'ol' && (D.coins ?? 0) < x.p) return void (xabarnoma('Coin yetarli emas: yana ' + son(x.p - (D.coins ?? 0)) + ' coin kerak', 'xato'), (btn.disabled = false));
        const r = tur === 'ol' ? await api('shop.buy', { stok: S.stok, id: x.id }) : await api('shop.equip', { stok: S.stok, ul: tur === 'yech' ? '' : x.id });
        if (r.err) return void (xabarnoma(r.err === 'coins' ? 'Coin yetarli emas' : 'Amal bajarilmadi', 'xato'), (btn.disabled = false));
        if (tur === 'ol') await api('shop.equip', { stok: S.stok, ul: x.id });
        const yangi = await api('v33.home', { stok: S.stok });
        if (!yangi.err) D = yangi;
        const u = (await api('live.ulov', { code: kod, pid }))?.u || '';
        belgila(u);
        chiz();
        xabarnoma(tur === 'yech' ? 'O‘yinning o‘z transporti qaytdi' : x.n + ' — poygada shu bilan yurasiz', 'ok');
      }
      chiz();
      document.body.append(oyna);
    }
    return tugmaEl;
  }

  // 15.12: yangi o'yin oldidan 5 soniya — nomi va qoidasi
  function tanish(s) {
    if (kalitChiz === 'tan' + s.nom) return;
    kalitChiz = 'tan' + s.nom;
    tanlov = null;
    mount(maydon, h('div.jl-xabar.jl-tan', h('p.jl-izoh', 'Keyingi:'), h('h1', s.nom || s.title), h('p', oyinQoidasi(s)), sanoq(s.tanEnds)));
  }

  /* --- savol-javob xonasi --- */
  let tanlov = null;
  let kesilgan = [];
  let savolQ = '';
  function savolXona(s) {
    // 15.12: ustoz keyingi bosqichga o'tsa xona shu kodda 0-savoldan boshlanadi — raqam bir xil, savol boshqa
    if (s.ph === 'q' && s.q && s.q.q !== savolQ) ((savolQ = s.q.q), (tanlov = null), (kalitChiz = ''));
    if (kalitChiz === 'javob' + s.i && s.ph === 'q') return; // S4: to'g'ri/xato ekrani 1,5 s turadi
    const me = s.me || {};
    if (s.ph === 'tan') return tanish(s);
    const k = [s.ph, s.i, s.pz, me.a, JSON.stringify(me.u || {}), JSON.stringify(me.pu || {}), '', s.nav, JSON.stringify(s.cut || []), me.fin, s.o?.tema, s.o?.pu, me.n, s.ph === 'lobby' ? me.tm : '', s.champ?.n, me.out].join('|');
    if (k === kalitChiz) return void (s.ph === 'lobby' && kutYangila(maydon, (s.board || []).map(x => x.n)));
    kalitChiz = k;
    temaQo(ildiz, s.o?.tema || 'doyse'); // N5: telefon ham doska temasida
    if (s.ph === 'lobby') return mount(maydon, kutOyna(s));
    // B-tur: savol taxtasi va dars doskasi markazi — ustoz doskada tanlaydi
    // 17.12 (Duel turnir): chempion — sertifikat; turnirdan chiqqan — tomoshabin
    if (s.champ) return mount(maydon, s.champ.n === me.n ? h('div.jl-sert', konfetti(40), sertifikat(s.champ.n, s.champ.t || s.title)) : h('div.jl-xabar', h('div.jl-belgi', ikon('kubok', { o: 56 })), h('h1', 'Chempion: ' + s.champ.n), h('p', 'Doskaga qarang')));
    if (me.out && s.ph === 'q') return mount(maydon, h('div.jl-xabar', h('div.jl-belgi', ikon('naushnik', { o: 56 })), h('h1', 'Siz tomoshabinsiz'), h('p', (s.tur || 'Bu bosqich') + ': keyingi bosqichga o‘tganlar bellashmoqda. Doskani kuzating.')));
    if (s.ph === 'tx' || s.ph === 'dg') return mount(maydon, h('div.jl-xabar.jl-doskaga', h('div.jl-belgi', ikon(s.ph === 'tx' ? 'grafik' : 'kubok', { o: 56 })), h('h1', 'Doskaga qarang'), me.tm != null ? jamoaBelgi(me.tm) : null));
    if (s.ph === 'q' && me.fin) return mount(maydon, h('div.jl-xabar.jl-xabar--ok', h('div.jl-belgi', ikon('kubok', { o: 56 })), h('h1', 'Marraga yetdingiz!'), h('p.jl-orin', me.s + ' ball')));
    if (s.ph === 'q') {
      const q = s.q;
      if (!q) return mount(maydon, h('div.jl-xabar', h('div.imt-kutish__aylana')));
      // B6/B14: navbat boshqa jamoada
      if (s.nav != null && me.tm !== s.nav) return mount(maydon, h('div.jl-xabar', h('div.jl-belgi', ikon('soat', { o: 56 })), h('h1', 'Navbat'), jamoaBelgi(s.nav)));
      if (me.a != null) return mount(maydon, h('div.jl-xabar', h('div.imt-kutish__aylana'), h('h1', 'Javob qabul qilindi'), h('p', 'Javob ochilishini kuting.')));
      kesilgan = [...(me.u?.cut || []), ...(s.cut || [])];
      // 16.12 (Sultan, 12-karta: «doskasiz ham savol va javoblarni ko'ra olsin»): telefonda savol va javob matni doim chiqadi
      const matnEl = h('p.o-savol__matn', q.q);
      if ((q.p ?? s.o?.pt) === 2 && s.qp == null) matnEl.prepend(h('span.o-chip.ds-x2', '×2'), ' ');
      const tur = q.tur || (q.len ? 'yoz' : '');
      if (tur === 'sl' || tur === 'tr' || tur === 'bu') return mount(maydon, yangiTur(q, tur, matnEl));
      if (q.len) {
        const inp = h('input.kiritma.jl-soz', { maxLength: q.len, autocomplete: 'off', 'aria-label': 'So‘z', placeholder: '_ '.repeat(q.len).trim() });
        const yub = async () => {
          const r = await api('live.ans', { code: kod, pid, w: inp.value });
          if (r.no) (inp.classList.add('jl-soz--xato'), setTimeout(() => inp.classList.remove('jl-soz--xato'), 600));
          else ((kalitChiz = ''), yangila());
        };
        return mount(maydon, h('div.o-savol', matnEl, h('p.jl-izoh', q.len + ' harf'), inp, h('button.o-katta', { type: 'button', onclick: yub }, 'Yuborish')));
      }
      // N11: jamoa hamkorligi — har a'zoga variantlarning bir qismi
      const ko = me.ko ? new Set(me.ko) : null;
      // 17.12 (Sultan: «yashil deb aytib qo'yishi mumkin»): har telefonda javoblar tartibi va rangi o'zicha —
      // pid + savol bo'yicha doimiy (qayta chizilganda o'zgarmaydi); serverga asl raqam (j) ketadi
      const tartib = telTartib(q.o, pid + '|' + s.i + '|' + (q.q || ''));
      const tug = tartib.map((j, r) =>
        ko && !ko.has(j)
          ? h('div.o-jav.jl-yashirin', { class: 'o-k' + (r % 4) }, shakl(r), h('span', ikon('odamlar', { o: 18 })))
          : h('button.o-jav', { type: 'button', class: 'o-k' + (r % 4), disabled: kesilgan.includes(j), onclick: e => javob(j, e.currentTarget) }, shakl(r), h('span', q.o[j])),
      );
      const pu = me.pu ? h('div.jl-pu', Object.entries(PU_NOM).map(([key, [n, iz]]) => h('button.jl-pu__b', { type: 'button', title: iz, disabled: !!me.u?.[key], onclick: () => kuch(key) }, h('strong', n), h('small', me.pu[key] > 0 ? '×' + me.pu[key] : (me.narx || 15) + ' coin')))) : null;
      const chiziq = h('i');
      const node = h('div.o-savol', matnEl, ko ? h('p.jl-izoh', ikon('odamlar', { o: 16 }), ' Jamoadoshlar bilan maslahatlashing') : null, h('div.jl-zoom', zoomTugma(-1), s.ends ? h('div.o-taymer', chiziq) : h('i'), zoomTugma(1)), h('div.o-javoblar' + (q.o.length === 2 ? '.jl-ikki' : '') + (q.o.some(x => String(x).length > 26) ? '.jl-bir' : '') + telefonOyin(SAHNALAR[s.sc]?.k || s.sc), tug), s.o?.pu === 0 ? null : pu);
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
      if (q.tur === 'so' || q.tur === 'bu') return mount(maydon, h('div.jl-xabar', h('div.jl-belgi', ikon('chat', { o: 56 })), h('h1', me.a != null ? 'Fikringiz qabul qilindi' : 'Javob berilmadi'), h('p', 'Natija doskada')));
      if (q.tur === 'sl' || q.tur === 'tr') {
        const ok = q.tur === 'tr' ? me.a === 1 : me.a?.v != null && Math.abs(me.a.v - q.v) <= (q.tol || 0);
        return mount(maydon, natija(ok, me.a == null ? 'Javob berilmadi' : '', [oxir?.i === s.i ? plus(oxir.d) : null, me.a != null && tar?.i === s.i ? tarkib(tar) : null, ...orinQator(s), q.tur === 'sl' ? h('p', 'To‘g‘ri javob: ', h('strong', String(q.v))) : h('ol.jl-tr-javob', (q.to || []).map(x => h('li', x)))]));
      }
      const ok = q.w ? me.a === 1 : me.a === q.c;
      return mount(
        maydon,
        natija(ok, me.a == null ? 'Javob berilmadi' : '', [
          ok && oxir?.i === s.i ? plus(oxir.d) : null,
          ok && tar?.i === s.i ? tarkib(tar) : null,
          ...orinQator(s),
          h('p.jl-togri', 'To‘g‘ri javob: ', h('strong', q.w || q.o?.[q.c] || '')),
          q.e && h('p.jl-izoh', q.e),
          me.gift && h('p.jl-sovga', ikon('uchqun', { o: 16 }), 'Sovg‘a: ' + (PU_NOM[me.gift]?.[0] || me.gift)),
          kirganmi() && xatoTugma({ q: q.q }),
        ]),
      );
    }
    if (s.ph === 'end') return yakun(s);
  }
  // B15: jamoa belgisi (rang + nom)
  function jamoaBelgi(t) {
    return h('span.jl-jamoa', { style: { background: jRang(t) } }, jNom(st || {}, t));
  }
  // N6: shkala, tartiblash, so'z buluti — telefonda
  function yangiTur(q, tur, matnEl) {
    const yubor = async body => {
      if (tanlov === st.i) return;
      tanlov = st.i;
      const r = await javobYubor(body);
      if (r.err) return void (tanlov = null);
      tar = r.tar ? { ...r.tar, i: st.i } : null;
      oxir = { i: st.i, d: r.d || 0 };
      if (r.right != null) {
        kalitChiz = 'javob' + st.i;
        if (r.s != null) ballEl.textContent = r.s + ' ball';
        mount(maydon, natija(r.right, !r.right && r.d ? 'Yaqin!' : '', [plus(r.d), tarkib(tar)], '.jl-xabar--tez'));
        return setTimeout(() => ((kalitChiz = ''), yangila()), 1500);
      }
      kalitChiz = '';
      yangila();
    };
    if (tur === 'sl') {
      const mn = q.mn ?? 0;
      const mx = q.mx ?? 100;
      const son = h('output.jl-sl__son', String(Math.round((mn + mx) / 2)));
      const inp = h('input.jl-sl', { type: 'range', min: mn, max: mx, step: mx - mn > 200 ? 1 : mx - mn <= 10 ? 0.5 : 1, value: (mn + mx) / 2, 'aria-label': 'Qiymat', oninput: e => (son.textContent = e.target.value) });
      return h('div.o-savol', matnEl, son, inp, h('div.jl-sl__chet', h('span', String(mn)), h('span', String(mx))), h('button.o-katta', { type: 'button', onclick: () => yubor({ v: Number(inp.value) }) }, 'Yuborish'));
    }
    if (tur === 'tr') {
      // bosib tartiblash: bosilgan tartibda raqam oladi
      const ord = [];
      const tug = q.o.map((o, j) => h('button.o-jav.jl-tr', { type: 'button', class: 'o-k' + (j % 4), onclick: e => (ord.includes(j) ? ord.splice(ord.indexOf(j), 1) : ord.push(j), chizT()) }, h('b.jl-tr__n'), h('span', o)));
      const yub = h('button.o-katta', { type: 'button', disabled: true, onclick: () => yubor({ ord }) }, 'Yuborish');
      const chizT = () => {
        tug.forEach((b, j) => (b.querySelector('.jl-tr__n').textContent = ord.includes(j) ? String(ord.indexOf(j) + 1) : ''));
        yub.disabled = ord.length !== q.o.length;
      };
      return h('div.o-savol', matnEl, h('p.jl-izoh', ikon('strelka', { o: 16 }), ' 1 → ', q.o.length), h('div.jl-tr-royxat', tug), yub);
    }
    const inp = h('input.kiritma.jl-soz', { maxLength: 30, autocomplete: 'off', 'aria-label': 'So‘z', placeholder: '…' });
    return h('div.o-savol', matnEl, inp, h('button.o-katta', { type: 'button', onclick: () => inp.value.trim() && yubor({ txt: inp.value.trim() }) }, ikon('chat', { o: 20 }), 'Yuborish'));
  }
  async function javob(j, el) {
    if (tanlov === st.i) return;
    tanlov = st.i;
    for (const b of maydon.querySelectorAll('.o-jav')) b.disabled = true;
    el?.classList.add('jl-bosildi'); // bosilgani darhol ko'rinsin (internet sekin bo'lsa ham)
    const r = await javobYubor({ j });
    if (r.err) tanlov = null; // pauza yoki tarmoq xatosi: javob yozilmadi, shu savolga qayta bosish mumkin bo'lsin
    if (r.again) {
      tanlov = null;
      kalitChiz = '';
      st.me = { ...st.me, u: { ...(st.me.u || {}), cut: r.cut } };
      return savolXona(st);
    }
    tar = r.tar ? { ...r.tar, i: st.i } : null;
    oxir = { i: st.i, d: r.d || 0 };
    // S4 (12.12): to'g'ri/xato va ball darhol, 1,5 soniya
    if (r.right != null) {
      kalitChiz = 'javob' + st.i;
      if (r.s != null) ballEl.textContent = r.s + ' ball';
      mount(maydon, natija(r.right, '', [r.right ? plus(r.d) : null, tarkib(tar)], '.jl-xabar--tez'));
      return setTimeout(() => ((kalitChiz = ''), yangila()), 1500);
    }
    kalitChiz = '';
    yangila();
  }
  // 16.12: javob yo'lda qolsa (sekin yoki uzilgan internet) — 3 martagacha qayta yuboriladi; server takror javobni bir marta yozadi (dup)
  async function javobYubor(body) {
    let r;
    for (let u = 0; u < 3; u++) {
      r = await apiT('live.ans', { code: kod, pid, ...body }, 4000);
      if (r.err !== 'net' && r.err !== 'abort' && r.err !== 'srv') break;
      await new Promise(z => setTimeout(z, 600));
    }
    javobDavr++;
    return r;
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
      const k = ['l', me.n, me.t].join('|');
      if (kalitChiz !== k) ((kalitChiz = k), mount(maydon, kutOyna(s)));
      else kutYangila(maydon, (s.board || []).map(x => x.n));
      return;
    }
    if (s.ph === 'end') return yakun(s);
    if (s.ph === 'gap') {
      const k = 'g' + s.st + Math.ceil(s.left / 1000);
      if (k === kalitChiz) return;
      kalitChiz = k;
      tozala();
      return mount(maydon, h('div.jl-xabar', h('h1', 'Oraliq reyting'), h('p', 'Keyingi o‘yin ' + Math.ceil(s.left / 1000) + ' soniyadan keyin'), jadval(s.board, men(s))));
    }
    // play
    if (me.d) {
      const k = 'd' + s.st;
      if (k !== kalitChiz) ((kalitChiz = k), tozala(), mount(maydon, h('div.jl-xabar', h('div.imt-kutish__aylana'), h('h1', 'Barakalla!'), h('p', 'Boshqalar tugatishini kuting.'), jadval(s.board, men(s)))));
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

  async function yakun(s) {
    if (kalitChiz === 'end') return;
    if (s.yop && !dars.bor) return (kalitChiz = 'end'), stop(), clearInterval(darsT), darsYakuni(s); // dars tugagach qayta kirgan telefon
    // dars ekani hali aniqlanmagan (sekin internet): avval so'raymiz, javob kelmasa keyingi so'rovda qayta urinamiz
    if (!dars.bor) {
      dars.off = 0;
      dars.aniq = false;
      await darsSoro();
      if (!dars.aniq || dars.tugadi || kalitChiz === 'end') return;
    }
    kalitChiz = 'end';
    // S1 (12.12): dars ichida xona yopilmaydi — bosqich natijasi ko'rsatiladi, ustoz keyingi o'yinni ochsa shu kod bilan davom etadi
    if (dars.bor) {
      const urin = (s.board || []).findIndex(x => x.n === men(s));
      return mount(maydon, h('div.jl-xabar', h('h1', urin >= 0 ? urin + 1 + '-o‘rin' : 'Bosqich tugadi'), h('p.jl-orin', (s.me?.s || 0) + ' ball'), jadval(s.board, men(s)), h('p.jl-izoh', 'Keyingi bosqichni kuting — kod o‘zgarmaydi')));
    }
    stop();
    sessionStorage.removeItem(kalit);
    document.documentElement.classList.remove('toliq-ekran');
    const urin = (s.board || []).findIndex(x => x.n === men(s));
    mount(
      ildiz,
      h(
        'div.sahifa.imt-natija',
        sarlavha({ yol: YOL, nom: 'Natija: ' + (s.title || 'Jonli o‘yin') }),
        h('section.karta.imt-ball', h('div.imt-ball__halqa', { style: { '--f': urin >= 0 ? Math.max(5, 100 - urin * 10) : 0 } }, h('strong', urin >= 0 ? urin + 1 + '' : '—'), h('span', 'o‘rin')), h('div.imt-ball__matn', h('h2.h2', urin === 0 ? 'G‘olib!' : 'O‘yin tugadi'), h('p', (s.me?.s || 0) + ' ball'), h('div.imt-ball__amal', tugma('Bosh sahifa', { href: '/' }), tugma('Boshqa kod', { href: '/kod', tur: 'oq' })))),
        h('section.karta.imt-tahlil-blok', h('h2.h3', 'Reyting'), jadval(s.board, men(s))),
        s.mine?.length
          ? h('section.karta.imt-tahlil-blok', h('h2.h3', 'Xatolaringiz'), h('ol.imt-tahlil', s.mine.map(x => h('li.imt-tahlil__qator.imt-tahlil__qator--xato', h('div.imt-tahlil__ichi', h('p.imt-tahlil__savol', x.q), h('p.imt-tahlil__togri', "To'g'ri javob: ", h('strong', x.w || x.o?.[x.c])), x.e && h('p.imt-tahlil__izoh', x.e), kirganmi() && xatoTugma({ q: x.q }))))))
          : null,
      ),
    );
  }

  // Dars efiri (efir.js): shu kod darsga tegishli bo'lsa — bosqich telefonda (talaba tomoni, eski talaba.js efDraw o'rniga)
  // 13.12 (D1 limiti): oddiy o'yinda (dars emas) bu so'rov har 2 soniyada abadiy ketardi — 3 marta «off» kelsa, har 15 soniyada;
  // sahifa yopilsa to'xtaydi, ilova fonda bo'lsa so'ramaydi
  const dars = { faol: false, bor: false, kalit: '', off: 0 };
  async function darsSoro() {
    // 16.12: sekin internetda sahifa hali ekranga qo'yilmagan bo'ladi — so'rov to'xtab qolmasin (talaba darsdan «tushib» qolardi)
    if (!ildiz.isConnected) return dars.ulandi && clearInterval(darsT);
    dars.ulandi = true;
    if (document.hidden || dars.sorovda || (!dars.bor && dars.off >= 3 && ++dars.off % 8)) return;
    dars.sorovda = true; // 16.12: sekin tarmoqda so'rovlar ustma-ust to'planmasin
    const r = await apiT('web.dosye.live', { code: kod, pid }).finally(() => (dars.sorovda = false));
    if (!r.ok) return;
    dars.aniq = true;
    if (r.off) {
      if (!dars.bor && dars.off < 3) dars.off++;
      if (dars.bor) {
        dars.tugadi = true;
        stop();
        clearInterval(darsT);
        sessionStorage.removeItem(kalit);
        document.documentElement.classList.remove('toliq-ekran');
        const s = await api('live.state', { code: kod, pid });
        if (s.yop) return darsYakuni(s);
        mount(maydon, h('div.jl-xabar', h('h1', 'Dars yakunlandi'), h('p', 'Natija va uyga vazifa — Profilda, Vazifalar bo‘limida.'), h('button.o-katta', { type: 'button', onclick: () => bor('/kabinet/vazifalar') }, 'Vazifalarim')));
      }
      return;
    }
    dars.bor = true;
    const g = r.sg || {};
    // 16.12: nazorat bosqichi — har talabaga o'z tartibidagi alohida sahifa
    if (r.naz) {
      stop();
      clearInterval(darsT);
      return bor('/nazorat/' + r.naz + '?kod=' + kod, { almashtir: true });
    }
    if (['zanjir', 'sorov', 'nazorat', 'sem', 'doska'].includes(g.t)) {
      if (r.code && r.code !== kod) {
        stop();
        clearInterval(darsT);
        return bor('/jonli/' + r.code, { almashtir: true });
      }
      if (dars.faol) ((dars.faol = false), (kalitChiz = ''), yangila());
      return;
    }
    dars.faol = true;
    nomEl.textContent = r.nm;
    const k = [r.i, r.j, r.ans, r.voted].join('|');
    if (k === dars.kalit) return;
    dars.kalit = k;
    mount(maydon, await bosqichEkran(r, kod, pid, () => ((dars.kalit = ''), darsSoro())));
  }
  // 15.12: dars yakuni — shaxsiy natija: o'rin, ball, xatolar (to'g'ri javobi bilan) va uyga vazifa
  function darsYakuni(s) {
    const B = s.board || [];
    const i = B.findIndex(x => x.n === men(s));
    orinEl.hidden = true;
    ballEl.textContent = '';
    mount(
      maydon,
      h(
        'div.jl-shaxsiy',
        h('div.jl-shaxsiy__bosh', i >= 0 && i < 3 ? konfetti(30) : null, h('h1', i >= 0 ? i + 1 + '-o‘rin' : 'Dars yakunlandi'), h('p.jl-orin', son(s.me?.s || 0) + ' ball')),
        s.yop === 'sinov' ? null : h('button.o-katta', { type: 'button', onclick: () => bor('/kabinet/vazifalar') }, 'Uyga vazifa'),
        s.xato?.length ? h('section.jl-shaxsiy__x', h('h2.h3', 'Xatolaringiz: ' + s.xato.length), h('ol', s.xato.map(([q, t]) => h('li', h('span', q), t ? h('strong', t) : null)))) : h('p', 'Xatosiz!'),
      ),
    );
  }
  const darsT = setInterval(darsSoro, 2000);
  setTimeout(darsSoro, 400);

  const chiqdi = () => document.hidden && st?.ph === 'q' && api('live.exit', { code: kod, pid });
  document.addEventListener('visibilitychange', chiqdi);
  mount(maydon, h('div.o-yuklash', h('div.imt-kutish__aylana'), h('p', 'Xonaga ulanmoqda…')));
  await yangila();
  soroq = setInterval(() => (ildiz.isConnected ? document.hidden || yangila() : (stop(), document.removeEventListener('visibilitychange', chiqdi))), 1500); // 13.12: fonda so'ramaydi
  return { title: 'Jonli o‘yin', node: ildiz };
}

/* ---- dars bosqichi talaba telefonida ---- */
const RANG6 = ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#7b3fbf', '#0e8f8f'];
const gaplar = t => String(t || '').split(/(?<=[.!?;])\s+/).filter(Boolean);
let KZJ = null;
async function bosqichEkran(r, kod, pid, keyin) {
  const g = r.sg || {};
  const ogoh = h('p.imt-ogoh');
  const yubor = async (x, btn) => {
    if (btn) btn.disabled = true;
    const a = await api('web.dosye.ans', { code: kod, pid, x });
    if (btn) btn.disabled = false;
    if (!a.ok) return (ogoh.textContent = { pid: 'Avval xonaga kiring.', stage: 'Bosqich almashdi.', arg: 'Javobni to‘ldiring.', slow: 'Juda tez. Birozdan keyin.' }[a.err] || 'Qabul qilinmadi.');
    keyin();
  };
  const tayyor = m => h('div.jl-xabar', h('div', ikon('tasdiq', { o: 48 })), h('h1', m), h('p', 'Doskaga qarang — ustoz natijani ko‘rsatadi.'));
  const holat = g.txt && g.t !== 'kazus' ? h('div.jl-bosqich__matn', h('p', g.txt)) : null; // kazus matni telefonda ham
  const sar = h('p.jl-izoh', r.i + 1 + ' / ' + r.n + ' · ' + (g.name || ''));
  const variant = (o, fn) => h('div.o-javoblar', o.map((t, j) => h('button.o-jav', { type: 'button', class: 'o-k' + (j % 4), onclick: e => fn(j, e.currentTarget) }, shakl(j), h('span', t))));
  let ichi;
  if (g.t === 'yoqlama') ichi = [tayyor('Siz ro‘yxatdasiz')];
  else if (g.t === 'kazus') {
    KZJ ||= fetch('/data/kazus.json').then(x => x.json()).catch(() => []);
    const K = g.ref && (await KZJ).find(x => x.id === g.ref);
    const matn = K ? K.snap.filter(x => !/^(Yechim|Qoida)/.test(x[0])).map(x => h('p', h('b', x[0] + '. '), x[1])) : String(g.txt || '').split('\n').map(x => h('p', x));
    ichi = [h('h1.jl-bosqich__nom', K?.title || g.name), h('div.jl-bosqich__matn', matn), r.voted ? h('p.jl-izoh', 'Ovozingiz qabul qilindi.') : h('div.jl-ovoz', ['Ayblov', 'Himoya'].map((t, v) => h('button.o-katta', { type: 'button', onclick: async e => { e.currentTarget.disabled = true; const a = await api('web.dosye.vote', { code: kod, pid, v }); a.ok ? keyin() : (ogoh.textContent = 'Ovoz qabul qilinmadi.'); } }, t)))];
  } else if (g.t === 'taqdim') {
    const sl = g.sl?.[r.j || 0];
    ichi = !sl
      ? [h('h1', 'Doskaga qarang')]
      : sl.k === 'q'
        ? r.ans ? [tayyor('Javobingiz qabul qilindi')] : [h('p.o-savol__matn', sl.q), variant(sl.o || [], (j, b) => yubor(j, b))]
        : sl.k === 'p'
          ? [h('div.jl-bosqich__matn', sl.h ? h('h2', sl.h) : null, h('p', 'PDF — doskada')), h('p.jl-izoh', 'Slayd ' + ((r.j || 0) + 1) + ' / ' + g.sl.length + ' · doskaga qarang')]
          : [h('div.jl-slayd', slaydKorinish(sl)), h('p.jl-izoh', 'Slayd ' + ((r.j || 0) + 1) + ' / ' + g.sl.length)]; // 17.12: slayd telefonda ham (doska bilan bir vaqtda)
  } else if (r.ans && !['ochiq', 'bulut'].includes(g.t) && ['ovoz', 'belgi', 'jadval', 'sudya', 'shart', 'daraxt'].includes(g.t)) ichi = [tayyor('Javobingiz doskaga tushdi')];
  else if (g.t === 'ovoz') ichi = [holat, h('p.o-savol__matn', g.q || g.name), variant(g.o || [], (j, b) => yubor(j, b))];
  // 17.12: Siz sudyasiz — kazus va hukm variantlari
  else if (g.t === 'sudya') ichi = [h('h1.jl-bosqich__nom', 'Siz sudyasiz'), holat, h('p.o-savol__matn', g.q), variant(g.o || [], (j, b) => yubor(j, b))];
  // 17.12: shartlar — bir nechtasini belgilash (hech biri bo'lmasa ham yuborsa bo'ladi)
  else if (g.t === 'shart') {
    const tanl = new Set();
    ichi = [holat, h('p.o-savol__matn', g.q || g.name), h('div.jl-gaplar', (g.o || []).map((t, i) => h('button.jl-gap', { type: 'button', 'aria-pressed': 'false', onclick: e => { tanl.has(i) ? tanl.delete(i) : tanl.add(i); e.currentTarget.setAttribute('aria-pressed', String(tanl.has(i))); } }, t))), h('button.o-katta', { type: 'button', onclick: e => yubor([...tanl], e.currentTarget) }, 'Yuborish')];
  }
  // 17.12: qaror daraxti — doskadagi joriy savolga Ha / Yo'q
  else if (g.t === 'daraxt') {
    const t = g.nd?.[r.j || 0];
    ichi = [holat, h('p.o-savol__matn', t?.q || g.q), h('div.jl-ovoz', ['Ha', 'Yo‘q'].map((x, v) => h('button.o-katta', { type: 'button', onclick: e => yubor(v, e.currentTarget) }, x)))];
  }
  else if (g.t === 'ochiq' || g.t === 'bulut') {
    const inp = g.t === 'ochiq' ? h('textarea.kiritma', { rows: 5, maxlength: 300, placeholder: 'Fikringiz va asosingiz', 'aria-label': 'Javob' }) : h('input.kiritma', { maxlength: 90, placeholder: '1–3 so‘z, vergul bilan', 'aria-label': 'So‘zlar' });
    ichi = [holat, h('p.o-savol__matn', g.q || g.name), r.ans ? h('p.jl-izoh', g.t === 'ochiq' ? 'Dalilingiz stolda. Qayta yozsangiz — almashtiriladi.' : 'So‘zingiz devorda. Yana yozsangiz — almashtiriladi.') : null, inp, h('button.o-katta', { type: 'button', onclick: e => { const v = inp.value.trim(); if (!v) return (ogoh.textContent = 'Javob yozing.'); yubor(g.t === 'bulut' ? v.split(/[,،]/).map(w => w.trim()).filter(Boolean) : v, e.currentTarget); } }, g.t === 'ochiq' ? 'Dalilni topshirish' : 'Devorga yozish')];
  } else if (g.t === 'belgi') {
    const tanl = new Set();
    ichi = [h('p.o-savol__matn', g.q || g.name), h('div.jl-gaplar', gaplar(g.txt).map((t, i) => h('button.jl-gap', { type: 'button', 'aria-pressed': 'false', onclick: e => { tanl.has(i) ? tanl.delete(i) : tanl.add(i); e.currentTarget.setAttribute('aria-pressed', String(tanl.has(i))); } }, t))), h('button.o-katta', { type: 'button', onclick: e => (tanl.size ? yubor([...tanl], e.currentTarget) : (ogoh.textContent = 'Kamida bitta gapni belgilang.')) }, 'Yuborish')];
  } else if (g.t === 'jadval') {
    const sel = {};
    ichi = [
      h('p.o-savol__matn', g.q || g.name),
      h('div.jl-jad', (g.it || []).map((x, i) => h('div.jl-jad__q', h('b', x), h('div', (g.cats || []).map((t, j) => h('button.jl-gap', { type: 'button', 'aria-pressed': 'false', onclick: e => { sel[i] = j; for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, t)))))),
      h('button.o-katta', { type: 'button', onclick: e => { const x = (g.it || []).map((_, i) => sel[i]); if (x.some(y => y == null)) return (ogoh.textContent = 'Hamma bandni belgilang.'); yubor(x, e.currentTarget); } }, 'Jadvalni topshirish'),
    ];
  } else if (g.t === 'video' && g.mp4) ichi = [h('h1', g.name), h('div.ef-video', h('video', { src: mp4Url(g.mp4), poster: g.pos ? mp4Url(g.pos) : null, controls: true, playsinline: true, preload: 'none' }))];
  else if (g.t === 'video' && g.yt) ichi = [h('h1', g.name), h('div.ef-video', h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + g.yt + '?rel=0', title: g.name, allow: 'fullscreen; picture-in-picture', allowfullscreen: true }))];
  else ichi = [h('h1', g.name || 'Dars'), h('p', 'Doskaga qarang — ustoz tushuntirmoqda.')];
  return h('div.jl-bosqich', sar, ...ichi, ogoh);
}

/** O'yin qoidasi bir qatorda (tanishtiruv ekrani: doska va telefon). */
const oyinQoidasi = s => (s.o?.rj === 'dg' ? DOSKA_OYIN[s.dgs?.g]?.izoh || 'Doskadagi o‘yinlar' : SAHNALAR[s.sc]?.izoh || 'Tez va to‘g‘ri javob — ko‘proq ball');
function sanoq(ends, katta) {
  const el = h('span.ds-sanoq', { class: katta ? 'ds-sanoq--katta' : '' });
  // katta: har soniyada raqam «sakraydi» (animatsiya qayta boshlanadi)
  const yoz = () => {
    const t = String(Math.max(1, Math.ceil((ends - Date.now()) / 1000)));
    if (el.textContent === t) return;
    el.textContent = t;
    if (katta) (el.classList.remove('ds-sanoq--sakra'), void el.offsetWidth, el.classList.add('ds-sanoq--sakra'));
  };
  yoz();
  const t = setInterval(() => (el.isConnected ? yoz() : clearInterval(t)), 200);
  return el;
}
/** Pauza pardasi (doska va telefon); `davom` — faqat doskada ustoz tugmasi. */
function pauzaOyna(ildiz, pz, davom) {
  const bor = ildiz.querySelector(':scope > .jl-pauza');
  if (!pz) return bor?.remove();
  if (!bor) ildiz.append(h('div.jl-pauza', { role: 'status' }, ikon('pauza', { o: 88 }), h('strong', 'Pauza'), davom ? tugma('Davom etish', { ikonka: 'strelka', onclick: davom }) : null));
}

function kutish(matn, ismlar = [], { chain, men = S.ism, jamoa, laqab, ulov, qah } = {}) {
  // S8 (12.12): kutish ekranida o'z avatari va to'liq ismi + qo'shilganlar ro'yxati
  return h(
    'div.jl-xabar',
    // L11 (14.12): doskadagi bilan bir xil avatar — o'quvchi o'zini doskada tez topadi
    avatar(men, 'ds-av--katta'),
    h('strong.jl-men__ism', men),
    jamoa,
    h('p.jl-izoh', 'Doskada sizni shu belgi bilan qidiring'),
    ulov,
    qah,
    h('h1', 'Siz o‘yindasiz!'),
    h('p', matn),
    laqab,
    chain && h('p.jl-izoh', chain.map(x => mex(x.k)?.nom || x.k).join(' → ')),
    h('p.jl-kut-son', ikon('odamlar', { o: 18 }), h('strong', String(ismlar.length))),
    kutYangila(h('ul.jl-ismlar'), ismlar),
  );
}
// 15.12 (silkinish): telefonda kutish ekrani qayta chizilmaydi — yangi ism ro'yxat oxiriga qo'shiladi
function kutYangila(el, ismlar) {
  const son = el.querySelector?.('.jl-kut-son strong');
  if (son && son.textContent !== String(ismlar.length)) ((son.textContent = String(ismlar.length)), son.animate?.([{ transform: 'scale(1.4)' }, { transform: 'none' }], { duration: 400, easing: 'ease-out' }));
  const ul = el.matches?.('ul.jl-ismlar') ? el : el.querySelector('ul.jl-ismlar');
  if (!ul) return el;
  const bor = new Set([...ul.children].map(li => li.textContent));
  for (const li of [...ul.children]) if (!ismlar.includes(li.textContent)) li.remove(); // chiqarilgan yoki ismi tuzatilgan
  for (const n of ismlar.slice(0, 40)) if (!bor.has(n)) ul.append(h('li', n));
  ul.hidden = !ul.children.length;
  return ul;
}

function jadval(board = [], men) {
  return h(
    'ol.jl-jadval',
    board.slice(0, 10).map((x, i) => h('li', { class: x.n === men ? 'jl-jadval--men' : '' }, h('span.jl-jadval__o', String(i + 1)), h('span.jl-jadval__n', x.n), x.t != null ? h('small', x.t + 1 + '-jamoa') : null, h('strong', String(x.s)))),
  );
}

/** G21: QR — skaner qilinsa o'yin to'g'ridan-to'g'ri ochiladi (uqr kutubxonasi, faqat doskada yuklanadi). */
function qrSvg(url) {
  const el = h('span.jl-qr__rasm', { 'aria-label': 'QR kod: ' + url });
  el.innerHTML = renderSVG(url, { border: 1 });
  return el;
}

/* ================= 3. Oq doska (X8) + boshqaruv ================= */
const ichiga = (el, ...b) => (append(el, b), el);
export async function doskaSahifa(kod, o = {}) {
  dgTozala();
  const ildiz = h('div.jl-doska');
  document.documentElement.classList.add('toliq-ekran');
  let st = null;
  let kalitChiz = '';
  let soroq = null;
  const avto = { t: 0, sana: 0 }; // 18.12 (Sultan): dars ichida o'yin tugagach keyingisi 15 soniyada o'zi boshlanadi
  const stop = () => (clearInterval(soroq), clearTimeout(avto.t), (avto.t = 0), clearInterval(avto.sana), musiqa(''));
  const havola = location.origin + '/jonli/' + kod;
  const dars = (new URLSearchParams(location.search).get('dars') || '').replace(/[^a-z0-9]/g, ''); // dars doskasidan ochilgan xona
  const qayt = dars ? '/studiya/dars/' + dars + '/efir' : '/studiya';

  const toliqEkran = () => (document.fullscreenElement ? document.exitFullscreen() : ildiz.requestFullscreen?.())?.catch?.(() => {});
  const fTugma = e => {
    if (!ildiz.isConnected) return removeEventListener('keydown', fTugma);
    if ((e.key === 'f' || e.key === 'F') && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) toliqEkran();
  };
  addEventListener('keydown', fTugma);
  const qaytaJoyla = () => {
    if (!ildiz.isConnected) return removeEventListener('resize', qaytaJoyla);
    const v = ildiz.querySelector('.ds-vau');
    if (v) vauJoyla(v);
  };
  addEventListener('resize', qaytaJoyla);

  // N9 (14.12): o'yin davomida sozlamalar paneli
  function sozlamaOch() {
    ildiz.querySelector('.dz')?.remove();
    ildiz.append(sozlamaPanel(kod, st || {}, { ozgardi: () => ((kalitChiz = ''), yangila()) }));
  }
  // 16.12: o'yinchilar paneli — jamoa, ism, chiqarish
  let odam = null;
  function odamOch(n) {
    ildiz.querySelector('.dz')?.remove();
    odam = oyinchilarPanel(kod, st || {}, { n, ozgardi: yangila });
    ildiz.append(odam.node);
  }
  let temaK = '';
  function temaQoy(s) {
    const tema = s.o?.tema || (bayrammi() ? 'yangiyil' : 'doyse');
    const k = tema + JSON.stringify(ozFon());
    if (k === temaK) return;
    temaK = k;
    temaQo(ildiz, tema, ozFon());
  }
  // B-tur: doska o'yini yoki taxta katagini ochish
  async function pick(i, x = {}) {
    const r = await api('web.live.pick', { ...auth(), code: kod, i, ...x });
    if (r.err) return mount(ildiz.querySelector('.jl-doska__xato') || ildiz, h('p.imt-ogoh', xm(r.err)));
    kalitChiz = '';
    yangila();
  }
  async function keyingi(e) {
    const b = e?.currentTarget;
    if (b) b.disabled = true;
    const r = await api('web.live.next', { ...auth(), code: kod });
    if (b) b.disabled = false;
    if (r.err) return mount(ildiz.querySelector('.jl-doska__xato') || ildiz, h('p.imt-ogoh', xm(r.err)));
    kalitChiz = '';
    yangila();
  }

  async function pauza(on) {
    await api('web.live.pauza', { ...auth(), code: kod, on });
    yangila();
  }
  async function otkaz(e) {
    e.currentTarget.disabled = true;
    await api('web.live.otkaz', { ...auth(), code: kod });
    kalitChiz = '';
    yangila();
  }

  async function yangila() {
    if (!ildiz.isConnected && st) return stop(); // birinchi chizish — sahifa ulanmasdan oldin
    const s = await api('live.state', { code: kod, host: 1, ...auth() });
    if (s.err && st && s.err !== 'code') return; // sekin yoki uzilgan internet — doska joyida qoladi, keyingi so'rovda davom etadi
    if (s.err) {
      stop();
      return mount(ildiz, h('div.sahifa', bosh({ ikonka: 'qr', nom: 'Xona topilmadi', matn: xm(s.err), amal: tugma('Yangi xona', { href: '/jonli/yangi' }) })));
    }
    st = s;
    chiz(s);
    if (odam?.node.isConnected) odam.yangila(s);
    pauzaOyna(ildiz, s.pz, () => pauza(0));
  }

  function boshqaruv(s) {
    const zan = s.mode === 'chain';
    const rj = s.o?.rj || 'oddiy';
    const matn =
      s.ph === 'lobby' || s.ph === 'tan'
        ? 'Boshlash'
        : s.ph === 'end'
          ? null
          : zan
            ? s.ph === 'play'
              ? 'Keyingi o‘yinga o‘tish'
              : 'Keyingi o‘yin'
            : s.ph === 'tx' || s.ph === 'dg' || rj === 'self'
              ? 'Yakunlash'
              : s.ph === 'q'
                ? 'Javobni ochish'
                : rj === 'tx' || rj === 'dg'
                  ? 'Davom'
                  : s.i + 1 < s.n
                    ? 'Keyingi'
                    : 'Yakunlash';
    // 16.12 (vau, 4-karta): ingichka panel — chapda kod + QR, o'ngda «⋯» menyu va bitta asosiy tugma; ikonkalar menyu ichida
    const kirish =
      s.ph !== 'lobby' &&
      s.ph !== 'end' &&
      !s.o?.tel0 &&
      h(
        'div.jl-kirish',
        { title: 'Skaner qiling yoki kodni kiriting' },
        h('div.jl-kirish__matn', h('small', 'KOD:'), h('em', location.host + '/kod')),
        h('strong.jl-kirish__kod', kod.slice(0, 3), h('i'), kod.slice(3)),
        h('div.jl-qr-kichik', qrSvg(havola)),
      );
    // 18.12: natija chiqqach 15 soniyadan keyin keyingi o'yin o'zi ochiladi (Keyingi bilan tezlatish mumkin); oxirgi bosqichda dars o'zi yakunlanmaydi
    const avtoO = s.ph === 'end' && !matn && !!o.keyingi && o.keyingiNom !== 'Darsni yakunlash';
    const avtoYoz = h('small.jl-avto-sanoq');
    if (avtoO) {
      if (!avto.t) {
        const t0 = Date.now();
        avto.t = setTimeout(() => ((avto.t = 0), ildiz.isConnected && (stop(), o.keyingi())), 15000);
        avto.sana = setInterval(() => {
          if (!avtoYoz.isConnected && Date.now() - t0 > 1500) return;
          avtoYoz.textContent = 'Keyingisi ' + Math.max(0, 15 - Math.round((Date.now() - t0) / 1000)) + ' soniyada';
        }, 500);
      }
    } else if (avto.t) (clearTimeout(avto.t), (avto.t = 0), clearInterval(avto.sana));
    const kop = h('div.jl-kop');
    const kopYop = e => {
      if (!kop.isConnected) return removeEventListener('pointerdown', kopYop, true);
      if (!kop.contains(e.target)) kop.classList.remove('jl-kop--ochiq');
    };
    addEventListener('pointerdown', kopYop, true);
    return h(
      'div.jl-boshqaruv',
      kirish || null,
      // Y20 (15.12): xona nomi panelda yo'q — faqat ikonkalar, kod va tugma
      h('span.jl-boshqaruv__nom'),
      // D5 (15.12): savollar progressi — panel ostida ingichka chiziq
      !zan && ['q', 'rev'].includes(s.ph) && (s.o?.rj || 'oddiy') === 'oddiy' && s.n ? h('i.jl-progress', { 'aria-label': s.i + 1 + ' / ' + s.n, style: { '--p': String((s.i + (s.ph === 'rev' ? 1 : 0.5)) / s.n) } }) : null,
      ichiga(
        kop,
        h('button.jl-chiq.jl-kop__t', { type: 'button', 'aria-label': 'Boshqa amallar', title: 'Boshqa amallar', onclick: () => kop.classList.toggle('jl-kop--ochiq') }, h('span', '•••')),
        h(
        'div.jl-asboblar',
      h('button.jl-chiq', { type: 'button', onclick: () => (stop(), o.qayt ? o.qayt() : bor(qayt)), 'aria-label': dars || o.qayt ? 'Darsga qaytish' : 'Doskadan chiqish', title: dars || o.qayt ? 'Darsga qaytish' : 'Doskadan chiqish' }, ikon('yop', { o: 20 }), h('small', dars || o.qayt ? 'Qaytish' : 'Chiqish')),
      // 16.12 (47 karta, 48A): bitta panel, takrorsiz — har ikonka ostida bir so'zli yozuv
      h('button.jl-chiq', { type: 'button', 'aria-label': ovozYoqmi() ? 'Ovozni o‘chirish' : 'Ovozni yoqish', title: 'Ovoz', onclick: e => { const yoq = ovozAlmashtir(); e.currentTarget.classList.toggle('jl-chiq--oz', !yoq); e.currentTarget.setAttribute('aria-label', yoq ? 'Ovozni o‘chirish' : 'Ovozni yoqish'); chal('qoshildi'); }, class: ovozYoqmi() ? '' : 'jl-chiq--oz' }, ikon('naushnik', { o: 20 }), h('small', 'Ovoz')),
      // M9 (14.12): proyektor uchun to'liq ekran (F tugmasi ham)
      h('button.jl-chiq', { type: 'button', 'aria-label': 'To‘liq ekran', title: 'To‘liq ekran (F)', onclick: toliqEkran }, ikon('oyna', { o: 20 }), h('small', 'Ekran')),
      (s.board || []).length ? h('button.jl-chiq', { type: 'button', 'aria-label': 'O‘yinchilar', title: 'O‘yinchilar', onclick: () => odamOch() }, ikon('odamlar', { o: 20 }), h('small', 'O‘yinchilar')) : null,
      !zan && h('button.jl-chiq', { type: 'button', 'aria-label': 'Sozlamalar', title: 'Sozlamalar', onclick: sozlamaOch }, ikon('sozlama', { o: 20 }), h('small', 'Sozlamalar')),
        // 15.12: pauza va savolni o'tkazib yuborish
        !zan && !['lobby', 'end'].includes(s.ph) ? h('button.jl-chiq', { type: 'button', 'aria-label': 'Pauza', title: 'Pauza', onclick: () => pauza(1) }, ikon('pauza', { o: 20 }), h('small', 'Pauza')) : null,
        !zan && rj !== 'self' && ['q', 'rev'].includes(s.ph) ? h('button.jl-chiq', { type: 'button', 'aria-label': 'O‘tkazib yuborish', title: 'O‘tkazib yuborish', onclick: otkaz }, ikon('otkaz', { o: 20 }), h('small', 'O‘tkazish')) : null,
        // 16.12 (47 karta, 49A): qizil aylanma belgi o'rniga «Avto» yozuvi (tugma emas)
        s.auto && s.ph !== 'lobby' && s.ph !== 'end' ? h('span.jl-avto-yozuv', { title: 'Avtomatik rejim: savollar o‘zi almashadi' }, 'Avto') : null,
        ),
      ),
      matn
        ? s.ph === 'lobby' && !(s.board || []).length && !s.o?.tel0
          ? h('span.jl-kut', { title: 'Kamida 1 o‘yinchi qo‘shilsin' }, tugma(matn, { ikonka: 'strelka', disabled: true }), h('small', ikon('odamlar', { o: 14 }), ' 0'))
          : tugma(matn, { onclick: keyingi, ikonka: matn === 'Yakunlash' && (s.ph === 'dg' || s.ph === 'tx') ? 'kubok' : 'strelka', tur: matn === 'Yakunlash' && (s.ph === 'dg' || s.ph === 'tx') ? 'oq' : 'sariq' })
        : o.keyingi ? h('span.jl-avto', tugma(o.keyingiNom || 'Keyingi', { onclick: () => (stop(), o.keyingi()), ikonka: 'strelka' }), avtoO ? avtoYoz : null) : dars ? tugma('Darsga qaytish', { href: qayt, ikonka: 'strelka' }) : tugma('Yangi o‘yin', { href: '/jonli/yangi' }),
    );
  }

  /* G19 + L2/L3 (14.12): zanjir o'yini paytida — chapda sahna (har mexanika o'z sahnasida), o'ngda umumiy hisob, top-10 va jonli lenta.
     Elementlar qayta chizilmaydi — avatarlar, ustunlar va o'rinlar silliq siljiydi. */
  const jonli = (() => {
    let st = -1;
    let node = null;
    let jam = null;
    let lenta = null;
    let sah = null;
    let pan = null;
    let oldin = new Map();
    function tugun(s, bosh) {
      if (node && st === s.st) return node;
      st = s.st;
      oldin = new Map();
      const bos = s.chain[s.st] || {};
      sah = sahna(mexSahna(bos.k), sahnaOpt);
      pan = reytingPanel('Reyting');
      jam = h('div.ds-jam');
      lenta = h('ol.jl-lenta', h('li.jl-lenta__bosh', 'Javoblar shu yerda chiqadi'));
      pan.node.prepend(jam);
      pan.node.append(h('h3.ds-panel__s2', 'Jonli'), lenta);
      node = h('div.ds-ikki', h('div.ds-asosiy', bosh, sah.node), pan.node);
      yangila(s);
      return node;
    }
    function yangila(s) {
      if (!node || st !== s.st) return;
      const pl = s.board || [];
      const N = savolSoni(s.chain[s.st] || {});
      const javob = pl.reduce((a, x) => a + (x.h || 0), 0);
      const togri = pl.reduce((a, x) => a + (x.so || 0), 0);
      mount(
        jam,
        h('span', h('strong', pl.filter(x => x.d).length + '/' + pl.length), 'tugatdi'),
        h('span', h('strong', son(javob)), 'javob'),
        h('span', h('strong', javob ? Math.round((togri / javob) * 100) + '%' : '—'), 'to‘g‘ri'),
      );
      for (const x of pl) {
        const a = oldin.get(x.n);
        const yangi = (x.h || 0) - (a?.h || 0);
        if (a && yangi > 0) {
          const ok = (x.so || 0) - (a.so || 0);
          const li = h('li', { class: ok ? 'jl-lenta--ok' : 'jl-lenta--xato' }, h('b', x.n), h('span', ok ? (yangi > 1 ? ok + ' ta to‘g‘ri' : 'to‘g‘ri') + ' · +' + son(Math.max(0, x.s - (a.s || 0))) : 'xato'));
          lenta.querySelector('.jl-lenta__bosh')?.remove();
          lenta.prepend(li);
          while (lenta.children.length > 6) lenta.lastChild.remove();
        }
        if (a && !a.d && x.d) lenta.prepend(h('li.jl-lenta--tayyor', h('b', x.n), h('span', 'tugatdi')));
        oldin.set(x.n, { h: x.h || 0, so: x.so || 0, s: x.s, d: x.d });
      }
      // sahnada qadam — javob berilgan savollar ulushi (to'g'ri javoblar oldinga ko'proq suradi)
      sah.yangila(jamoala(pl.map(x => ({ n: x.n, s: x.s || 0, d: x.d, t: x.so || 0, x: (x.h || 0) - (x.so || 0), v: Math.min(1, ((x.so || 0) + 0.35 * ((x.h || 0) - (x.so || 0))) / N) })), pl));
      pan.yangila(pl);
    }
    return { tugun, yangila };
  })();

  /* L1/L5/L6 (14.12), 15.12: savol-javob xonasi — tepada butun kenglikda savol va javoblar, pastda sahna; top-5 faqat javob ochilganda, sahna tepasida. */
  const savolSah = { sah: null, pan: null, sc: '', qot: new Map() };
  // Savol paytida ball va o'rinlar qotib turadi (javob ochilmaguncha kim to'g'ri topgani oshkor bo'lmaydi); ochilganda hammasi birga siljiydi.
  function savolQiymat(s) {
    const pl = s.board || [];
    const q = s.ph === 'q';
    if (!q) for (const x of pl) savolSah.qot.set(x.n, { s: x.s || 0, t: x.ok || 0, x: x.no || 0 });
    const ol = x => (q ? savolSah.qot.get(x.n) || { s: 0 } : { s: x.s || 0, t: x.ok || 0, x: x.no || 0 });
    const R = pl.map(x => ({ n: x.n, ...(x.u ? { u: x.u } : {}), ...ol(x), ok: q && (x.ok + x.no > s.i || !!x.j) })).sort((a, b) => b.s - a.s);
    const eng = Math.max(1, ...R.map(x => x.s));
    return jamoala(R.map(x => ({ ...x, v: x.s / eng })), pl);
  }
  const ipEski = new Map(); // 16.12: ishtirokchilar poygasi — har o'yinchining oldingi joyi (mashina shu yerdan haydaydi)
  const savolPanel = s => (s.ph === 'q' ? savolQiymat(s).map(x => ({ n: x.n, s: x.s, ...(x.u ? { u: x.u } : {}) })) : s.board || []);
  function savolSahna(s) {
    const sc = s.sc || 'arena';
    if (!savolSah.sah || savolSah.sc !== sc) Object.assign(savolSah, { sah: sahna(sc, { ...sahnaOpt, yolak: 5 }), pan: reytingPanel('Reyting', 5), sc });
    return savolSah;
  }
  // M8: avatarga bosib o'yinchini tanlash; M11: sahnaga mos ovoz
  const sahnaOpt = {
    ovoz: k => chal('s-' + MEX_SAHNA[k].l),
    tanla: n => odamOch(n),
  };

  /* L7 (14.12): doska har o'yinchi qo'shilganda/javob berganda butunlay qayta chizilmaydi (sakrash shundan edi).
     Tuzilma kaliti faqat bosqich/savol almashganda o'zgaradi; qolgan hamma narsa (avatarlar, javoblar soni, sanoq) joyida yangilanadi. */
  let jon = {}; // joyida yangilanadigan tugunlar
  let kalitTepa = '';
  const tepaK = s => [s.ph, s.i, s.n, s.auto, s.nom, !(s.board || []).length].join('|');
  function tepa(s) {
    const k = tepaK(s);
    if (k === kalitTepa && ildiz.firstChild) return;
    kalitTepa = k;
    const yangi = boshqaruv(s);
    if (ildiz.firstChild?.classList?.contains('jl-boshqaruv')) ildiz.replaceChild(yangi, ildiz.firstChild);
  }
  const lobbyQoida = s => (s.mode === 'chain' ? (s.chain || []).map(x => mex(x.k)?.nom || x.k).join(' → ') + ' · ' + (mex((s.chain?.[0] || {}).k)?.tavsif || '') : (SAHNALAR[s.sc]?.izoh || (MEX_SAHNA[s.sc] ? MEX_SAHNA[s.sc].nom + ': tez va to‘g‘ri javob — oldinga' : 'Tez va to‘g‘ri javob — ko‘proq ball')));
  // lobby: rejim belgisi (matnsiz) — ikonka + sahna nomi
  const lobbyBelgi = s => {
    const rj = s.mode === 'chain' ? 'zanjir' : s.o?.rj || 'oddiy';
    const ik = { oddiy: 'odamlar', self: 'olov', tx: 'grafik', dg: 'kubok', zanjir: 'oyinlar' }[rj];
    return [h('b', ikon(ik, { o: 20 }), h('span', s.mode === 'chain' ? (s.chain || []).map(x => mex(x.k)?.nom || x.k).join(' → ') : sahnaNomi(lobbySahna(s))))]; // 16.12 (47 karta, 39B): Sur'at faqat Sozlamalarda
  };
  const lobbySahna = s => (s.mode === 'chain' ? mexSahna((s.chain?.[0] || {}).k) : s.sc || 'arena');

  const reytingIp = s => {
    const p = reytingPanel('Reyting', 6);
    p.yangila(savolPanel(s));
    return h('section.ip.ip--royxat', { 'aria-label': 'Reyting' }, p.node);
  };
  function chiz(s) {
    temaQoy(s); // D7 (15.12): zanjirda ham tema (mavsumda — Yangi yil)
    const k = [s.ph, s.i, s.st, s.mode, s.pz ? '' : 'p', s.nom, s.ph === 'tx' ? (s.used || []).length : '', s.ph === 'dg' ? JSON.stringify(s.dgs || null) + JSON.stringify(s.tp || null) : '', s.o?.tema, s.sc, s.o?.lb].join('|');
    if (s.mode === 'chain' && s.ph === 'play') jonli.yangila(s);
    const pl = s.board || [];
    if (k === kalitChiz) {
      tepa(s);
      if (s.ph === 'lobby' && jon.sah) {
        if (pl.length > jon.soni) chal('qoshildi');
        jon.soni = pl.length;
        jon.sah.yangila(pl.map(x => ({ n: x.n, v: 0 })));
        jon.son.textContent = String(pl.length);
        const sk = s.o?.rj + '|' + s.auto;
        if (sk !== jon.surK) ((jon.surK = sk), mount(jon.rejim, lobbyBelgi(s)));
      } else if (s.ph === 'q' && jon.poyga) {
        jon.poyga.yangila(poygaQator(pl, s.n));
        jon.pan.yangila(pl);
      } else if (s.ph === 'q' && jon.javob) {
        jon.javob.textContent = pl.filter(x => x.j || x.ok + x.no > s.i).length + ' / ' + pl.length;
        savolSah.sah?.yangila(savolQiymat(s));
        savolSah.pan?.yangila(savolPanel(s));
      } else if (s.ph === 'gap' && jon.qoldi) jon.qoldi.textContent = String(Math.ceil(s.left / 1000));
      return;
    }
    const oldPh = kalitChiz.split('|')[0];
    kalitChiz = k;
    jon = {};
    // 16.12 (Sultan: «har o'yinga o'z ovozi»): savol/ochilishda shu o'yin mexanikasining o'z imzosi; doska o'yinlarida umumiy ovoz, yakunda baraban
    if (s.ph !== oldPh) {
      const bq = s.ph === 'q' || s.ph === 'play' ? 'q' : s.ph === 'rev' || s.ph === 'gap' ? 'rev' : '';
      const ok = s.o?.rj === 'dg' ? '' : s.mode === 'chain' ? (s.chain?.[s.st] || {}).k : SAHNALAR[s.sc]?.k || mexSahna(s.sc);
      if (bq) oyinOvoz(ok, bq);
      else if (s.ph === 'end') chal('baraban');
    }
    const kuy = s.o ? s.o.mus || '' : 'oyin'; // N17: yaratuvchi tanlagan kuy
    musiqa(s.ph === 'lobby' || s.ph === 'q' || s.ph === 'play' || s.ph === 'tx' || s.ph === 'dg' ? (s.ph === 'lobby' && kuy && kuy !== 'yangiyil' && !kuy.startsWith('u-') && !kuy.startsWith('y-') ? 'kutish' : kuy) : '');
    let tana;
    if (s.ph === 'tan') {
      // 15.12: yangi o'yin oldidan 5 soniya — nomi va qoidasi
      // 16.12 (Sultan kartalari 5-6): muqova rasm + nom + bir qatorli qoida, o'rtada katta 3-2-1
      const rk = s.o?.rj === 'dg' ? '' : SAHNALAR[s.sc]?.k || s.sc || '';
      tana = h(
        'div.ds-tan',
        h('small', 'Keyingi o‘yin'),
        h('h1', s.nom || s.title),
        h('p', OYIN_QOIDA[rk] || oyinQoidasi(s)),
        h(
          'div.ds-tan__muqova',
          rk ? h('img', { src: '/rasm/oyin/' + rk + '.webp', alt: '', loading: 'eager', onerror: e => e.target.remove() }) : null,
          sanoq(s.tanEnds, true),
        ),
      );
    } else if (s.ph === 'lobby' && s.o?.tel0) {
      // B21: telefonsiz doska — QR o'rniga talabalar ro'yxati (ixtiyoriy)
      tana = h('div.ds-tel0', dgRoyxat(s, dgCtx));
    } else if (s.ph === 'lobby') {
      // N1-N3 (14.12): lobby — matnsiz: butun ekran sahna, ustida kod + QR, o'yinchilar sahnaga uchib kiradi
      jon.sah = sahna(lobbySahna(s), { ...sahnaOpt, joy: 'panjara' });
      jon.soni = pl.length;
      jon.sah.yangila(pl.map(x => ({ n: x.n, v: 0 })));
      jon.son = h('strong', String(pl.length));
      jon.surK = s.o?.rj + '|' + s.auto;
      jon.rejim = h('div.ds-lobby__rejim', lobbyBelgi(s));
      const lk = SAHNALAR[lobbySahna(s)]?.k || lobbySahna(s);
      tana = h(
        'div.ds-lobby',
        { style: { '--lobby-rasm': 'url(/rasm/oyin/' + lk + '.webp)' } }, // 16.12 (vau, 13): lobby foni — o'yin muqovasi
        jon.sah.node,
        h(
          'div.ds-lobby__kod',
          h('div.ds-lobby__url', ikon('qr', { o: 22 }), h('span', location.host + '/kod')),
          h('div.jl-katta-kod', kod.slice(0, 3) + ' ' + kod.slice(3)),
          h('div.jl-qr', qrSvg(havola)),
        ),
        h('div.ds-lobby__son', { 'aria-label': 'O‘yinchilar soni' }, ikon('odamlar', { o: 28 }), jon.son),
        jon.rejim,
      );
    } else if (s.mode === 'chain') {
      const bos = s.chain[s.st] || {};
      const chip = h('span.o-chip', (s.chain.length > 1 ? "O'yin " + (s.st + 1) + ' / ' + s.chain.length + ' · ' : '') + (o.turlar?.[s.st] || mex(bos.k)?.nom || bos.k) + ' · ' + savolSoni(bos) + ' savol');
      const nomi = o.nomlar?.[s.st] || mex(bos.k)?.nom || bos.k;
      if (s.ph === 'gap') jon.qoldi = h('span.ds-sanoq', String(Math.ceil(s.left / 1000)));
      tana =
        s.ph === 'end'
          ? o.ichki && !o.yakun
            ? top5(s, pl)
            : podium(s, pl)
          : s.ph === 'play'
            ? jonli.tugun(s, h('div.ds-zbosh', h('h1', nomi), chip, h('span.o-chip.ds-sahna-chip', sahnaNomi(bos.k))))
            : tanaffus(s, pl);
    } else if (s.ph === 'tx') {
      // N21: savol taxtasi — ustoz katakni tanlaydi
      const pan = reytingPanel('Reyting');
      pan.yangila(pl);
      tana = h('div.ds-ikki', h('div.ds-asosiy', taxta(s, i => pick(i))), pan.node);
    } else if (s.ph === 'dg') {
      tana = dgHub(s, dgCtx);
    } else if (s.ph === 'q' && s.o?.rj === 'self') {
      // N14: o'z tezligida — har kim o'z savolida, doskada poyga
      const psc = ['race', 'plane', 'fish', 'yol', 'maze', 'poyga', 'minora', 'tower'].includes(s.sc) ? s.sc : 'race';
      // 22.12: Labirint va Qal'a — doskada 3D (kim qayerda, kim marraga yaqin); telefonda o'z savoli
      jon.poyga = sahna3d(sahna(psc, sahnaOpt), psc, sahnaOpt);
      jon.pan = reytingPanel('Reyting');
      jon.poyga.yangila(poygaQator(pl, s.n));
      jon.pan.yangila(pl);
      tana = h('div.ds-ikki', h('div.ds-asosiy', h('div.ds-savol-bosh', s.tugash ? taymer(s.tugash) : h('span.o-chip', ikon('olov', { o: 16 }), ' ', s.n)), jon.poyga.node), jon.pan.node);
    } else if (s.ph === 'q' || s.ph === 'rev') {
      const q = s.q || {};
      const dgm = s.o?.rj === 'dg'; // doska o'yini: savol o'yinning o'zi ustida chiqadi
      const ss = savolSahna(s);
      // 16.12 (Sultan): sharlar, poyga, samolyot, baliq ovi — variantlar o'yinning o'zi ichida (4 rangli plitalar o'rniga)
      const oj = dgm ? null : oyinJavob(s, SAHNALAR[s.sc]?.k || s.sc);
      const javobN = pl.filter(x => x.j || x.ok + x.no > s.i).length;
      jon.javob = h('span', (s.ph === 'q' ? javobN + ' / ' + pl.length : String(javobN)));
      // N12: to'liq reyting chastotasi
      const lb = s.o?.lb ?? 1;
      const panelKor = s.ph === 'rev' && pl.length > 0 && (lb === 1 || (lb > 1 && ((s.i + 1) % lb === 0 || s.i + 1 === s.n)));
      if (!dgm) {
        // 16.12 (vau, kartalar 1-3, 6-7, 10): butun ekran — o'yin sahnasi; ustida katta oq savol kartasi (chapda taymer, o'ngda javoblar soni).
        // Javob ochilganda: katta «To'g'ri javob» banneri, konfetti, izoh; so'ng pastdan ishtirokchilar poygasi chiqadi.
        const rev = s.ph === 'rev';
        // 16.12 (Sultan: «hamma o'yinlarga birdan»): o'yin ichida javobi yo'q o'yinlar ham shu sahnada — fon o'yin muqovasi, javoblar katta rangli plitalar
        const mk = SAHNALAR[s.sc]?.k || mexSahna(s.sc);
        const ich = oyinIchi(mk) || 'umumiy';
        const ipK = ipTuri(mk, MEX_SAHNA[mk]?.l);
        jon.javob = h('strong', rev ? String(javobN) : javobN + ' / ' + pl.length);
        const x2 = s.qp || (s.qp == null && (q.p ?? s.o?.pt) === 2) ? h('span.ds-vau__chip.ds-vau__chip--x2', s.qp ? '+' + s.qp : '×2') : null;
        // 16.12 (Sultan: «o'yin xususiyatidan kelib chiqib, takror bo'lmasin»): reyting har o'yinda bitta joyda —
        // Poyga (yo'lakda mashinalar) — sahnaning o'zi poyga, ustidan ikkinchi poyga yo'q, reyting bosqich oxirida (top-5);
        // harakatli o'yinlar (shar, baliq, samolyot, poyezd) — o'z transportidagi ishtirokchilar poygasi reyting o'rnida;
        // harakatsiz o'yinlar (Viktorina, Millioner…) — oddiy reyting ro'yxati, poyga yo'q.
        const ipKor = panelKor && ich !== 'yolak';
        const ip = !ipKor ? null : ich === 'umumiy' ? reytingIp(s) : ishtirokchiPoyga(savolPanel(s), ipEski, { k: ipK, ulush: Math.min(1, (s.i + 1) / Math.max(1, s.n)), savol: s.i, ul: s.o?.ul !== 0 });
        const tj = String(q.w || q.o?.[q.c] || (q.v != null ? q.v : '') || '');
        const javoblar = oj ? null : h('div.ds-vau__javoblar', s.dgs?.kv && s.dgs.kv.i === s.i && !s.dgs.kv.d ? h('div.dg-konvert.dg-konvert--kichik', h('i.dg-konvert__muhr')) : javobMaydon(s));
        tana = h(
          'div.ds-vau',
          {
            class: 'ds-vau--' + ich + (rev ? ' ds-vau--ochiq' : '') + (ip ? ' ds-vau--ip' : ''),
            style: oj ? null : { '--sahna-rasm': 'url(/rasm/oyin/' + mk + '.webp)', '--sahna-rang': sahnaRangi(mk) || '#3b2a7a' },
          },
          oj ? oj : h('i.ds-vau__fon', { 'aria-hidden': 'true' }),
          javoblar,
          h(
            'div.ds-vau__karta',
            // 16.12 (47 karta, 50/51): darsda — «Bosqichlar» shu pillaga birlashgan (bosqich n/m · nomi · savol), uzun dars nomi yo'q
            h(
              'div.ds-vau__chiplar',
              o.bosqich
                ? h('button.ds-vau__chip.ds-vau__chip--b', { type: 'button', title: 'Bosqichlar', 'aria-label': 'Bosqichlar ro‘yxati', onclick: o.bosqich.och }, ikon('menyu', { o: 14 }), h('b', o.bosqich.matn), h('small', 'savol ' + (s.i + 1) + ' / ' + s.n))
                : [h('span.ds-vau__chip', s.i + 1 + ' / ' + s.n), q.k ? h('span.ds-vau__chip', q.k) : null],
              x2,
            ),
            s.ph === 'q' && s.ends ? taymer(s.ends) : h('div.ds-vau__belgi', { class: rev ? 'ds-vau__belgi--ok' : '' }, rev ? ikon('tasdiq', { o: 44 }) : ikon('soat', { o: 40 })),
            h('div.ds-vau__matn', h('p.ds-vau__savol', q.q), rev && q.e ? h('p.ds-vau__izoh', q.e) : null),
            h('div.ds-vau__son', jon.javob, h('small', ikon('odamlar', { o: 16 }), ' javob')),
            rev && tj ? h('div.ds-vau__banner', h('small', 'To‘g‘ri javob'), h('div.ds-vau__javob', { class: 'oj-r' + ((q.c ?? 0) % 4) + (tj.length > 45 ? ' ds-vau__javob--uzun' : '') }, q.o?.length ? shakl(q.c ?? 0) : null, h('span', tj))) : null,
          ),
          ip,
          // 16.12 (Sultan: «savol va poyga almashib tursin yoki almashtirish mumkin bo'lsin»): ⇄ tugma, o'zi ham har 7 s almashadi
          ip ? h('button.ds-vau__almash', { type: 'button', title: 'Savol / poyga', 'aria-label': 'Savol va poygani almashtirish', onclick: e => almashtir(e.currentTarget.closest('.ds-vau')) }, '⇄') : null,
          rev && javobN ? konfetti(70, 0.9) : null,
        );
        if (ip) almashAvto(tana);
      } else
      tana = h(
        'div.ds-ikki.ds-ikki--panelsiz' + (dgm ? '.dg-savolda' : ''),
        dgm ? dgFon(s, dgCtx) : null,
        h(
          'div.ds-asosiy',
          h(
            'div.ds-savol-bosh',
            dgm ? null : h('span.o-chip', s.i + 1 + ' / ' + s.n),
            q.k ? h('span.o-chip.ds-k', q.k) : null,
            s.qp || (s.qp == null && (q.p ?? s.o?.pt) === 2) ? h('span.o-chip.ds-x2', s.qp ? '+' + s.qp : '×2') : (q.p ?? s.o?.pt) === 0 ? h('span.o-chip', '0') : null,
            dgm ? null : h('span.o-chip.ds-sahna-chip', sahnaNomi(ss.sc)),
            h('span.o-chip.ds-javob-soni', ikon('odamlar', { o: 16 }), jon.javob),
          ),
          // D6 (15.12): katta taymer savol yonida
          h('div.ds-savol-qator', s.ph === 'q' && s.ends ? taymer(s.ends) : null, h('p.ds-savol-matn', q.q)),
          // B11: muhrlangan konvert — javoblar dars oxirigacha yopiq
          s.dgs?.kv && s.dgs.kv.i === s.i && !s.dgs.kv.d ? h('div.dg-konvert.dg-konvert--kichik', h('i.dg-konvert__muhr')) : oj || javobMaydon(s),
          s.o?.rj === 'dg' ? dgQoshimcha(s, dgCtx) : null,
          s.ph === 'rev' && q.e ? h('p.ds-izoh', q.e) : null,
          panelKor ? ss.pan.node : null,
          !dgm && !oj && s.ph === 'q' && s.ends && harakatli(s.sc) ? yolda(s.sc, (q.t || s.o?.tm || 20) * 1000, s.ends - Date.now()) : null,
          dgm || (oj && s.ph === 'q') ? null : ss.sah.node,
        ),
      );
      ss.sah.yangila(savolQiymat(s));
      ss.pan.yangila(savolPanel(s));
    } else if (s.ph === 'end') tana = o.ichki && !o.yakun ? top5(s, pl) : podium(s, pl);
    kalitTepa = tepaK(s);
    const panel = ildiz.querySelector(':scope > .dz'); // ochiq sozlama paneli qayta chizishda yopilmasin
    mount(ildiz, boshqaruv(s), h('div.jl-doska__xato'), h('main.jl-doska__tana', tana), panel);
    // 16.12 (vau): o'yin sahnasi butun ekranda, panel ustida suzadi — kirish, lobby, savol (o'yin ichidagi javoblar), top-5 va podium
    ildiz.classList.toggle('jl-doska--vau', !!tana?.matches?.('.ds-vau, .ds-tan, .ds-lobby, .ds-yakun'));
    if (tana?.matches?.('.ds-vau')) requestAnimationFrame(() => vauJoyla(tana));
    else if (s.ph === 'q' || s.ph === 'rev') requestAnimationFrame(sigdir);
  }

  // 16.12: javob ochilgach sahna «savol» va «ishtirokchilar poygasi» orasida almashadi; ustoz ⇄ bossa avto to'xtaydi
  function almashtir(el, avto) {
    if (!el) return;
    if (!avto) el.dataset.qol = '1';
    el.classList.toggle('ds-vau--savolda');
  }
  function almashAvto(el) {
    const t = setInterval(() => {
      if (!el.isConnected || el.dataset.qol) return clearInterval(t);
      almashtir(el, true);
    }, 7000);
  }

  // 16.12 (vau): o'yin elementlari savol kartasi ostidan boshlanadi; uzun savol sig'masa harf kichrayadi, javob hech qachon kesilmaydi
  function vauJoyla(el) {
    const k = el.querySelector('.ds-vau__karta');
    if (!k || !el.isConnected) return;
    const m = k.querySelector('.ds-vau__savol');
    for (let f = 1; f >= 0.6 && k.offsetHeight > el.clientHeight * 0.34; f -= 0.08) m.style.setProperty('--sig', f.toFixed(2));
    const past = k.offsetTop + k.offsetHeight + 14;
    el.style.setProperty('--karta', past + 'px');
    yozuvSigdir(el);
  }
  // 17.12 (Sultan 6-karta: «ikkalasi ham, qo'pol buzilmasin»): uzun javob avval sal kichrayadi (ko'pi bilan ~25%),
  // shunda ham 3 qatordan oshsa — qog'oz (oq taxta) silliq cho'ziladi (.oj-yozuv--chozil), matn kesilmaydi
  function yozuvSigdir(el) {
    for (const s of el.querySelectorAll('.oj-el .oj-yozuv > span')) {
      const cs = getComputedStyle(s);
      const f0 = parseFloat(cs.fontSize);
      const lh = parseFloat(cs.lineHeight) || f0 * 1.2;
      let f = f0;
      while (s.offsetHeight > (lh * f * 3) / f0 + 2 && f > f0 * 0.76) s.style.fontSize = (f -= 0.5) + 'px';
      s.parentElement.classList.toggle('oj-yozuv--chozil', s.offsetHeight > (lh * f * 3) / f0 + 2);
    }
  }
  // 15.12: uzun savol bir ekranga sig'masa avval sahna yashiriladi, keyin harflar oz-ozdan kichrayadi — variant hech qachon kesilmaydi
  function sigdir() {
    const el = ildiz.querySelector('.ds-ikki--panelsiz > .ds-asosiy');
    if (!el) return;
    const sigmadi = () => el.scrollHeight > el.clientHeight + 1;
    if (sigmadi()) el.classList.add('ds-asosiy--zich');
    for (let k = 0.95; k >= 0.55 && sigmadi(); k -= 0.05) el.style.setProperty('--sig', k.toFixed(2));
  }

  function soat(ends) {
    const el = h('span.o-chip.jl-soat');
    const t = setInterval(() => (el.isConnected ? (el.textContent = Math.max(0, Math.ceil((ends - Date.now()) / 1000)) + ' s') : clearInterval(t)), 250);
    el.textContent = Math.max(0, Math.ceil((ends - Date.now()) / 1000)) + ' s';
    return el;
  }

  /* M6 (14.12): o'yinlar orasidagi tanaffus — top-5 pastdan yuqoriga chiqadi, yonida keyingi o'yin sahnasi va qoidasi, orqaga sanoq. */
  function tanaffus(s, pl) {
    // D8 (15.12): chapda katta top-3 ustunlar + orqaga sanoq, o'ngda to'liq reyting (takroriy Top-5 jadvali yo'q)
    const kel = s.chain[s.st + 1] || s.chain[s.st] || {};
    const uch = pl.slice(0, 3);
    const eng = Math.max(1, ...uch.map(x => x.s || 0));
    const pan = reytingPanel('Reyting');
    pan.yangila(pl);
    return h(
      'div.ds-ikki',
      h(
        'div.ds-asosiy.ds-tanaffus',
        h('div.ds-zbosh', h('h1', 'Tanaffus'), h('span.ds-sanoq-i', 'Keyingi o‘yin'), jon.qoldi),
        h(
          'div.ds-top3',
          [1, 0, 2].map(i => uch[i] && h('div.ds-top3__u', { class: 'ds-top3--' + (i + 1), style: { '--h': String(0.35 + 0.65 * ((uch[i].s || 0) / eng)) } }, avatar(uch[i].n), h('strong', uch[i].n), h('small', son(uch[i].s || 0) + ' ball'), h('div.ds-top3__t', String(i + 1)))),
        ),
        h('p.ds-keyingi', 'Keyingi: ', h('b', mex(kel.k)?.nom || kel.k), ' — ', mex(kel.k)?.tavsif || '', ' · ', sahnaNomi(kel.k)),
      ),
      pan.node,
    );
  }

  /* 15.12: dars ichida o'yin tugadi — butun dars bo'yicha umumiy ball, top-5 (podium dars oxirida) */
  function top5(s, pl) {
    // 16.12 (vau, 11-karta): o'yinlar orasida butun ekran podium — 3 ustun (3-, 2-, 1-o'rin navbat bilan), ostida 4–5-o'rinlar
    const L = pl.slice(0, 5);
    setTimeout(() => ildiz.isConnected && chal('goliblar'), 300);
    return h(
      'div.ds-yakun.ds-top5',
      L.length ? konfetti(60, 1.4) : null,
      h('h1', 'Reyting'),
      h(
        'div.ds-podium',
        [1, 0, 2].map(i => L[i] && h('div.ds-pod', { class: 'ds-pod--' + (i + 1) }, i === 0 ? h('span.ds-toj', '👑') : null, avatar(L[i].n), h('strong', L[i].n), h('small', son(L[i].s || 0) + ' ball'), h('div.ds-pod__t', String(i + 1)))),
      ),
      L.length > 3 ? h('ol.ds-top5__qolgan', L.slice(3).map((x, i) => h('li', { style: { '--d': String(i) } }, h('b', String(i + 4)), avatar(x.n), h('span', x.n), h('strong', son(x.s || 0))))) : null,
    );
  }

  /* L10 (14.12): podium shou — 3-, 2-, keyin 1-o'rin navbat bilan, baraban va konfetti; so'ng to'liq jadval. */
  function podium(s, pl) {
    const uch = pl.slice(0, 3);
    setTimeout(() => ildiz.isConnected && chal('goliblar'), 2600);
    // Y13 (15.12): Yangi yil mavsumida g'olib e'lon qilinganda salyut (konfetti bilan birga)
    if (uch.length && bayrammi())
      setTimeout(() => {
        const c = ildiz.isConnected && salyut(8);
        if (c) document.body.append(c);
      }, 2700);
    return h(
      'div.ds-yakun',
      uch.length ? konfetti() : null,
      h('h1', 'G‘oliblar'),
      h(
        'div.ds-podium',
        [1, 0, 2].map(i => uch[i] && h('div.ds-pod', { class: 'ds-pod--' + (i + 1) }, i === 0 ? h('span.ds-toj', '👑') : null, avatar(uch[i].n), h('strong', uch[i].n), h('small', son(uch[i].s) + ' ball'), h('div.ds-pod__t', String(i + 1)))),
      ),
      h(
        'div.ds-yakun__qolgan',
        jadval(pl),
        s.hard?.length ? h('section.jl-qiyin', h('h2.h3', 'Eng ko‘p adashilgan savollar'), h('ol', s.hard.map(x => h('li', x.q, h('small', ' · ' + x.n + ' kishi'))))) : null,
        s.rep?.hard?.length ? h('section.jl-qiyin', h('h2.h3', 'Eng qiyin savollar'), h('ol', s.rep.hard.map(x => h('li', x.q || '', h('small', ' · ' + x.p + '% to‘g‘ri'))))) : null,
        s.rep?.rows?.some(x => x.f) ? h('p.kz-izoh', 'Savol paytida ilovadan chiqqanlar: ' + s.rep.rows.filter(x => x.f).map(x => x.n + ' (' + x.f + ')').join(', ')) : null,
        o.ichki ? null : h('div.imt-ball__amal', tugma('Yangi o‘yin', { href: '/jonli/yangi' }), tugma('Studio', { href: '/studiya', tur: 'oq' })),
      ),
    );
  }

  // B-tur: doska o'yinlari uchun amallar (doska ham, telefon pulti ham shuni ishlatadi)
  const dgCtx = {
    kod,
    bitta: o.bitta,
    pick,
    keyingi: () => keyingi(),
    async dgs(v) {
      st && (st.dgs = v);
      const r = await api('web.live.cfg', { ...auth(), code: kod, dgs: v });
      if (r.err) mount(ildiz.querySelector('.jl-doska__xato') || ildiz, h('p.imt-ogoh', xm(r.err)));
      kalitChiz = '';
      yangila();
      return r;
    },
    async ball(x) {
      const r = await api('web.live.ball', { ...auth(), code: kod, ...x });
      kalitChiz = '';
      yangila();
      return r;
    },
    async ism(L) {
      const r = await api('web.live.ism', { ...auth(), code: kod, L });
      kalitChiz = '';
      yangila();
      return r;
    },
    pauza: () => !!st?.pz,
    async cut() {
      const r = await api('web.live.cut', { ...auth(), code: kod });
      kalitChiz = '';
      yangila();
      return r;
    },
    async add(q) {
      return api('web.live.cfg', { ...auth(), code: kod, add: q });
    },
    tarqat: di => api('live.state', { code: kod, host: 1, dist: 1, ...(di != null ? { di } : {}), ...auth() }),
    ildiz: () => ildiz,
  };
  await qoshiqlarYukla(); // 15.12: admin yuklagan qo'shiqlar (tanlangan bo'lsa doskada chalinadi)
  await yangila();
  soroq = setInterval(yangila, 1500);
  if (o.ichki) ildiz.classList.add('jl-doska--ichki');
  return { title: 'Jonli o‘yin doskasi', node: ildiz };
}
