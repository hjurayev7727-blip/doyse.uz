// O'yin/test yaratish (/studiya/yarat, 11.12.2026): eski #/yarat va Creator «Mening o'yinlarim» o'rniga — v21-A forma uslubida.
// 18 tur (server UTYPES), qo'lda yoki AI / Doyse bazasidan to'ldirish; saqlangach havola /u/<id>. Natijalar: /studiya/oyin/:id.
// Server o'zgarmaydi: web.ug.save · web.ug.ai · web.ug.mine · web.ug.stats · web.ug.del · ug.get.
import { ushlab } from '../core/harakat.js';
import './studiya.css';
import './imtihon.css';
import './darsmuharrir.css';
import { h, mount, sana } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma, xato, skelet } from '../ui/komponent.js';
import { tgUlash } from '../ui/ulashish.js';
import { ikon } from '../ui/ikon.js';
import { belgiQator, tp } from './toplam.js';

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
/** 15.12: yangi o'yinda taklif qilinadigan, to'liq tekshirilgan turlar; qolganlari faqat eski o'yinlarni ochish va tahrirlash uchun. */
const KORINADI = ['quiz', 'millioner', 'bahs', 'tf', 'tasnif', 'xotira', 'juft', 'tartib'];
const turi = t => UTUR.find(x => x[0] === t) || UTUR[0];
/** S22 (13.12): o'yin turi rasm bilan tanlanadi; tanlov eslab qolinadi (dy_yr_tur) */
const RASM = { quiz: 'quiz', millioner: 'mill', bahs: 'court', bosh: 'norma', gildirak: 'bal', katak: 'tower', quti: 'gold', tf: 'surv', norma: 'kodeks', tasnif: 'tas', guruh: 'byuro', xotira: 'xot', juft: 'juft', tartib: 'ord', anagram: 'ana', kross: 'hang', soz: 'maze', omad: 'race' };
/** Tur tanlash qadamidagi guruhlar (muharrir turi bo'yicha). */
const GURUH = [
  [['q', 'tf'], 'Savol-javob'],
  [['cat', 'pair'], 'Toifalash va juftlash'],
  [['ord'], 'Tartib'],
];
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
  const nusxa = query.get('nusxa') || '';
  const urlTur = UTUR.some(x => x[0] === query.get('tur'));
  const eslangan = KORINADI.includes(localStorage.getItem('dy_yr_tur')) ? localStorage.getItem('dy_yr_tur') : 'quiz';
  let G = { tayyorTur: urlTur, type: urlTur ? query.get('tur') : eslangan, title: '', set: { tm: 0, sh: 1 }, items: [], cats: ['', ''], pairs: [], pub: 0 };
  if (id) {
    const g = await api('ug.get', { id });
    if (g.err) return { title: 'Yaratish', node: h('div.sahifa', sarlavha({ yol: YOL, nom: "O'yin topilmadi" }), xato(g.err)) };
    G = { id: g.gid, type: g.type, title: g.title, set: g.set || { tm: 0, sh: 1 }, items: g.items || [], cats: g.cats || ['', ''], pairs: g.pairs || [], pub: g.st ? 1 : 0 };
  } else if (nusxa) {
    // S27 (13.12): kutubxonadagi o'yindan nusxa — o'zingizniki bo'lib saqlanadi, muallif nomi sarlavhada
    const g = await api('ug.get', { id: nusxa });
    if (!g.err) G = { type: g.type, tayyorTur: true, title: (g.title + ' (nusxa)').slice(0, 80), set: g.set || { tm: 0, sh: 1 }, items: g.items || [], cats: g.cats || ['', ''], pairs: g.pairs || [], pub: 0, manba: g.by || '' };
  } else if (query.get('toplam')) {
    // 16.12: to'plamdagi test savollari havolali o'yinga (bu o'yin turlari 4 variantgacha oladi)
    const r = await tp('ol', { id: query.get('toplam') });
    if (r.ok) Object.assign(G, { type: 'quiz', tayyorTur: true, title: r.t.nm, items: r.t.qs.filter(x => !x.tur && x.o?.length <= 4).map(x => ({ q: x.q, o: [...x.o, '', '', ''].slice(0, 4), c: x.c, e: x.e || '' })) });
  }
  G.mavzu = query.get('mavzu') || ''; // 13.12: forma ichida query yo'q edi — /studiya/yarat butunlay ochilmasdi
  return { title: id ? 'Tahrirlash: ' + G.title : 'Yaratish', node: forma(G) };
}

