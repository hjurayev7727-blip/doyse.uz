// O'yin/test yaratish (/studiya/yarat, 11.12.2026): eski #/yarat va Creator «Mening o'yinlarim» o'rniga — v21-A forma uslubida.
// 18 tur (server UTYPES), qo'lda yoki AI / Doyse bazasidan to'ldirish; saqlangach havola /u/<id>. Natijalar: /studiya/oyin/:id.
// Server o'zgarmaydi: web.ug.save · web.ug.ai · web.ug.mine · web.ug.stats · web.ug.del · ug.get.
import './studiya.css';
import './imtihon.css';
import './darsmuharrir.css';
import { h, mount, sana } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma, xato } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const YOL = [
  { nom: 'Bosh', url: '/' },
  { nom: 'Studiya', url: '/studiya' },
];
/** [tur, nom, izoh, muharrir turi] — server KIND bilan bir xil. */
export const UTUR = [
  ['quiz', 'Viktorina', '4 variantli test', 'q'],
  ['millioner', 'Millioner', 'Narvon bo‘ylab 5–15 savol', 'q'],
  ['bahs', 'Kazus / bahs', 'Holat va savol, variantli javob', 'q'],
  ['bosh', "Bo'sh joy", 'Gapdagi ___ ni to‘ldirish', 'q'],
  ['gildirak', "G'ildirak", 'Aylantirib savol tanlash', 'q'],
  ['katak', 'Kataklar', '6–10 yopiq katak ortida savol', 'q'],
  ['quti', 'Sirli quti', 'Qutini ochib savolga javob', 'q'],
  ['tf', "To'g'ri / Noto'g'ri", 'Tasdiqni baholash', 'tf'],
  ['norma', 'Normani to‘ldir', 'Modda matnidagi [so‘z]larni qo‘yish', 'nrm'],
  ['tasnif', 'Tasnif', 'Kartalarni 2–4 toifaga ajratish', 'cat'],
  ['guruh', 'Guruhlash', 'Toifalar bo‘yicha guruhlash', 'cat'],
  ['xotira', 'Xotira (kartochka)', 'Atama ↔ ta’rif juftini topish', 'pair'],
  ['juft', 'Juftlash', 'Chap va o‘ng ustunni ulash', 'pair'],
  ['tartib', 'Tartib', 'Qadamlarni to‘g‘ri tartibga qo‘yish', 'ord'],
  ['anagram', 'Anagramma', 'Harflardan so‘z yig‘ish', 'word'],
  ['kross', 'Krossvord', 'Ta’rif bo‘yicha so‘z topish', 'word'],
  ['soz', "So'z topish", 'Harflar orasidan so‘z', 'word'],
  ['omad', "Omad g'ildiragi", 'Ro‘yxatdan tasodifiy tanlash', 'ord'],
];
const turi = t => UTUR.find(x => x[0] === t) || UTUR[0];
const XATO = {
  title: 'Nomini yozing (kamida 3 harf).',
  limit: 'Bepul tarifda 1 ta o‘yin saqlanadi. Premium oling yoki eskisini o‘chiring.',
  type: 'Tur noto‘g‘ri.',
  own: 'Bu o‘yin sizniki emas.',
  items: 'Maydonlar to‘liq emas: har tur uchun kamida 3 ta element (tasnifda 2 toifa va 4 karta) kerak.',
  off: 'AI hozir o‘chiq. Qo‘lda yoki bazadan to‘ldiring.',
  prem: 'AI bilan to‘ldirish — Premium.',
  coins: 'Coin yetmaydi (AI bilan bitta o‘yin — 60 coin).',
  budget: 'Bu oy AI byudjeti tugadi. Qo‘lda to‘ldiring.',
  month: 'Bu oy AI limiti tugadi.',
  src: 'Mavzu yoki matn juda qisqa.',
  nobank: 'Bazada bu mavzuda savol topilmadi.',
  banktype: 'Bazadan faqat test turlariga olinadi.',
};
const xm = e => XATO[e] || xatoMatni(e);
const tok = () => ({ token: S.token, stok: S.stok || undefined });

