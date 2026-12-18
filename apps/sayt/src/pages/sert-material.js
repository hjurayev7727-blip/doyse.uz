// Sertifikat materiallari (12.12.2026, Sultan): yangi matn yozilmaydi — mavjud Notes (sert.note), GIPER (sert.giper),
// qonun o'yinlari (sert.set) va A+ dars mashqi (web.aplus mashq.start) ko'rsatiladi.
//   /sertifikat/darslik/:sinf   — darslik darslari ro'yxati
//   /sertifikat/dars/:m         — dars: shu dars bo'yicha 10 savollik test (12.12: konspekt olib tashlandi)
//   /sertifikat/qonun?id=       — qonun: test, o'yin, rasmiy matn (lex.uz)
//   /sertifikat/oyin-tanla?id=  — qonun bo'yicha o'yin turini tanlash
//   /sertifikat/oyin?id=&k=     — tanlangan o'yin (to'liq ekran)
//   /sertifikat/giper/:n?       — GIPER dasturi (28 kun)
// Qulf (01.12 qoidasi, 12.12 tasdiqlandi): har darslikning 1-darsi va Konstitutsiya bepul; qolganining boshi ko'rinadi, davomi Premium.
import './sertifikat.css';
import { h, mount, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi, ochiq } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sertUy } from '../core/malumot.js';
import { sarlavha, blok, qator, bosh, tugma, kirishKerak, kirishUrl, xato } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import '../pages/fan.css';
import { DARSLIKLAR, QONUN_NOTES, GIPER } from './sertifikat.js';

const YOL = [{ nom: 'Sertifikat', url: '/sertifikat' }];
// Qonun o'yinlari: test savollari (q) bilan ishlaydigan mavjud o'yinlar; Viktorina yo'q (test bilan bir xil)
const QONUN_OYIN = ['race', 'mill', 'mole', 'fish', 'court', 'surv'];
const BEPUL = ['darslik-8-1-2', 'darslik-9-1', 'darslik-10-1-2', 'darslik-11-1', 'konst'];
// Notes/GIPER HTML: skriptsiz (sandbox), balandligi mazmuniga moslanadi; viewport bo'lmasa telefonda ham o'qiladigan qilib o'raladi
const OQ = '<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px/1.6 system-ui,-apple-system,sans-serif;margin:0;padding:16px;color:#0f172a;background:#fffdf7}img{max-width:100%;height:auto}table{max-width:100%;display:block;overflow-x:auto}</style>';
export function matnOyna(html, { title, qism = false } = {}) {
  const ram = h('iframe.sert-note', { title, sandbox: 'allow-same-origin', class: qism ? 'sert-note--qism' : '' });
  ram.srcdoc = /name=["']viewport/.test(html) ? html : OQ + html;
  ram.onload = () => {
    const d = ram.contentDocument?.documentElement;
    if (d) ram.style.height = d.scrollHeight + 8 + 'px';
  };
  return ram;
}
const sahifa = (nom, yol, ...ichi) => ({ title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), ...ichi) });

// Qonun nomi → Notes materiali (server sertplus.mjs QONUN_RE bilan bir xil tartib: aniqrog'i oldin)
const QONUN_RE = [
  [57, /profilaktika/], [53, /davlat xavfsizlik/], [51, /sudyalar oliy kengash/], [36, /konstitutsiyaviy sud/], [43, /ma.muriy sud ishlari/],
  [14, /jinoyat-protsessual/], [13, /jinoyat kodeks/], [15, /ma.muriy javobgarlik/], [16, /mehnat kodeks/], [21, /oila kodeks/], [25, /saylov kodeks/],
  [10, /fuqarolik kodeks/], [11, /fuqaroligi|fuqarolik to|fuqarolik qonuni/], [54, /chet[ -]el[ -]fuqaro/], [12, /iste.molchi/], [18, /mualliflik/],
  [56, /zararli axborot|axborotdan himoya/], [2, /bayrog/], [3, /gerbi/], [4, /madhiya/], [6, /siyosiy partiya/], [7, /vazirlar mahkamasi/], [8, /advokat/],
  [17, /milliy markaz/], [19, /normativ-huquqiy/], [20, /notariat/], [22, /ombudsman|vakili/], [23, /prokuratura/], [24, /referendum/], [27, /sudlar to/],
  [28, /adliya/], [29, /xalqaro[ -]shartnoma/], [30, /tabiatni/], [32, /murojaat/], [33, /jamoat birlashma/], [35, /mahalliy davlat/],
  [37, /qonunchilik palatasi/], [38, /senati/], [50, /mudofaa/], [55, /bandligi/], [1, /konstitutsiya/],
];
export function qonunNote(nom) {
  const t = String(nom || '').toLowerCase().replaceAll('-qonuni', ' qonuni').replaceAll('-kodeksi', ' kodeksi');
  const q = QONUN_RE.find(([, re]) => re.test(t));
  const s = q ? 'hujjat-' + q[0] : null;
  return (s && QONUN_NOTES.find(x => x.s === s)) || QONUN_NOTES.find(x => x.t.toLowerCase() === t) || null;
}

