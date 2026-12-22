// Mashq rejimlari — yangi dizaynda, to'liq ekran (11.12.2026, eski #/mashq-* va #/kunlik o'rniga).
// /mashq/bugun — Bugungi vazifa (dt.get / dt.ans), /mashq/blits, /mashq/sprint, /mashq/diagnostika, /mashq/aqlli, /mashq/xatolar.
// ?bank=sert — Milliy sertifikat banki (blits, diagnostika, aqlli = sert.xk). Server o'zgarmaydi; javob darhol, izoh va manba bilan.
import { savolMatn, qisqaVariant, abMatn, shriftUlash, shriftTugmalar } from '../ui/savol-matn.js';
import { manbaAjrat } from '../core/manba.js';
import { raund, ozlashYoz, ozlashFoiz } from '../core/ozlash.js';
import { tangaBelgi } from '../ui/qobiq.js';
import './imtihon.css';
import { h, mount, son } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { chiqishSora, orqagaQayt } from '../core/orqaga.js';
import { sarlavha, kirishKerak, bosh, tugma, xabarnoma } from '../ui/komponent.js';
import { takrorlashYangila } from '../core/takrorlash.js';
import { ikon } from '../ui/ikon.js';
import { songgiQosh } from '../core/malumot.js';
import { tebranish } from '../core/tg.js';
import { konfetti } from '../core/harakat.js';
import { zaifGrafik, guruhla, tahlilQator } from '../ui/natija.js';
import { natijaMaskot } from '../ui/maskot.js';
import { limitOyna, kvotaTugasaOyna } from '../ui/limit-oyna.js';
import { duelJuft } from '../ui/pet-xislat2.js';
import { DOYSE_MUALLIF, ishonch, muallif } from '../ui/ishonch.js';

const sert = q => q.get('bank') === 'sert';
/** Savol fani — «Xato topdingizmi?» xabarida ko'rinadi. */
const savolFani = (rejim, q) => (rejim === 'qonun' || sert(q) ? 'Milliy sertifikat' : rejim === 'mavzu' ? (q.get('set') || '').split('-')[0] : (S.fanlarim || [])[0]?.fan || 'jh');
export const REJIM = {
  bugun: { nom: 'Bugungi vazifa', izoh: 'Har kuni yangi savollar. Xatolar Xato kitobiga tushadi.', start: () => ['dt.get', {}] },
  blits: { nom: 'Blits', izoh: 'Har savolga cheklangan vaqt. Tez va aniq javob bering.', start: q => ['blitz.start', sert(q) ? { bank: 'sert' } : {}], blits: 1 },
  sprint: { nom: 'Kazus sprint', izoh: '3 daqiqa. 3 ta xatoda tugaydi.', start: () => ['blitz.start', { sprint: 1 }], sprint: 1 },
  diagnostika: { nom: 'Diagnostika', izoh: 'Har mavzudan savollar: darajangiz va zaif mavzularingiz aniqlanadi.', start: q => ['diag.start', sert(q) ? { bank: 'sert' } : {}] },
  aqlli: { nom: 'Xatolar ustida ishlash', izoh: 'Zaif mavzularingiz va oldingi xatolaringiz asosida.', start: q => (sert(q) ? ['sert.xk', { token: S.token }] : ['smart.start', {}]) },
  mavzu: { nom: 'Mavzu mashqi', izoh: 'Mavzu savollari: javob darhol, izoh va manba bilan.', yukla: async q => {
    const set = q.get('set') || '';
    const r = await apiGet('oyin', { id: set + '-quiz' }, { ttl: 0 });
    if (r.err) return r;
    // P66b: mavzuning barcha savollari, har raund 10 ta yangi aralash (xatolar qaytadi)
    const hammasi = (r.items || []).map((x, i) => ({ id: set + ':' + i, ...x }));
    return { ok: 1, title: r.title, qs: raund(set, hammasi), jami: hammasi.length };
  } },
  duel: { nom: 'Duel: tasodifiy raqib', izoh: '10 savol, har biriga 12 soniya. Raqibingiz natijasidan ko‘p to‘plang.', start: q => ['m6.duel.rand', sert(q) ? { bank: 'sert' } : {}], blits: 1 },
  // P48–P51, P54 (12.12): qonun testi — bitta test ekrani: taymersiz, javob darhol (serverda), izoh + modda, 20 talik bloklar, chiqsa davom etadi
  qonun: {
    nom: 'Qonun bo‘yicha mashq',
    izoh: 'Javob darhol, izoh va modda bilan.',
    blok: 20,
    davomli: 1,
    yukla: async q => {
      const id = q.get('id') || '';
      const kalit = 'dy_qm_' + id;
      let uid = null;
      try {
        uid = localStorage.getItem(kalit);
      } catch {}
      if (uid) {
        const x = await api('sert.resume', { token: S.token, id: uid });
        if (x.ok && x.javoblar.filter(a => a != null).length < x.savollar.length)
          return { ok: 1, id: x.id, title: x.title, kalit, oldin: x.javoblar, oklar: x.oklar, qs: x.savollar.map(v => ({ id: v.i, q: v.q, o: v.o })) };
      }
      const t = await api('sert.test', { token: S.token, qonun: id, mashq: 1 });
      if (t.err) return t;
      try {
        localStorage.setItem(kalit, t.id);
      } catch {}
      return { ok: 1, id: t.id, title: t.title, kalit, qs: t.savollar.map(v => ({ id: v.i, q: v.q, o: v.o })) };
    },
    // 16.12: javob «j» kalitida — «a» amal nomi (api() uni ustidan yozardi → server «unknown» qaytarib, har javobda «Nimadir xato ketdi»)
    tekshir: (r, i, j) => api('sert.check', { token: S.token, id: r.id, i, j }),
  },
  xatolar: { nom: 'Xato kitobi', izoh: 'Adashgan savollaringiz 1, 3, 7 va 14 kundan keyin qaytadi.', start: () => ['xk.due', { n: 10 }] },
};
const XATO = {
  limit: "Bugungi 20 ta bepul savol tugadi. Ertaga yana davom eting yoki Premium bilan cheksiz ishlang.",
  fan: "Bu rejim Jinoyat huquqi savollari bo'yicha. Faningiz mashqlari Fanlar bo'limida.",
  kam: "Savollar hali yetarli emas.",
  nosess: 'Sessiya topilmadi. Qaytadan boshlang.',
  ko: "«Talaba ko'zi» rejimida bajarilmaydi.",
};
const xm = e => XATO[e] || xatoMatni(e);
const YOL = [{ nom: 'Fanlar', url: '/fanlar' }];
const YOL_DUEL = [{ nom: 'Duel', url: '/duel' }];

