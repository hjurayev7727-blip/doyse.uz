// Duel — yangi dizaynda (11.12.2026, eski #/duel o'rniga). /duel — tanlov va tarix, /duel/:id — do'st bilan jonli duel.
// Server o'zgarmaydi: m6.duel.rand (tasodifiy raqib → /mashq/duel), duel.new / duel.join / duel.state / duel.ans / duel.cancel / duel.mine.
import { tangaBelgi } from '../ui/qobiq.js';
import './imtihon.css';
import { h, mount, sana, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma, blok, qator } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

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

export default async function duel({ p }) {
  if (!kirganmi()) return { title: 'Duel', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Duel' }), kirishKerak('Duel')) };
  if (p.id) return { title: 'Duel', node: await jonli(p.id) };
  const mine = await api('duel.mine', { stok: S.stok });
  const xabar = h('div');
  const chaqir = async tugmaEl => {
    tugmaEl.disabled = true;
    const r = await api('duel.new', { stok: S.stok });
    tugmaEl.disabled = false;
    if (r.err) return mount(xabar, h('p.imt-ogoh', xm(r.err)));
    bor('/duel/' + r.id);
  };
  const chaqirBtn = tugma('Do‘stni chaqirish', { tur: 'oq', ikonka: 'ulash', onclick: e => chaqir(e.currentTarget) });
  return {
    title: 'Duel',
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom: 'Duel', izoh: '10 savol, har biriga 12 soniya. Ko‘p to‘g‘ri javob bergan — va teng bo‘lsa tezroq — yutadi.' }),
      h(
        'section.karta.duel-tanlov',
        h('div.duel-tanlov__qism', h('h2.h3', 'Tasodifiy raqib'), h('p', 'Darajangizga yaqin o‘yinchi natijasi bilan bellashing. Bepul.'), h('div.imt-ball__amal', tugma('Boshlash', { href: '/mashq/duel', ikonka: 'olov' }), tugma('Sertifikat banki', { href: '/mashq/duel?bank=sert', tur: 'oq' }))),
        h('div.duel-tanlov__qism', h('h2.h3', 'Do‘st bilan'), h('p', 'Havola yarating va do‘stingizga yuboring. U kirgach duel birga boshlanadi.' + (S.premium ? '' : ' Premium.')), h('div.imt-ball__amal', chaqirBtn)),
        xabar,
      ),
      blok(
        'Oxirgi duellarim',
        {},
        mine.list?.length
          ? h('div.ruyxat', ...mine.list.map(d => qator({ url: '/duel/' + d.id, nom: d.vs ? 'Raqib: ' + d.vs : 'Raqib kutilmoqda', izoh: HOLAT[d.st] || d.st, vaqt: sana(d.ts), ikonka: 'odamlar' })))
          : bosh({ ikonka: 'odamlar', nom: 'Hali duel yo‘q', matn: 'Birinchi duelingizni boshlang.' }),
      ),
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

  const tablo = s => {
    const men = s[s.me] || {};
    const u = s[s.me === 'a' ? 'b' : 'a'];
    return h('div.duel-tablo', h('div.duel-tablo__o', h('span', 'Siz'), h('strong', String(men.s ?? 0)), h('small', (men.n ?? 0) + '/10')), h('span.duel-tablo__vs', 'VS'), h('div.duel-tablo__o', h('span', u?.name || 'Raqib'), h('strong', u ? String(u.s) : '—'), h('small', u ? u.n + '/10' : 'kutilmoqda')));
  };

  function chiz(s) {
    if (!ildiz.isConnected && javoblar.length) return stop();
    if (s.st !== 'run' || hozir() < s.t0) kalit = '';
    const yol = [{ nom: 'Duel', url: '/duel' }];
    if (s.st === 'wait') {
      const link = location.origin + '/duel/' + id;
      return mount(
        ildiz,
        sarlavha({ yol, nom: 'Raqib kutilmoqda' }),
        h(
          'section.karta.duel-kut',
          h('p', 'Havolani do‘stingizga yuboring. U kirishi bilan duel boshlanadi (24 soat amal qiladi).'),
          h('input.kiritma', { value: link, readOnly: true, 'aria-label': 'Duel havolasi', onclick: e => e.target.select() }),
          h(
            'div.imt-ball__amal',
            tugma('Nusxa olish', { ikonka: 'ulash', onclick: () => navigator.clipboard?.writeText(link) }),
            tugma('Telegramda yuborish', { tur: 'oq', ikonka: 'telegram', href: 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent('Doyse duelga chaqiraman!') }),
            tugma('Bekor qilish', { tur: 'oq', onclick: async () => (await api('duel.cancel', { stok: S.stok, id }), bor('/duel')) }),
          ),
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
          s.elo && h('p', 'Duel reytingingiz: ', h('strong', String(s.elo))),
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