export default async function sertMaterial({ tur, p = {} }) {
  if (tur === 'darslik') return darslik(Number(p.sinf));
  if (tur === 'dars') return dars(String(p.m || ''));
  if (tur === 'qonun') return qonun(new URLSearchParams(location.search).get('id'));
  if (tur === 'oyin') return oyin(new URLSearchParams(location.search).get('id'));
  if (tur === 'oyin-tanla') return oyinTanla(new URLSearchParams(location.search).get('id'));
  if (tur === 'giper') return giper(p.n);
  return (await import('./topilmadi.js')).default();
}

/* ---------- konspekt (sert.note): sandbox iframe, qulf bo'lsa Premium taklifi ---------- */
function konspekt(m, { nom = 'Konspekt' } = {}) {
  const joy = h('div', h('p.kichik', 'Konspekt yuklanmoqda…'));
  api('sert.note', { m, token: S.token || undefined }).then(r => {
    if (!r?.ok) return mount(joy, h('p.kichik', r?.err === 'none' ? 'Bu material hali tayyorlanmoqda.' : xatoMatni(r?.err)));
    mount(
      joy,
      matnOyna(r.html, { title: nom, qism: !!r.locked }),
      r.locked &&
        h(
          'div.karta.sert-qulf',
          h('strong', 'Davomi Premium’da'),
          h('p.kichik', 'Premium’da: barcha konspektlar, 28 ta variant va GIPER dasturi.'),
          kirganmi() ? tugma('Premium olish', { href: '/tariflar' }) : tugma('Kirish', { href: kirishUrl() }),
        ),
    );
  });
  return blok(nom, { id: 'sm-k' }, joy);
}

/* ---------- darslik ---------- */
function darslik(sinf) {
  const d = DARSLIKLAR.find(x => x.sinf === sinf);
  if (!d) return import('./topilmadi.js').then(m => m.default());
  const nom = d.nom;
  // 18.12 (Sultan): mayda izohlar («19 ta dars. Darsni bosing — 10 savollik test») yo'q; darslar — raqamli kreativ plitkalar
  const ajrat = t => {
    const m = /^([\d–-]+)-dars\.\s*(.+)$/.exec(String(t || ''));
    return m ? [m[1], m[2]] : ['', t];
  };
  return sahifa(
    nom,
    YOL,
    h(
      'header.dl-bosh',
      h('img.dl-bosh__muq', { src: '/rasm/darslik/dha-' + d.sinf + '.webp', alt: '', width: 84, height: 118 }),
      h('div.dl-bosh__m', h('span.dl-bosh__sinf', d.sinf + '-sinf'), h('strong', 'Davlat va huquq asoslari'), h('span.dl-bosh__chip', son(d.darslar.length) + ' dars')),
    ),
    h(
      'div.dl-tor',
      ...d.darslar.map(x => {
        const [r, t] = ajrat(x.t);
        const bep = BEPUL.includes(x.m);
        const qulf = !bep && !ochiq('s');
        return h(
          'a.dl-k',
          { href: '/sertifikat/dars/' + x.m, class: qulf ? 'dl-k--qulf' : '' },
          h('span.dl-k__r', r || '•', h('small', 'dars')),
          h('strong.dl-k__t', t),
          bep ? h('span.dl-k__bep', 'Bepul') : qulf ? h('span.dl-k__q', { 'aria-label': 'Premium' }, ikon('qulf', { o: 16 })) : h('span.dl-k__o', ikon('strelka', { o: 18 })),
        );
      }),
    ),
  );
}