export default async function mashq({ p, query }) {
  const R = REJIM[p.rejim];
  if (!R) return (await import('./topilmadi.js')).default();
  const nom = (sert(query) ? 'Sertifikat: ' : '') + R.nom;
  const yol = p.rejim === 'qonun' ? [{ nom: 'Qonunlar', url: '/sertifikat/qonunlar' }] : sert(query) ? [{ nom: 'Sertifikat', url: '/sertifikat' }] : p.rejim === 'duel' ? YOL_DUEL : YOL;
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), kirishKerak(nom)) };
  let r;
  if (R.yukla) {
    r = await R.yukla(query);
    // 19.12 (Sultan): bepul tarifda kuniga 20 savol — brauzerda yuklanadigan mashqlar ham shu kvotadan
    if (r.ok && r.qs?.length && !S.premium && !S.vip) {
      const k = await api('kvota.ol', { stok: S.stok, n: r.qs.length });
      if (k.err === 'limit') r = { err: 'limit' };
      else if (k.ok && k.n) r.qs = r.qs.slice(0, k.n);
    }
  }
  else {
    const [a, body] = R.start(query);
    r = await api(a, { stok: S.stok, ...body });
  }
  const qs = r.qs || [];
  const bajarilgan = p.rejim === 'bugun' && r.ok && r.a && r.a.every(x => x !== null);
  if (r.err || !qs.length || bajarilgan) {
    const matn = bajarilgan
      ? 'Bugungi vazifa bajarilgan. Ertaga yangi savollar bo‘ladi.'
      : r.err
        ? xm(r.err)
        : p.rejim === 'xatolar'
          ? "Hozircha takrorlanadigan xato yo'q. Mashq qiling — adashgan savollar shu yerga tushadi."
          : 'Savollar topilmadi.';
    if (r.err === 'limit') limitOyna(sert(query) || p.rejim === 'qonun' ? 's' : 'f', 400);
    return {
      title: nom,
      node: h(
        'div.sahifa',
        sarlavha({ yol, nom }),
        bosh({
          ikonka: bajarilgan ? 'tasdiq' : 'vazifa',
          nom: bajarilgan ? 'Barakalla!' : r.err === 'limit' ? 'Bugungi limit tugadi' : 'Boshlab bo‘lmadi',
          matn,
          amal: h('div.imt-ball__amal', r.err === 'limit' && tugma('Premium olish', { href: '/tariflar' }), tugma(yol[0].nom, { tur: 'oq', href: yol[0].url })),
        }),
      ),
    };
  }
  if (p.rejim === 'duel') r.sec = r.per || 12;
  const nom2 = (p.rejim === 'mavzu' || p.rejim === 'qonun') && r.title ? r.title : nom;
  if ((p.rejim === 'mavzu' || p.rejim === 'qonun') && r.title) songgiQosh({ nom: r.title, url: location.pathname + location.search, ikonka: 'vazifa' }); // Bosh sahifa: «Davom ettirish»
  const yol2 = p.rejim === 'mavzu' ? [{ nom: 'Mavzu', url: '/fanlar/' + (query.get('set') || '').replace('-', '/mavzu/') }] : yol;
  return { title: nom2, node: ijro({ R, rejim: p.rejim, nom: nom2, yol: yol2, r, qs, query }) };
}

