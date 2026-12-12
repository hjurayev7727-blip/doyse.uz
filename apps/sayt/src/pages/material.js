// Sertifikat kutubxonasi: darslik darsi yoki qonun konspekti (/sertifikat/material/:m) va GIPER dasturi (/sertifikat/giper/:n?).
// Matn — mavjud API: sert.note { m } (yopiq bo'lsa boshidan bir qismi + Premium) va sert.giper { n }.
// HTML ajratilgan iframe ichida (skriptlarsiz) ko'rsatiladi; balandligi mazmunga moslanadi.
import '../styles/bolimlar.css';
import './sertifikat.css';
import { h, son } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sertKutubxona, sertMashq, sertUy, mashqHolat, songgiQosh } from '../core/malumot.js';
import { sarlavha, bosh, tugma, xato, kirishKerak, qator, blok } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { DARSLIK, mashqBoshla } from './sertifikat.js';

const SERT = { nom: 'Sertifikat', url: '/sertifikat' };
const GIPER_KUN = 28;

export default async function material({ p, path }) {
  if (path.startsWith('/sertifikat/giper')) return giper(Number(p.n) || null);
  const kt = await sertKutubxona();
  if (kt.err) return { title: 'Material', node: h('div.sahifa', sarlavha({ yol: [SERT], nom: 'Material' }), xato(kt.err, () => location.reload())) };
  // qaysi darslik/qonun, oldingi va keyingi dars
  let x = null, guruh = null, L = [], i = -1;
  kt.darslik.forEach((g, j) => {
    const k = g.l.findIndex(y => y.m === p.m);
    if (k >= 0) (x = g.l[k]), (guruh = { nom: DARSLIK[j].nom, url: '/sertifikat?sinf=' + DARSLIK[j].sinf }), (L = g.l), (i = k);
  });
  if (!x) {
    const k = kt.qonun.findIndex(y => y.m === p.m);
    if (k >= 0) (x = kt.qonun[k]), (guruh = { nom: 'Qonunlar', url: '/sertifikat/qonunlar' }), (L = kt.qonun), (i = k);
  }
  if (!x) return (await import('./topilmadi.js')).default();
  const qonunmi = guruh.nom === 'Qonunlar';
  songgiQosh({ nom: x.t, url: path, ikonka: 'maqola' });

  const [r, mq, su] = await Promise.all([api('sert.note', { m: x.m, token: S.token || undefined }).catch(() => ({ err: 'net' })), sertMashq(), qonunmi ? sertUy() : null]);
  const q = qonunmi ? (su?.qonunlar || []).find(y => y.id === x.m) : null;
  const { foiz } = mashqHolat(mq.map.get(x.s));

  const amallar = h(
    'div.qator-amal',
    x.s && tugma('Mavzu bo‘yicha test', { ikonka: 'strelka', onclick: e => mashqBoshla(x.s, e.currentTarget) }),
    q && tugma('Qonun testi (30 savol)', { tur: 'oq', href: '/sertifikat/qonun?id=' + encodeURIComponent(x.m) }),
    q?.lex && tugma('Lex.uz matni', { tur: 'oq', href: q.lex, ikonka: 'ulash' }),
  );
  for (const a of amallar.querySelectorAll('a[href^="http"]')) (a.target = '_blank'), (a.rel = 'noopener');

  let matn;
  if (r.err === 'none') matn = bosh({ ikonka: 'maqola', nom: 'Konspekt tayyorlanmoqda', matn: 'Bu dars matni hali qo‘shilmagan. Hozircha test bilan mashq qiling.' });
  else if (r.err) matn = xato(r.err, () => location.reload());
  else {
    matn = h('div.material', ramka(r.html, x.t));
    if (r.locked)
      matn.append(
        h(
          'div.material__qulf',
          h('span.qator__ikon', { style: { '--r': '#C99400' } }, ikon('qulf', { o: 22 })),
          h('div', h('h3.h3', 'Davomi Premium’da'), h('p', 'Har bo‘limning birinchi materiali bepul. To‘liq konspektlar — Premium yoki A+ guruh a’zolari uchun.')),
          kirganmi() ? tugma('Premium olish', { href: '/tariflar' }) : tugma('Kirish', { href: '/kirish?qayt=' + encodeURIComponent(path) }),
        ),
      );
  }

  const oldin = L[i - 1], keyin = L[i + 1];
  const yur = h(
    'nav.material__yur',
    { 'aria-label': 'Darslar bo‘ylab' },
    oldin ? h('a.material__qadam', { href: '/sertifikat/material/' + oldin.m }, ikon('chap', { o: 18 }), h('span', h('small', 'Oldingi'), oldin.t)) : h('span'),
    keyin ? h('a.material__qadam.material__qadam--ong', { href: '/sertifikat/material/' + keyin.m }, h('span', h('small', 'Keyingi'), keyin.t), ikon('ong', { o: 18 })) : h('span'),
  );

  return {
    title: x.t,
    desc: `${x.t} — ${qonunmi ? 'qonun konspekti' : guruh.nom + ' darsi'}: matn, test va mashq. Huquq milliy sertifikatiga tayyorlov.`,
    node: h(
      'div.sahifa',
      sarlavha({ yol: [SERT, guruh], nom: x.t, izoh: foiz != null ? `Mashq natijangiz: ${foiz}%` : qonunmi ? 'Qonun konspekti' : guruh.nom }),
      amallar,
      matn,
      yur,
    ),
  };
}

