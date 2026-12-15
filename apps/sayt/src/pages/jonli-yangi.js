// N-tur / B-tur (14.12): jonli xona ochish — 3 asosiy sozlama ko'rinadi (savollar, rejim, vaqt+tema), qolgani «Ko'proq sozlama»da.
// Savollar: mavzulardan (tayyor bank) va/yoki «O'zim yozaman» (7 tur, savolga alohida vaqt va ball).
// Server: web.live.new { gids, gid, sc, qs, faqatOz, qt, o } yoki zanjir { chain, sets, teams }.
import './jonli-yangi.css';
import { h, mount } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { TALAB, TAYYOR, shakl } from '../oyin/mexanika.js';
import { MEXANIKA } from '../data/katalog.js';
import { MEX_SAHNA } from './doska-sahna.js';
import { KUYLAR, musiqa, qoshiqlarYukla } from '../core/ovoz.js';
import { bayrammi } from '../core/bayram.js';
import { TEMALAR, temaNamuna, ozFon, ozFonSaqla, rasmKichrayt, shablonlar, shablonSaqla, shablonOchir, oxirgi, oxirgiSaqla } from './doska-tema.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];
const XATO = { type: 'Savollar yetarli emas: mavzu tanlang yoki savol yozing.', busy: 'Bu guruhda boshqa jonli o‘yin ochiq.', role: 'Bu guruhga xona ochish huquqingiz yo‘q.', slow: 'Biroz kuting va qayta urinib ko‘ring.' };
const xm = e => XATO[e] || xatoMatni(e);
const mex = k => MEXANIKA.find(x => x.id === k);

// Rejimlar (N14, N21, B3, zanjir)
export const REJIMLAR = [
  ['oddiy', 'Birga', 'Hamma bir savolga', 'odamlar'],
  ['self', 'O‘z tezligida', 'Har kim o‘zi, poyga doskada', 'olov'],
  ['tx', 'Savol taxtasi', 'Mavzu × ball katakchalari', 'grafik'],
  ['dg', 'Dars doskasi', 'G‘ildirak, katak, quti...', 'kubok'],
  ['zanjir', 'O‘yinlar zanjiri', 'Bir nechta o‘yin ketma-ket', 'oyinlar'],
];
// N6: 7 savol turi
export const SAVOL_TUR = {
  test: ['Test', '4 variant'],
  tf: ['To‘g‘ri / Noto‘g‘ri', '2 variant'],
  yoz: ['Javob yozish', 'So‘z yoki son'],
  sl: ['Shkala', 'Son tanlash'],
  tr: ['Tartiblash', 'To‘g‘ri tartib'],
  so: ['So‘rovnoma', 'Ballsiz fikr'],
  bu: ['So‘z buluti', 'Ballsiz so‘zlar'],
};
const VAQTLAR = [0, 10, 20, 30, 60];
const STANDART = { rj: 'oddiy', tm: 20, tema: 'doyse', pt: 1, tz: 1, sr: 0, lb: 1, ism: 'haq', late: 1, tel: 1, pu: 1, jam: 0, hk: 0, hodisa: 1, tel0: 0, mus: 'kutish', mk: '', mv: 10, sc: 'quiz', zanjir: 'Avto', zjam: 0 };

const yangiSavol = (tur = 'test') => ({ tur, q: '', o: tur === 'tr' ? ['', '', ''] : ['', '', '', ''], c: 0, w: '', mn: 0, mx: 100, v: 50, tol: 0, t: null, p: null });