const MAQTOV = ['Barakalla!', 'Zo‘r!', 'Aynan shunday!', 'Ajoyib!', 'Mana bu javob!'];

function ijro({ R, rejim, nom, yol, r, qs, query }) {
  // 18.12 (Sultan): testlar «Keyingi» bilan emas, scroll bilan — tepada nechta savol borligi ko'rinadi. Vaqtli rejimlar (blits, sprint, duel) avvalgidek.
  if (!R.blits && !R.sprint && rejim !== 'duel') return ijroScroll({ R, rejim, nom, yol, r, qs, query });
  const N = qs.length;
  const res = []; // { id, ok, a }
  let i = 0;
  let tanlov = null;
  let xatolar = 0;
  let tugadi = false;
  let fin = null; // dt.ans yakuni
  if (rejim === 'bugun' && Array.isArray(r.a)) {
    // qisman bajarilgan bugungi vazifa — oldingi javoblar hisobga olinadi
    r.a.forEach((x, k) => x !== null && res.push({ id: qs[k].id, ok: x === qs[k].c ? 1 : 0, a: x }));
    i = r.a.indexOf(null);
  }
  if (Array.isArray(r.oldin)) {
    // P51: chiqib ketilgan mashq — berilgan javoblar saqlangan, birinchi javobsiz savoldan davom etadi
    r.oldin.forEach((x, k) => x != null && k < N && res.push({ id: qs[k].id, ok: r.oklar?.[k] ? 1 : 0, a: x }));
    const bosh0 = r.oldin.findIndex((x, k) => k < N && x == null);
    i = bosh0 < 0 ? Math.min(res.length, N - 1) : bosh0;
  }
  let kutish = false;
  const ildiz = shriftUlash(h('div.imt'));
  const karta = h('section.imt-savol', { tabIndex: -1, 'aria-live': 'polite' });
  const chiziq = h('i');
  const hisob = h('span.imt-hisob');
  const soat = h('span.imt-soat__son');
  const soatQuti = h('div.imt-soat', { role: 'timer', hidden: !(R.blits || R.sprint) }, ikon('soat', { o: 18 }), soat);
  const pastki = h('nav.imt-pastki');
  let taymer = null;
  let qoldi = 0;
  const sprintTugash = R.sprint ? Date.now() + (r.sec || 180) * 1000 : 0;

  function vaqtBoshla() {
    clearInterval(taymer);
    if (!R.blits && !R.sprint) return;
    qoldi = R.blits ? r.sec || 30 : 0;
    const qadam = () => {
      if (!ildiz.isConnected) return clearInterval(taymer);
      const s = R.sprint ? Math.ceil((sprintTugash - Date.now()) / 1000) : qoldi--;
      soat.textContent = s > 59 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(Math.max(0, s));
      soatQuti.classList.toggle('imt-soat--kam', s <= 5);
      if (s <= 0) {
        clearInterval(taymer);
        if (R.sprint) yakun();
        else javob(-1);
      }
    };
    qadam();
    taymer = setInterval(qadam, 1000);
  }

  // oxirgi ketma-ket to'g'ri javoblar soni (jonlilik)
  const ketma = () => {
    let n = 0;
    for (let k = res.length - 1; k >= 0 && res[k].ok; k--) n++;
    return n;
  };

  function chiz() {
    const q = qs[i];
    const k = res.length;
    hisob.textContent = Math.min(i + 1, N) + ' / ' + N;
    chiziq.style.width = (k / N) * 100 + '%';
    const javobBor = tanlov !== null;
    const tog = javobBor && tanlov === q.c;
    mount(
      karta,
      (q.why === 'x' || q.why === 'w') && h('div.imt-savol__bosh', q.why === 'x' && h('span.imt-teg', 'Oldingi xato'), q.why === 'w' && h('span.imt-teg', 'Zaif mavzu')),
      // 18.12 (Sultan): «1-SAVOL» belgisi o'rniga raqam matn bilan bir qatorda
      ...(b => (b[0].prepend(h('b.ix-s__n', i + 1 + '.'), ' '), b))(savolMatn(String(q.q || '').replace(/^\s*\d{1,3}\s*[.)]\s+/, ''))),
      h(
        'div.imt-variant',
        { role: 'radiogroup', 'aria-label': 'Javob variantlari', class: qisqaVariant(q.o) ? 'imt-variant--qisqa' : '' },
        (q.o || []).map((v, j) =>
          h(
            'button.imt-v',
            {
              type: 'button',
              role: 'radio',
              disabled: javobBor || kutish,
              'aria-checked': tanlov === j ? 'true' : 'false',
              class: javobBor ? (j === q.c ? 'imt-v--togri' : j === tanlov ? 'imt-v--xato' : 'imt-v--sokin') : '',
              onclick: () => javob(j),
            },
            h('span.imt-v__harf', 'ABCDEFGH'[j]),
            h('span.imt-v__matn', abMatn(v)),
          ),
        ),
      ),
      javobBor &&
        !R.blits &&
        h(
          'div.imt-fikr',
          { class: tog ? 'imt-fikr--ok' : 'imt-fikr--xato' },
          h('strong', ikon(tog ? 'tasdiq' : 'yop', { o: 18 }), tanlov < 0 ? 'Vaqt tugadi' : tog ? MAQTOV[(i + res.length) % MAQTOV.length] : "Noto'g'ri — keyingisida topasiz!"),
          q.e && h('p', q.e),
          q.s && h('p.imt-tahlil__modda', ikon('maqola', { o: 14 }), q.s),
          // J21: qiyin savolni umumiy chatga — «Do'stdan so'rash»
          !tog && S.stok && tugma('Do‘stdan so‘rash', { tur: 'oq', kichik: true, ikonka: 'chat', onclick: () => import('./chat.js').then(m => m.yuborishOyna({ k: 'q', t: q.q, o: q.o || [] })) }),
        ),
      // vaqtli rejimlarda (blits, sprint, duel) faqat muallif qatori: havola chalg'itadi — xabar natijadagi xatolar ro'yxatidan beriladi
      R.blits || R.sprint ? muallif({ tuzgan: DOYSE_MUALLIF }) : ishonch({ tuzgan: DOYSE_MUALLIF, id: q.id, fan: savolFani(rejim, query), q: q.q }),
    );
    mount(
      pastki,
      h('span.imt-hisob', ketma() >= 2 ? h('b.imt-seriya', '🔥 ' + ketma() + ' ketma-ket') : res.filter(x => x.ok).length + " ta to'g'ri"),
      javobBor && !R.blits && tugma(i + 1 >= N || (R.sprint && xatolar >= 3) ? 'Natijani ko‘rish' : 'Keyingi', { onclick: keyingi, ikonka: 'strelka' }),
    );
  }

  const juft = rejim === 'duel' ? duelJuft() : null;
  async function javob(j) {
    const q = qs[i];
    if (tanlov !== null || tugadi || kutish) return;
    clearInterval(taymer);
    if (R.tekshir) {
      // P50: javob serverda darhol tekshiriladi (to'g'ri javob, izoh, modda) va urinishga yoziladi (P51)
      kutish = true;
      karta.setAttribute('aria-busy', 'true');
      const x = await R.tekshir(r, i, j);
      kutish = false;
      karta.removeAttribute('aria-busy');
      if (x.err) return xabarnomaYoz(x.err === 'done' ? 'Bu urinish yakunlangan. Yangisini boshlang.' : xatoMatni(x.err));
      Object.assign(q, { c: x.c, e: x.e || q.e, s: x.s || q.s });
    }
    tanlov = j;
    const ok = j === q.c ? 1 : 0;
    if (!ok) xatolar++;
    res.push({ id: q.id, ok, a: j });
    if (rejim === 'mavzu') ozlashYoz(query.get('set') || '', q.id, ok, r.jami);
    if (rejim === 'bugun')
      api('dt.ans', { stok: S.stok, i, j }).then(x => {
        if (x?.done) fin = x.res || {};
      });
    if (!R.blits && !R.sprint && rejim !== 'bugun' && rejim !== 'diagnostika' && rejim !== 'mavzu' && rejim !== 'qonun' && !(sert(query) && rejim === 'aqlli')) api('weak.ans', { stok: S.stok, id: q.id, ok });
    tebranish(ok ? 'light' : 'medium');
    dispatchEvent(new CustomEvent('dy:javob', { detail: { ok: !!ok } })); // 17.12: pet bayram qiladi / boshini chayqaydi
    juft?.javob(!!ok); // 18.12 (karta 26): tasodifiy duelda ham ikki Doysecha
    chiz();
    if (ok) {
      const b = karta.querySelector('.imt-v--togri');
      const k = b?.getBoundingClientRect();
      if (k) (b.dataset.uchqun = '1'), konfetti(k.left + 30, k.top + k.height / 2);
    }
    if (R.blits) setTimeout(keyingi, ok ? 700 : 1600);
    // V19 (13.12, Sultan): to'g'ri javobda 1.4 soniyadan keyin o'zi o'tadi; noto'g'rida izoh o'qiladi, «Keyingi» bosiladi
    else if (ok && i + 1 < N && !R.blok) {
      const k = i;
      setTimeout(() => i === k && !tugadi && tanlov !== null && keyingi(), 1400);
    }
  }

  function keyingi() {
    if (tugadi) return;
    if (i + 1 >= N || (R.sprint && xatolar >= 3)) return yakun();
    // P49: 20 talik bloklar — blok oxirida qisqa natija, davom etish yoki yakunlash
    if (R.blok && (i + 1) % R.blok === 0 && !karta.dataset.blok) return blokOraliq();
    delete karta.dataset.blok;
    i++;
    tanlov = null;
    chiz();
    vaqtBoshla();
    scrollTo({ top: 0 });
  }

  function blokOraliq() {
    const b = Math.floor(i / R.blok);
    const oxirgi = res.slice(b * R.blok, (b + 1) * R.blok);
    const okB = oxirgi.filter(x => x.ok).length;
    karta.dataset.blok = '1';
    mount(
      karta,
      h('div.imt-blok', h('span.imt-teg', b + 1 + '-blok tugadi'), h('h2.h2', okB + ' / ' + oxirgi.length + " to'g'ri"), h('p.kichik', 'Jami: ' + res.filter(x => x.ok).length + ' / ' + res.length + ' · qolgan ' + (N - res.length) + ' ta savol. Javoblaringiz saqlandi — xohlagan payt qaytib davom etasiz.')),
    );
    mount(pastki, tugma('Yakunlash', { tur: 'oq', onclick: yakun }), tugma('Keyingi ' + Math.min(R.blok, N - res.length) + ' ta', { onclick: keyingi, ikonka: 'strelka' }));
  }

  async function yakun() {
    if (tugadi) return;
    tugadi = true;
    clearInterval(taymer);
    mount(ildiz, h('div.imt-kutish', h('div.imt-kutish__aylana'), h('p', 'Natija hisoblanmoqda…')));
    fin = await natijaYoz({ R, rejim, nom, yol, r, qs, query, res, fin, ildiz });
  }

  mount(
    ildiz,
    h(
      'header.imt-yuqori',
      h('button.imt-yop', { type: 'button', 'aria-label': 'Chiqish', onclick: () => chiqishSora(() => (clearInterval(taymer), orqagaQayt()), R.davomli ? { matn: 'Javoblaringiz saqlandi — keyin shu joydan davom etasiz.' } : {}) }, ikon('yop', { o: 20 })),
      h('div.imt-yuqori__nom', h('strong', nom), h('span', rejim === 'duel' && r.opp ? 'Raqib: ' + (r.opp.name || 'o‘yinchi') : R.izoh)),
      juft ? h('div.imt-yuqori__duel', juft.el) : null,
      soatQuti,
      shriftTugmalar(ildiz), // 18.12: shrift A− / A+ — hamma testlarda bir xil
      h('span.imt-yuqori__hisob', hisob),
    ),
    h('div.imt-tana.imt-tana--yakka', h('div.imt-asosiy', h('div.imt-progress', { 'aria-hidden': 'true' }, chiziq), karta, pastki)),
  );
  chiz();
  vaqtBoshla();
  return ildiz;
}

