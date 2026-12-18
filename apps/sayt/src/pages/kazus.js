// Kazuslar — yangi dizaynda (11.12.2026, eski #/kazus va #/yozma o'rniga). Matnlar /data/kazus.json (eski st3.js + kz3data.js dan ko'chirilgan).
// /kazus — ro'yxat, /kazus/:id — kazus (3 chuqurlik: 1 daqiqa · Oddiy · Chuqur), /kazus/:id/yozma — yozma javob, AI baho (web.kz.baho).
import './imtihon.css';
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi, ochiq as tarifOchiq } from '../core/sessiya.js';
import { sarlavha, bosh, tugma, qator, kirishKerak } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { DOYSE_MUALLIF, ishonch } from '../ui/ishonch.js';
import { komp, fanHue } from '../ui/komp.js';

const YOL = [{ nom: 'Fanlar', url: '/fanlar' }];
let KESH = null;
const yukla = async () => (KESH ||= await fetch('/data/kazus.json').then(r => r.json()).catch(() => []));
const sozlar = s => s.split(/\s+/).length;
const daq = s => Math.max(1, Math.round(sozlar(s) / 180));
const ochiq = new Set(); // yechim talaba o'ylagandan keyin ochiladi

export default async function kazus({ p }) {
  const L = await yukla();
  if (!p.id) return royxat(L);
  const K = L.find(x => x.id === p.id);
  if (!K) return (await import('./topilmadi.js')).default();
  if (p.bolim === 'yozma') return yozma(K);
  return sahifa(K);
}

/** 18A (komp-vau): qiyinlik — matn hajmi bo'yicha kazuslar orasida 1–3 daraja. */
const hajm = K => sozlar([...K.sec.map(s => s.t), ...K.deep.map(([, m]) => m)].join(' '));
const yechilgan = id => {
  const d = lsOl('dy_yz_' + id);
  return !!(d && Object.values(d.a || {}).some(v => String(v).trim().length > 20));
};
function kompKarta(K, daraja) {
  const QN = ['', 'Oson', 'O‘rta', 'Qiyin'];
  return h(
    'a.kv-kz',
    { href: '/kazus/' + K.id, style: { '--h': String(fanHue(K.fan)) } },
    h('span.kv-kz__bosh', h('span.kv-kz__fan', K.fanN), yechilgan(K.id) ? h('span.kv-kz__yech', ikon('tasdiq', { o: 14 }), 'Yechilgan') : null),
    h('strong.kv-kz__nom', K.title),
    h('span.kv-kz__mavzu', K.mavzu),
    h(
      'span.kv-kz__pastki',
      h('span.kv-kz__qiyin', { title: 'Qiyinlik: ' + QN[daraja], dataset: { d: String(daraja) } }, h('i'), h('i'), h('i'), h('em', QN[daraja])),
      h('span', ikon('soat', { o: 14 }), K.min + ' daqiqa'),
    ),
  );
}

function royxat(L) {
  if (komp()) {
    const H = L.map(hajm).sort((a, b) => a - b);
    const daraja = K => {
      const x = hajm(K);
      return x <= H[Math.floor(H.length / 3)] ? 1 : x <= H[Math.floor((H.length * 2) / 3)] ? 2 : 3;
    };
    return {
      title: 'Kazuslar',
      node: h(
        'div.sahifa',
        sarlavha({ yol: YOL, nom: 'Kazuslar', izoh: 'Real holat va aniq qoida: fakt, masala, yechim. Har birida seminar savollari va yozma javob.' }),
        h('div.kv-kz-grid', ...L.map(K => kompKarta(K, daraja(K)))),
        h('p.kz-izoh', L.length + ' ta kazus, har fandan.'),
      ),
    };
  }
  return {
    title: 'Kazuslar',
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom: 'Kazuslar', izoh: 'Real holat va aniq qoida: fakt, masala, yechim. Har birida seminar savollari va yozma javob.' }),
      h('div.ruyxat', ...L.map(K => qator({ url: '/kazus/' + K.id, nom: K.title, izoh: K.fanN + ' · ' + K.mavzu, vaqt: K.min + ' daqiqa', ikonka: 'tarozi' }))),
      h('p.kz-izoh', L.length + ' ta kazus, har fandan.'),
    ),
  };
}

