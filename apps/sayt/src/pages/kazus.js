// Kazuslar — yangi dizaynda (11.12.2026, eski #/kazus va #/yozma o'rniga). Matnlar /data/kazus.json (eski st3.js + kz3data.js dan ko'chirilgan).
// /kazus — ro'yxat, /kazus/:id — kazus (3 chuqurlik: 1 daqiqa · Oddiy · Chuqur), /kazus/:id/yozma — yozma javob, AI baho (web.kz.baho).
import './imtihon.css';
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, tugma, kirishKerak } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];
let KESH = null;
const yukla = async () => (KESH ||= await fetch('/data/kazus.json').then(r => r.json()).catch(() => []));
const sozlar = s => s.split(/\s+/).length;
const daq = s => Math.max(1, Math.round(sozlar(s) / 180));

export default async function kazus({ p }) {
  const L = await yukla();
  if (!p.id) return royxat(L);
  const K = L.find(x => x.id === p.id);
  if (!K) return (await import('./topilmadi.js')).default();
  // J8 (15.12, Sultan): ikki rejim — «Yechish» (vaqt + yozish joyi) va bitta bosishda «Javobni ko'rish»
  if (p.bolim === 'javob') return sahifa(K);
  return yozma(K);
}

function royxat(L) {
  return {
    title: 'Kazuslar',
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom: 'Kazuslar', izoh: 'Real holat va aniq qoida: fakt, masala, yechim. Har birida seminar savollari va yozma javob.' }),
      // J11 (15.12): raqamli kartalar
      h('ol.mk-tor', ...L.map((K, i) => h('li', h('a.mk', { href: '/kazus/' + K.id }, h('span.mk__n', String(i + 1)), h('span.mk__matn', h('strong', K.title), h('span.kichik', K.fanN + ' · ' + K.mavzu + ' · ' + K.min + ' daqiqa')), h('span.mk__ochir', ikon('strelka', { o: 18 })))))),
      h('p.kz-izoh', L.length + ' ta kazus, har fandan.'),
    ),
  };
}

/** J8: kazus sahifasi tepasidagi rejim almashtirgich. */
function rejimTab(K, faol) {
  return h(
    'nav.kz-rejim',
    { 'aria-label': 'Kazus rejimi' },
    h('a', { href: '/kazus/' + K.id, class: faol === 'y' ? 'faol' : '', 'aria-current': faol === 'y' ? 'page' : null }, ikon('maqola', { o: 18 }), 'Yechish'),
    h('a', { href: '/kazus/' + K.id + '/javob', class: faol === 'j' ? 'faol' : '', 'aria-current': faol === 'j' ? 'page' : null }, ikon('tasdiq', { o: 18 }), 'Javobni ko‘rish'),
  );
}

