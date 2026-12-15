// Duel — yangi dizaynda (11.12.2026, eski #/duel o'rniga). /duel — tanlov va tarix, /duel/:id — do'st bilan jonli duel.
// Server o'zgarmaydi: m6.duel.rand (tasodifiy raqib → /mashq/duel), duel.new / duel.join / duel.state / duel.ans / duel.cancel / duel.mine.
import { tangaBelgi } from '../ui/qobiq.js';
import './imtihon.css';
import { h, mount, sana, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma, blok, qator, qadamlar } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { duelChaqir } from '../ui/odamtanla.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];
const XATO = {
  premium: 'Do‘stni duelga chaqirish — Premium. Tasodifiy raqib bilan bepul o‘ynang.',
  none: 'Duel topilmadi.',
  cancel: 'Duel bekor qilingan.',
  busy: 'Bu duelga boshqa o‘yinchi qo‘shilgan.',
  old: 'Taklif muddati o‘tgan (24 soat).',
  fan: 'Bu duel boshqa fan bo‘yicha. Profilda o‘sha fanni tanlang.',
  coins: 'Coin yetarli emas.',
  ban: 'Coin bilan o‘ynash vaqtincha cheklangan.',
};
const xm = e => XATO[e] || xatoMatni(e);
const HOLAT = { wait: 'Raqib kutilmoqda', run: 'O‘ynalmoqda', end: 'Tugagan', cancel: 'Bekor qilingan' };

const QADAM = () =>
  qadamlar('Qanday o‘ynaladi', [
    { rasm: '/rasm/oyin/race.webp', nom: 'Raqib toping', izoh: 'Tasodifiy yoki do‘stingizni chaqiring' },
    { rasm: '/rasm/oyin/quiz.webp', nom: '10 savolga javob bering', izoh: 'Kim tez va to‘g‘ri topsa, oldinda' },
    { rasm: '/rasm/oyin/gold.webp', nom: 'Coin va reyting', izoh: 'G‘alaba uchun coin, reytingda yuqoriga' },
  ]);

export default async function duel({ p }) {
  if (!kirganmi()) return { title: 'Duel', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Duel', izoh: '10 savol, kim ko‘p va tez topadi' }), kirishKerak('Duel'), QADAM()) };
  if (p.id) return { title: 'Duel', node: await jonli(p.id) };
  const mine = await api('duel.mine', { stok: S.stok });
  // Q12 (12.12): faqat 2 ta katta tugma. Q13: kutilayotganlar alohida guruh, 24 soatdan eskisi ko'rsatilmaydi.
  const KUN = 864e5;
  const L = mine.list || [];
  const kutish = L.filter(d => (d.st === 'wait' || d.st === 'run') && Date.now() - d.ts < KUN);
  const tugagan = L.filter(d => d.st === 'end').slice(0, 10);
  const katta = (nom, izoh, ik, { rasm, ...opts }) => h(opts.href ? 'a.duel-katta' : 'button.duel-katta', { type: opts.href ? undefined : 'button', ...opts }, h('img.duel-katta__rasm', { src: rasm, alt: '', loading: 'lazy' }), h('span.duel-katta__ik', ikon(ik, { o: 28 })), h('strong', nom), h('small', izoh));
  return {
    title: 'Duel',
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom: 'Duel', izoh: '10 savol, kim ko‘p va tez topadi' }),
      h(
        'section.duel-ikki',
        katta('Tasodifiy raqib', 'Bepul, hoziroq', 'olov', { href: '/mashq/duel', rasm: '/rasm/oyin/race.webp' }),
        katta('Do‘stni chaqirish', S.premium ? 'Ismini tanlang' : 'Premium', 'odamlar', { onclick: () => duelChaqir(), rasm: '/rasm/muqova/b-duel.webp' }),
      ),
      kutish.length ? blok('Kutilmoqda', {}, h('div.ruyxat', ...kutish.map(d => qator({ url: '/duel/' + d.id, nom: d.vs || 'Raqib kutilmoqda', izoh: HOLAT[d.st], vaqt: sana(d.ts), ikonka: 'soat' })))) : null,
      !L.length ? QADAM() : null,
      tugagan.length ? blok('Oxirgi duellar', {}, h('div.ruyxat', ...tugagan.map(d => qator({ url: '/duel/' + d.id, nom: d.vs ? 'Raqib: ' + d.vs : 'Duel', izoh: HOLAT[d.st], vaqt: sana(d.ts), ikonka: 'kubok' })))) : null,
    ),
  };
}