async function dars(m) {
  const d = DARSLIKLAR.find(x => x.darslar.some(y => y.m === m));
  if (!d) return import('./topilmadi.js').then(mm => mm.default());
  const i = d.darslar.findIndex(y => y.m === m);
  const x = d.darslar[i];
  const oldin = d.darslar[i - 1],
    keyin = d.darslar[i + 1];
  const xabar = h('p.kichik');
  const mashq = async e => {
    if (!kirganmi()) return bor(kirishUrl());
    e.currentTarget.disabled = true;
    const r = await api('web.aplus', { token: S.token, x: 'mashq.start', slug: x.s });
    if (r?.ok && r.id) return bor('/dars/urinish/' + r.id + '?d=' + encodeURIComponent(m));
    e.currentTarget.disabled = false;
    xabar.textContent = r?.reason === 'no_questions' ? 'Bu dars bo‘yicha savollar hali yo‘q.' : r?.reason === 'limit' ? 'Bugungi bepul urinish tugadi.' : xatoMatni(r?.err || r?.reason);
  };
  // 12.12 15:08 (Sultan 2-band): darsni bosish = darhol test; oraliq sahifa faqat xato bo'lsa ko'rinadi
  if (kirganmi()) {
    const r = await api('web.aplus', { token: S.token, x: 'mashq.start', slug: x.s }).catch(() => null);
    if (r?.ok && r.id) return bor('/dars/urinish/' + r.id + '?d=' + encodeURIComponent(m), { almashtir: true });
    xabar.textContent = r?.reason === 'no_questions' ? 'Bu dars bo‘yicha savollar hali yo‘q.' : r?.reason === 'limit' ? 'Bugungi bepul urinish tugadi.' : xatoMatni(r?.err || r?.reason);
  }
  return sahifa(
    x.t,
    [...YOL, { nom: d.nom, url: '/sertifikat/darslik/' + d.sinf }],
    h('div.qator-amal', tugma('Testni boshlash', { ikonka: 'strelka', onclick: mashq }), xabar),
    h(
      'div.qator-amal',
      oldin && tugma('Oldingi dars', { tur: 'oq', href: '/sertifikat/dars/' + oldin.m }),
      keyin && tugma('Keyingi dars', { tur: 'oq', href: '/sertifikat/dars/' + keyin.m }),
    ),
  );
}

