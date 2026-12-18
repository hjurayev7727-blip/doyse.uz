// 18.12 (Sultan: «odamga yozish yana musor») — Doyse yordam AI ustoz uslubida: to'q ko'k sahna, jonli jamoa belgisi,
// mavzu kartalari (bosilsa maydonga mavzu yoziladi), mayda izohlarsiz. Server: mur.list / mur.send — o'zgarmadi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { ikon } from './ikon.js';
import { xabarnoma } from './komponent.js';
import { yozibAlmash } from './yozib.js';
import '../styles/ai-ustoz.css';
import '../styles/yordam.css';

const MAVZU = [
  { ik: 'hamyon', nom: 'To‘lov', t: 'To‘lov bo‘yicha: ' },
  { ik: 'xato', nom: 'Xato topdim', t: 'Xato topdim: ' },
  { ik: 'sertifikat', nom: 'Sertifikat', t: 'Sertifikat bo‘yicha: ' },
  { ik: 'uchqun', nom: 'Taklif', t: 'Taklifim bor: ' },
];
const MISOL = ['Premium ochilmadi…', 'Testda xato bor…', 'Sertifikat qachon?', 'Yangi fan qo‘shing…'];

const vaqt = ts => new Date(ts).toLocaleString('uz', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Jamoa belgisi: yonib turgan naushnik + atrofida aylanuvchi Telegram samolyotchasi. */
const belgi = cls => h('span.yrd-belgi' + cls, { 'aria-hidden': 'true' }, h('i.yrd-belgi__orbita', h('b', ikon('telegram', { o: 18 }))), h('span.yrd-belgi__ich', ikon('naushnik', { o: 48 })));

export function yordamSahifa({ aiga } = {}) {
  const lenta = h('div.aiu__lenta', { 'aria-live': 'polite' });
  const izoh = h('p.aiu__izoh');
  const matn = h('textarea.aiu__kirit', {
    rows: 1,
    maxlength: 2000,
    'aria-label': 'Doyse jamoasiga xabar',
    oninput: () => moslash(),
    onkeydown: e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), yubor()),
  });
  const moslash = () => {
    matn.style.height = 'auto';
    matn.style.height = Math.min(matn.scrollHeight, 180) + 'px';
  };
  yozibAlmash(matn, MISOL);

  const sahna = h(
    'div.aiu__sahna.yrd__sahna',
    belgi('.yrd-belgi--katta'),
    h('h2.aiu__sar', 'Jamoaga yozing', h('br'), h('span', 'Odam javob beradi')),
    h(
      'div.aiu__kartalar',
      ...MAVZU.map((k, i) =>
        h(
          'button.aiu-karta.yrd-karta',
          { type: 'button', style: { '--i': i }, onclick: () => ((matn.value = k.t), moslash(), matn.focus(), matn.setSelectionRange(k.t.length, k.t.length)) },
          h('span.aiu-karta__ik', ikon(k.ik, { o: 22 })),
          h('strong', k.nom),
          h('span.aiu-karta__strelka', ikon('ong', { o: 16 })),
        ),
      ),
    ),
  );

  const xabar = x =>
    x.k === 'u'
      ? h('div.aiu-x.aiu-x--men.yrd-x', h('p', x.t), h('time', vaqt(x.ts)))
      : h('div.aiu-x.aiu-x--ai.yrd-x--jamoa', h('span.aiu-x__av', belgi('.yrd-belgi--mini')), h('div.aiu-x__ich', h('div.yrd-x__pufak', h('strong', 'Doyse jamoasi'), h('p', x.t), h('time', vaqt(x.ts)))));
  const chiz = L => {
    ildiz.classList.toggle('aiu--suhbat', L.length > 0);
    mount(lenta, ...L.map(xabar));
    requestAnimationFrame(() => lenta.lastElementChild?.scrollIntoView({ block: 'end' }));
  };

  async function yubor() {
    const t = matn.value.trim();
    if (t.length < 3 || ildiz.dataset.holat === 'oyla') return;
    ildiz.dataset.holat = 'oyla';
    const r = await api('mur.send', { token: S.token, t, yol: location.pathname }).catch(() => ({ err: 'net' }));
    ildiz.dataset.holat = 'tinch';
    if (r.err) {
      izoh.textContent = r.err === 'slow' ? 'Bir soatda 5 tadan ko‘p yuborib bo‘lmaydi' : 'Yuborilmadi. Qayta urinib ko‘ring';
      izoh.classList.add('aiu__izoh--xato');
      return;
    }
    izoh.textContent = '';
    matn.value = '';
    moslash();
    chiz(r.list || []);
    ildiz.classList.remove('yrd--uchdi');
    void ildiz.offsetWidth;
    ildiz.classList.add('yrd--uchdi');
    xabarnoma('Yuborildi! Javob Telegramga ham keladi');
  }

  const kirmagan = !kirganmi();
  const ildiz = h(
    'section.aiu.yrd',
    { dataset: { holat: 'tinch' } },
    h('div.aiu__fon', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
    h(
      'header.aiu__bosh',
      belgi('.yrd-belgi--kichik'),
      h('div.aiu__nom', h('strong', 'Doyse jamoasi'), h('i.aiu__jonli', { title: 'Onlayn' })),
      aiga && h('button.aiu__tug.aiu__tug--yangi.yrd__ai', { type: 'button', onclick: aiga, title: 'AI ustoz' }, ikon('uchqun', { o: 18 }), h('span', 'AI ustoz')),
    ),
    h('div.aiu__ich', sahna, lenta),
    kirmagan
      ? h('div.aiu__past', h('a.aiu__tug.aiu__tug--yangi.yrd__kir', { href: '/kirish?qayt=' + encodeURIComponent(location.pathname) }, ikon('telegram', { o: 18 }), h('span', 'Kirib yozish')))
      : h(
          'div.aiu__past',
          h('form.aiu__kompozer', { onsubmit: e => (e.preventDefault(), yubor()) }, h('span.aiu__uchqun', ikon('naushnik', { o: 20 })), matn, h('button.aiu__yubor.yrd__yubor', { type: 'submit', 'aria-label': 'Yuborish' }, ikon('yuborish', { o: 20 }))),
          izoh,
        ),
  );
  if (!kirmagan) api('mur.list', { token: S.token }).then(r => chiz(r.list || []));
  return ildiz;
}