function sahifa(K) {
  let d = 'n';
  const alt = {};
  const oqildi = {};
  const savol = {};
  const ildiz = h('div.sahifa.kz');
  const tanaQ = h('div.kz-tana');
  const tablar = h('div.ichki-tab', { role: 'tablist', 'aria-label': 'O‘qish chuqurligi' });
  const op = () => true; // J8: «Javobni ko'rish» rejimida yechim darhol ochiq

  const chizTab = () =>
    mount(
      tablar,
      [
        ['q', '1 daqiqa'],
        ['n', 'Oddiy'],
        ['d', 'Chuqur o‘qish'],
      ].map(([v, n]) => h('button.ichki-tab__b', { type: 'button', role: 'tab', 'aria-selected': String(d === v), onclick: () => ((d = v), chiz()) }, n, v === 'd' && !S.premium ? ikon('qulf', { o: 14 }) : null)),
    );

  const qisqa = () =>
    h(
      'div.kz-snap',
      K.snap.filter(([t]) => op() || !/^(Yechim|Qoida)/.test(t)).map(([t, m]) => h('div.kz-snap__q', h('strong', t), h('p', m))),
    );
  const oddiy = () =>
    K.sec.map((s, i) => {
      if (!op() && /^(Tahlil|Xulosa)/.test(s.h)) return null;
      const m = alt[i] || 't';
      return h(
        'section.karta.kz-bolim',
        h(
          'div.kz-bolim__bosh',
          h('h2.h3', s.h),
          h(
            'label.kz-alt',
            h('span', 'Ko‘rinish'),
            h(
              'select.kiritma.kiritma--kichik',
              { onchange: e => ((alt[i] = e.target.value), chiz()) },
              [
                ['t', 'Asl matn'],
                ['s', 'Soddalashtirilgan'],
                ['q', 'Qisqa'],
                ['d', 'Chuqurroq'],
              ].map(([v, n]) => h('option', { value: v, selected: m === v }, n)),
            ),
          ),
        ),
        h('p.kz-matn', s[m] || s.t),
      );
    });
  const chuqur = () => {
    if (!S.premium)
      return h(
        'section.karta.kz-qulf',
        ikon('qulf', { o: 22 }),
        h('h2.h3', 'Chuqur o‘qish — Premium'),
        h('p', 'To‘liq ish materiali: bayonnoma, ko‘rsatmalar, ekspertiza va sud amaliyoti — bo‘limlarga bo‘lingan.'),
        h('ul.kz-qulf__r', K.deep.map(([t, m]) => h('li', t, h('small', sozlar(m) + ' so‘z · ' + daq(m) + ' daq')))),
        tugma('Tariflarni ko‘rish', { href: '/tariflar' }),
      );
    const n = K.deep.filter((_, i) => oqildi[i]).length;
    return [
      h('div.kz-progress', h('span', n + ' / ' + K.deep.length + ' bo‘lim o‘qildi'), h('div.imt-progress', h('i', { style: { width: (n / K.deep.length) * 100 + '%' } }))),
      ...K.deep.map(([t, m], i) =>
        h(
          'section.karta.kz-bolim',
          { class: oqildi[i] ? 'kz-bolim--oqildi' : '' },
          h('div.kz-bolim__bosh', h('h2.h3', t), h('small', sozlar(m) + ' so‘z · ' + daq(m) + ' daq'), h('label.imt-filtr', h('input', { type: 'checkbox', checked: !!oqildi[i], onchange: () => ((oqildi[i] = !oqildi[i]), chiz()) }), 'O‘qildi')),
          h('p.kz-matn', m),
        ),
      ),
    ];
  };
  const seminar = () =>
    h(
      'section.karta.kz-seminar',
      h('h2.h3', 'Seminarga tayyorlaning'),
      h('p.kz-izoh', 'Ustoz so‘raydigan savollar. Avval o‘ylab ko‘ring, keyin kartani bosib ag‘daring.'),
      // J10 (15.12): ag'dariladigan kartochkalar
      h(
        'ol.kz-ag',
        K.cold.map(([q, a], i) =>
          h(
            'li',
            h(
              'button.kz-ag__k',
              { type: 'button', 'aria-pressed': savol[i] ? 'true' : 'false', onclick: e => ((savol[i] = !savol[i]), e.currentTarget.setAttribute('aria-pressed', String(!!savol[i]))) },
              h('span.kz-ag__old', h('span.kz-ag__n', String(i + 1)), h('span', q), h('small', 'Bosing — javob')),
              h('span.kz-ag__orqa', h('span.kz-ag__n', ikon('tasdiq', { o: 16 })), h('span', a)),
            ),
          ),
        ),
      ),
    );

  function chiz() {
    chizTab();
    mount(tanaQ, d === 'q' ? [qisqa()] : d === 'n' ? [qisqa(), ...oddiy()] : chuqur(), seminar(), h('div.imt-ball__amal.kz-amal', tugma('Mavzu mashqi', { href: '/mashq/mavzu?set=' + K.fan + '-' + K.t, tur: 'oq', ikonka: 'vazifa' })));
  }

  mount(
    ildiz,
    sarlavha({ yol: [...YOL, { nom: 'Kazuslar', url: '/kazus' }], nom: K.title, izoh: K.fanN + ' · ' + K.mavzu + ' · ' + K.cite + ' · ' + K.min + ' daqiqa' }),
    rejimTab(K, 'j'),
    tablar,
    tanaQ,
  );
  chiz();
  return { title: K.title, node: ildiz };
}

const QISM = [
  ['masala', 'Masala', 'Qanday huquqiy savol hal qilinishi kerak?'],
  ['qoida', 'Qoida', 'Qaysi modda va qism qo‘llanadi? Uning shartlari.'],
  ['qollash', 'Qo‘llash', 'Qoidani faktlarga qo‘llang.'],
  ['xulosa', 'Xulosa', 'Yakuniy malaka va javobgarlik.'],
];
const BAHO_XATO = {
  prem: 'AI baho Premium va ustozlar uchun. Pastda namuna yechim bilan solishtiring.',
  off: 'AI baho hozir o‘chiq. Namuna yechim bilan solishtiring.',
  limit: 'Kunlik limit: 5 ta baho. Ertaga yana urinib ko‘ring.',
  short: 'Javob juda qisqa: har qismga kamida bir-ikki gap yozing.',
  budget: 'Bu oy AI byudjeti tugadi. Namuna bilan solishtiring.',
};
const lsOl = k => {
  try {
    return JSON.parse(localStorage.getItem(k)) || null;
  } catch {
    return null;
  }
};