/* ---------- qonun: alohida keng sahifa (18.12 Sultan kartalari 6–12) ---------- */
// To'q ko'k hero + ulkan raqam, katta Test tugmasi, O'yin/O'qish plitkalar, 6 o'yin rasmli qator,
// natijaga qarab aqlli tavsiya, oldingi/keyingi qonun. Yopishqoq tugma YO'Q (karta 12).
async function qonun(id) {
  const r = await sertUy().catch(() => ({}));
  if (r.err && r.err !== 'auth') return sahifa('Qonun', YOL, xato(r.err, () => location.reload()));
  const L = [...(r.qonunlar || [])].sort((a, b) => a.n - b.n);
  const i = L.findIndex(x => x.id === id);
  const q = L[i];
  if (!q) return (await import('./topilmadi.js')).default();
  const { MEXANIKA } = await import('../data/katalog.js');
  const sn = x => (x.soni?.y1 || 0) + (x.soni?.y2 || 0) + (x.soni?.o || 0);
  const n = sn(q);
  const bor_ = n >= 5;
  const e = encodeURIComponent(q.id);
  const testUrl = '/imtihon/qonun?id=' + e;
  const oqUrl = ochiq('s') ? '/kitob/' + (q.n <= 17 ? 'qonunchilik-1' : 'qonunchilik-2') + '?q=' + q.n : '/tariflar?yo=s';
  const best = q.best;
  const C = 2 * Math.PI * 34;
  const halqa = h('span.qs__halqa', { 'aria-hidden': 'true' });
  halqa.innerHTML = `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" class="qs__iz"/><circle cx="40" cy="40" r="34" class="qs__yoy" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${(C * (1 - (best || 0) / 100)).toFixed(1)}"/></svg>`;

  const hero = h(
    'header.qs',
    h('span.qs__raqam', { 'aria-hidden': 'true' }, String(q.n)),
    h('div.sarlavha__qator.fh__ulash'),
    h(
      'div.qs__ich',
      h('span.qs__teg', q.n + '-hujjat · 40 tadan'),
      h('h1.qs__nom', q.nom),
      h(
        'div.qs__past',
        h('span.qs__chip', bor_ ? son(n) + ' savol' : 'Tez orada'),
        h('span.qs__natija', halqa, h('b', best != null ? best + '%' : '—'), h('small', best != null ? 'eng yaxshi' : 'hali ishlanmagan')),
      ),
    ),
  );

  const amallar = h(
    'div.qs-amal',
    bor_
      ? h('a.qs-test', { href: testUrl }, h('span.qs-test__ik', ikon('vazifa', { o: 30 })), h('span', h('strong', 'Testni boshlash'), h('small', son(n) + ' savol')), ikon('strelka', { o: 24 }))
      : h('button.qs-test.qs-test--yoq', { type: 'button', onclick: ev => ((ev.currentTarget.disabled = true), (ev.currentTarget.textContent = 'Tayyor bo‘lganda xabar beramiz ✓'), localStorage.setItem('dy_qx_' + q.id, '1')) }, 'Tayyor bo‘lganda xabar bering'),
    // 18.12 (Sultan): tepadagi «O'yin» plitkasi olindi (o'yinlar pastda bor); O'qish — faqat Premium va VIP, boshqalarga qulf
    h(
      'a.qs-test.qs-test--oq',
      { href: oqUrl, class: ochiq('s') ? '' : 'qs-test--qulf' },
      h('span.qs-test__ik', ikon(ochiq('s') ? 'maqola' : 'qulf', { o: 30 })),
      h('span', h('strong', 'O‘qish')),
      ochiq('s') ? ikon('strelka', { o: 24 }) : h('span.qs-test__teg', 'Premium'),
    ),
  );

  // 10: aqlli tavsiya — natijaga qarab
  const tav =
    !bor_ ? null
    : best == null ? ['Avval test ishlang', 'Natijangizga qarab keyingi qadamni aytamiz.', 'Testni boshlash', testUrl]
    : best < 70 ? ['Xatolar ustida ishlang', best + '% — xato qilgan savollaringiz qayta beriladi.', 'Xatolar ustida', '/mashq/aqlli?bank=sert']
    : best < 80 ? ['Yana bir urinish', '80% dan oshsa — bu qonun tayyor.', 'Qayta test', testUrl]
    : ['Bu qonun tayyor!', 'Endi imtihon formatida sinab ko‘ring.', 'Imtihon', '/sertifikat/sinov'];
  const tavsiya = tav && h('a.qs-tav', { href: tav[3] }, h('span.qs-tav__ik', ikon('uchqun', { o: 24 })), h('span.qs-tav__m', h('strong', tav[0]), h('small', tav[1])), h('span.qs-tav__t', tav[2], ikon('strelka', { o: 18 })));

  // 9: 6 o'yin rasmli qator
  const oyinlar = QONUN_OYIN.map(x => MEXANIKA.find(o => o.id === x)).filter(Boolean);
  const qator_ =
    bor_ &&
    h(
      'section.qs-oy',
      { id: 'qs-oy', 'aria-labelledby': 'qs-oy-s' },
      h('h2.qs-oy__s', { id: 'qs-oy-s' }, 'O‘ynab o‘rgan'),
      h('div.qs-oy__q', ...oyinlar.map(o => h('a.qs-oy__k', { href: '/sertifikat/oyin?id=' + e + '&k=' + o.id }, h('img', { src: o.rasm, alt: '', loading: 'lazy', decoding: 'async' }), h('strong', o.nom)))),
    );

  // 18.12 (Sultan): «Keyingi qonun» bloki olindi

  return {
    title: q.nom,
    // 18.12 (Sultan): «Xatolar ustida ishlash» (aqlli tavsiya) — eng pastda
    node: h('div.sahifa.qs-v', hero, amallar, qator_, tavsiya, !kirganmi() && kirishKerak('Natijani saqlash')),
  };
}

// 12.12 13:49 Sultan: faqat Viktorina chiqsa testdan farqi yo'q — avval o'yin turini tanlash (shu qonun savollari bilan)
async function oyinTanla(id) {
  const { MEXANIKA } = await import('../data/katalog.js');
  const r = await sertUy();
  const q = (r?.qonunlar || []).find(x => x.id === id);
  const nom = q?.nom || 'Qonun';
  const yol = [...YOL, { nom: 'Qonunlar', url: '/sertifikat/qonunlar' }, { nom, url: '/sertifikat/qonun?id=' + encodeURIComponent(id) }];
  const tanlov = QONUN_OYIN.map(x => MEXANIKA.find(o => o.id === x)).filter(Boolean);
  return sahifa("O'yin tanlang", yol, h('div.ruyxat', ...tanlov.map(o => qator({ url: '/sertifikat/oyin?id=' + encodeURIComponent(id) + '&k=' + o.id, nom: o.nom, rasm: o.rasm }))));
}

