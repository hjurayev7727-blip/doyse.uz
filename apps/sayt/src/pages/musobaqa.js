// Haftalik musobaqa — yangi dizaynda, to'liq ekran (11.12.2026, eski #/musobaqa o'rniga).
// Server o'zgarmaydi: contest.get → holat (soon/open/closed), savollar (mc — test, ts — tasnif, jf — juftlash), top-10; contest.submit {ans}.
import './imtihon.css';
import { h, mount, sana } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, bosh, tugma, blok } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { DOYSE_MUALLIF, muallif } from '../ui/ishonch.js';
import { tgUlash } from '../ui/ulashish.js';
import { saytHavola } from '../core/havola.js';
import { tashqiOch } from '../core/tg.js';

const YOL = [{ nom: 'Yakshanba chempionati', url: '/chempionat' }];
const FMT = { klassik: 'Klassik test', tasnif: 'Tasnif', aralash: 'Aralash (test, tasnif, juftlash)' };
const vaqt = ms => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const hh = Math.floor((s % 86400) / 3600);
  const mm = Math.floor((s % 3600) / 60);
  return d ? d + ' kun ' + hh + ' soat' : hh ? hh + ' soat ' + mm + ' daqiqa' : mm + ':' + String(s % 60).padStart(2, '0');
};

export default async function musobaqa() {
  const nom = 'Yakshanba chempionati: fanlar'; // P80 (12.12): bitta «Yakshanba chempionati»
  // 18.12 (Sultan 5-punkt): bu faqat test ekrani — vaqt, g'oliblar va avvalgi natijalar /chempionat sahifasida (oraliq matn sahifasi yo'q)
  const chm = () => (bor('/chempionat', { almashtir: true }), { title: nom, node: h('div') });
  if (!kirganmi()) return chm();
  const r = await api('contest.get', { stok: S.stok });
  if (r.err) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), bosh({ ikonka: 'kubok', nom: 'Musobaqa ochilmadi', matn: xatoMatni(r.err) })) };
  const title = r.title || nom;
  if (r.st === 'open' && r.qs?.length && !r.my?.done) return { title, node: oldi(r, title) };
  if (r.st !== 'open') return chm();
  return { title, node: holat(r, title) };
}

function jadval(top) {
  if (!top?.length) return null;
  return blok(
    'Eng yaxshi 10 natija',
    {},
    h(
      'ol.mus-top',
      top.map((x, i) => h('li', h('span.mus-top__o', String(i + 1)), h('span.mus-top__n', x.name, x.gr ? h('small', x.gr) : null), h('strong', String(Math.round(x.score * 10) / 10)), h('small', vaqt(x.ms)))),
    ),
  );
}

function holat(r, title) {
  const farq = r.now - Date.now();
  const soat = h('strong.mus-sanoq');
  const tik = () => {
    if (!soat.isConnected) return clearInterval(t);
    const hozir = Date.now() + farq;
    soat.textContent = r.st === 'soon' ? vaqt(r.open - hozir) : '';
    if (r.st === 'soon' && hozir >= r.open) (clearInterval(t), bor('/musobaqa', { qayta: true }));
  };
  const t = setInterval(tik, 1000);
  tik();
  const my = r.my?.done ? r.my : null;
  return h(
    'div.sahifa',
    sarlavha({ yol: YOL, nom: title }),
    h(
      'section.karta.mus-holat',
      h('div', h('span.imt-teg', r.st === 'soon' ? 'Tez orada' : r.st === 'open' ? 'Ochiq' : 'Yakunlangan'), h('h2.h3', FMT[r.fmt] || 'Test'), h('p', r.n + ' ball · ' + r.min + ' daqiqa · ' + sana(r.open) + ' – ' + sana(r.close))),
      r.st === 'soon' ? h('div.mus-holat__s', h('span', 'Boshlanishiga'), soat) : null,
      my ? h('div.mus-holat__s', h('span', 'Natijangiz'), h('strong.mus-sanoq', Math.round(my.score * 10) / 10 + ' / ' + r.n)) : null,
      r.st === 'closed' && r.nfmt ? h('p.kz-izoh', 'Keyingi musobaqa formati: ' + (FMT[r.nfmt] || r.nfmt)) : null,
    ),
    jadval(r.top),
  );
}