function yozma(K) {
  const nom = K.title;
  const yol = [...YOL, { nom: 'Kazuslar', url: '/kazus' }];
  // J9 (15.12): chapda kazus (yopishqoq), o'ngda javob joylari
  const chap = h('aside.kz-chap', h('section.karta.kz-bolim.kz-holat', h('div.kz-bolim__bosh', h('h2.h3', 'Kazus'), h('small', K.fanN + ' · ' + K.cite)), h('p.kz-matn', K.sec[0].t), K.snap.filter(([t]) => /^Masala/.test(t)).map(([t, m]) => h('div.kz-snap__q', h('strong', t), h('p', m)))));
  const bosh_ = ichi => ({ title: 'Yechish: ' + K.title, node: h('div.sahifa.kz', sarlavha({ yol, nom, izoh: K.fanN + ' · ' + K.mavzu + ' · ' + K.min + ' daqiqa' }), rejimTab(K, 'y'), h('div.kz-ikki', chap, h('div.kz-ong', ...ichi))) });
  if (!kirganmi()) return bosh_([kirishKerak('Yozma javob')]);
  const kalit = 'dy_yz_' + K.id;
  const d = lsOl(kalit) || { a: {}, t0: 0 };
  const saqla = () => localStorage.setItem(kalit, JSON.stringify(d));
  const qoldi = () => (d.t0 ? Math.max(0, 1800 - Math.floor((Date.now() - d.t0) / 1000)) : 1800);
  const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const soat = h('span.imt-soat__son', mmss(qoldi()));
  const soatQ = h('div.imt-soat', { role: 'timer' }, ikon('soat', { o: 18 }), soat);
  const natija = h('div');
  const namuna = h('div');
  const maydonlar = QISM.map(([f, n, izoh]) => {
    const ta = h('textarea.kiritma.kz-yoz', { rows: f === 'qollash' ? 7 : 4, value: d.a[f] || '', readOnly: !!d.t0 && !qoldi(), 'aria-describedby': 'yz-' + f, oninput: e => ((d.a[f] = e.target.value), d.t0 || ((d.t0 = Date.now()), yur()), saqla()) });
    return h('label.maydon.kz-maydon', h('span.kz-maydon__nom', n), h('small', { id: 'yz-' + f }, izoh), ta);
  });
  let taymer = null;
  function yur() {
    clearInterval(taymer);
    taymer = setInterval(() => {
      if (!soat.isConnected) return clearInterval(taymer);
      const s = qoldi();
      soat.textContent = mmss(s);
      soatQ.classList.toggle('imt-soat--kam', s < 300);
      if (!s) {
        clearInterval(taymer);
        for (const m of maydonlar) m.querySelector('textarea').readOnly = true;
      }
    }, 1000);
  }
  if (d.t0) yur();
  const namunaKor = () =>
    mount(namuna, h('section.karta.kz-bolim', h('h2.h3', 'Namuna yechim'), K.sec.slice(1).map(s => [h('h3.kz-namuna__h', s.h), h('p.kz-matn', s.t)])));
  const baholash = async e => {
    const b = e.currentTarget;
    b.disabled = true;
    mount(natija, h('p.kz-izoh', 'Baholanmoqda… (20–40 soniya)'));
    const r = await api('web.kz.baho', { token: S.token, kz: K.id, jv: d.a });
    b.disabled = false;
    clearInterval(taymer);
    namunaKor();
    if (!r.ok) return mount(natija, h('p.imt-ogoh', BAHO_XATO[r.err] || 'Baholab bo‘lmadi. Keyinroq urinib ko‘ring.'));
    mount(
      natija,
      h(
        'section.karta.imt-ball',
        h('div.imt-ball__halqa', { style: { '--f': r.jami } }, h('strong', String(r.jami)), h('span', '/ 100')),
        h(
          'div.imt-ball__matn',
          h('h2.h2', 'AI baho'),
          h('p', r.umumiy),
          h('ul.kz-qism', (r.parts || []).map(x => h('li', h('div.kz-qism__bosh', h('strong', QISM.find(q => q[0] === x.k)?.[1] || x.k), h('span', x.ball + ' / 25')), h('div.imt-progress', h('i', { style: { width: x.ball * 4 + '%' } })), h('p', x.izoh)))),
        ),
      ),
    );
  };
  return bosh_([
    h('div.kz-ong__bosh', h('div', h('h2.h3', 'Javobingiz'), h('p.kichik', 'Masala → qoida → qo‘llash → xulosa. 30 daqiqa, yozishni boshlasangiz vaqt yuradi.')), soatQ),
    ...maydonlar,
    h('div.imt-ball__amal', tugma('Baholash', { onclick: baholash, ikonka: 'ai' }), tugma('Javobni ko‘rish', { tur: 'oq', href: '/kazus/' + K.id + '/javob' })),
    natija,
    namuna,
  ]);
}