/** 18.12 (Sultan): mashq — bitta uzun sahifa. Har savol o'z kartasida, javob darhol tekshiriladi (izoh shu kartada),
 *  tepada yopishqoq panel: savollar kataklari (to'g'ri — yashil, xato — qizil), hisob, A− / A+, «Yakunlash». */
function ijroScroll({ R, rejim, nom, yol, r, qs, query }) {
  const N = qs.length;
  const javob = new Array(N).fill(null); // tanlangan variant
  const okl = new Array(N).fill(null); // 1 / 0
  if (rejim === 'bugun' && Array.isArray(r.a)) r.a.forEach((x, k) => x !== null && k < N && ((javob[k] = x), (okl[k] = x === qs[k].c ? 1 : 0)));
  if (Array.isArray(r.oldin)) r.oldin.forEach((x, k) => x != null && k < N && ((javob[k] = x), (okl[k] = r.oklar?.[k] ? 1 : 0)));
  const kutish = new Set();
  let fin = null;
  let tugadi = false;

  const ildiz = shriftUlash(h('div.imt.ix.ix--mashq'));
  const hisob = h('span.ix-hisob');
  const kataklar = h('div.ix-kataklar', { role: 'list', 'aria-label': 'Savollar' });
  const katak = qs.map((_, k) => h('button.ix-k', { type: 'button', role: 'listitem', 'aria-label': k + 1 + '-savol', onclick: () => ot(k) }, String(k + 1)));
  mount(kataklar, katak);
  const bolim = qs.map((_, k) => h('article.ix-s', { id: 'ix-' + (k + 1), 'data-i': k, 'aria-label': k + 1 + '-savol' }));

  function holat() {
    let bor_ = 0;
    let tog = 0;
    katak.forEach((b, k) => {
      b.classList.toggle('ix-k--ok', okl[k] === 1);
      b.classList.toggle('ix-k--xato', okl[k] === 0);
      if (okl[k] != null) bor_++;
      if (okl[k] === 1) tog++;
    });
    hisob.textContent = bor_ + ' / ' + N + (bor_ ? ' · ' + tog + ' to‘g‘ri' : '');
  }

  function chiz(k) {
    const q = qs[k];
    const t = javob[k];
    const javobBor = t !== null;
    const tog = javobBor && t === q.c;
    const bloklar = savolMatn(String(q.q || '').replace(/^\s*\d{1,3}\s*[.)]\s+/, ''));
    bloklar[0].prepend(h('b.ix-s__n', k + 1 + '.'), ' ');
    mount(
      bolim[k],
      h(
        'div.ix-s__ich',
        (q.why === 'x' || q.why === 'w') && h('div.imt-savol__bosh', h('span.imt-teg', q.why === 'x' ? 'Oldingi xato' : 'Zaif mavzu')),
        ...bloklar,
        h(
          'div.imt-variant',
          { role: 'radiogroup', 'aria-label': k + 1 + '-savol variantlari', class: qisqaVariant(q.o) ? 'imt-variant--qisqa' : '' },
          (q.o || []).map((v, j) =>
            h(
              'button.imt-v',
              {
                type: 'button',
                role: 'radio',
                disabled: javobBor || kutish.has(k),
                'aria-checked': t === j ? 'true' : 'false',
                class: javobBor ? (j === q.c ? 'imt-v--togri' : j === t ? 'imt-v--xato' : 'imt-v--sokin') : '',
                onclick: () => tanla(k, j),
              },
              h('span.imt-v__harf', 'ABCDEFGH'[j]),
              h('span.imt-v__matn', abMatn(v)),
            ),
          ),
        ),
        javobBor &&
          h(
            'div.imt-fikr',
            { class: tog ? 'imt-fikr--ok' : 'imt-fikr--xato' },
            h('strong', ikon(tog ? 'tasdiq' : 'yop', { o: 18 }), tog ? MAQTOV[k % MAQTOV.length] : 'Noto‘g‘ri'),
            q.e && h('p', q.e),
            q.s && h('p.imt-tahlil__modda', ikon('maqola', { o: 14 }), q.s),
          ),
        javobBor && ishonch({ tuzgan: DOYSE_MUALLIF, id: q.id, fan: savolFani(rejim, query), q: q.q }),
      ),
    );
  }

  async function tanla(k, j) {
    const q = qs[k];
    if (javob[k] !== null || tugadi || kutish.has(k)) return;
    if (R.tekshir) {
      kutish.add(k);
      bolim[k].setAttribute('aria-busy', 'true');
      const x = await R.tekshir(r, k, j);
      kutish.delete(k);
      bolim[k].removeAttribute('aria-busy');
      if (x.err) return xabarnomaYoz(x.err === 'done' ? 'Bu urinish yakunlangan. Yangisini boshlang.' : xatoMatni(x.err));
      Object.assign(q, { c: x.c, e: x.e || q.e, s: x.s || q.s });
    }
    javob[k] = j;
    const ok = j === q.c ? 1 : 0;
    okl[k] = ok;
    if (rejim === 'mavzu') ozlashYoz(query.get('set') || '', q.id, ok, r.jami);
    if (rejim === 'bugun')
      api('dt.ans', { stok: S.stok, i: k, j }).then(x => {
        if (x?.done) fin = x.res || {};
      });
    if (rejim !== 'bugun' && rejim !== 'diagnostika' && rejim !== 'mavzu' && rejim !== 'qonun' && !(sert(query) && rejim === 'aqlli')) api('weak.ans', { stok: S.stok, id: q.id, ok });
    tebranish(ok ? 'light' : 'medium');
    dispatchEvent(new CustomEvent('dy:javob', { detail: { ok: !!ok } }));
    chiz(k);
    holat();
    if (ok) {
      const b = bolim[k].querySelector('.imt-v--togri');
      const kk = b?.getBoundingClientRect();
      if (kk) konfetti(kk.left + 30, kk.top + kk.height / 2);
    }
  }

  const kuz = new IntersectionObserver(
    L => {
      for (const x of L) if (x.isIntersecting) katak.forEach((b, k) => b.classList.toggle('ix-k--joriy', k === +x.target.dataset.i));
    },
    { rootMargin: '-35% 0px -60% 0px' },
  );
  bolim.forEach(b => kuz.observe(b));

  function ot(k) {
    const el = bolim[k];
    if (!el) return;
    const ust = panel.getBoundingClientRect().height + 8;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - ust, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  const tasdiq = h('dialog.imt-tasdiq', { 'aria-label': 'Yakunlash' });
  function yakunSora() {
    const qolgan = okl.filter(x => x == null).length;
    if (!qolgan) return yakun();
    mount(
      tasdiq,
      h('h2.h3', 'Yakunlaysizmi?'),
      h('p', qolgan + ' ta savolga javob berilmagan.'),
      h('div.imt-tasdiq__amal', tugma('Davom etish', { tur: 'oq', onclick: () => tasdiq.close() }), tugma('Yakunlash', { onclick: () => (tasdiq.close(), yakun()) })),
    );
    tasdiq.showModal();
  }

  async function yakun() {
    if (tugadi) return;
    tugadi = true;
    kuz.disconnect();
    mount(ildiz, h('div.imt-kutish', h('div.imt-kutish__aylana'), h('p', 'Natija hisoblanmoqda…')));
    const res = [];
    qs.forEach((q, k) => okl[k] != null && res.push({ id: q.id, ok: okl[k], a: javob[k] }));
    fin = await natijaYoz({ R, rejim, nom, yol, r, qs, query, res, fin, ildiz, ans: javob.map(a => a ?? -1) });
  }

  const panel = h(
    'header.ix-panel',
    h(
      'div.ix-panel__qator',
      h('button.imt-yop', { type: 'button', 'aria-label': 'Chiqish', onclick: () => chiqishSora(() => (kuz.disconnect(), orqagaQayt()), R.davomli ? { matn: 'Javoblaringiz saqlandi — keyin shu joydan davom etasiz.' } : {}) }, ikon('yop', { o: 20 })),
      h('div.ix-nom', h('strong', nom), hisob),
      shriftTugmalar(ildiz),
      tugma('Yakunlash', { kichik: true, onclick: yakunSora }),
    ),
    kataklar,
  );
  qs.forEach((_, k) => chiz(k));
  holat();
  mount(ildiz, panel, h('main.ix-tana', ...bolim, h('div.ix-oxir', tugma('Yakunlash', { keng: true, onclick: yakunSora }), muallif({ tuzgan: DOYSE_MUALLIF }))), tasdiq);
  return ildiz;
}