export default async function yarat({ p, query }) {
  if (!kirganmi()) return { title: 'Yaratish', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Yaratish' }), kirishKerak('O‘yin yaratish')) };
  if (p.id) return natija(p.id);
  const id = query.get('id') || '';
  let G = { type: UTUR.some(x => x[0] === query.get('tur')) ? query.get('tur') : 'quiz', title: '', set: { tm: 0, sh: 1 }, items: [], cats: ['', ''], pairs: [], pub: 0 };
  if (id) {
    const g = await api('ug.get', { id });
    if (g.err) return { title: 'Yaratish', node: h('div.sahifa', sarlavha({ yol: YOL, nom: "O'yin topilmadi" }), xato(g.err)) };
    G = { id: g.gid, type: g.type, title: g.title, set: g.set || { tm: 0, sh: 1 }, items: g.items || [], cats: g.cats || ['', ''], pairs: g.pairs || [], pub: g.st ? 1 : 0 };
  }
  return { title: id ? 'Tahrirlash: ' + G.title : 'Yaratish', node: forma(G) };
}

const bosh0 = k => (k === 'q' ? { q: '', o: ['', '', '', ''], c: 0, e: '' } : k === 'tf' ? { t: '', c: 1, e: '' } : k === 'nrm' ? { q: '', o: [], e: '' } : k === 'cat' ? { t: '', c: 0 } : k === 'word' ? { w: '', h: '' } : k === 'pair' ? ['', ''] : { t: '' });

function forma(G) {
  const xabar = h('div');
  const ishlar = h('div.yr-ishlar');
  const turSel = h(
    'select.kiritma#yr-tur',
    { disabled: !!G.id, onchange: e => ((G.type = e.target.value), (G.items = []), (G.pairs = []), chiz()) },
    UTUR.map(t => h('option', { value: t[0], selected: t[0] === G.type }, t[1] + ' — ' + t[2])),
  );
  const nom = h('input.kiritma#yr-nom', { value: G.title, maxlength: 80, placeholder: 'Masalan: Jinoyat tarkibi elementlari', oninput: e => (G.title = e.target.value) });
  const ro = () => (turi(G.type)[3] === 'pair' ? G.pairs : G.items);

  const chiz = () => {
    const k = turi(G.type)[3];
    const L = ro();
    if (!L.length) for (let j = 0; j < 3; j++) L.push(bosh0(k));
    const qator = (x, i) => {
      const ochir = h('button.btn.btn--oq.btn--kichik', { type: 'button', 'aria-label': (i + 1) + '-elementni o‘chirish', onclick: () => (L.splice(i, 1), chiz()) }, ikon('yop', { o: 16 }));
      const inp = (v, set, o = {}) => h(o.ko ? 'textarea.kiritma' : 'input.kiritma', { value: v ?? '', rows: o.ko ? 2 : undefined, placeholder: o.ph || '', maxlength: o.max || 300, 'aria-label': o.ph, oninput: e => set(e.target.value) });
      let ichi;
      if (k === 'q')
        ichi = [
          inp(x.q, v => (x.q = v), { ko: 1, ph: G.type === 'bosh' ? 'Gap: bo‘sh joy o‘rniga ___ yozing' : 'Savol matni' }),
          h('div.yr-var', x.o.map((o, j) => h('label.yr-v', h('input', { type: 'radio', name: 'c' + i, checked: x.c === j, 'aria-label': 'To‘g‘ri javob ' + (j + 1), onchange: () => (x.c = j) }), inp(o, v => (x.o[j] = v), { ph: String.fromCharCode(65 + j) + ' variant', max: 160 })))),
          inp(x.e, v => (x.e = v), { ph: 'Izoh (ixtiyoriy): nega shu javob to‘g‘ri', max: 400 }),
        ];
      else if (k === 'tf') ichi = [inp(x.t, v => (x.t = v), { ko: 1, ph: 'Tasdiq' }), h('select.kiritma', { 'aria-label': 'Javob', onchange: e => (x.c = +e.target.value) }, h('option', { value: 1, selected: x.c === 1 }, "To'g'ri"), h('option', { value: 0, selected: x.c === 0 }, "Noto'g'ri")), inp(x.e, v => (x.e = v), { ph: 'Izoh (ixtiyoriy)', max: 300 })];
      else if (k === 'nrm') ichi = [inp(x.q, v => (x.q = v), { ko: 1, ph: 'Matn: yashiriladigan so‘zni [kvadrat qavsga] oling', max: 800 }), inp((x.o || []).join(', '), v => (x.o = v.split(',').map(s => s.trim()).filter(Boolean).slice(0, 4)), { ph: 'Chalg‘ituvchi so‘zlar, vergul bilan (ixtiyoriy)', max: 200 })];
      else if (k === 'cat') ichi = [inp(x.t, v => (x.t = v), { ph: 'Karta matni', max: 160 }), h('select.kiritma', { 'aria-label': 'Toifa', onchange: e => (x.c = +e.target.value) }, G.cats.map((c, j) => h('option', { value: j, selected: x.c === j }, c || j + 1 + '-toifa')))];
      else if (k === 'word') ichi = [inp(x.w, v => (x.w = v.replace(/\s+/g, '')), { ph: 'So‘z (bo‘shliqsiz)', max: 24 }), inp(x.h, v => (x.h = v), { ph: 'Ta’rif / ishora', max: 160 })];
      else if (k === 'pair') ichi = [inp(x[0], v => (x[0] = v), { ph: 'Atama', max: 60 }), inp(x[1], v => (x[1] = v), { ph: 'Ta’rif', max: 96 })];
      else ichi = [inp(x.t, v => (x.t = v), { ph: G.type === 'omad' ? 'Element' : i + 1 + '-qadam', max: 160 })];
      return h('li.yr-el', h('span.yr-el__n', String(i + 1)), h('div.yr-el__ichi', ...ichi), ochir);
    };
    mount(
      ishlar,
      k === 'cat'
        ? h('fieldset.yr-toifa', h('legend', 'Toifalar (2–4)'), h('div.yr-var', G.cats.map((c, j) => h('input.kiritma', { value: c, maxlength: 40, placeholder: j + 1 + '-toifa', 'aria-label': j + 1 + '-toifa', oninput: e => (G.cats[j] = e.target.value), onchange: chiz }))), G.cats.length < 4 ? tugma('Toifa qo‘shish', { tur: 'oq', kichik: true, onclick: () => (G.cats.push(''), chiz()) }) : null)
        : null,
      h('ol.yr-ruyxat', L.map(qator)),
      tugma('Yana qo‘shish', { tur: 'oq', ikonka: 'plus', onclick: () => (L.push(bosh0(k)), chiz()) }),
    );
  };

  // AI yoki Doyse bazasidan to'ldirish
  const mavzu = h('input.kiritma#yr-mavzu', { placeholder: 'Mavzu: masalan, «Zaruriy mudofaa»', maxlength: 200 });
  const matn = h('textarea.kiritma#yr-matn', { rows: 4, placeholder: 'Yoki o‘z matningizni qo‘ying (ma’ruza, modda matni) — savollar shundan tuziladi', maxlength: 12000 });
  const son = h('select.kiritma#yr-son', { 'aria-label': 'Nechta element' }, [5, 8, 10, 15].map(n => h('option', { value: n, selected: n === 8 }, n + ' ta')));
  const toldir = async src => {
    mount(xabar, h('p.imt-ogoh', src === 'bank' ? 'Bazadan olinmoqda…' : 'AI tuzmoqda, 10–30 soniya…'));
    const r = await api('web.ug.ai', { ...tok(), type: G.type, src: src === 'bank' ? 'bank' : matn.value.trim().length > 40 ? 'text' : 'free', topic: mavzu.value.trim(), text: matn.value.trim(), n: +son.value });
    if (r.err) return mount(xabar, h('p.imt-ogoh.imt-ogoh--xato', xm(r.err)));
    if (!G.title && r.title) nom.value = G.title = r.title;
    if (r.cats) G.cats = r.cats;
    if (r.pairs) G.pairs = r.pairs;
    if (r.items) G.items = r.items.map(x => (turi(G.type)[3] === 'q' ? { ...x, o: [...x.o, '', '', '', ''].slice(0, 4) } : x));
    mount(xabar, h('p.imt-ogoh', r.bank ? 'Bazadan qo‘shildi — tekshirib chiqing.' : 'AI tayyorladi — har birini tekshiring (lex.uz bilan).'));
    chiz();
  };

  const saqla = async e => {
    const btn = e.currentTarget;
    const k = turi(G.type)[3];
    const tozaQ = x => ({ ...x, o: (x.o || []).filter(Boolean) });
    const g = { id: G.id, type: G.type, title: G.title.trim(), set: G.set, pub: G.pub };
    if (k === 'pair') g.pairs = G.pairs.filter(p2 => p2[0] && p2[1]);
    else g.items = (k === 'q' ? G.items.map(tozaQ) : G.items).filter(x => x.q || x.t || x.w);
    if (k === 'cat') g.cats = G.cats.map(c => c.trim()).filter(Boolean);
    btn.disabled = true;
    const r = await api('web.ug.save', { ...tok(), g });
    btn.disabled = false;
    if (!r.ok) return mount(xabar, h('p.imt-ogoh.imt-ogoh--xato', xm(r.err)), r.err === 'limit' && r.prem ? tugma('Premium olish', { href: '/tariflar', kichik: true }) : null);
    G.id = r.id;
    const url = location.origin + '/u/' + r.id;
    mount(
      xabar,
      h(
        'section.karta.yr-tayyor',
        h('h2.h3', ikon('tasdiq', { o: 20 }), ' Saqlandi'),
        h('p', r.st === 'wait' ? 'Ommaviy katalogga — admin tasdig‘idan keyin chiqadi. Havola hozirdan ishlaydi.' : 'Havolani ulashing — kim ochsa, o‘ynaydi; natijalar sizga keladi.'),
        h('input.kiritma', { value: url, readonly: true, 'aria-label': 'O‘yin havolasi', onfocus: x => x.target.select() }),
        h(
          'div.imt-ball__amal',
          tugma('Nusxalash', { tur: 'oq', kichik: true, onclick: () => navigator.clipboard?.writeText(url) }),
          tugma('Telegramda ulashish', { tur: 'oq', kichik: true, href: 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(G.title) }),
          tugma("O'ynab ko'rish", { kichik: true, href: '/u/' + r.id }),
          tugma('Mening ishlarim', { tur: 'oq', kichik: true, href: '/studiya?tab=mening' }),
        ),
      ),
    );
    xabar.scrollIntoView({ block: 'center' });
  };

  chiz();
  return h(
    'div.sahifa',
    sarlavha({ yol: YOL, nom: G.id ? 'O‘yinni tahrirlash' : 'O‘yin yaratish', izoh: 'Test, kartochka, kazus va yana 15 tur. Havola bilan ulashiladi, natijalar sizga keladi.' }),
    h(
      'form.g-forma',
      { onsubmit: e => e.preventDefault() },
      h('fieldset.g-qadam', h('legend', h('span', '1'), 'Tur va nom'), h('div.g-ikki', h('label', h('span', 'Tur'), turSel), h('label', h('span', 'Nomi'), nom))),
      h(
        'fieldset.g-qadam',
        h('legend', h('span', '2'), 'Tez to‘ldirish (ixtiyoriy)'),
        h('div.g-ikki', h('label', h('span', 'Mavzu'), mavzu), h('label', h('span', 'Soni'), son)),
        h('label', h('span', 'Matn'), matn),
        h('div.imt-ball__amal', tugma('AI bilan to‘ldirish', { ikonka: 'uchqun', kichik: true, onclick: () => toldir('ai') }), tugma('Doyse bazasidan', { tur: 'oq', kichik: true, onclick: () => toldir('bank') })),
        h('p.kichik', 'AI — Premium yoki 60 coin. Bazadan — bepul (test turlari uchun).'),
      ),
      h('fieldset.g-qadam', h('legend', h('span', '3'), 'Savollar'), ishlar),
      h(
        'fieldset.g-qadam',
        h('legend', h('span', '4'), 'Sozlash'),
        h(
          'div.g-ikki',
          h('label', h('span', 'Har savolga vaqt'), h('select.kiritma', { onchange: e => (G.set.tm = +e.target.value) }, [0, 10, 20, 30, 60].map(v => h('option', { value: v, selected: G.set.tm === v }, v ? v + ' soniya' : 'Cheklanmagan')))),
          h('label', h('span', 'Tartib'), h('select.kiritma', { onchange: e => (G.set.sh = +e.target.value) }, h('option', { value: 1, selected: G.set.sh !== 0 }, 'Aralashtirilsin'), h('option', { value: 0, selected: G.set.sh === 0 }, 'Yozilgan tartibda'))),
        ),
        h('label.yr-pub', h('input', { type: 'checkbox', checked: !!G.pub, onchange: e => (G.pub = e.target.checked ? 1 : 0) }), h('span', 'Ommaviy katalogga taklif qilish (admin tasdig‘idan keyin)')),
      ),
      xabar,
      h('button.btn.btn--sariq.g-tugma', { type: 'button', onclick: saqla }, ikon('tasdiq', { o: 18 }), h('span', G.id ? 'Saqlash' : 'Saqlash va havola olish')),
    ),
  );
}

/** Mening o'yinlarim (Studiya → Mening ishlarim ichida). */
export function oyinlarim() {
  const joy = h('div.dm-royxat', h('p.kichik', 'Yuklanmoqda…'));
  api('web.ug.mine', tok()).then(r => {
    if (r.err) return mount(joy, xato(r.err));
    if (!r.list.length) return mount(joy, bosh({ ikonka: 'studiya', nom: "Hali o'yin yo'q", matn: 'Test, kartochka yoki kazus yarating — havola bilan ulashasiz.', amal: tugma('Yaratish', { href: '/studiya/yarat' }) }));
    const ST = { wait: 'Ko‘rikda', no: 'Rad etildi', ok: 'Katalogda' };
    mount(
      joy,
      r.list.map(g =>
        h(
          'div.dm-qator',
          h('span.dm-qator__ikon', ikon('oyinlar', { o: 22 })),
          h('a.dm-qator__matn', { href: '/studiya/oyin/' + g.id }, h('strong', g.title), h('small', [turi(g.type)[1], g.n + ' ta', g.p + ' marta o‘ynaldi', g.k ? 'baho ' + g.r : '', ST[g.st] || ''].filter(Boolean).join(' · '))),
          h('span.dm-qator__sana', g.ts ? sana(g.ts) : ''),
          tugma('Tahrirlash', { tur: 'oq', kichik: true, href: '/studiya/yarat?id=' + g.id }),
        ),
      ),
    );
  });
  return joy;
}

/** Bitta o'yin natijalari (muallif uchun). */
async function natija(id) {
  const r = await api('web.ug.stats', { ...tok(), id });
  const yol = [...YOL, { nom: 'Mening ishlarim', url: '/studiya?tab=mening' }];
  if (r.err) return { title: 'Natijalar', node: h('div.sahifa', sarlavha({ yol, nom: 'Natijalar' }), xato(r.err)) };
  const g = r.game;
  const url = location.origin + '/u/' + g.id;
  const ochir = async () => {
    if (!confirm2()) return;
    const x = await api('web.ug.del', { token: S.token, id: g.id });
    if (x.ok) bor('/studiya?tab=mening', { almashtir: true });
  };
  let tasdiq = false;
  const confirm2 = () => {
    if (tasdiq) return true;
    tasdiq = true;
    ochirBtn.querySelector('span').textContent = 'Rostdan o‘chirilsinmi? Yana bosing';
    return false;
  };
  const ochirBtn = tugma("O'chirish", { tur: 'oq', kichik: true, onclick: ochir });
  const node = h(
    'div.sahifa',
    sarlavha({ yol, nom: g.title, izoh: [turi(g.type)[1], g.n + ' ta element', g.p + ' marta o‘ynaldi', g.k ? 'baho ' + g.r + ' (' + g.k + ')' : ''].filter(Boolean).join(' · ') }),
    g.why ? h('p.imt-ogoh.imt-ogoh--xato', 'Admin izohi: ' + g.why) : null,
    h('div.imt-ball__amal', tugma("O'ynash", { href: '/u/' + g.id, kichik: true }), tugma('Tahrirlash', { tur: 'oq', kichik: true, href: '/studiya/yarat?id=' + g.id }), tugma('Havolani nusxalash', { tur: 'oq', kichik: true, onclick: () => navigator.clipboard?.writeText(url) }), ochirBtn),
    h(
      'section.karta',
      h('h2.h3', 'Kim o‘ynadi (' + r.rows.length + ')'),
      r.rows.length
        ? h('table.jd', h('thead', h('tr', h('th', '#'), h('th', 'Ism'), h('th', 'Natija'), h('th', 'Sana'))), h('tbody', r.rows.map((x, i) => h('tr', h('td', i + 1), h('td', x.n || 'Mehmon'), h('td', x.ok + ' / ' + x.nn), h('td', x.t ? sana(x.t) : '')))))
        : h('p.kichik', 'Hali hech kim o‘ynamadi. Havolani ulashing.'),
    ),
  );
  return { title: 'Natijalar: ' + g.title, node };
}