function oldi(r, title) {
  const qs = r.qs;
  const N = qs.length;
  const ans = qs.map(q => (q.k === 'jf' ? [null, null, null, null] : null));
  const farq = r.now - Date.now();
  const tugash = (r.t0 || r.now) + r.min * 60e3;
  let i = 0;
  let tanlangan = null; // juftlashda tanlangan chap element
  let yuborildi = false;
  const ildiz = h('div.imt');
  const karta = h('section.imt-savol', { tabIndex: -1, 'aria-live': 'polite' });
  const chiziq = h('i');
  const hisob = h('span.imt-hisob');
  const soat = h('span.imt-soat__son');
  const soatQ = h('div.imt-soat', { role: 'timer', 'aria-label': 'Qolgan vaqt' }, ikon('soat', { o: 18 }), soat);
  const pastki = h('nav.imt-pastki');

  const taymer = setInterval(() => {
    if (!ildiz.isConnected) return clearInterval(taymer);
    const q = tugash - (Date.now() + farq);
    soat.textContent = vaqt(q);
    soatQ.classList.toggle('imt-soat--kam', q < 120e3);
    if (q <= 0) yubor();
  }, 1000);
  soat.textContent = vaqt(tugash - (Date.now() + farq));

  function chiz() {
    const q = qs[i];
    const javobN = ans.filter(a => (Array.isArray(a) ? a.some(x => x !== null) : a !== null)).length;
    hisob.textContent = javobN + ' / ' + N;
    chiziq.style.width = ((i + 1) / N) * 100 + '%';
    let ichi;
    if (q.k === 'jf') {
      const a = ans[i];
      ichi = [
        h('p.imt-savol__matn', q.ttl || 'Juftlarini toping'),
        h('p.kz-izoh', 'Chapdan elementni, keyin o‘ngdan unga mosini tanlang.'),
        h(
          'div.mus-juft',
          h('div.mus-juft__u', q.L.map((t, j) => h('button.imt-v', { type: 'button', 'aria-pressed': String(tanlangan === j), class: a[j] !== null ? 'imt-v--tanlangan' : '', onclick: () => ((tanlangan = j), chiz()) }, h('span.imt-v__harf', String(j + 1)), h('span.imt-v__matn', t)))),
          h(
            'div.mus-juft__u',
            q.R.map((t, k) => {
              const kim = a.indexOf(k);
              return h('button.imt-v', { type: 'button', disabled: tanlangan === null, class: kim >= 0 ? 'imt-v--tanlangan' : '', onclick: () => (a.forEach((x, j) => x === k && (a[j] = null)), (a[tanlangan] = k), (tanlangan = null), chiz()) }, h('span.imt-v__harf', kim >= 0 ? String(kim + 1) : '·'), h('span.imt-v__matn', t));
            }),
          ),
        ),
      ];
    } else {
      ichi = [
        q.k === 'ts' && h('span.imt-teg', 'Toifasini tanlang · ' + (q.ttl || '')),
        h('p.imt-savol__matn', q.q),
        h(
          'div.imt-variant',
          { role: 'radiogroup', 'aria-label': 'Javob variantlari' },
          q.o.map((v, j) => h('button.imt-v', { type: 'button', role: 'radio', 'aria-checked': String(ans[i] === j), onclick: () => ((ans[i] = j), chiz()) }, h('span.imt-v__harf', 'ABCDEFGH'[j]), h('span.imt-v__matn', v))),
        ),
      ];
    }
    mount(karta, h('div.imt-savol__bosh', h('span.imt-savol__n', i + 1 + ' / ' + N)), ...ichi, q.s ? h('p.imt-tahlil__modda', ikon('maqola', { o: 14 }), q.s) : null, muallif({ tuzgan: DOYSE_MUALLIF }));
    mount(pastki, tugma('Oldingi', { tur: 'oq', disabled: i === 0, onclick: () => ((i = Math.max(0, i - 1)), (tanlangan = null), chiz()) }), i + 1 < N ? tugma('Keyingi', { ikonka: 'strelka', onclick: () => ((i += 1), (tanlangan = null), chiz()) }) : tugma('Yakunlash', { onclick: () => yubor() }));
  }

  async function yubor() {
    if (yuborildi) return;
    yuborildi = true;
    clearInterval(taymer);
    mount(ildiz, h('div.imt-kutish', h('div.imt-kutish__aylana'), h('p', 'Javoblaringiz tekshirilmoqda…')));
    const x = await api('contest.submit', { stok: S.stok, ans });
    document.documentElement.classList.remove('toliq-ekran');
    if (x.err) {
      yuborildi = false;
      return mount(ildiz, h('div.sahifa', bosh({ ikonka: 'kubok', nom: 'Natija yuborilmadi', matn: xatoMatni(x.err), amal: tugma('Qayta yuborish', { onclick: yubor }) })));
    }
    const foiz = x.n ? Math.round((x.score / x.n) * 100) : 0;
    mount(
      ildiz,
      h(
        'div.sahifa.imt-natija',
        sarlavha({ yol: YOL, nom: 'Natija: ' + title }),
        h(
          'section.karta.imt-ball',
          h('div.imt-ball__halqa', { style: { '--f': foiz } }, h('strong', Math.round(x.score * 10) / 10 + ''), h('span', '/ ' + x.n)),
          h('div.imt-ball__matn', h('h2.h2', x.late ? 'Vaqtdan keyin yuborildi' : 'Natijangiz qabul qilindi'), h('p', 'Sarflangan vaqt: ' + vaqt(x.ms || 0)), h('p.kz-izoh', 'Reyting musobaqa yopilgach e’lon qilinadi.'), h('div.imt-ball__amal', tugma('Chempionat sahifasi', { href: '/chempionat' }), tugma('Natijamni ulashish', { tur: 'oq', ikonka: 'telegram', onclick: () => tashqiOch(tgUlash(saytHavola('/chempionat'), 'Doyse yakshanba chempionatida ' + Math.round(x.score * 10) / 10 + ' / ' + x.n + ' ball oldim! Sen-chi?')) }))),
        ),
      ),
    );
    scrollTo({ top: 0 });
  }

  document.documentElement.classList.add('toliq-ekran');
  mount(
    ildiz,
    h('header.imt-yuqori', h('button.imt-yop', { type: 'button', 'aria-label': 'Chiqish', onclick: () => bor('/chempionat') }, ikon('yop', { o: 20 })), h('div.imt-yuqori__nom', h('strong', title), h('span', N + ' ta savol · vaqt sizda birinchi ochilgandan boshlab')), soatQ, tugma('Yakunlash', { kichik: true, onclick: () => yubor() })),
    h('div.imt-tana.imt-tana--yakka', h('div.imt-asosiy', h('div.imt-progress', { 'aria-hidden': 'true' }, chiziq), karta, pastki, h('p.kz-izoh', 'Javob berilgan: ', hisob))),
  );
  chiz();
  return ildiz;
}