function ramka(html, nom) {
  const f = h('iframe.material__ramka', { title: nom, sandbox: 'allow-same-origin allow-popups', loading: 'lazy' });
  f.srcdoc = '<!doctype html><meta charset="utf-8"><base target="_blank"><style>body{font:16px/1.6 Inter,system-ui,sans-serif;color:#1d1d1f;margin:0;padding:4px 2px;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #e5e5e5;padding:6px}h1,h2,h3{line-height:1.25}</style>' + html;
  const moslash = () => {
    try {
      f.style.height = f.contentDocument.documentElement.scrollHeight + 8 + 'px';
    } catch {}
  };
  f.addEventListener('load', () => {
    moslash();
    setTimeout(moslash, 400);
  });
  return f;
}

/* ---------- GIPER: 28 kunlik dastur ---------- */
async function giper(n) {
  const GY = { nom: 'GIPER dasturi', url: '/sertifikat/giper' };
  if (!n) {
    return {
      title: 'GIPER dasturi',
      desc: 'GIPER — 28 kunlik tayyorlov dasturi: har kuni bitta material va savollar.',
      node: h(
        'div.sahifa',
        sarlavha({ yol: [SERT, { nom: 'Testlar', url: '/sertifikat/testlar' }], nom: 'GIPER dasturi', izoh: '28 kun: har kuni bitta material. 1-kun bepul, qolganlari Premium.' }),
        !kirganmi() && kirishKerak('GIPER dasturi'),
        blok('Kunlar', { id: 'g-k', izoh: son(GIPER_KUN) + ' ta kun' }, h('div.ruyxat', ...Array.from({ length: GIPER_KUN }, (_, i) => qator({ url: '/sertifikat/giper/' + (i + 1), nom: i + 1 + '-kun', ikonka: i ? 'kalendar' : 'maqola', rang: '#C99400', belgi: i ? null : 'Bepul' })))),
      ),
    };
  }
  if (!kirganmi()) return { title: 'GIPER', node: h('div.sahifa', sarlavha({ yol: [SERT, GY], nom: n + '-kun' }), kirishKerak('GIPER dasturi')) };
  const r = await api('sert.giper', { token: S.token, n }).catch(() => ({ err: 'net' }));
  const ichi =
    r.err === 'premium'
      ? bosh({ ikonka: 'qulf', nom: 'Premium kerak', matn: 'GIPER dasturining 1-kuni bepul, qolgan kunlar Premium’da.', amal: tugma('Premium olish', { href: '/tariflar' }) })
      : r.err === 'none'
        ? bosh({ ikonka: 'maqola', nom: 'Bu kun tayyorlanmoqda', matn: 'Material tez orada qo‘shiladi.' })
        : r.err
          ? xato(r.err, () => location.reload())
          : h('div.material', ramka(r.html, n + '-kun'));
  const yur = h(
    'nav.material__yur',
    { 'aria-label': 'Kunlar bo‘ylab' },
    n > 1 ? h('a.material__qadam', { href: '/sertifikat/giper/' + (n - 1) }, ikon('chap', { o: 18 }), h('span', h('small', 'Oldingi'), n - 1 + '-kun')) : h('span'),
    n < GIPER_KUN ? h('a.material__qadam.material__qadam--ong', { href: '/sertifikat/giper/' + (n + 1) }, h('span', h('small', 'Keyingi'), n + 1 + '-kun'), ikon('ong', { o: 18 })) : h('span'),
  );
  return { title: `GIPER: ${n}-kun`, node: h('div.sahifa', sarlavha({ yol: [SERT, GY], nom: n + '-kun' }), ichi, yur) };
}