// Do'st bilan jonli duel: holat har 1,5 soniyada so'raladi; savol i — t0 + i·per oralig'ida.
async function jonli(id) {
  let st = await api('duel.state', { stok: S.stok, id });
  if (st.err === 'auth') {
    const j = await api('duel.join', { stok: S.stok, id });
    if (j.err) return h('div.sahifa', sarlavha({ yol: [{ nom: 'Duel', url: '/duel' }], nom: 'Duel' }), bosh({ ikonka: 'odamlar', nom: 'Qo‘shilib bo‘lmadi', matn: xm(j.err), amal: tugma('Duel sahifasi', { href: '/duel', tur: 'oq' }) }));
    st = await api('duel.state', { stok: S.stok, id });
  }
  if (st.err) return h('div.sahifa', sarlavha({ yol: [{ nom: 'Duel', url: '/duel' }], nom: 'Duel' }), bosh({ ikonka: 'odamlar', nom: 'Duel ochilmadi', matn: xm(st.err), amal: tugma('Duel sahifasi', { href: '/duel', tur: 'oq' }) }));

  const ildiz = h('div.sahifa.duel');
  const farq = (st.now || Date.now()) - Date.now(); // server vaqti farqi
  const hozir = () => Date.now() + farq;
  const javoblar = []; // {v, right, c}
  let kutish = false;
  let taymer = null;
  let soroq = null;
  let kalit = '';
  let soatEl = null;
  let kutSoat = null;
  const kutBosh = Date.now();
  const davom = () => {
    const t = Math.floor((Date.now() - kutBosh) / 1000);
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  };

  const tablo = s => {
    const men = s[s.me] || {};
    const u = s[s.me === 'a' ? 'b' : 'a'];
    return h('div.duel-tablo', h('div.duel-tablo__o', h('span', 'Siz'), h('strong', String(men.s ?? 0)), h('small', (men.n ?? 0) + '/10')), h('span.duel-tablo__vs', 'VS'), h('div.duel-tablo__o', h('span', u?.name || 'Raqib'), h('strong', u ? String(u.s) : '—'), h('small', u ? u.n + '/10' : 'kutilmoqda')));
  };

  function chiz(s) {
    if (!ildiz.isConnected && javoblar.length) return stop();
    if (s.st !== 'wait' && (s.st !== 'run' || hozir() < s.t0)) kalit = '';
    const yol = [{ nom: 'Duel', url: '/duel' }];
    if (s.st === 'wait') {
      // V13 (15.12, Sultan): kutish ekrani — ikki o'yinchi, taymer, bekor qilish. Bir marta chiziladi, faqat soat yangilanadi (silkinmaydi).
      if (kalit === 'wait' && kutSoat) return (kutSoat.textContent = davom());
      kalit = 'wait';
      const link = location.origin + '/duel/' + id;
      const harf = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
      kutSoat = h('span.duel-kut__soat', davom());
      const nusxa = tugma('Havolani nusxalash', {
        ikonka: 'ulash',
        onclick: async e => {
          await navigator.clipboard?.writeText(link).catch(() => {});
          const b = e.currentTarget.querySelector('span:last-child') || e.currentTarget;
          b.textContent = 'Nusxa olindi';
          setTimeout(() => (b.textContent = 'Havolani nusxalash'), 1800);
        },
      });
      return mount(
        ildiz,
        sarlavha({ yol, nom: 'Raqib kutilmoqda' }),
        h(
          'section.karta.duel-kut',
          h(
            'div.duel-kut__ikki',
            h('div.duel-kut__o', h('span.duel-kut__av', harf(S.ism)), h('strong', 'Siz'), h('small', 'Tayyor')),
            h('div.duel-kut__orta', h('span.duel-kut__vs', 'VS'), kutSoat),
            h('div.duel-kut__o.duel-kut__o--bosh', h('span.duel-kut__av', '?'), h('strong', 'Raqib'), h('small', 'Kutilmoqda')),
          ),
          h('p.duel-kut__izoh', 'Havolani do‘stingizga yuboring. U kirishi bilan duel o‘zi boshlanadi. Havola 24 soat amal qiladi.'),
          h('div.duel-kut__amal', nusxa, tugma('Telegramda yuborish', { tur: 'oq', ikonka: 'telegram', href: 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent('Doyse duelga chaqiraman!') })),
          h('button.duel-kut__bekor', { type: 'button', onclick: async () => (await api('duel.cancel', { stok: S.stok, id }), bor('/duel')) }, 'Bekor qilish'),
        ),
      );
    }
    if (s.st === 'cancel') return mount(ildiz, sarlavha({ yol, nom: 'Duel' }), bosh({ ikonka: 'odamlar', nom: 'Duel bekor qilingan', amal: tugma('Duel sahifasi', { href: '/duel', tur: 'oq' }) }));
    if (s.st === 'end' || s.res) return natija(s, yol);
    // run
    if (hozir() < s.t0) {
      const qol = Math.ceil((s.t0 - hozir()) / 1000);
      return mount(ildiz, sarlavha({ yol, nom: 'Duel boshlanmoqda' }), tablo(s), h('div.duel-sanoq', h('strong', String(Math.max(1, qol))), h('span', 'soniyadan keyin')));
    }
    const per = (s.per || 12) * 1000;
    const i = javoblar.length;
    if (i >= 10 || !s.qs) return mount(ildiz, sarlavha({ yol, nom: 'Duel' }), tablo(s), h('p.duel-kut__matn', 'Javoblaringiz qabul qilindi. Raqib tugatishi kutilmoqda…'));
    const slot = Math.floor((hozir() - s.t0) / per);
    if (slot > i) {
      // vaqti o'tgan savol — javobsiz
      javoblar.push({ v: null, right: 0 });
      return chiz(s);
    }
    const q = s.qs[i];
    const qol = Math.max(0, Math.ceil((s.t0 + (i + 1) * per - hozir()) / 1000));
    const oxirgi = javoblar[i];
    const k = 'q' + i + JSON.stringify([s.a, s.b, kutish]);
    if (k === kalit && soatEl) {
      soatEl.textContent = String(qol);
      soatEl.parentNode.classList.toggle('imt-soat--kam', qol <= 4);
      return;
    }
    kalit = k;
    soatEl = h('span.imt-soat__son', String(qol));
    mount(
      ildiz,
      h('div.duel-bosh', tablo(s), h('div.imt-soat', { class: qol <= 4 ? 'imt-soat--kam' : '' }, ikon('soat', { o: 18 }), soatEl)),
      h(
        'section.karta.imt-savol',
        h('div.imt-savol__bosh', h('span.imt-savol__n', i + 1 + ' / 10')),
        h('p.imt-savol__matn', q.q),
        h(
          'div.imt-variant',
          { role: 'radiogroup', 'aria-label': 'Javob variantlari' },
          q.o.map((v, j) =>
            h('button.imt-v', { type: 'button', role: 'radio', disabled: kutish || !!oxirgi, 'aria-checked': 'false', onclick: () => javob(i, j) }, h('span.imt-v__harf', 'ABCD'[j]), h('span.imt-v__matn', v)),
          ),
        ),
      ),
    );
  }

  async function javob(i, v) {
    if (kutish || javoblar[i]) return;
    kutish = true;
    const r = await api('duel.ans', { stok: S.stok, id, i, v });
    kutish = false;
    javoblar[i] = { v, right: r.right || 0, c: r.c };
    chiz(st);
  }

  function natija(s, yol) {
    stop();
    const r = s.res || {};
    const men = r[s.me] ?? 0;
    const u = r[s.me === 'a' ? 'b' : 'a'] ?? 0;
    const g = r.win === s.me;
    const durang = !r.win;
    mount(
      ildiz,
      sarlavha({ yol, nom: 'Duel natijasi' }),
      h(
        'section.karta.imt-ball',
        h('div.imt-ball__halqa', { style: { '--f': men * 10 } }, h('strong', men + ' : ' + u), h('span', 'to‘g‘ri javob')),
        h(
          'div.imt-ball__matn',
          h('h2.h2', durang ? 'Durang' : g ? 'G‘alaba!' : 'Bu safar raqib yutdi'),
          s.elo ? h('p', 'Duel reytingingiz: ', h('strong', String(s.elo))) : null,
          s.stake ? h('p.imt-ball__mukofot', tangaBelgi(16), 'Garov: ' + son(s.stake) + ' coin') : null,
          h('div.imt-ball__amal', tugma('Yangi duel', { href: '/duel', ikonka: 'odamlar' }), tugma('Tasodifiy raqib', { href: '/mashq/duel', tur: 'oq' })),
        ),
      ),
    );
  }

  function stop() {
    clearInterval(taymer);
    clearInterval(soroq);
  }

  chiz(st);
  soroq = setInterval(async () => {
    if (!ildiz.isConnected) return stop();
    const s = await api('duel.state', { stok: S.stok, id });
    if (!s.err) st = s;
  }, 1500);
  taymer = setInterval(() => {
    if (!ildiz.isConnected) return stop();
    if (!kutish) chiz(st);
  }, 500);
  return ildiz;
}