/** Yakun: natijani serverga yozish va natija ekrani (Keyingi va scroll rejimlari uchun umumiy). */
async function natijaYoz({ R, rejim, nom, yol, r, qs, query, res, fin, ildiz, ans }) {
  const n = res.length;
  const ok = res.filter(x => x.ok).length;
  const sorov = [];
  const sertBank = sert(query);
  if (rejim === 'diagnostika') sorov.push(api('diag.finish', { stok: S.stok, res, ...(sertBank ? { bank: 'sert' } : {}) }));
  else if ((R.blits || R.sprint) && r.sid) sorov.push(api('blitz.done', { stok: S.stok, sid: r.sid, ans: qs.map((_, k) => res[k]?.a ?? null) }));
  else if (rejim === 'duel') sorov.push(api('m6.duel.rand.done', { stok: S.stok, id: r.id, ans: qs.map((_, k) => res[k]?.a ?? null) }));
  else if (rejim === 'qonun') {
    sorov.push(api('sert.finish', { token: S.token, id: r.id, qism: 1, javoblar: [] }));
    try {
      localStorage.removeItem(r.kalit);
    } catch {}
  } else if (rejim === 'mavzu') sorov.push(api('web.result', { token: S.token, id: query.get('set') + '-quiz', n, ok }));
  else if (rejim !== 'bugun' && rejim !== 'duel') sorov.push(api('act.add', { stok: S.stok, n, ok }));
  if (rejim !== 'bugun' && rejim !== 'mavzu' && rejim !== 'qonun') sorov.push(api('xk.ans', { stok: S.stok, res, ...(sertBank ? { token: S.token, bank: 'sert' } : {}) }).then(x => takrorlashYangila(x, sertBank)));
  if (rejim === 'bugun' && !fin) {
    const x = await api('dt.ans', { stok: S.stok, ans: ans || qs.map((_, k) => res[k]?.a ?? -1) });
    if (x?.done) fin = x.res || {};
  }
  const [d] = await Promise.all(sorov);
  document.documentElement.classList.remove('toliq-ekran');
  mount(ildiz, natija({ nom, yol, n, ok, dg: rejim === 'diagnostika' && d?.ok ? d : null, fin, rejim, query, qs, res, dl: rejim === 'duel' ? { ...(d || {}), raqib: r.opp } : null }));
  scrollTo({ top: 0 });
  if (rejim !== 'bugun' && rejim !== 'duel') kvotaTugasaOyna(sertBank || rejim === 'qonun' ? 's' : 'f');
  return fin;
}