export default async function jonliYangi() {
  const nom = 'Jonli o‘yin ochish';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak(nom)) };
  const [L, qoshiqlar] = await Promise.all([apiGet('oyinlar', {}, { ttl: 3600_000 }).then(r => r.list || []), qoshiqlarYukla()]);
  let qoshiq = qoshiqlar;
  const MAV = new Map();
  for (const g of L) {
    const k = g.fan + '-' + g.t;
    if (!MAV.has(k)) MAV.set(k, { id: k, nom: g.title, fan: g.fan, tur: new Set() });
    MAV.get(k).tur.add(g.type);
  }
  const mavzular = [...MAV.values()].filter(m => m.tur.has('quiz'));
  const q = new URLSearchParams(location.search);
  // Y15/Y12 (15.12): mavsumda Yangi yil temasi va kuyi standart; mavsumdan oldingi tanlov ularni bosib ketmaydi
  const ox = oxirgi() || {};
  const bay = bayrammi();
  const st = { ...STANDART, ...(bay ? { tema: 'yangiyil', mus: 'yangiyil' } : {}), ...ox, ...(bay && !ox.bay ? { tema: 'yangiyil', mus: 'yangiyil' } : {}) };
  if (q.get('rj')) st.rj = q.get('rj');
  const tanlangan = new Set((q.get('set') || '').split(',').filter(x => MAV.has(x)));
  const oz = []; // o'z savollarim
  // A5 (15.12): «Bir gap» bilan yaratilgan test → jonli o'yinning o'z savollariga (/jonli/yangi?ug=<id>)
  if (q.get('ug')) {
    const g = await api('ug.get', { id: q.get('ug') }).catch(() => ({}));
    for (const x of g.items || []) if (x.q && x.o?.length) oz.push({ ...yangiSavol('test'), q: x.q, o: [...x.o, '', '', '', ''].slice(0, 4), c: x.c || 0 });
  }
  const fon = ozFon();
  const ildiz = h('div.sahifa.jy');
  const xabar = h('div.jy-xabar', { role: 'status' });

  /* ---------- 1. Savollar ---------- */
  const royxat = h('div.jy-mavzular');
  const qidir = h('input.kiritma', { type: 'search', placeholder: 'Mavzu yoki fan', 'aria-label': 'Mavzu qidirish', oninput: () => chizM() });
  const hisob = h('span.jy-hisob');
  function chizM() {
    const s = qidir.value.trim().toLowerCase();
    const ko = mavzular.filter(m => !s || m.nom.toLowerCase().includes(s) || m.fan.includes(s)).slice(0, 60);
    ko.sort((a, b) => tanlangan.has(b.id) - tanlangan.has(a.id));
    mount(
      royxat,
      ko.map(m =>
        h(
          'button.jy-mavzu' + (tanlangan.has(m.id) ? '.on' : ''),
          { type: 'button', 'aria-pressed': String(tanlangan.has(m.id)), onclick: () => (tanlangan.has(m.id) ? tanlangan.delete(m.id) : tanlangan.size < 5 && tanlangan.add(m.id), chizM()) },
          h('b', m.nom),
          h('small', m.fan.toUpperCase()),
        ),
      ),
    );
    hisob.textContent = tanlangan.size + '/5';
    chizJami();
  }
  const ozRoyxat = h('div.jy-ozlar');
  function savolKarta(x, i) {
    const qayta = () => chizOz();
    const tur = h('select.kiritma.jy-tur', { 'aria-label': 'Savol turi', onchange: e => (Object.assign(x, yangiSavol(e.target.value), { q: x.q }), qayta()) }, Object.entries(SAVOL_TUR).map(([k, [n]]) => h('option', { value: k, selected: k === x.tur }, n)));
    const matn = h('textarea.kiritma.jy-q', { rows: 2, maxlength: 240, placeholder: 'Savol matni', oninput: e => ((x.q = e.target.value), chizJami()) }, x.q);
    let tana = null;
    if (x.tur === 'test' || x.tur === 'tr' || x.tur === 'so')
      tana = h(
        'div.jy-variantlar',
        x.o.map((v, j) =>
          h(
            'label.jy-var',
            { style: `--r:var(--dt-j${j % 4})` },
            x.tur === 'test' ? h('input', { type: 'radio', name: 'c' + i, checked: x.c === j, 'aria-label': 'To‘g‘ri javob', onchange: () => (x.c = j) }) : h('span.jy-raqam', x.tur === 'tr' ? j + 1 : shakl(j)),
            h('input.kiritma', { value: v, maxlength: 90, placeholder: x.tur === 'tr' ? j + 1 + '-o‘rin' : 'Variant ' + (j + 1), oninput: e => (x.o[j] = e.target.value) }),
            x.o.length > (x.tur === 'tr' ? 3 : 2) && h('button.jy-x', { type: 'button', 'aria-label': 'Variantni olib tashlash', onclick: () => (x.o.splice(j, 1), x.c >= x.o.length && (x.c = 0), qayta()) }, ikon('yop', { o: 16 })),
          ),
        ),
        x.o.length < 6 && h('button.jy-plus', { type: 'button', onclick: () => (x.o.push(''), qayta()) }, ikon('plus', { o: 16 }), 'Variant'),
      );
    else if (x.tur === 'tf') tana = h('div.jy-tf', ['To‘g‘ri', 'Noto‘g‘ri'].map((n, j) => h('button.jy-tfb' + (x.c === j ? '.on' : ''), { type: 'button', onclick: () => ((x.c = j), qayta()) }, n)));
    else if (x.tur === 'yoz') tana = h('input.kiritma', { value: x.w, maxlength: 24, placeholder: 'To‘g‘ri javob (bir so‘z yoki son)', oninput: e => (x.w = e.target.value) });
    else if (x.tur === 'sl')
      tana = h(
        'div.jy-sl',
        [
          ['mn', 'Dan'],
          ['mx', 'Gacha'],
          ['v', 'To‘g‘ri'],
          ['tol', '± yaqin'],
        ].map(([k, n]) => h('label', h('small', n), h('input.kiritma', { type: 'number', value: x[k], oninput: e => (x[k] = Number(e.target.value)) }))),
      );
    else if (x.tur === 'bu') tana = h('p.jy-izoh', ikon('chat', { o: 16 }), 'Har kim 1-2 so‘z yozadi, doskada bulut bo‘ladi.');
    const vaqtS = h('select.kiritma.jy-kichik', { 'aria-label': 'Shu savol vaqti', onchange: e => (x.t = e.target.value === '' ? null : Number(e.target.value)) }, h('option', { value: '' }, 'Vaqt: umumiy'), [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 0].map(t => h('option', { value: t, selected: x.t === t }, t ? t + ' s' : 'Vaqtsiz')));
    const ballS =
      x.tur !== 'so' &&
      x.tur !== 'bu' &&
      h(
        'select.kiritma.jy-kichik',
        { 'aria-label': 'Shu savol balli', onchange: e => (x.p = e.target.value === '' ? null : Number(e.target.value)) },
        h('option', { value: '' }, 'Ball: umumiy'),
        [
          [1, 'Oddiy'],
          [2, '×2'],
          [0, 'Ballsiz'],
        ].map(([v, n]) => h('option', { value: v, selected: x.p === v }, n)),
      );
    return h(
      'div.jy-savol',
      h('div.jy-savol__bosh', h('span.jy-n', i + 1), tur, vaqtS, ballS, h('button.jy-x', { type: 'button', 'aria-label': 'Savolni o‘chirish', onclick: () => (oz.splice(i, 1), chizOz()) }, ikon('yop', { o: 18 }))),
      matn,
      tana,
    );
  }
  function chizOz() {
    mount(ozRoyxat, oz.map(savolKarta), h('div.jy-qosh', Object.entries(SAVOL_TUR).map(([k, [n, iz]]) => h('button.jy-qoshb', { type: 'button', onclick: () => (oz.push(yangiSavol(k)), chizOz(), ozRoyxat.querySelector('.jy-savol:last-of-type textarea')?.focus()) }, ikon('plus', { o: 16 }), h('b', n), h('small', iz)))));
    chizJami();
  }
  const jami = h('span.jy-jami');
  function chizJami() {
    const n = oz.filter(x => x.q.trim().length >= 3).length;
    jami.textContent = (tanlangan.size ? tanlangan.size + ' mavzu' : '') + (tanlangan.size && n ? ' + ' : '') + (n ? n + ' savol' : '') || 'Savol tanlanmagan';
  }
  const savolBolim = h(
    'section.jy-bolim',
    h('header.jy-bolim__bosh', h('span.jy-qadam', '1'), h('h2', 'Savollar'), jami),
    h('div.jy-ikki', h('div', h('div.jy-qator', ikon('qidiruv', { o: 18 }), qidir, hisob), royxat), h('div', h('h3.jy-kichik-s', ikon('qalam', { o: 18 }), 'O‘zim yozaman'), ozRoyxat)),
  );

  /* ---------- 2. Rejim ---------- */
  const rejimQator = h('div.jy-rejimlar', { role: 'radiogroup', 'aria-label': 'O‘yin rejimi' });
  const chizR = () => {
    mount(
      rejimQator,
      REJIMLAR.map(([k, n, iz, ik]) => h('button.jy-rejim' + (st.rj === k ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(st.rj === k), onclick: () => ((st.rj = k), chizR(), chizKop()) }, h('i.jy-rejim__ik', ikon(ik, { o: 28 })), h('b', n), h('small', iz))),
    );
  };

  /* ---------- 3. Vaqt + tema ---------- */
  const vaqtQator = h('div.jy-chiplar', { role: 'radiogroup', 'aria-label': 'Savol vaqti' });
  const ozVaqt = h('input.kiritma.jy-son', { type: 'number', min: 5, max: 240, placeholder: 's', 'aria-label': 'O‘z vaqtingiz (5-240 soniya)', onchange: e => ((st.tm = Math.min(240, Math.max(5, Number(e.target.value) || 20))), chizV()) });
  const chizV = () => {
    mount(vaqtQator, VAQTLAR.map(t => h('button.jy-chip' + (st.tm === t ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(st.tm === t), onclick: () => ((st.tm = t), chizV()) }, t ? t + ' s' : '∞')), ozVaqt);
    ozVaqt.value = VAQTLAR.includes(st.tm) ? '' : st.tm;
  };
  const temaQator = h('div.jy-temalar', { role: 'radiogroup', 'aria-label': 'Tema' });
  const chizT = () =>
    mount(
      temaQator,
      Object.keys(TEMALAR).map(k => {
        const t = temaNamuna(k);
        return h('button.jy-tema' + (st.tema === k ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(st.tema === k), title: t.nom, style: `--f:${t.fon};--y:${t.yuza};--u:${t.urg}`, onclick: () => ((st.tema = k), chizT()) }, h('i', t.J.map(c => h('em', { style: 'background:' + c }))), h('small', t.nom));
      }),
    );

  /* ---------- Ko'proq sozlama ---------- */
  const kop = h('div.jy-kop__ich');
  // 15.12 (Sultan): admin qo'shiq yuklaydi (mp3 / m4a / ogg, 15 MB gacha) — hamma ustozning «Musiqa» ro'yxatiga qo'shiladi
  const qoshiqAdmin = () => {
    const holat = h('small.jy-qoshiq__holat');
    const yukla = async fayllar => {
      for (const f of fayllar) {
        if (f.size > 15 << 20) {
          holat.textContent = f.name + ': 15 MB dan katta';
          continue;
        }
        holat.textContent = 'Yuklanmoqda: ' + f.name;
        const nomi = f.name.replace(/\.[^.]+$/, '').slice(0, 80);
        const r = await fetch('/api/mus/up', { method: 'POST', headers: { 'x-token': S.token || '', 'x-nom': encodeURIComponent(nomi) }, body: f, credentials: 'same-origin' })
          .then(x => x.json())
          .catch(() => ({ err: 'net' }));
        if (r.err) {
          holat.textContent = f.name + ': ' + (r.err === 'type' ? 'faqat mp3, m4a yoki ogg' : xm(r.err));
          continue;
        }
        st.mus = 'u-' + r.k.split('.')[0];
      }
      qoshiq = await qoshiqlarYukla(true);
      chizKop();
    };
    const inp = h('input', { type: 'file', accept: 'audio/mpeg,audio/mp4,audio/ogg,.mp3,.m4a,.ogg', multiple: true, hidden: true, onchange: e => yukla([...e.target.files]) });
    const ochir = async k => {
      const r = await api('web.musiqa', { token: S.token, del: k });
      if (r.err) return void (holat.textContent = xm(r.err));
      if (st.mus === 'u-' + k.split('.')[0]) st.mus = 'kutish';
      qoshiq = await qoshiqlarYukla(true);
      chizKop();
    };
    return h(
      'div.jy-qoshiq',
      h('b', 'Qo‘shiqlar (admin)'),
      h('button.jy-tinglash', { type: 'button', onclick: () => inp.click() }, ikon('plus', { o: 16 }), 'Qo‘shiq yuklash'),
      inp,
      holat,
      qoshiq.length ? h('ul.jy-qoshiq__royxat', qoshiq.map(x => h('li', h('span', '♪ ' + x.n), h('button', { type: 'button', 'aria-label': 'O‘chirish', title: 'O‘chirish', onclick: () => ochir(x.k) }, ikon('yop', { o: 14 }))))) : h('small', 'Hali qo‘shiq yo‘q. mp3 faylni yuklang — u hamma ustozning «Musiqa» ro‘yxatida chiqadi.'),
    );
  };
  const tanla = (nomi, k, variantlar) => h('label.jy-maydon', h('span', nomi), h('select.kiritma', { onchange: e => ((st[k] = isNaN(+e.target.value) || e.target.value === '' ? e.target.value : +e.target.value), chizKop()) }, variantlar.map(([v, n]) => h('option', { value: v, selected: String(st[k]) === String(v) }, n))));
  const almash = (nomi, k, izoh) => h('label.jy-almash', h('input', { type: 'checkbox', role: 'switch', checked: !!st[k], onchange: e => (st[k] = e.target.checked ? 1 : 0) }), h('span', h('b', nomi), izoh && h('small', izoh)));
  function chizKop() {
    const zanjir = st.rj === 'zanjir';
    const savolli = !zanjir;
    mount(
      kop,
      savolli &&
        h(
          'div.jy-guruh',
          h('h3', ikon('tanga', { o: 18 }), 'Ball'),
          tanla('Ball', 'pt', [
            [1, 'Oddiy'],
            [2, 'Ikki baravar'],
            [0, 'Ballsiz (mashq)'],
          ]),
          almash('Tezlik bonusi', 'tz', 'Tezroq — ko‘proq ball'),
          almash('Seriya bonusi', 'sr', 'Ketma-ket to‘g‘ri — +100…+500'),
          almash('Kuchaytirgichlar', 'pu', '50/50, ×2, 2-imkon'),
        ),
      savolli &&
        h(
          'div.jy-guruh',
          h('h3', ikon('kubok', { o: 18 }), 'Maqsad'),
          tanla('O‘yin tugaydi', 'mk', [
            ['', 'Savollar tugaganda'],
            ['q', 'N ta savoldan keyin'],
            ['t', 'N daqiqadan keyin'],
            ['s', 'Kimdir N ballga yetganda'],
          ]),
          st.mk && h('label.jy-maydon', h('span', st.mk === 'q' ? 'Savollar' : st.mk === 't' ? 'Daqiqa' : 'Ball'), h('input.kiritma', { type: 'number', value: st.mv, min: 1, oninput: e => (st.mv = Number(e.target.value)) })),
          tanla('To‘liq reyting', 'lb', [
            [1, 'Har savoldan keyin'],
            [3, 'Har 3 savolda'],
            [0, 'Faqat oxirida'],
          ]),
        ),
      h(
        'div.jy-guruh',
        h('h3', ikon('odamlar', { o: 18 }), 'O‘yinchilar'),
        savolli &&
          tanla('Ismlar', 'ism', [
            ['haq', 'Haqiqiy ism'],
            ['laqab', 'Kulgili laqab'],
          ]),
        savolli && almash('Kech qo‘shilish', 'late', 'O‘yin boshlangach ham kirish'),
        savolli && almash('Telefonda savol matni', 'tel', 'O‘chirsangiz — faqat doskada'),
        savolli &&
          tanla('Jamoalar', 'jam', [
            [0, 'Har kim o‘zi'],
            [2, '2 jamoa'],
            [3, '3 jamoa'],
            [4, '4 jamoa'],
          ]),
        savolli && st.jam > 0 && almash('Jamoa hamkorligi', 'hk', 'Variantlar jamoa a’zolariga bo‘linadi'),
        zanjir &&
          tanla('Jamoalar', 'zjam', [
            [0, 'Har kim o‘zi'],
            [2, '2 jamoa'],
            [4, '4 jamoa'],
          ]),
        st.rj === 'dg' && almash('Faqat doska', 'tel0', 'Telefonsiz: ustoz doskada belgilaydi'),
        st.rj === 'dg' && almash('Tasodifiy hodisa kartalari', 'hodisa', '«Ikki baravar», «Almashish»...'),
      ),
      h(
        'div.jy-guruh',
        h('h3', ikon('naushnik', { o: 18 }), 'Ko‘rinish va ovoz'),
        tanla('Musiqa', 'mus', Object.entries(KUYLAR)),
        h('button.jy-tinglash', { type: 'button', onclick: () => musiqa(st.mus || null) }, ikon('naushnik', { o: 16 }), 'Tinglash'),
        h('button.jy-tinglash', { type: 'button', onclick: () => musiqa(null) }, 'To‘xtatish'),
        S.rol === 'admin' && qoshiqAdmin(),
        savolli &&
          st.rj === 'oddiy' &&
          tanla(
            'Doska sahnasi',
            'sc',
            Object.entries(MEX_SAHNA).map(([k, x]) => [k, x.nom]),
          ),
        zanjir && tanla('Zanjir to‘plami', 'zanjir', Object.entries(TAYYOR).map(([k, v]) => [k, k + ': ' + v.map(x => mex(x)?.nom || x).join(', ')])),
        fonBolim(),
      ),
    );
  }
  // N16: o'z foni — Premium
  function fonBolim() {
    const prem = S.premium || S.vip || S.ustoz;
    if (!prem) return h('p.jy-izoh', ikon('qulf', { o: 16 }), 'O‘z fon rasmi va rangi — Premium');
    const yuk = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
      const f = e.target.files[0];
      if (!f) return;
      fon.rasm = await rasmKichrayt(f);
      if (!ozFonSaqla(fon)) mount(xabar, h('p.imt-ogoh', 'Rasm juda katta.'));
      chizKop();
    } });
    return h(
      'div.jy-fon',
      h('label.jy-maydon', h('span', 'Fon rangi'), h('input', { type: 'color', value: fon.rang || '#fbf6ea', oninput: e => ((fon.rang = e.target.value), ozFonSaqla(fon)) })),
      h('button.jy-tinglash', { type: 'button', onclick: () => yuk.click() }, ikon('plus', { o: 16 }), fon.rasm ? 'Rasmni almashtirish' : 'Fon rasmi'),
      (fon.rasm || fon.rang) && h('button.jy-tinglash', { type: 'button', onclick: () => (delete fon.rasm, delete fon.rang, ozFonSaqla(fon), chizKop()) }, 'Tozalash'),
      yuk,
    );
  }

  /* ---------- Shablonlar (N19) ---------- */
  const shQator = h('div.jy-shablonlar');
  const chizSh = () =>
    mount(
      shQator,
      shablonlar().map(x => h('span.jy-sh', h('button', { type: 'button', onclick: () => (Object.assign(st, STANDART, x.o), hammasi()) }, ikon('qosh', { o: 16 }), x.nom), h('button.jy-x', { type: 'button', 'aria-label': x.nom + ' shablonini o‘chirish', onclick: () => (shablonOchir(x.nom), chizSh()) }, ikon('yop', { o: 14 })))),
      h('form.jy-sh-saqla', { onsubmit: e => {
        e.preventDefault();
        const n = e.target.nom.value.trim();
        if (n) (shablonSaqla(n, { ...st }), chizSh());
      } }, h('input.kiritma', { name: 'nom', maxlength: 30, placeholder: 'Shablon nomi', 'aria-label': 'Shablon nomi' }), h('button', { type: 'submit' }, ikon('plus', { o: 16 }), 'Saqlash')),
    );

  const hammasi = () => (chizR(), chizV(), chizT(), chizKop(), chizSh());

  /* ---------- Ochish ---------- */
  const ochish = async e => {
    const qs = oz
      .filter(x => x.q.trim().length >= 3)
      .map(x => {
        const r = { tur: x.tur, q: x.q, ...(x.t != null ? { t: x.t } : {}), ...(x.p != null ? { p: x.p } : {}) };
        if (x.tur === 'test') Object.assign(r, { o: x.o.filter(Boolean), c: x.c });
        if (x.tur === 'tr' || x.tur === 'so') r.o = x.o.filter(Boolean);
        if (x.tur === 'tf') r.c = x.c;
        if (x.tur === 'yoz') r.w = x.w;
        if (x.tur === 'sl') Object.assign(r, { mn: x.mn, mx: x.mx, v: x.v, tol: x.tol });
        return r;
      });
    if (!tanlangan.size && !qs.length) return mount(xabar, h('p.imt-ogoh', 'Mavzu tanlang yoki savol yozing.'));
    if (st.rj === 'zanjir' && !tanlangan.size) return mount(xabar, h('p.imt-ogoh', 'O‘yinlar zanjiri uchun mavzu tanlang.'));
    const b = e.currentTarget;
    b.disabled = true;
    const sets = [...tanlangan];
    let body;
    if (st.rj === 'zanjir') body = { chain: TAYYOR[st.zanjir].map(k => ({ k, n: TALAB[k][1] })), sets, teams: st.zjam || undefined };
    else {
      const o = { tm: st.tm, pt: st.pt, tz: st.tz, sr: st.sr, lb: st.lb, ism: st.ism, late: st.late, tel: st.tel, pu: st.pu, jam: st.jam, hk: st.hk, rj: st.rj, hodisa: st.hodisa, tel0: st.tel0, tema: st.tema, mus: st.mus, ...(st.mk ? { mk: st.mk, mv: st.mv } : {}) };
      body = { ...(sets.length ? { gids: sets.map(s => s + '-quiz'), gid: sets[0] + '-quiz' } : {}), sc: st.sc, qs, faqatOz: !sets.length, o };
    }
    const r = await api('web.live.new', { token: S.token, stok: S.stok, ...body });
    b.disabled = false;
    if (r.err) return mount(xabar, h('p.imt-ogoh', xm(r.err)));
    oxirgiSaqla({ ...st, bay: bayrammi() ? 1 : 0 });
    bor('/doska/' + r.code);
  };

  hammasi();
  chizM();
  chizOz();
  mount(
    ildiz,
    sarlavha({ yol: YOL, nom }),
    shQator,
    savolBolim,
    h('section.jy-bolim', h('header.jy-bolim__bosh', h('span.jy-qadam', '2'), h('h2', 'Rejim')), rejimQator),
    h('section.jy-bolim', h('header.jy-bolim__bosh', h('span.jy-qadam', '3'), h('h2', 'Vaqt va ko‘rinish')), h('div.jy-qator', ikon('soat', { o: 20 }), vaqtQator), temaQator),
    h('details.jy-kop', h('summary', ikon('sozlama', { o: 20 }), 'Ko‘proq sozlama'), kop),
    xabar,
    h('div.jy-pastki', tugma('Xonani ochish', { onclick: ochish, ikonka: 'oyinlar' })),
  );
  return { title: nom, node: ildiz };
}