async function oyin(id) {
  const nom = "Qonun bo'yicha o'yin";
  if (!kirganmi()) return sahifa(nom, YOL, kirishKerak("O'ynash"));
  const r = await api('sert.set', { qonun: id, token: S.token, stok: S.stok });
  if (!r?.ok) return sahifa(nom, YOL, bosh({ ikonka: 'oyinlar', nom: "O'yin yuklanmadi", matn: r?.err === 'slow' ? 'Juda ko‘p so‘rov — birozdan keyin urinib ko‘ring.' : xatoMatni(r?.err), amal: tugma('Qonunlar', { tur: 'oq', href: '/sertifikat/qonunlar' }) }));
  if ((r.q || []).length < 3) return sahifa(r.title, YOL, bosh({ ikonka: 'oyinlar', nom: 'Savollar hali yetarli emas', matn: 'Bu qonun bo‘yicha test ishlang.', amal: tugma('Test', { href: '/imtihon/qonun?id=' + encodeURIComponent(id) }) }));
  const k = new URLSearchParams(location.search).get('k');
  if (!QONUN_OYIN.includes(k)) {
    queueMicrotask(() => bor('/sertifikat/oyin-tanla?id=' + encodeURIComponent(id)));
    return { title: nom, node: h('div') };
  }
  const zanjir = [k];
  const { o_ynat } = await import('./oyin.js');
  // 12.12 tuzatish: o_ynat ildiz.parentNode ga chizadi — ildiz o'ramda bo'lishi kerak (aks holda null va oq ekran)
  const ildiz = h('div.sahifa');
  const orama = h('div', ildiz);
  queueMicrotask(() =>
    o_ynat(ildiz, {
      m: { nom: r.title, fan: 'sert', id: 'sert-' + id },
      MAV: new Map(),
      zanjir,
      D: { q: r.q, p: r.p || [], t: r.t || [], w: r.w || [], o: [], i: {} },
      chiqish: '/sertifikat/qonun?id=' + encodeURIComponent(id),
    }),
  );
  return { title: r.title, node: orama };
}

/* ---------- GIPER dasturi ---------- */
async function giper(n) {
  const yol = [...YOL, { nom: 'Darsliklar', url: '/sertifikat' }];
  if (!n)
    return sahifa(
      'GIPER dasturi',
      yol,
      h('p.kichik', 'Imtihonga ' + GIPER.length + ' kunlik tayyorlov: har kuni bitta material. 1-kun bepul namuna, qolgani Premium.'),
      h('div.ruyxat', ...GIPER.map(k => qator({ url: '/sertifikat/giper/' + k.n, nom: k.n + '-kun · ' + k.t, ikonka: 'kalendar', rang: '#C99400', qulf: k.n !== 1 && !ochiq('s') }))),
    );
  const k = GIPER.find(x => String(x.n) === String(n));
  if (!k) return (await import('./topilmadi.js')).default();
  const nom = k.n + '-kun · ' + k.t;
  if (!kirganmi()) return sahifa(nom, [...yol, { nom: 'GIPER', url: '/sertifikat/giper' }], kirishKerak('GIPER materiali'));
  const r = await api('sert.giper', { n: k.n, token: S.token });
  const keyin = GIPER.find(x => x.n === k.n + 1);
  let ichi;
  if (r?.ok) {
    ichi = matnOyna(r.html, { title: nom });
  } else if (r?.err === 'premium') ichi = bosh({ ikonka: 'qulf', nom: 'Bu kun Premium’da', matn: 'Premium’da: barcha konspektlar, 28 ta variant va GIPER dasturi.', amal: tugma('Premium olish', { href: '/tariflar' }) });
  else ichi = bosh({ ikonka: 'kalendar', nom: 'Material ochilmadi', matn: r?.err === 'none' ? 'Bu kun materiali hali tayyorlanmoqda.' : xatoMatni(r?.err) });
  return sahifa(nom, [...yol, { nom: 'GIPER', url: '/sertifikat/giper' }], ichi, keyin && h('div.qator-amal', tugma('Keyingi kun', { tur: 'oq', href: '/sertifikat/giper/' + keyin.n })));
}