// P56 (12.12): savol oxiridagi «('DHA' 8-sinf darsligi, 3-dars)» kabi manba matndan ajratiladi va savol ostida kichik qatorda ko'rinadi
export { manbaAjrat };
const xabarnomaYoz = m => xabarnoma(m, 'xato');

/** Q29 (12.12): natija — bayram ekrani (yulduzlar) va bitta «Keyingi qadam». */
function bayram(foiz, rejim) {
  const kq =
    rejim === 'bugun'
      ? { nom: 'Darslik darsi', izoh: 'Bugungi yo‘lning keyingi bekati', url: '/sertifikat' }
      : foiz >= 80
        ? { nom: 'Sinov imtihoni', izoh: 'Tayyorligingizni to‘liq variantda tekshiring', url: '/sertifikat/sinov' }
          : { nom: 'Kunlik test', izoh: 'Har kuni 10 savol — seriyani uzmang', url: '/sertifikat/kunlik' };
  return h(
    'section.imt-bayram.imt-bayram--yangi',
    h('a.imt-bayram__keyingi', { href: kq.url }, h('span.kichik', 'Keyingi qadam'), h('strong', kq.nom), h('span.kichik', kq.izoh), ikon('ong', { o: 18 })),
  );
}

function natija({ nom, yol, n, ok, dg, fin, rejim, query, dl, qs, res }) {
  const by = new Map(qs.map(q => [q.id, q]));
  const J = res.map((x, i) => ({ ...x, n: i + 1, q: by.get(x.id) || {} }));
  const xato = J.filter(x => !x.ok);
  // 17.12 (Sultan karta): kunlik test natijasi eslab qolinadi — ertaga «Kecha: 8 / 10» bo'lib chiqadi
  if (fin) try { localStorage.setItem('dy_dt_oxirgi', JSON.stringify({ d: new Date().toDateString(), ok, n })); } catch {}
  // zaif mavzular: savol mavzusi (m03 → nomi) — fan katalogidan; bitta mavzu mashqida grafik kerak emas
  const zaif = h('div');
  const fanId = (S.fanlarim || [])[0]?.fan || 'jh';
  if (rejim !== 'mavzu' && rejim !== 'qonun' && xato.length)
    apiGet('oyinlar', {}, { ttl: 3600_000 }).then(r => {
      const nomi = new Map((r?.list || []).filter(g => g.fan === fanId).map(g => [g.t, g.title]));
      mount(zaif, zaifGrafik(guruhla(J.map(x => ({ ok: x.ok, nom: nomi.get(x.q.t) || String(x.q.s || '').split(/[,;]|\s+\d/)[0].trim() })))));
    });
  const foiz = n ? Math.round((ok / n) * 100) : 0;
  return h(
    'div.sahifa.imt-natija',
    sarlavha({ yol, nom: 'Natija: ' + nom }),
    h(
      'section.karta.imt-ball.imt-ball--yangi',
      natijaMaskot(foiz),
      h('div.imt-ball__foiz', h('strong', foiz + '%'), h('span', ok + ' / ' + n + ' to‘g‘ri')),
      h(
        'div.imt-ball__matn',
        h('h2.h2', dl ? (dl.err ? 'Natija saqlanmadi' : dl.win ? 'G‘alaba!' : 'Bu safar raqib yutdi') : foiz >= 80 ? 'A’lo natija' : foiz >= 50 ? 'Yaxshi natija' : 'Ko‘proq mashq kerak'),
        dl && dl.raqib && h('p', 'Siz: ', h('strong', String(dl.me ?? ok)), ' · ', dl.raqib.name || 'Raqib', ': ', h('strong', String(dl.opp ?? dl.raqib.ok ?? 0))),
        dl && dl.coin ? h('p.imt-ball__mukofot', tangaBelgi(16), '+' + son(dl.coin) + ' coin') : null,
        dg && h('p', 'Darajangiz: ', h('strong', dg.level), dg.weak?.length ? ' · Zaif: ' + dg.weak.map(x => x.name).join(', ') : ''),
        fin && (fin.coins || fin.streak) && h('p.imt-ball__mukofot', ikon('olov', { o: 16 }), [fin.streak && fin.streak + ' kunlik seriya', fin.coins && '+' + son(fin.coins) + ' coin'].filter(Boolean).join(' · ')),
        rejim === 'mavzu' && ozlashFoiz(query.get('set') || '') != null && h('p.imt-ball__mukofot', ikon('tasdiq', { o: 16 }), 'Mavzu o‘zlashtirildi: ' + ozlashFoiz(query.get('set') || '') + '%'),
        rejim !== 'qonun' && rejim !== 'mavzu' && xato.length > 0 && h('p.imt-ogoh', "Xato qilgan savollaringiz Xato kitobiga tushdi: 1, 3, 7 va 14 kundan keyin qaytadi."),
        h(
          'div.imt-ball__amal',
          rejim !== 'xatolar' && xato.length > 0 && tugma('Xatolar ustida ishlash', { href: sert(query) || rejim === 'qonun' ? '/sertifikat/aqlli' : '/mashq/xatolar', ikonka: 'strelka' }),
          rejim !== 'bugun' && tugma(rejim === 'mavzu' ? 'Keyingi raund' : 'Yana mashq', { onclick: () => bor(location.pathname + location.search, { qayta: true }), tur: xato.length && rejim !== 'xatolar' ? 'oq' : 'sariq' }),
          n > 0 && S.stok && tugma('Chatga yuborish', { tur: 'oq', ikonka: 'chat', onclick: () => import('./chat.js').then(m => m.yuborishOyna({ k: 'res', t: String(nom).slice(0, 60), ok, n })) }),
          tugma(rejim === 'duel' ? 'Duel' : yol[0].nom, { href: rejim === 'duel' ? '/duel' : yol[0].url, tur: 'oq' }),
        ),
      ),
    ),
    bayram(foiz, rejim),
    zaif,
    xato.length > 0 &&
      h(
        'section.karta.imt-tahlil-blok',
        h('h2.h3', 'Xatolar — ' + xato.length + ' ta'),
        h(
          'ol.imt-tahlil',
          xato.map(x => tahlilQator({ n: x.n, q: x.q.q, ok: 0, siz: x.q.o?.[x.a], togri: x.q.o?.[x.q.c], izoh: x.q.e, modda: x.q.s, id: x.id, fan: savolFani(rejim, query) })),
        ),
        muallif({ tuzgan: DOYSE_MUALLIF }),
      ),
  );
}