function sahifa(K) {
  let d = 'n';
  const alt = {};
  const oqildi = {};
  const savol = {};
  const ildiz = h('div.sahifa.kz', { class: komp() ? 'kv-papka' : '', style: { '--h': String(fanHue(K.fan)) }, dataset: { ish: K.id.toUpperCase() } });
  const tanaQ = h('div.kz-tana');
  const tablar = h('div.ichki-tab', { role: 'tablist', 'aria-label': 'O‘qish chuqurligi' });
  const op = () => ochiq.has(K.id);

  const chizTab = () =>
    mount(
      tablar,
      [
        ['q', '1 daqiqa'],
        ['n', 'Oddiy'],
        ['d', 'Chuqur o‘qish'],
      ].map(([v, n]) => h('button.ichki-tab__b', { type: 'button', role: 'tab', 'aria-selected': String(d === v), onclick: () => ((d = v), chiz()) }, n, v === 'd' && !tarifOchiq('f') ? ikon('qulf', { o: 14 }) : null)),
    );

  const qisqa = () =>
    h(
      'div.kz-snap',
      K.snap.filter(([t]) => op() || !/^(Yechim|Qoida)/.test(t)).map(([t, m]) => h('div.kz-snap__q', h('strong', t), h('p', m))),
    );
  const ochTugma = () => (op() ? null : h('div.kz-och', h('p', 'Avval o‘zingiz yeching. Javobingiz tayyor bo‘lsa, yechimni oching.'), tugma('Javobim tayyor: yechimni ko‘rish', { onclick: () => (ochiq.add(K.id), chiz()), ikonka: 'tasdiq' })));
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
    if (!tarifOchiq('f'))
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
  // 19A (komp-vau): Faktlardagi vaqtlar — voqealar vaqt chizig'i (kamida 2 ta vaqt bo'lsa)
  const vaqtChiziq = () => {
    const t = K.sec[0]?.t || '';
    const M = [...t.matchAll(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/g)];
    if (M.length < 2) return null;
    const V = M.map((m, i) => {
      let g = t.slice(m.index + m[0].length, M[i + 1]?.index ?? t.length).replace(/^\s*(da|dan|gacha)\b[\s,]*/, '');
      const oxir = g.search(/[a-zʻ’‘'ʼ]{3,}\.(\s|$)/);
      if (oxir >= 0) g = g.slice(0, g.indexOf('.', oxir) + 1);
      return [m[0], g.trim().replace(/[.,;]$/, '')];
    });
    return h('section.kv-vaqt', h('h2.kv-vaqt__s', ikon('soat', { o: 16 }), 'Voqealar vaqti'), h('ol', ...V.map(([v, g]) => h('li', h('b', v), h('span', g)))));
  };
  // 20A (komp-vau): kompyuterda seminar savollari aylanuvchi kartalar
  const flip = () =>
    h(
      'section.karta.kz-seminar.kv-flip-q',
      h('h2.h3', 'Seminarga tayyorlaning'),
      h('p.kz-izoh', 'Ustoz so‘raydigan 3 savol. Avval o‘ylang, keyin kartani bosib javobni ko‘ring.'),
      h(
        'div.kv-flip-grid',
        K.cold.map(([q, a], i) =>
          h(
            'button.kv-flip',
            { type: 'button', class: savol[i] ? 'ochiq' : '', 'aria-pressed': String(!!savol[i]), onclick: e => ((savol[i] = !savol[i]), e.currentTarget.classList.toggle('ochiq', !!savol[i]), e.currentTarget.setAttribute('aria-pressed', String(!!savol[i]))) },
            h('span.kv-flip__ich', h('span.kv-flip__old', h('em', i + 1 + '-savol'), h('span', q), h('small', 'Bosing — javob')), h('span.kv-flip__orqa', h('em', 'Javob'), h('span', a))),
          ),
        ),
      ),
    );
  const seminar = () =>
    komp() ? flip() : h(
      'section.karta.kz-seminar',
      h('h2.h3', 'Seminarga tayyorlaning'),
      h('p.kz-izoh', 'Ustoz so‘raydigan 3 savol. Avval o‘zingiz javob bering, keyin oching.'),
      h(
        'ol.kz-savollar',
        K.cold.map(([q, a], i) => h('li', h('p', q), savol[i] ? h('p.kz-javob', ikon('tasdiq', { o: 16 }), a) : tugma('Javobni ko‘rish', { tur: 'oq', kichik: true, onclick: () => ((savol[i] = 1), chiz()) }))),
      ),
    );

  function chiz() {
    chizTab();
    mount(tanaQ, d === 'q' ? [qisqa(), ochTugma()] : d === 'n' ? [qisqa(), komp() ? vaqtChiziq() : null, ochTugma(), ...oddiy()] : chuqur(), seminar());
  }

  mount(
    ildiz,
    sarlavha({ yol: [...YOL, { nom: 'Kazuslar', url: '/kazus' }], nom: K.title, izoh: K.fanN + ' · ' + K.mavzu + ' · ' + K.cite + ' · ' + K.min + ' daqiqa' }),
    h('div.imt-ball__amal.kz-amal', tugma('Yozma javob', { href: '/kazus/' + K.id + '/yozma', ikonka: 'maqola' }), tugma('Mavzu mashqi', { href: '/mashq/mavzu?set=' + K.fan + '-' + K.t, tur: 'oq' })),
    tablar,
    tanaQ,
    ishonch({ tuzgan: DOYSE_MUALLIF, id: 'kazus-' + K.id, fan: K.fan, q: 'Kazus: ' + K.title }),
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
  const nom = 'Yozma javob';
  const yol = [...YOL, { nom: 'Kazuslar', url: '/kazus' }, { nom: K.title, url: '/kazus/' + K.id }];
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), kirishKerak('Yozma javob')) };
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
  return {
    title: nom + ': ' + K.title,
    node: h(
      'div.sahifa.kz',
      sarlavha({ yol, nom, izoh: 'Masala → qoida → qo‘llash → xulosa. 30 daqiqa, AI baho va namuna yechim.' }),
      h('section.karta.kz-bolim', h('div.kz-bolim__bosh', h('h2.h3', 'Kazus'), soatQ), h('p.kz-matn', K.sec[0].t)),
      ...maydonlar,
      h('div.imt-ball__amal', tugma('Baholash', { onclick: baholash, ikonka: 'ai' }), tugma('Namuna yechimni ko‘rish', { tur: 'oq', onclick: namunaKor })),
      natija,
      namuna,
    ),
  };
}