const bosh0 = k => (k === 'q' ? { q: '', o: ['', '', '', ''], c: 0, e: '' } : k === 'tf' ? { t: '', c: 1, e: '' } : k === 'nrm' ? { q: '', o: [], e: '' } : k === 'cat' ? { t: '', c: 0 } : k === 'word' ? { w: '', h: '' } : k === 'pair' ? ['', ''] : { t: '' });

function forma(G) {
  const xabar = h('div');
  const ishlar = h('div.yr-ishlar');
  // 12.12 (Sultan): 3 qadam — 1) Tur  2) Mavzu va savollar  3) Sozlama. Bir vaqtda bitta qadam ko'rinadi.
  const turlar = h(
    'div.yr-turlar',
    ...GURUH.map(([kodlar, gnom]) =>
      h(
        'fieldset.yr-guruh',
        h('legend', gnom),
        h(
          'div.g-format',
          ...UTUR.filter(t => kodlar.includes(t[3]) && KORINADI.includes(t[0])).map(t =>
            h('label.g-variant.g-variant--rasm', h('input', { type: 'radio', name: 'yr-tur', value: t[0], checked: t[0] === G.type, disabled: !!G.id, onchange: () => ((G.type = t[0]), localStorage.setItem('dy_yr_tur', t[0]), (G.items = []), (G.pairs = []), chiz(), korsat(2)) }), h('img', { src: '/rasm/oyin/' + (RASM[t[0]] || 'quiz') + '.webp', alt: '', loading: 'lazy', width: 160, height: 90 }), h('span', h('strong', t[1]), h('small', t[2]), belgiQator([['soat', '~5 daq'], ['odamlar', 'Yakka'], ['qr', 'Havola orqali']]))),
          ),
        ),
      ),
    ),
  );
  const nom = h('input.kiritma#yr-nom', { value: G.title, maxlength: 80, placeholder: 'Masalan: Jinoyat tarkibi elementlari', oninput: e => (G.title = e.target.value) });
  const ro = () => (turi(G.type)[3] === 'pair' ? G.pairs : G.items);

  const chiz = () => {
    const k = turi(G.type)[3];
    const L = ro();
    if (!L.length) for (let j = 0; j < 3; j++) L.push(bosh0(k));
    const qator = (x, i) => {
      const ochir = h('button.btn.btn--oq.btn--kichik', { type: 'button', 'aria-label': (i + 1) + '-elementni o‘chirish', onclick: () => (L.splice(i, 1), chiz()) }, ikon('yop', { o: 16 }));
      const inp = (v, set, o = {}) => h(o.ko ? 'textarea.kiritma' : 'input.kiritma', { value: v ?? '', rows: o.ko ? 2 : undefined, placeholder: o.ph || '', maxlength: o.max || 300, 'aria-label': o.ph, oninput: e => set(e.target.value) }, o.ko ? v : null); // textarea matni — bola sifatida: value atributi unga ta'sir qilmaydi, tahrirda savollar bo'sh ko'rinardi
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
  const mavzu = h('input.kiritma#yr-mavzu', { placeholder: 'Mavzu: masalan, «Zaruriy mudofaa»', maxlength: 200, value: G.mavzu || '' });
  const matn = h('textarea.kiritma#yr-matn', { rows: 4, placeholder: 'Yoki o‘z matningizni qo‘ying (ma’ruza, modda matni) — savollar shundan tuziladi', maxlength: 12000 });
  const son = h('select.kiritma#yr-son', { 'aria-label': 'Nechta element' }, [5, 8, 10, 15].map(n => h('option', { value: n, selected: n === 8 }, n + ' ta')));
  // S23 (13.12): fayldan — PDF va rasm AI ga to'g'ridan-to'g'ri; Word (.docx) matni brauzerda o'qiladi
  let fayl = null;
  const faylIzoh = h('small.kichik');
  const faylInp = h('input.kiritma', {
    type: 'file',
    accept: '.pdf,.docx,.jpg,.jpeg,.png,.webp,application/pdf,image/*',
    'aria-label': 'Fayl (PDF, Word yoki rasm)',
    onchange: async e => {
      const f = e.target.files?.[0];
      fayl = null;
      if (!f) return (faylIzoh.textContent = '');
      if (f.size > 1.4e6) return ((faylIzoh.textContent = 'Fayl 1,4 MB dan katta — kichikroq fayl tanlang.'), (e.target.value = ''));
      if (/\.docx$/i.test(f.name)) {
        const t = await docxMatn(f).catch(() => '');
        if (!t) return (faylIzoh.textContent = 'Word faylini o‘qib bo‘lmadi.');
        matn.value = t.slice(0, 12000);
        return (faylIzoh.textContent = 'Word matni qo‘yildi (' + t.length + ' belgi).');
      }
      const b64 = await new Promise(ok => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result).split(',')[1] || '');
        r.readAsDataURL(f);
      });
      fayl = { mime: f.type === 'image/jpg' ? 'image/jpeg' : f.type, b64 };
      faylIzoh.textContent = f.name + ' tayyor — «AI bilan to‘ldirish» ni bosing.';
    },
  });
  const toldir = async src => {
    mount(xabar, h('p.imt-ogoh', src === 'bank' ? 'Bazadan olinmoqda…' : 'AI tuzmoqda, 10–30 soniya…'));
    const manba = src === 'bank' ? 'bank' : fayl ? 'file' : matn.value.trim().length > 40 ? 'text' : 'free';
    const r = await api('web.ug.ai', { ...tok(), type: G.type, src: manba, topic: mavzu.value.trim(), text: matn.value.trim(), n: +son.value, ...(manba === 'file' ? { file: fayl } : {}) });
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
          tugma('Telegramda ulashish', { tur: 'oq', kichik: true, href: tgUlash(url, G.title) }),
          tugma("O'ynab ko'rish", { kichik: true, href: '/u/' + r.id }),
          tugma('Ishlarim', { tur: 'oq', kichik: true, href: '/studiya?tab=mening' }),
        ),
      ),
    );
    xabar.scrollIntoView({ block: 'center' });
  };

  const sozlama = h(
    'div.g-ikki',
    h('label', h('span', 'Har savolga vaqt'), h('select.kiritma', { onchange: e => (G.set.tm = +e.target.value) }, [0, 10, 20, 30, 60].map(v => h('option', { value: v, selected: G.set.tm === v }, v ? v + ' soniya' : 'Cheklanmagan')))),
    h('label', h('span', 'Tartib'), h('select.kiritma', { onchange: e => (G.set.sh = +e.target.value) }, h('option', { value: 1, selected: G.set.sh !== 0 }, 'Aralashtirilsin'), h('option', { value: 0, selected: G.set.sh === 0 }, 'Yozilgan tartibda'))),
  );
  const turNomi = h('strong');
  const q1 = h('fieldset.g-qadam', h('legend', h('span', '1'), 'O‘yin turini tanlang'), turlar);
  const q2 = h(
    'fieldset.g-qadam',
    h('legend', h('span', '2'), 'Mavzu va savollar'),
    h('p.g-izoh', 'Tur: ', turNomi, ' · ', h('button.yr-almash', { type: 'button', onclick: () => korsat(1) }, 'o‘zgartirish')),
    h('label.yr-nom', h('span', 'Nomi'), nom),
    h(
      'details.yr-toldir',
      h('summary', ikon('uchqun', { o: 16 }), h('span', 'Tez to‘ldirish: AI yoki Doyse bazasidan (ixtiyoriy)')),
      h('div.g-ikki', h('label', h('span', 'Mavzu'), mavzu), h('label', h('span', 'Soni'), son)),
      h('label', h('span', 'Matn'), matn),
      h('label', h('span', 'Yoki fayl: PDF, Word yoki rasm'), faylInp, faylIzoh),
      h('div.imt-ball__amal', tugma(S.premium || S.vip || S.ustoz ? 'AI bilan to‘ldirish' : 'AI bilan to‘ldirish · 60 coin', { ikonka: 'uchqun', kichik: true, onclick: () => toldir('ai') }), tugma('Doyse bazasidan', { tur: 'oq', kichik: true, onclick: () => toldir('bank') })),
      h('p.kichik', 'AI — Premium yoki 60 coin. Bazadan — bepul (test turlari uchun): mavzu nomini yozing.'),
    ),
    ishlar,
    h('div.yr-nav', tugma('1-qadam', { tur: 'oq', onclick: () => korsat(1) }), tugma('Keyingi: sozlama', { onclick: () => korsat(3) })),
  );
  const q3 = h(
    'fieldset.g-qadam',
    h('legend', h('span', '3'), 'Sozlama va saqlash'),
    sozlama,
    h('label.yr-pub', h('input', { type: 'checkbox', checked: !!G.pub, onchange: e => (G.pub = e.target.checked ? 1 : 0) }), h('span', 'Kutubxonaga qo‘shish — boshqa ustozlar nusxa olib ishlata oladi, muallif sifatida siz ko‘rsatilasiz (admin tasdig‘idan keyin)')),
    h('div.yr-nav', tugma('2-qadam', { tur: 'oq', onclick: () => korsat(2) }), h('button.btn.btn--sariq.g-tugma', { type: 'button', onclick: saqla }, ikon('tasdiq', { o: 18 }), h('span', G.id ? 'Saqlash' : 'Saqlash va havola olish'))),
  );
  const QN = ['Tur', 'Mavzu va savollar', 'Sozlama'];
  const qadamlar = h('ol.yr-qadamlar', { 'aria-label': 'Qadamlar' });
  const korsat = n => {
    if (n === 3 && G.title.trim().length < 3) {
      mount(xabar, h('p.imt-ogoh.imt-ogoh--xato', XATO.title));
      nom.focus();
      return;
    }
    if (n !== 3) mount(xabar);
    [q1, q2, q3].forEach((q, i) => (q.hidden = i + 1 !== n));
    turNomi.textContent = turi(G.type)[1];
    mount(
      qadamlar,
      ...QN.map((t, i) =>
        h(
          'li',
          { class: i + 1 === n ? 'faol' : i + 1 < n ? 'tayyor' : '', 'aria-current': i + 1 === n ? 'step' : null },
          h('button', { type: 'button', disabled: i + 1 > n || (i === 0 && !!G.id), onclick: () => korsat(i + 1) }, h('span', String(i + 1)), t),
        ),
      ),
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  chiz();
  // tur URL'da berilgan (?tur=) yoki tahrirlash bo'lsa — darhol 2-qadam
  korsat(G.id || G.tayyorTur ? 2 : 1);
  return h(
    'div.sahifa',
    sarlavha({ yol: YOL, nom: G.id ? 'O‘yinni tahrirlash' : 'O‘yin yaratish', izoh: G.manba ? 'Nusxa · asl muallif: ' + G.manba : '3 qadam: tur, mavzu va savollar, sozlama. Havola bilan ulashiladi, natijalar sizga keladi.' }),
    h('form.g-forma', { onsubmit: e => e.preventDefault() }, qadamlar, q1, q2, q3, xabar),
  );
}

/** Mening o'yinlarim (Studiya → Ishlarim ichida). */
export function oyinlarim() {
  const joy = h('div.dm-royxat', skelet('qator', 2));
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
  const yol = [...YOL, { nom: 'Ishlarim', url: '/studiya?tab=mening' }];
  if (r.err) return { title: 'Natijalar', node: h('div.sahifa', sarlavha({ yol, nom: 'Natijalar' }), xato(r.err)) };
  const g = r.game;
  const url = location.origin + '/u/' + g.id;
  const ochir = async () => {
    const x = await api('web.ug.del', { token: S.token, id: g.id });
    if (x.ok) bor('/studiya?tab=mening', { almashtir: true });
  };
  const ochirBtn = ushlab(tugma("Bosib turib o'chirish", { tur: 'oq', kichik: true }), ochir);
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
        : bosh({ nom: 'Hali hech kim o‘ynamadi', amal: tugma('Havolani nusxalash', { kichik: true, onclick: () => navigator.clipboard?.writeText(url) }) }),
    ),
  );
  return { title: 'Natijalar: ' + g.title, node };
}

/** S23: .docx → oddiy matn (word/document.xml). ZIP brauzerning DecompressionStream bilan ochiladi — kutubxonasiz. */
async function docxMatn(f) {
  const b = new Uint8Array(await f.arrayBuffer());
  const dv = new DataView(b.buffer);
  let e = b.length - 22;
  while (e > 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  let p = dv.getUint32(e + 16, true);
  const n = dv.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const usul = dv.getUint16(p + 10, true),
      hajm = dv.getUint32(p + 20, true),
      nl = dv.getUint16(p + 28, true),
      xl = dv.getUint16(p + 30, true),
      kl = dv.getUint16(p + 32, true),
      lo = dv.getUint32(p + 42, true);
    const nom = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    if (nom === 'word/document.xml') {
      const s = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      const xom = b.subarray(s, s + hajm);
      const xml = usul === 0 ? new TextDecoder().decode(xom) : await new Response(new Blob([xom]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      return xml
        .replace(/<\/w:p>/g, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }
    p += 46 + nl + xl + kl;
  }
  return '';
}
